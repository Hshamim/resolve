<?php

namespace App\Mcp\Tools;

use App\Enums\RefundStatus;
use App\Models\Refund;
use App\Support\Money;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tool;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[IsReadOnly]
#[Description('Lists refunds waiting for a manager\'s approval, oldest first, with amount, order, reason and who requested them (and whether via Copilot). Approving happens in the web app.')]
class ListPendingRefunds extends Tool
{
    public function handle(Request $request): Response
    {
        $refunds = Refund::query()
            ->with(['order.customer', 'requester'])
            ->where('status', RefundStatus::PendingApproval)
            ->oldest()
            ->limit(50)
            ->get();

        return Response::json($refunds->map(fn (Refund $refund) => [
            'refund_id' => $refund->id,
            'amount' => Money::format($refund->amount_cents, $refund->order->currency),
            'order_number' => $refund->order->number,
            'order_total' => Money::format($refund->order->total_cents, $refund->order->currency),
            'customer' => $refund->order->customer->name,
            'reason' => $refund->reason,
            'requested_by' => $refund->requester->name,
            'requested_via' => $refund->requested_via,
            'waiting_since' => $refund->created_at->toIso8601String(),
            'ticket_id' => $refund->ticket_id,
        ])->all());
    }

    public function schema(JsonSchema $schema): array
    {
        return [];
    }
}
