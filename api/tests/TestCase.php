<?php

namespace Tests;

use Anthropic\Client;
use App\Models\Customer;
use App\Models\Ticket;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Tests\Support\FakeClaude;

abstract class TestCase extends BaseTestCase
{
    use RefreshDatabase;

    protected string $seeder = DatabaseSeeder::class;

    protected bool $seed = true;

    protected function fakeClaude(): FakeClaude
    {
        $fake = new FakeClaude;

        $this->app->instance(Client::class, new Client(
            apiKey: 'test-key',
            requestOptions: ['transporter' => $fake, 'maxRetries' => 0],
        ));

        return $fake;
    }

    protected function agent(): User
    {
        return User::query()->where('email', 'maya@kestrel.test')->firstOrFail();
    }

    protected function manager(): User
    {
        return User::query()->where('email', 'tom@kestrel.test')->firstOrFail();
    }

    protected function ticketOf(string $customerName): Ticket
    {
        return Ticket::query()->where('customer_id', Customer::query()->where('name', $customerName)->value('id'))->firstOrFail();
    }
}
