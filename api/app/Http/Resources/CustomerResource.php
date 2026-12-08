<?php

namespace App\Http\Resources;

use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Customer */
class CustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'city' => $this->city,
            'country' => $this->country,
            'customer_since' => $this->created_at->toIso8601String(),
            'orders_count' => (int) $this->orders_count,
            'lifetime_value_cents' => (int) $this->lifetime_value_cents,
            'currency' => config('copilot.store.currency'),
            'notes' => $this->notes,
        ];
    }
}
