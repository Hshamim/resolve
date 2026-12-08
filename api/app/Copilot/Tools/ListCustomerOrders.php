<?php

namespace App\Copilot\Tools;

use App\Copilot\CopilotContext;
use App\Copilot\ToolResult;

class ListCustomerOrders extends Tool
{
    public function name(): string
    {
        return 'list_customer_orders';
    }

    public function description(): string
    {
        return "Lists the ticket customer's most recent orders (newest first, max 10) with status, total and shipment status. Use it to find the order a customer is talking about.";
    }

    public function inputSchema(): array
    {
        return self::object([]);
    }

    public function label(array $input): string
    {
        return "Listed the customer's orders";
    }

    public function handle(array $input, CopilotContext $context): ToolResult
    {
        $orders = $context->customer()->orders()->with('shipment')->latest('placed_at')->limit(10)->get();

        return ToolResult::ok(
            $orders->isEmpty() ? 'The customer has no orders' : "Found {$orders->count()} orders",
            ['orders' => $orders->map(Presenter::orderSummary(...))->all()],
        );
    }
}
