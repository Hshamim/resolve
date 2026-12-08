<?php

namespace App\Copilot\Exceptions;

final class CopilotUpstreamError extends CopilotException
{
    public function status(): int
    {
        return 502;
    }

    public function errorCode(): string
    {
        return 'copilot_upstream_error';
    }
}
