<?php

namespace App\Mcp\Tools;

use App\Enums\ActionOutcome;
use App\Enums\RefundStatus;
use App\Models\AiAction;
use App\Models\CopilotTurn;
use App\Models\Refund;
use App\Models\Ticket;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tool;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[IsReadOnly]
#[Description('Overview of the support queue right now: tickets by status and priority, refunds waiting for approval, and Copilot activity and spend over the last 7 days.')]
class SupportOverview extends Tool
{
    public function handle(Request $request): Response
    {
        $since = now()->subDays(7);

        return Response::json([
            'tickets_by_status' => Ticket::query()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status'),
            'open_by_priority' => Ticket::query()->where('status', 'open')->selectRaw('priority, count(*) as total')->groupBy('priority')->pluck('total', 'priority'),
            'refunds_waiting_for_approval' => [
                'count' => Refund::query()->where('status', RefundStatus::PendingApproval)->count(),
                'total_cents' => (int) Refund::query()->where('status', RefundStatus::PendingApproval)->sum('amount_cents'),
            ],
            'copilot_last_7_days' => [
                'answers' => CopilotTurn::query()->where('created_at', '>=', $since)->distinct('conversation_id')->count('conversation_id'),
                'spend_usd' => round(CopilotTurn::query()->where('created_at', '>=', $since)->sum('cost_micro_usd') / 1_000_000, 2),
                'tool_calls' => AiAction::query()->where('created_at', '>=', $since)->count(),
                'denied_tool_calls' => AiAction::query()->where('created_at', '>=', $since)->where('outcome', ActionOutcome::Denied)->count(),
            ],
        ]);
    }

    public function schema(JsonSchema $schema): array
    {
        return [];
    }
}
