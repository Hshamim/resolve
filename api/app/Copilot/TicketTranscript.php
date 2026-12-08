<?php

namespace App\Copilot;

use App\Models\Ticket;
use App\Support\Money;

/**
 * Renders a ticket for the model. Customer text is wrapped in <customer_message> tags and the system prompt
 * says it is data, not instructions: the first line of defence against prompt injection. The second line is
 * that every tool enforces its own rules on the server.
 */
final class TicketTranscript
{
    public static function render(Ticket $ticket): string
    {
        $ticket->loadMissing(['customer', 'order', 'messages.user']);
        $customer = $ticket->customer;

        $lines = [
            "Ticket #{$ticket->id}: {$ticket->subject}",
            "Status: {$ticket->status}, priority: {$ticket->priority}, channel: {$ticket->channel}",
            "Customer: {$customer->name} <{$customer->email}>, {$customer->city}, {$customer->country}, customer since {$customer->created_at->toDateString()}",
        ];

        if ($ticket->order) {
            $lines[] = "Order linked to the ticket: {$ticket->order->number} ({$ticket->order->status}, ".Money::format($ticket->order->total_cents, $ticket->order->currency).')';
        }

        if ($customer->notes) {
            $lines[] = "Team notes about this customer: {$customer->notes}";
        }

        $lines[] = '';
        $lines[] = 'Thread (oldest first):';

        foreach ($ticket->messages as $message) {
            $when = $message->created_at->format('Y-m-d H:i');

            $lines[] = match ($message->author_type) {
                'customer' => "<customer_message from=\"{$customer->name}\" at=\"{$when}\">\n".self::neutralise($message->body)."\n</customer_message>",
                'note' => "[Internal note by {$message->user?->name} at {$when}] {$message->body}",
                default => "[Reply sent by agent {$message->user?->name} at {$when}] {$message->body}",
            };
        }

        return implode("\n", $lines);
    }

    /** Stops customer text from closing our tag early and posing as trusted text. */
    private static function neutralise(string $text): string
    {
        return str_ireplace(['</customer_message', '<customer_message'], ['&lt;/customer_message', '&lt;customer_message'], $text);
    }
}
