<?php

namespace App\Copilot;

use App\Copilot\Tools\AddInternalNote;
use App\Copilot\Tools\DraftReply;
use App\Copilot\Tools\GetOrder;
use App\Copilot\Tools\GetTicketThread;
use App\Copilot\Tools\ListCustomerOrders;
use App\Copilot\Tools\RequestRefund;
use App\Copilot\Tools\SearchHelpCenter;
use App\Copilot\Tools\Tool;
use App\Copilot\Tools\TrackShipment;
use App\Copilot\Tools\UpdateShippingAddress;
use Illuminate\Contracts\Container\Container;

final class ToolRegistry
{
    /** Fixed order: the tool list is part of the cached prompt prefix, so it must not change between calls. */
    private const TOOLS = [
        ListCustomerOrders::class,
        GetOrder::class,
        TrackShipment::class,
        SearchHelpCenter::class,
        GetTicketThread::class,
        DraftReply::class,
        AddInternalNote::class,
        UpdateShippingAddress::class,
        RequestRefund::class,
    ];

    /** @var array<string, Tool> */
    private array $tools = [];

    public function __construct(Container $container)
    {
        foreach (self::TOOLS as $class) {
            $tool = $container->make($class);
            $this->tools[$tool->name()] = $tool;
        }
    }

    public function find(string $name): ?Tool
    {
        return $this->tools[$name] ?? null;
    }

    /** @return list<array<string, mixed>> */
    public function definitions(): array
    {
        return array_values(array_map(fn (Tool $tool) => $tool->definition(), $this->tools));
    }
}
