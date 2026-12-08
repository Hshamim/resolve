<?php

namespace App\Copilot\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

abstract class CopilotException extends RuntimeException
{
    abstract public function status(): int;

    abstract public function errorCode(): string;

    public function render(): JsonResponse
    {
        return response()->json(['message' => $this->getMessage(), 'code' => $this->errorCode()], $this->status());
    }
}
