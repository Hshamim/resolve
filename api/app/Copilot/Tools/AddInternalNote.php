<?php

namespace App\Copilot\Tools;

use App\Copilot\CopilotContext;
use App\Copilot\ToolResult;
use App\Models\TicketMessage;
use Illuminate\Support\Str;

class AddInternalNote extends Tool
{
    public function name(): string
    {
        return 'add_internal_note';
    }

    public function description(): string
    {
        return 'Adds an internal note to the ticket (visible to the support team only, never to the customer). Only use it when the support agent asks you to note something.';
    }

    public function inputSchema(): array
    {
        return self::object([
            'body' => ['type' => 'string', 'description' => 'The note text.'],
        ]);
    }

    public function label(array $input): string
    {
        return 'Added an internal note';
    }

    public function changesData(): bool
    {
        return true;
    }

    public function handle(array $input, CopilotContext $context): ToolResult
    {
        $body = trim($input['body']);

        if ($body === '') {
            return ToolResult::error('The note was empty.');
        }

        $note = TicketMessage::create([
            'ticket_id' => $context->ticket->id,
            'author_type' => 'note',
            'user_id' => $context->user->id,
            'body' => mb_substr($body, 0, 5000),
            'via_copilot' => true,
        ]);

        return ToolResult::ok('Note added: "'.Str::limit($body, 60).'"', ['note_id' => $note->id]);
    }
}
