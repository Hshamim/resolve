<?php

namespace App\Http\Controllers\Api;

use App\Copilot\CopilotAgent;
use App\Copilot\CopilotContext;
use App\Http\Controllers\Controller;
use App\Http\Resources\CopilotMessageResource;
use App\Models\CopilotConversation;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class CopilotController extends Controller
{
    public function ask(Request $request, Ticket $ticket, CopilotAgent $agent): JsonResponse
    {
        $data = $request->validate(['message' => ['required', 'string', 'max:2000']]);

        // Several model calls plus tools can take longer than PHP's default 30 s.
        set_time_limit(180);

        $user = $request->user();
        $context = new CopilotContext($ticket, $user, CopilotConversation::current($ticket, $user));
        $reply = $agent->ask($context, trim($data['message']));

        return response()->json([
            'user_message' => new CopilotMessageResource($reply->userMessage),
            'reply' => new CopilotMessageResource($reply->reply),
            'usage' => [
                'input_tokens' => $reply->inputTokens,
                'output_tokens' => $reply->outputTokens,
                'cost_usd' => round($reply->costMicroUsd / 1_000_000, 4),
            ],
            'budget' => [
                'spent_today_usd' => round(CopilotAgent::spentTodayMicroUsd($user) / 1_000_000, 4),
                'limit_usd' => (float) config('copilot.daily_budget_usd'),
            ],
        ]);
    }

    public function reset(Request $request, Ticket $ticket): Response
    {
        CopilotConversation::query()
            ->where('ticket_id', $ticket->id)
            ->where('user_id', $request->user()->id)
            ->whereNull('archived_at')
            ->update(['archived_at' => now()]);

        return response()->noContent();
    }
}
