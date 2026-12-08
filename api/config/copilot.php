<?php

return [
    // Anthropic credentials. Leave empty to let the SDK find them itself
    // (ANTHROPIC_API_KEY / ANTHROPIC_AUTH_TOKEN env vars, or a profile from `ant auth login`).
    'api_key' => env('ANTHROPIC_API_KEY'),

    'model' => env('COPILOT_MODEL', 'claude-opus-5-5'),

    // Claude Opus 5.5 defaults to "medium" effort; set it explicitly so a model change can't move it silently.
    'effort' => env('COPILOT_EFFORT', 'medium'),

    'max_tokens' => (int) env('COPILOT_MAX_TOKENS', 16000),

    // Hard stop for one Copilot answer: model calls in a single tool-use loop.
    'max_model_calls' => (int) env('COPILOT_MAX_MODEL_CALLS', 8),

    // Per-user daily spend cap, checked before every answer.
    'daily_budget_usd' => (float) env('COPILOT_DAILY_BUDGET_USD', 2.00),

    // Server-side refusal fallback (beta): if the model declines, the API retries on a fallback model it picks.
    'fallbacks' => env('COPILOT_FALLBACKS', 'default'),

    'request_timeout_seconds' => (int) env('COPILOT_REQUEST_TIMEOUT', 90),

    // USD per million tokens, used for the usage page and the budget. Check current prices before relying on them.
    'pricing' => [
        'claude-opus-5-5' => ['input' => 4.00, 'output' => 20.00, 'cache_read' => 0.20, 'cache_write' => 5.00],
        'claude-sonnet-5-5' => ['input' => 2.00, 'output' => 10.00, 'cache_read' => 0.10, 'cache_write' => 2.50],
        'claude-haiku-5-5' => ['input' => 0.10, 'output' => 0.50, 'cache_read' => 0.01, 'cache_write' => 0.125],
    ],

    'refund_limits' => [
        // An agent's refund up to this amount is processed at once; above it a manager must approve.
        'agent_cents' => (int) env('REFUND_LIMIT_AGENT_CENTS', 5000),
        'manager_cents' => (int) env('REFUND_LIMIT_MANAGER_CENTS', 50000),
    ],

    'store' => [
        'name' => env('STORE_NAME', 'Kestrel Outdoor Co.'),
        'currency' => 'USD',
    ],
];
