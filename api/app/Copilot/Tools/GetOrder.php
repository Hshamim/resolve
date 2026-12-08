<?php

namespace App\Copilot\Tools;

use App\Copilot\CopilotContext;
use App\Copilot\ToolResult;

class GetOrder extends Tool
{
    public function name(): string
    {
        return 'get_order';
    }

    public function description(): string
    {
        return 'Gets one order of the ticket customer: items, prices, shipping address, shipment, refunds so far and how much is left to refund. Only orders of this ticket\'s customer can be read.';
    }

    public function inputSchema(): array
    {
        return self::object([
            'order_number' => ['type' => 'string', 'description' => 'Order number, e.g. KS-10421'],
        ]);
    }

    public function label(array $input): string
    {
        return 'Looked up order '.($input['order_number'] ?? '');
    }

    public function handle(array $input, CopilotContext $context): ToolResult
    {
        $order = $context->findOrder($input['order_number']);

        if ($order === null) {
            return ToolResult::denied("Order {$input['order_number']} does not belong to this ticket's customer.");
        }

        return ToolResult::ok("Order {$order->number} is {$order->status}", Presenter::orderDetail($order));
    }
}
