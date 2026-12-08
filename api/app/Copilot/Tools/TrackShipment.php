<?php

namespace App\Copilot\Tools;

use App\Copilot\CopilotContext;
use App\Copilot\ToolResult;

class TrackShipment extends Tool
{
    public function name(): string
    {
        return 'track_shipment';
    }

    public function description(): string
    {
        return "Gets the carrier tracking history of one of the ticket customer's orders: status, estimated delivery date and every scan event. Use this before saying anything about where a parcel is.";
    }

    public function inputSchema(): array
    {
        return self::object([
            'order_number' => ['type' => 'string', 'description' => 'Order number, e.g. KS-10421'],
        ]);
    }

    public function label(array $input): string
    {
        return 'Tracked the shipment of '.($input['order_number'] ?? '');
    }

    public function handle(array $input, CopilotContext $context): ToolResult
    {
        $order = $context->findOrder($input['order_number']);

        if ($order === null) {
            return ToolResult::denied("Order {$input['order_number']} does not belong to this ticket's customer.");
        }

        $shipment = $order->shipment;

        if ($shipment === null) {
            return ToolResult::ok("Order {$order->number} has not shipped yet", [
                'order_number' => $order->number,
                'order_status' => $order->status,
                'shipment' => null,
            ]);
        }

        $eta = $shipment->eta;
        $late = $eta !== null && $eta->isPast() && $shipment->status !== 'delivered';

        return ToolResult::ok(
            "{$shipment->carrier}: ".str_replace('_', ' ', $shipment->status).($late ? ' (late)' : ''),
            [
                'order_number' => $order->number,
                'carrier' => $shipment->carrier,
                'tracking_number' => $shipment->tracking_number,
                'status' => $shipment->status,
                'estimated_delivery' => $eta?->toDateString(),
                'is_late' => $late,
                'today' => now()->toDateString(),
                'events' => $shipment->events,
            ],
        );
    }
}
