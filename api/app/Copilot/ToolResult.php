<?php

namespace App\Copilot;

use App\Enums\ActionOutcome;

/**
 * What a tool hands back: `data` goes to the model as the tool_result, `summary` goes to the
 * audit log and the action card in the UI.
 */
final readonly class ToolResult
{
    /** @param array<string, mixed> $data */
    private function __construct(
        public ActionOutcome $outcome,
        public string $summary,
        public array $data,
        public ?string $draft = null,
    ) {}

    public static function ok(string $summary, array $data = [], ?string $draft = null): self
    {
        return new self(ActionOutcome::Ok, $summary, $data, $draft);
    }

    public static function needsApproval(string $summary, array $data = []): self
    {
        return new self(ActionOutcome::NeedsApproval, $summary, $data);
    }

    /** A rule said no. The model gets the reason so it can explain it to the agent. */
    public static function denied(string $reason): self
    {
        return new self(ActionOutcome::Denied, $reason, ['error' => $reason]);
    }

    public static function error(string $message): self
    {
        return new self(ActionOutcome::Error, $message, ['error' => $message]);
    }

    public function isError(): bool
    {
        return in_array($this->outcome, [ActionOutcome::Denied, ActionOutcome::Error], true);
    }
}
