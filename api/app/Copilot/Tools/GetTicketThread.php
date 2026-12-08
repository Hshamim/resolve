<?php

namespace App\Copilot\Tools;

use App\Copilot\CopilotContext;
use App\Copilot\TicketTranscript;
use App\Copilot\ToolResult;

class GetTicketThread extends Tool
{
    public function name(): string
    {
        return 'get_ticket_thread';
    }

    public function description(): string
    {
        return 'Gets the latest version of this ticket\'s conversation (customer messages, agent replies, internal notes). Use it when the thread may have changed since the chat started.';
    }

    public function inputSchema(): array
    {
        return self::object([]);
    }

    public function label(array $input): string
    {
        return 'Re-read the ticket thread';
    }

    public function handle(array $input, CopilotContext $context): ToolResult
    {
        $context->ticket->load('messages.user');

        return ToolResult::ok(
            "Read {$context->ticket->messages->count()} messages",
            ['thread' => TicketTranscript::render($context->ticket)],
        );
    }
}
