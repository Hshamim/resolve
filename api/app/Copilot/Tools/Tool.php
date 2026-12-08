<?php

namespace App\Copilot\Tools;

use App\Copilot\CopilotContext;
use App\Copilot\ToolResult;

abstract class Tool
{
    abstract public function name(): string;

    abstract public function description(): string;

    /**
     * JSON Schema for the input. Tools are sent with `strict: true`, so every property is listed in
     * `required` (optional values use a nullable type) and `additionalProperties` is false.
     *
     * @return array<string, mixed>
     */
    abstract public function inputSchema(): array;

    /** Short text for the action card, e.g. "Looked up order KS-10421". */
    abstract public function label(array $input): string;

    abstract public function handle(array $input, CopilotContext $context): ToolResult;

    /** Tools that change data. The system prompt only allows them when the agent asks in the chat. */
    public function changesData(): bool
    {
        return false;
    }

    /** @return array<string, mixed> Tool definition for the Messages API. */
    public function definition(): array
    {
        return [
            'name' => $this->name(),
            'description' => $this->description(),
            'inputSchema' => $this->inputSchema(),
            'strict' => true,
        ];
    }

    /** @param array<string, mixed> $properties */
    protected static function object(array $properties): array
    {
        return [
            'type' => 'object',
            'properties' => $properties === [] ? new \stdClass : $properties,
            'required' => array_keys($properties),
            'additionalProperties' => false,
        ];
    }
}
