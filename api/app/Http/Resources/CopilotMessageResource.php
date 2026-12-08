<?php

namespace App\Http\Resources;

use App\Models\CopilotMessage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CopilotMessage */
class CopilotMessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'role' => $this->role,
            'text' => $this->text,
            'actions' => $this->actions ?? [],
            'draft' => $this->draft,
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}
