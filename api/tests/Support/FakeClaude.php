<?php

namespace Tests\Support;

use GuzzleHttp\Psr7\Response;
use Psr\Http\Client\ClientInterface;
use Psr\Http\Message\RequestInterface;
use Psr\Http\Message\ResponseInterface;
use RuntimeException;

/**
 * A PSR-18 transport for the real Anthropic SDK that answers from a script, so tests exercise the SDK's own
 * request/response conversion without a network call or an API key.
 */
final class FakeClaude implements ClientInterface
{
    /** @var list<array{status: int, body: array}> */
    private array $script = [];

    /** @var list<array{headers: array, body: array}> */
    public array $requests = [];

    private int $counter = 0;

    public function sendRequest(RequestInterface $request): ResponseInterface
    {
        $this->requests[] = [
            'headers' => $request->getHeaders(),
            'body' => json_decode((string) $request->getBody(), true),
        ];

        $next = array_shift($this->script) ?? throw new RuntimeException('FakeClaude: no scripted response left.');

        return new Response($next['status'], ['content-type' => 'application/json', 'request-id' => 'req_test'], json_encode($next['body']));
    }

    /** The model asks for one or more tools. Each call: [name, input]. */
    public function toolUse(array $calls, string $text = ''): self
    {
        $content = [['type' => 'thinking', 'thinking' => '', 'signature' => 'sig-'.($this->counter + 1)]];

        if ($text !== '') {
            $content[] = ['type' => 'text', 'text' => $text];
        }

        foreach ($calls as [$name, $input]) {
            $content[] = ['type' => 'tool_use', 'id' => 'toolu_'.(++$this->counter), 'name' => $name, 'input' => $input];
        }

        return $this->message($content, 'tool_use');
    }

    public function text(string $text): self
    {
        return $this->message([['type' => 'text', 'text' => $text]], 'end_turn');
    }

    public function refusal(): self
    {
        return $this->message([], 'refusal');
    }

    public function error(int $status, string $type, string $message): self
    {
        $this->script[] = ['status' => $status, 'body' => ['type' => 'error', 'error' => ['type' => $type, 'message' => $message]]];

        return $this;
    }

    /** Body of the n-th request (0-based). */
    public function body(int $index): array
    {
        return $this->requests[$index]['body'];
    }

    private function message(array $content, string $stopReason): self
    {
        $this->script[] = ['status' => 200, 'body' => [
            'id' => 'msg_'.(count($this->script) + 1),
            'type' => 'message',
            'role' => 'assistant',
            'model' => 'claude-opus-5-5',
            'content' => $content,
            'stop_reason' => $stopReason,
            'stop_sequence' => null,
            'usage' => ['input_tokens' => 1200, 'output_tokens' => 150, 'cache_read_input_tokens' => 3000, 'cache_creation_input_tokens' => 0],
        ]];

        return $this;
    }
}
