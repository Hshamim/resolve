<?php

namespace App\Copilot\Exceptions;

final class CopilotBudgetExceeded extends CopilotException
{
    public function status(): int
    {
        return 429;
    }

    public function errorCode(): string
    {
        return 'copilot_budget_exceeded';
    }
}
