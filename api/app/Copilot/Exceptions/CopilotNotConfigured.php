<?php

namespace App\Copilot\Exceptions;

final class CopilotNotConfigured extends CopilotException
{
    public function status(): int
    {
        return 503;
    }

    public function errorCode(): string
    {
        return 'copilot_not_configured';
    }
}
