<?php

namespace App\Models;

use App\Enums\ActionOutcome;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['conversation_id', 'user_id', 'ticket_id', 'tool', 'label', 'outcome', 'summary', 'input'])]
class AiAction extends Model
{
    protected function casts(): array
    {
        return [
            'outcome' => ActionOutcome::class,
            'input' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class);
    }
}
