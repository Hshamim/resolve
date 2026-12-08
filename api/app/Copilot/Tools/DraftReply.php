<?php

namespace App\Copilot\Tools;

use App\Copilot\CopilotContext;
use App\Copilot\ToolResult;

class DraftReply extends Tool
{
    public function name(): string
    {
        return 'draft_reply';
    }

    public function description(): string
    {
        return 'Shows a reply draft to the support agent, who can edit it and decide whether to send it. Nothing is sent to the customer. Write the full message to the customer, signed with the agent\'s first name.';
    }

    public function inputSchema(): array
    {
        return self::object([
            'body' => ['type' => 'string', 'description' => 'The complete reply to the customer, plain text with line breaks.'],
        ]);
    }

    public function label(array $input): string
    {
        return 'Drafted a reply';
    }

    public function handle(array $input, CopilotContext $context): ToolResult
    {
        $body = trim($input['body']);

        if ($body === '') {
            return ToolResult::error('The draft was empty.');
        }

        return ToolResult::ok(
            'Draft ready for review ('.str_word_count($body).' words)',
            ['shown_to_agent' => true, 'sent_to_customer' => false],
            draft: $body,
        );
    }
}
