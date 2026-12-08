<?php

namespace App\Enums;

enum Role: string
{
    case Agent = 'agent';
    case Manager = 'manager';

    /** Largest refund this role may process without a manager's approval, in cents. */
    public function refundLimitCents(): int
    {
        return match ($this) {
            self::Agent => (int) config('copilot.refund_limits.agent_cents'),
            self::Manager => (int) config('copilot.refund_limits.manager_cents'),
        };
    }
}
