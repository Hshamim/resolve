<?php

use App\Mcp\Servers\ResolveServer;
use Laravel\Mcp\Facades\Mcp;

// Managers can connect Claude or ChatGPT here with their Sanctum token. Read-only tools only.
Mcp::web('/mcp/resolve', ResolveServer::class)
    ->middleware(['auth:sanctum', 'can:view-team-activity']);
