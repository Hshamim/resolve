<?php

namespace App\Http\Resources;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Order */
class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $address = $this->shipping_address;

        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status,
            'total_cents' => $this->total_cents,
            'refunded_cents' => $this->refunded_cents,
            'currency' => $this->currency,
            'placed_at' => $this->placed_at->toIso8601String(),
            'items' => $this->items->map(fn ($item) => [
                'name' => $item->product->name,
                'sku' => $item->product->sku,
                'qty' => $item->qty,
                'unit_price_cents' => $item->unit_price_cents,
            ])->all(),
            'shipping_address' => [
                'line1' => $address['line1'] ?? '',
                'line2' => $address['line2'] ?? null,
                'city' => $address['city'] ?? '',
                'region' => $address['region'] ?? null,
                'postal_code' => $address['postal_code'] ?? '',
                'country' => $address['country'] ?? '',
            ],
            'shipment' => $this->shipment ? [
                'carrier' => $this->shipment->carrier,
                'tracking_number' => $this->shipment->tracking_number,
                'status' => $this->shipment->status,
                'eta' => $this->shipment->eta?->toDateString(),
                'last_event' => $this->shipment->lastEvent(),
            ] : null,
        ];
    }
}
