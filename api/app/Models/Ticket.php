<?php

namespace App\Models;

use App\Enums\RefundStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['customer_id', 'order_id', 'assigned_to', 'subject', 'status', 'priority', 'channel', 'tags', 'last_message_at', 'created_at'])]
class Ticket extends Model
{
    protected function casts(): array
    {
        return [
            'tags' => 'array',
            'last_message_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(TicketMessage::class)->orderBy('created_at')->orderBy('id');
    }

    /** Newest message the customer can see (customer or agent, not internal notes). */
    public function latestPublicMessage(): HasOne
    {
        return $this->hasOne(TicketMessage::class)->ofMany(
            ['id' => 'max'],
            fn ($query) => $query->whereIn('author_type', ['customer', 'agent']),
        );
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class);
    }

    public function pendingRefunds(): HasMany
    {
        return $this->refunds()->where('status', RefundStatus::PendingApproval);
    }
}
