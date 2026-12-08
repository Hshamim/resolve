<?php

namespace App\Copilot;

use Anthropic\Beta\Messages\BetaMessage;
use Anthropic\Client;
use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\Core\Exceptions\AuthenticationException;
use Anthropic\Core\Exceptions\PermissionDeniedException;
use App\Copilot\Exceptions\CopilotBudgetExceeded;
use App\Copilot\Exceptions\CopilotBusy;
use App\Copilot\Exceptions\CopilotNotConfigured;
use App\Copilot\Exceptions\CopilotUpstreamError;
use App\Models\AiAction;
use App\Models\CopilotMessage;
use App\Models\CopilotTurn;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * One Copilot answer = a manual tool-use loop on the Messages API.
 *
 * The loop is ours (not the SDK tool runner) because every tool call has to be checked against the signed-in
 * user's ticket, written to the audit log and, for money, routed through the approval rules before it runs.
 */
class CopilotAgent
{
    private const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

    public function __construct(
        private readonly Client $client,
        private readonly ToolRegistry $tools,
    ) {}

    public static function spentTodayMicroUsd(User $user): int
    {
        return (int) CopilotTurn::query()
            ->where('user_id', $user->id)
            ->where('created_at', '>=', now()->startOfDay())
            ->sum('cost_micro_usd');
    }

    public function ask(CopilotContext $context, string $question): CopilotReply
    {
        $limitMicro = (int) round(config('copilot.daily_budget_usd') * 1_000_000);

        if (self::spentTodayMicroUsd($context->user) >= $limitMicro) {
            throw new CopilotBudgetExceeded('You have used today\'s Copilot budget. It resets at midnight (server time).');
        }

        $lock = Cache::lock("copilot:conversation:{$context->conversation->id}", 180);

        if (! $lock->get()) {
            throw new CopilotBusy('Copilot is still answering your previous question on this ticket.');
        }

        try {
            return $this->run($context, $question);
        } finally {
            $lock->release();
        }
    }

