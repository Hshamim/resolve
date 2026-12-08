<?php

namespace App\Mcp\Servers;

use App\Mcp\Tools\ListPendingRefunds;
use App\Mcp\Tools\SearchTickets;
use App\Mcp\Tools\SupportOverview;
use Laravel\Mcp\Server;
use Laravel\Mcp\Server\Attributes\Instructions;
use Laravel\Mcp\Server\Attributes\Name;
use Laravel\Mcp\Server\Attributes\Version;

#[Name('Resolve Support Desk')]
#[Version('1.0.0')]
#[Instructions('Read-only view of the support desk for managers: queue overview, ticket search and refunds waiting for approval. Approving refunds and replying to customers happen in the Resolve web app, by a person.')]
class ResolveServer extends Server
{
    protected array $tools = [
        SupportOverview::class,
        SearchTickets::class,
        ListPendingRefunds::class,
    ];
}
