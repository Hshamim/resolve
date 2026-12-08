<?php

namespace App\Copilot\Exceptions;

final class CopilotBusy extends CopilotException
{
    public function status(): int
    {
        return 409;
    }

    public function errorCode(): string
    {
        return 'copilot_busy';
    }
}
