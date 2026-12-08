<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['number', 'customer_id', 'status', 'total_cents', 'refunded_cents', 'currency', 'shipping_address', 'placed_at'])]
class Order extends Model
{
    /** Statuses in which the parcel has not left the warehouse yet. */
    public const NOT_YET_SHIPPED = ['paid', 'packed'];

    protected function casts(): array
    {
        return [
            'shipping_address' => 'array',
            'placed_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function shipment(): HasOne
    {
        return $this->hasOne(Shipment::class);
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class);
    }

    public function refundableCents(): int
    {
        return max(0, $this->total_cents - $this->refunded_cents);
    }

    public function hasShipped(): bool
    {
        return ! in_array($this->status, self::NOT_YET_SHIPPED, true);
    }
}
