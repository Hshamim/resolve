<?php

namespace App\Http\Controllers\Api;

use App\Enums\RefundStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\CopilotMessageResource;
use App\Http\Resources\CustomerResource;
use App\Http\Resources\OrderResource;
use App\Http\Resources\RefundResource;
use App\Http\Resources\TicketListResource;
use App\Http\Resources\TicketMessageResource;
use App\Models\CopilotConversation;
use App\Models\Customer;
use App\Models\Ticket;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in(['open', 'pending', 'solved'])],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $search = trim($filters['q'] ?? '');

        $base = Ticket::query()->when($search !== '', function (Builder $query) use ($search) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $query->where(fn (Builder $inner) => $inner
                ->where('subject', 'like', $like)
                ->orWhereHas('customer', fn (Builder $customer) => $customer->where('name', 'like', $like)->orWhere('email', 'like', $like))
                ->orWhereHas('order', fn (Builder $order) => $order->where('number', 'like', $like)));
        });

        $counts = (clone $base)->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        $tickets = (clone $base)
            ->where('status', $filters['status'] ?? 'open')
            ->with(['customer', 'order', 'latestPublicMessage'])
            ->withCount(['refunds as pending_refunds_count' => fn (Builder $query) => $query->where('status', RefundStatus::PendingApproval)])
            ->orderByRaw("case priority when 'urgent' then 0 when 'high' then 1 when 'normal' then 2 else 3 end")
            ->orderByDesc('last_message_at')
            ->limit(100)
            ->get();

        return response()->json([
            'data' => TicketListResource::collection($tickets),
            'meta' => ['counts' => [
                'open' => (int) ($counts['open'] ?? 0),
                'pending' => (int) ($counts['pending'] ?? 0),
                'solved' => (int) ($counts['solved'] ?? 0),
            ]],
        ]);
    }

    public function show(Request $request, Ticket $ticket): JsonResponse
    {
        $ticket->load(['customer', 'order', 'assignee', 'latestPublicMessage', 'messages.user', 'messages.ticket.customer']);

        $customer = Customer::query()
            ->withCount('orders')
            ->withSum('orders as lifetime_value_cents', 'total_cents')
            ->findOrFail($ticket->customer_id);

        $orders = $customer->orders()->with(['items.product', 'shipment'])->latest('placed_at')->limit(10)->get();

        $refunds = $ticket->refunds()->with(['order.customer', 'requester', 'decider'])->latest()->get();

        $conversation = CopilotConversation::query()
            ->where('ticket_id', $ticket->id)
            ->where('user_id', $request->user()->id)
            ->whereNull('archived_at')
            ->with('messages')
            ->first();

        return response()->json([
            'ticket' => (new TicketListResource($ticket))->toArray($request) + [
                'created_at' => $ticket->created_at->toIso8601String(),
                'assigned_to' => $ticket->assignee ? ['id' => $ticket->assignee->id, 'name' => $ticket->assignee->name] : null,
            ],
            'messages' => TicketMessageResource::collection($ticket->messages),
            'customer' => new CustomerResource($customer),
            'orders' => OrderResource::collection($orders),
            'refunds' => RefundResource::collection($refunds),
            'copilot' => ['messages' => CopilotMessageResource::collection($conversation?->messages ?? collect())],
        ]);
    }

    public function update(Request $request, Ticket $ticket): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(['open', 'pending', 'solved'])]]);

        $ticket->update($data);
        $ticket->load(['customer', 'order', 'latestPublicMessage']);

        return response()->json(['ticket' => new TicketListResource($ticket)]);
    }
}
