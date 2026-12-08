<?php

namespace App\Providers;

use Anthropic\Client;
use App\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(Client::class, function () {
            $apiKey = config('copilot.api_key');

            // No key configured: let the SDK resolve credentials itself (env vars or an `ant auth login` profile).
            return $apiKey
                ? new Client(apiKey: $apiKey, requestOptions: $this->requestOptions())
                : new Client(requestOptions: $this->requestOptions());
        });
    }

    public function boot(): void
    {
        JsonResource::withoutWrapping();

        Gate::define('decide-refunds', fn (User $user) => $user->isManager());
        Gate::define('view-team-activity', fn (User $user) => $user->isManager());

        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(10)->by(mb_strtolower((string) $request->input('email')).'|'.$request->ip()),
        ]);

        RateLimiter::for('copilot', fn (Request $request) => Limit::perMinute(12)->by((string) $request->user()?->id));
    }

    private function requestOptions(): array
    {
        return ['timeout' => (float) config('copilot.request_timeout_seconds'), 'maxRetries' => 2];
    }
}
