<?php

namespace App\Copilot;

use App\Models\CopilotMessage;

final readonly class CopilotReply
{
    public function __construct(
        public CopilotMessage $userMessage,
        public CopilotMessage $reply,
        public int $inputTokens,
        public int $outputTokens,
        public int $costMicroUsd,
    ) {}
}
