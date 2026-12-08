<?php

namespace Tests\Feature;

use App\Enums\RefundStatus;
use App\Mcp\Servers\ResolveServer;
use App\Mcp\Tools\ListPendingRefunds;
use App\Mcp\Tools\SupportOverview;
use App\Models\AiAction;
use App\Models\CopilotConversation;
use App\Models\CopilotTurn;
use App\Models\Order;
use App\Models\Refund;
use App\Services\RefundService;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class HelpDeskApiTest extends TestCase
{
    #[Test]
    public function login_returns_a_token_and_the_user(): void
    {
        $this->postJson('/api/auth/login', ['email' => 'maya@kestrel.test', 'password' => 'password'])
            ->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role', 'avatar_initials']])
            ->assertJsonPath('user.role', 'agent')
            ->assertJsonPath('user.avatar_initials', 'MC');

        $this->postJson('/api/auth/login', ['email' => 'maya@kestrel.test', 'password' => 'wrong'])->assertUnprocessable();
    }

    #[Test]
    public function everything_except_login_needs_a_token(): void
    {
        $this->getJson('/api/tickets')->assertUnauthorized();
        $this->postJson('/api/tickets/1/copilot', ['message' => 'hi'])->assertUnauthorized();
    }

    #[Test]
    public function the_inbox_lists_tickets_by_status_with_counts(): void
    {
        Sanctum::actingAs($this->agent());

        $response = $this->getJson('/api/tickets')->assertOk();

        $this->assertSame(9, $response->json('meta.counts.open'));
        $this->assertSame(2, $response->json('meta.counts.pending'));
        $this->assertSame(2, $response->json('meta.counts.solved'));
        $this->assertCount(9, $response->json('data'));
        // Urgent first.
        $this->assertSame('urgent', $response->json('data.0.priority'));

        $this->getJson('/api/tickets?status=solved')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/tickets?q=Hannah')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.customer.name', 'Hannah Becker');
    }

    #[Test]
    public function a_ticket_shows_thread_customer_orders_and_refunds(): void
    {
        Sanctum::actingAs($this->agent());
        $ticket = $this->ticketOf('Hannah Becker');

        $this->getJson("/api/tickets/{$ticket->id}")
            ->assertOk()
            ->assertJsonStructure([
                'ticket' => ['id', 'subject', 'status', 'priority', 'channel', 'customer', 'order_number', 'tags', 'created_at', 'assigned_to'],
                'messages' => [['id', 'author_type', 'author_name', 'body', 'created_at', 'via_copilot']],
                'customer' => ['id', 'name', 'email', 'customer_since', 'orders_count', 'lifetime_value_cents', 'currency', 'notes'],
                'orders' => [['id', 'number', 'status', 'total_cents', 'refunded_cents', 'currency', 'placed_at', 'items', 'shipping_address', 'shipment']],
                'refunds',
                'copilot' => ['messages'],
            ])
            ->assertJsonPath('messages.2.author_type', 'note')
            ->assertJsonPath('customer.orders_count', 4);
    }

    #[Test]
    public function replying_moves_the_ticket_to_pending(): void
    {
        Sanctum::actingAs($this->agent());
        $ticket = $this->ticketOf('Daniel Kim');

        $this->postJson("/api/tickets/{$ticket->id}/replies", ['body' => 'Hi Daniel, on it.', 'via_copilot' => true])
            ->assertCreated()
            ->assertJsonPath('author_type', 'agent')
            ->assertJsonPath('author_name', 'Maya Chen')
            ->assertJsonPath('via_copilot', true);

        $this->assertSame('pending', $ticket->fresh()->status);
    }

    #[Test]
    public function refund_rules_hold_outside_the_copilot_too(): void
    {
        $service = app(RefundService::class);
        $order = Order::query()->where('number', $this->ticketOf('Hannah Becker')->order->number)->firstOrFail();

        $pending = $service->request($order, 12900, 'Return received', $this->agent(), 'manual');
        $this->assertSame(RefundStatus::PendingApproval, $pending->status);

        // Only one pending refund per order.
        $this->expectExceptionMessage('already has a refund waiting');
        $service->request($order, 1000, 'Again', $this->agent(), 'manual');
    }

    #[Test]
    public function agents_only_see_their_own_requests_and_activity(): void
    {
        $order = $this->ticketOf('Hannah Becker')->order;
        app(RefundService::class)->request($order, 12900, 'Return received', $this->manager(), 'manual');
        $refund = Refund::query()->sole();
        $refund->update(['status' => RefundStatus::PendingApproval]);
        AiAction::query()->create(['user_id' => $this->manager()->id, 'tool' => 'get_order', 'label' => 'x', 'outcome' => 'ok', 'summary' => 'x', 'input' => []]);

        Sanctum::actingAs($this->agent());
        $this->getJson('/api/refunds')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/ai-actions')->assertOk()->assertJsonCount(0, 'data');

        Sanctum::actingAs($this->manager());
        $this->getJson('/api/refunds')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/ai-actions')->assertOk()->assertJsonCount(1, 'data');
    }

    #[Test]
    public function usage_covers_the_last_seven_days_only(): void
    {
        $agent = $this->agent();
        $conversation = CopilotConversation::current($this->ticketOf('Daniel Kim'), $agent);
        $record = function (string $tool) use ($agent, $conversation): void {
            CopilotTurn::create(['conversation_id' => $conversation->id, 'user_id' => $agent->id, 'model' => 'claude-opus-5-5', 'cost_micro_usd' => 250_000]);
            AiAction::create(['conversation_id' => $conversation->id, 'user_id' => $agent->id, 'ticket_id' => $conversation->ticket_id,
                'tool' => $tool, 'label' => $tool, 'outcome' => 'ok', 'summary' => 'Done', 'input' => []]);
        };

        $this->travel(-10)->days();
        $record('get_order');      // too old: must not be counted anywhere
        $this->travelBack();
        $record('track_shipment');

        Sanctum::actingAs($this->manager());
        $this->getJson('/api/copilot/usage')
            ->assertOk()
            ->assertJsonCount(7, 'last_7_days')
            ->assertJsonStructure([
                'today' => ['cost_usd', 'turns', 'limit_usd_per_user', 'my_spend_usd'],
                'outcomes' => ['ok', 'denied', 'needs_approval', 'error'],
                'top_tools', 'by_user',
            ])
            ->assertJsonPath('today.cost_usd', 0.25)
            ->assertJsonPath('today.my_spend_usd', 0)
            ->assertJsonPath('outcomes.ok', 1)
            ->assertJsonPath('top_tools', [['tool' => 'track_shipment', 'count' => 1]])
            ->assertJsonPath('by_user.0.turns', 1);

        Sanctum::actingAs($agent);
        $this->getJson('/api/copilot/usage')->assertJsonPath('today.my_spend_usd', 0.25);
    }

    #[Test]
    public function the_mcp_server_gives_managers_a_read_only_overview(): void
    {
        app(RefundService::class)->request($this->ticketOf('Hannah Becker')->order, 12900, 'Return received', $this->agent(), 'copilot');

        ResolveServer::actingAs($this->manager())
            ->tool(ListPendingRefunds::class)
            ->assertOk()
            ->assertSee(['$129.00', 'Hannah Becker', 'copilot']);

        ResolveServer::actingAs($this->manager())
            ->tool(SupportOverview::class)
            ->assertOk()
            ->assertSee('refunds_waiting_for_approval');
    }

    #[Test]
    public function agents_cannot_use_the_mcp_endpoint(): void
    {
        Sanctum::actingAs($this->agent());

        $this->postJson('/mcp/resolve', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/list'])->assertForbidden();
    }
}
