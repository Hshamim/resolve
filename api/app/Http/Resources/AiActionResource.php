<?php

namespace App\Http\Resources;

use App\Models\AiAction;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin AiAction */
class AiActionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tool' => $this->tool,
            'label' => $this->label,
            'outcome' => $this->outcome->value,
            'summary' => $this->summary,
            'input' => (object) ($this->input ?? []),
            'user' => ['id' => $this->user->id, 'name' => $this->user->name],
            'ticket' => $this->ticket ? ['id' => $this->ticket->id, 'subject' => $this->ticket->subject] : null,
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
