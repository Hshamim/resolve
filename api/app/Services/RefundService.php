<?php

namespace App\Services;

use App\Enums\RefundStatus;
use App\Exceptions\RefundNotAllowed;
use App\Models\Order;
use App\Models\Refund;
use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\User;
use App\Support\Money;
use Illuminate\Support\Facades\DB;

/**
 * The only place refund rules live. The Copilot tool, the REST API and the MCP server all go through here,
 * so a prompt can never talk its way around a rule.
 */
class RefundService
{
    public function request(Order $order, int $amountCents, string $reason, User $requester, string $via, ?Ticket $ticket = null): Refund
    {
        return DB::transaction(function () use ($order, $amountCents, $reason, $requester, $via, $ticket) {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($amountCents <= 0) {
                throw new RefundNotAllowed('The refund amount must be more than zero.');
            }

            if (trim($reason) === '') {
                throw new RefundNotAllowed('A refund needs a reason.');
            }

            if ($amountCents > $order->refundableCents()) {
                throw new RefundNotAllowed(sprintf(
                    'Order %s has only %s left to refund (total %s, already refunded %s).',
                    $order->number,
                    Money::format($order->refundableCents(), $order->currency),
                    Money::format($order->total_cents, $order->currency),
                    Money::format($order->refunded_cents, $order->currency),
                ));
            }

            if ($order->refunds()->where('status', RefundStatus::PendingApproval)->exists()) {
                throw new RefundNotAllowed("Order {$order->number} already has a refund waiting for approval.");
            }

            $refund = Refund::create([
                'order_id' => $order->id,
                'ticket_id' => $ticket?->id,
                'amount_cents' => $amountCents,
                'already_refunded_cents' => $order->refunded_cents,
                'reason' => mb_substr($reason, 0, 500),
                'status' => RefundStatus::PendingApproval,
                'requested_by' => $requester->id,
                'requested_via' => $via,
            ]);

            if ($amountCents <= $requester->role->refundLimitCents()) {
                $this->process($refund, $order, $requester, null);
            }

            return $refund->refresh();
        });
    }

    public function approve(Refund $refund, User $manager, ?string $note = null): Refund
    {
        $this->ensureCanDecide($refund, $manager);

        return DB::transaction(function () use ($refund, $manager, $note) {
            $order = Order::query()->lockForUpdate()->findOrFail($refund->order_id);
            $refund = Refund::query()->lockForUpdate()->findOrFail($refund->id);

            if ($refund->status !== RefundStatus::PendingApproval) {
                throw new RefundNotAllowed('This refund has already been decided.');
            }

            if ($refund->amount_cents > $order->refundableCents()) {
                throw new RefundNotAllowed("Order {$order->number} no longer has enough left to refund this amount.");
            }

            $this->process($refund, $order, $manager, $note);

            return $refund->refresh();
        });
    }

    public function reject(Refund $refund, User $manager, ?string $note = null): Refund
    {
        $this->ensureCanDecide($refund, $manager);

        return DB::transaction(function () use ($refund, $manager, $note) {
            $refund = Refund::query()->lockForUpdate()->findOrFail($refund->id);

            if ($refund->status !== RefundStatus::PendingApproval) {
                throw new RefundNotAllowed('This refund has already been decided.');
            }

            $refund->update([
                'status' => RefundStatus::Rejected,
                'decided_by' => $manager->id,
                'decision_note' => $note,
                'decided_at' => now(),
            ]);

            $this->noteOnTicket($refund, sprintf(
                'Refund of %s on %s was rejected by %s.%s',
                Money::format($refund->amount_cents, $refund->order->currency),
                $refund->order->number,
                $manager->name,
                $note ? " Note: {$note}" : '',
            ), $manager);

            return $refund->refresh();
        });
    }

    private function process(Refund $refund, Order $order, User $decider, ?string $note): void
    {
        // In a real store this is where the payment provider's refund API is called (with an idempotency key = refund id).
        $order->refunded_cents += $refund->amount_cents;
        $order->status = $order->refundableCents() === 0 ? 'refunded' : 'partially_refunded';
        $order->save();

        $refund->update([
            'status' => RefundStatus::Processed,
            'decided_by' => $decider->id,
            'decision_note' => $note,
            'decided_at' => now(),
        ]);

        $this->noteOnTicket($refund, sprintf(
            'Refund of %s on %s processed (approved by %s).',
            Money::format($refund->amount_cents, $order->currency),
            $order->number,
            $decider->name,
        ), $decider);
    }

    private function ensureCanDecide(Refund $refund, User $user): void
    {
        if (! $user->isManager()) {
            throw new RefundNotAllowed('Only a manager can approve or reject refunds.');
        }
    }

    private function noteOnTicket(Refund $refund, string $text, User $author): void
    {
        if ($refund->ticket_id === null) {
            return;
        }

        TicketMessage::create([
            'ticket_id' => $refund->ticket_id,
            'author_type' => 'note',
            'user_id' => $author->id,
            'body' => $text,
        ]);
    }
}
