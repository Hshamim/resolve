<?php

namespace App\Http\Resources;

use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/** @mixin Ticket */
class TicketListResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $latest = $this->relationLoaded('latestPublicMessage') ? $this->latestPublicMessage : null;

        return [
            'id' => $this->id,
            'subject' => $this->subject,
            'status' => $this->status,
            'priority' => $this->priority,
            'channel' => $this->channel,
            'customer' => [
                'id' => $this->customer->id,
                'name' => $this->customer->name,
                'email' => $this->customer->email,
            ],
            'order_number' => $this->order?->number,
            'last_message_preview' => $latest ? Str::limit(preg_replace('/\s+/', ' ', $latest->body), 140) : '',
            'last_message_at' => ($this->last_message_at ?? $this->created_at)->toIso8601String(),
            'has_pending_refund' => (bool) ($this->pending_refunds_count ?? $this->pendingRefunds()->exists()),
            'tags' => $this->tags ?? [],
        ];
    }
}
