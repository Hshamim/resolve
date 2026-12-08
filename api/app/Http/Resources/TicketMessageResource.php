<?php

namespace App\Http\Resources;

use App\Models\TicketMessage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin TicketMessage */
class TicketMessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'author_type' => $this->author_type,
            'author_name' => $this->author_type === 'customer'
                ? $this->ticket->customer->name
                : ($this->user?->name ?? 'Support team'),
            'body' => $this->body,
            'created_at' => $this->created_at->toIso8601String(),
            'via_copilot' => $this->via_copilot,
        ];
    }
}
