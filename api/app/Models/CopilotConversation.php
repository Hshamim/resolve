<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['ticket_id', 'user_id', 'history', 'archived_at'])]
class CopilotConversation extends Model
{
    protected function casts(): array
    {
        return [
            'history' => 'array',
            'archived_at' => 'datetime',
        ];
    }

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(CopilotMessage::class, 'conversation_id')->orderBy('id');
    }

    /** The user's current (not archived) Copilot chat on a ticket, created when missing. */
    public static function current(Ticket $ticket, User $user): self
    {
        return self::query()->firstOrCreate(
            ['ticket_id' => $ticket->id, 'user_id' => $user->id, 'archived_at' => null],
            ['history' => []],
        );
    }
}