    private function run(CopilotContext $context, string $question): CopilotReply
    {
        $conversation = $context->conversation;
        $history = $conversation->history ?? [];
        $history = self::appendUserContent($history, $this->userBlocks($context, $question, isFirst: $history === []));

        $actions = [];
        $draft = null;
        $text = '';
        $totals = ['input' => 0, 'output' => 0, 'cost' => 0];
        $maxCalls = (int) config('copilot.max_model_calls');

        try {
            for ($call = 1; ; $call++) {
                $response = $this->callModel($history);
                $this->recordUsage($context, $response, $totals);

                $assistantContent = json_decode(json_encode($response->content), true);
                $text = self::textOf($assistantContent);

                if ($response->stopReason === 'refusal') {
                    // Leave the refused exchange out of the stored transcript; only the UI keeps a note of it.
                    $text = 'I can\'t help with that request. Try rephrasing it, or handle this part yourself.';
                    break;
                }

                if ($response->stopReason === 'max_tokens') {
                    Log::warning('copilot.max_tokens', ['conversation' => $conversation->id]);
                    $text = trim($text."\n\n(The answer was cut off. Ask me to continue or narrow the question.)");
                    break;
                }

                $history[] = ['role' => 'assistant', 'content' => $assistantContent];

                if ($response->stopReason !== 'tool_use') {
                    $conversation->update(['history' => $history]);
                    break;
                }

                $results = [];

                foreach ($assistantContent as $block) {
                    if (($block['type'] ?? null) !== 'tool_use') {
                        continue;
                    }

                    [$result, $action] = $this->runTool($block, $context);
                    $actions[] = $action;
                    $draft = $result->draft ?? $draft;
                    $results[] = [
                        'type' => 'tool_result',
                        'tool_use_id' => $block['id'],
                        'content' => json_encode($result->data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
                        'is_error' => $result->isError(),
                    ];
                }

                // All results of one assistant turn go back in a single user message.
                $history[] = ['role' => 'user', 'content' => $results];
                // Saved after every round: if a later call fails, the model still knows what already happened.
                $conversation->update(['history' => $history]);

                if ($call >= $maxCalls) {
                    $text = trim($text."\n\nI stopped after {$maxCalls} steps. Ask me to continue if you need more.");
                    break;
                }
            }
        } catch (CopilotNotConfigured|CopilotUpstreamError $e) {
            if ($actions === []) {
                throw $e;
            }

            // Some tools already ran (maybe a refund). Tell the agent instead of hiding it behind an error page.
            $text = "I hit an error before I could finish ({$e->getMessage()}). The steps below already happened. Ask me to continue.";
        }

        $userMessage = CopilotMessage::create([
            'conversation_id' => $conversation->id,
            'role' => 'user',
            'text' => $question,
        ]);

        $reply = CopilotMessage::create([
            'conversation_id' => $conversation->id,
            'role' => 'assistant',
            'text' => $text !== '' ? $text : 'Done.',
            'actions' => $actions,
            'draft' => $draft !== null ? ['body' => $draft] : null,
        ]);

        $conversation->touch();

        return new CopilotReply($userMessage, $reply, $totals['input'], $totals['output'], $totals['cost']);
    }

    private function callModel(array $history): BetaMessage
    {
        try {
            return $this->client->beta->messages->create(
                maxTokens: (int) config('copilot.max_tokens'),
                messages: $history,
                model: config('copilot.model'),
                // Caches the conversation so far; the system block below caches tools + system prompt.
                cacheControl: ['type' => 'ephemeral'],
                fallbacks: config('copilot.fallbacks'),
                outputConfig: ['effort' => config('copilot.effort')],
                system: [['type' => 'text', 'text' => SystemPrompt::text(), 'cacheControl' => ['type' => 'ephemeral']]],
                thinking: ['type' => 'adaptive'],
                tools: $this->tools->definitions(),
                betas: [self::FALLBACK_BETA],
            );
        } catch (AuthenticationException|PermissionDeniedException $e) {
            Log::error('copilot.auth', ['message' => $e->getMessage()]);

            throw new CopilotNotConfigured('Copilot is not configured on the server: set ANTHROPIC_API_KEY (or sign in with `ant auth login`).');
        } catch (APIStatusException|APIConnectionException $e) {
            Log::error('copilot.upstream', ['class' => $e::class, 'message' => $e->getMessage()]);

            throw new CopilotUpstreamError('The AI service did not answer. Please try again in a moment.');
        }
    }

    /** @return array{0: ToolResult, 1: array<string, string>} */
    private function runTool(array $block, CopilotContext $context): array
    {
        $name = (string) ($block['name'] ?? '');
        $input = is_array($block['input'] ?? null) ? $block['input'] : [];
        $tool = $this->tools->find($name);

        if ($tool === null) {
            $result = ToolResult::error("Unknown tool {$name}.");
            $label = "Tried unknown tool {$name}";
        } else {
            $label = $tool->label($input);

            try {
                $result = $tool->handle($input, $context);
            } catch (Throwable $e) {
                report($e);
                $result = ToolResult::error('The tool failed unexpectedly. Nothing was changed by this step.');
            }
        }

        AiAction::create([
            'conversation_id' => $context->conversation->id,
            'user_id' => $context->user->id,
            'ticket_id' => $context->ticket->id,
            'tool' => $name,
            'label' => mb_substr($label, 0, 255),
            'outcome' => $result->outcome,
            'summary' => mb_substr($result->summary, 0, 500),
            'input' => $input,
        ]);

        return [$result, [
            'tool' => $name,
            'label' => $label,
            'outcome' => $result->outcome->value,
            'summary' => $result->summary,
        ]];
    }

    private function recordUsage(CopilotContext $context, BetaMessage $response, array &$totals): void
    {
        $usage = $response->usage;
        $input = $usage->inputTokens;
        $output = $usage->outputTokens;
        $cacheRead = $usage->cacheReadInputTokens ?? 0;
        $cacheWrite = $usage->cacheCreationInputTokens ?? 0;
        $model = (string) $response->model;
        $cost = Pricing::microUsd($model, $input, $output, $cacheRead, $cacheWrite);

        CopilotTurn::create([
            'conversation_id' => $context->conversation->id,
            'user_id' => $context->user->id,
            'model' => $model,
            'stop_reason' => $response->stopReason,
            'input_tokens' => $input,
            'output_tokens' => $output,
            'cache_read_tokens' => $cacheRead,
            'cache_write_tokens' => $cacheWrite,
            'cost_micro_usd' => $cost,
        ]);

        $totals['input'] += $input + $cacheRead + $cacheWrite;
        $totals['output'] += $output;
        $totals['cost'] += $cost;
    }

    /** @return list<array<string, string>> */
    private function userBlocks(CopilotContext $context, string $question, bool $isFirst): array
    {
        $blocks = [];

        if ($isFirst) {
            $user = $context->user;
            $blocks[] = [
                'type' => 'text',
                'text' => 'Today is '.now()->toDateString().". I am {$user->name}, a support {$user->role->value}.\n\n"
                    ."<ticket>\n".TicketTranscript::render($context->ticket)."\n</ticket>",
            ];
        }

        $blocks[] = ['type' => 'text', 'text' => $question];

        return $blocks;
    }

    /** Adds blocks to the last user turn if the transcript already ends with one (e.g. tool results after a stop). */
    private static function appendUserContent(array $history, array $blocks): array
    {
        $last = array_key_last($history);

        if ($last !== null && $history[$last]['role'] === 'user') {
            $content = $history[$last]['content'];
            $history[$last]['content'] = array_merge(is_string($content) ? [['type' => 'text', 'text' => $content]] : $content, $blocks);

            return $history;
        }

        $history[] = ['role' => 'user', 'content' => $blocks];

        return $history;
    }

    private static function textOf(array $content): string
    {
        return trim(implode("\n\n", array_map(
            fn (array $block) => $block['text'],
            array_filter($content, fn (array $block) => ($block['type'] ?? null) === 'text'),
        )));
    }
}
