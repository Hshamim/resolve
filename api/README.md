# Resolve API

The Laravel 13 back end of [Resolve](../README.md): REST API (Sanctum tokens), the Claude Copilot
(`app/Copilot`), refund rules (`app/Services/RefundService.php`) and a read-only MCP server (`app/Mcp`).

## Run

```bash
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve            # http://127.0.0.1:8000
```

Copilot credentials: `ant auth login`, or set `ANTHROPIC_API_KEY` in `.env`.

## Test

```bash
php artisan test             # no network: the Claude SDK runs against a scripted fake transport
php artisan copilot:eval     # real model, a few scenarios, rolled back afterwards (costs a few cents)
```

The API contract shared with the web app is in [`../docs/api-contract.md`](../docs/api-contract.md).
