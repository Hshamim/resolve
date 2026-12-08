<?php

namespace App\Copilot\Tools;

use App\Models\Order;
use App\Support\Money;

/** Compact, model-friendly views of store records (money as formatted strings, dates as Y-m-d). */
final class Presenter
{
    public static function orderSummary(Order $order): array
    {
        return [
            'order_number' => $order->number,
            'status' => $order->status,
            'placed_on' => $order->placed_at->toDateString(),
            'total' => Money::format($order->total_cents, $order->currency),
            'refunded' => Money::format($order->refunded_cents, $order->currency),
            'shipment_status' => $order->shipment?->status,
        ];
    }

    public static function orderDetail(Order $order): array
    {
        $order->loadMissing(['items.product', 'shipment', 'refunds']);

        return self::orderSummary($order) + [
            'left_to_refund' => Money::format($order->refundableCents(), $order->currency),
            'left_to_refund_cents' => $order->refundableCents(),
            'has_shipped' => $order->hasShipped(),
            'items' => $order->items->map(fn ($item) => [
                'name' => $item->product->name,
                'sku' => $item->product->sku,
                'qty' => $item->qty,
                'unit_price' => Money::format($item->unit_price_cents, $order->currency),
            ])->all(),
            'shipping_address' => $order->shipping_address,
            'carrier' => $order->shipment?->carrier,
            'tracking_number' => $order->shipment?->tracking_number,
            'refunds' => $order->refunds->map(fn ($refund) => [
                'amount' => Money::format($refund->amount_cents, $order->currency),
                'status' => $refund->status->value,
                'reason' => $refund->reason,
                'date' => $refund->created_at->toDateString(),
            ])->all(),
        ];
    }
}
