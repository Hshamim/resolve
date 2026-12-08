<?php

use App\Http\Controllers\Api\AiActivityController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CopilotController;
use App\Http\Controllers\Api\RefundController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\TicketMessageController;
use Illuminate\Support\Facades\Route;

Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('me', [AuthController::class, 'me']);

    Route::get('tickets', [TicketController::class, 'index']);
    Route::get('tickets/{ticket}', [TicketController::class, 'show']);
    Route::patch('tickets/{ticket}', [TicketController::class, 'update']);
    Route::post('tickets/{ticket}/replies', [TicketMessageController::class, 'reply']);
    Route::post('tickets/{ticket}/notes', [TicketMessageController::class, 'note']);

    Route::post('tickets/{ticket}/copilot', [CopilotController::class, 'ask'])->middleware('throttle:copilot');
    Route::delete('tickets/{ticket}/copilot', [CopilotController::class, 'reset']);

    Route::get('refunds', [RefundController::class, 'index']);
    Route::post('refunds/{refund}/approve', [RefundController::class, 'approve']);
    Route::post('refunds/{refund}/reject', [RefundController::class, 'reject']);

    Route::get('ai-actions', [AiActivityController::class, 'actions']);
    Route::get('copilot/usage', [AiActivityController::class, 'usage']);
});
