<?php

namespace App\Http\Resources;

use App\Models\Refund;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Refund */
class RefundResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order->number,
            'customer_name' => $this->order->customer->name,
            'ticket_id' => $this->ticket_id,
            'amount_cents' => $this->amount_cents,
            'currency' => $this->order->currency,
            'reason' => $this->reason,
            'status' => $this->status->value,
            'requested_by' => ['id' => $this->requester->id, 'name' => $this->requester->name],
            'requested_via' => $this->requested_via,
            'decided_by' => $this->decider ? ['id' => $this->decider->id, 'name' => $this->decider->name] : null,
            'decision_note' => $this->decision_note,
            'order_total_cents' => $this->order->total_cents,
            'already_refunded_cents' => $this->already_refunded_cents,
            'created_at' => $this->created_at->toIso8601String(),
            'decided_at' => $this->decided_at?->toIso8601String(),
        ];
    }
}
