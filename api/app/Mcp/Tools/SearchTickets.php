<?php

namespace App\Mcp\Tools;

use App\Models\Ticket;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Database\Eloquent\Builder;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tool;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;

#[IsReadOnly]
#[Description('Searches tickets by subject, customer name or email, or order number. Returns up to 20 tickets with status, priority, tags and last activity. Message bodies are not included.')]
class SearchTickets extends Tool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate([
            'query' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:open,pending,solved'],
        ]);

        $search = trim($data['query'] ?? '');

        $tickets = Ticket::query()
            ->with(['customer', 'order'])
            ->when($data['status'] ?? null, fn (Builder $query, string $status) => $query->where('status', $status))
            ->when($search !== '', function (Builder $query) use ($search) {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
                $query->where(fn (Builder $inner) => $inner
                    ->where('subject', 'like', $like)
                    ->orWhereHas('customer', fn (Builder $customer) => $customer->where('name', 'like', $like)->orWhere('email', 'like', $like))
                    ->orWhereHas('order', fn (Builder $order) => $order->where('number', 'like', $like)));
            })
            ->latest('last_message_at')
            ->limit(20)
            ->get();

        return Response::json($tickets->map(fn (Ticket $ticket) => [
            'id' => $ticket->id,
            'subject' => $ticket->subject,
            'status' => $ticket->status,
            'priority' => $ticket->priority,
            'tags' => $ticket->tags,
            'customer' => $ticket->customer->name,
            'order_number' => $ticket->order?->number,
            'last_activity' => $ticket->last_message_at?->toIso8601String(),
        ])->all());
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'query' => $schema->string()->description('Words from the subject, a customer name or email, or an order number.'),
            'status' => $schema->string()->enum(['open', 'pending', 'solved'])->description('Only tickets with this status.'),
        ];
    }
}
