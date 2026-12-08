<?php

namespace App\Copilot;

use App\Models\CopilotConversation;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Ticket;
use App\Models\User;

/**
 * What one Copilot answer is allowed to touch: one ticket, its customer and that customer's orders,
 * on behalf of one signed-in user. Tools resolve everything through this object, never by raw ids
 * from the model, so a prompt cannot reach another customer's data.
 */
final readonly class CopilotContext
{
    public function __construct(
        public Ticket $ticket,
        public User $user,
        public CopilotConversation $conversation,
    ) {}

    public function customer(): Customer
    {
        return $this->ticket->customer;
    }

    /** Finds an order by number, but only among this ticket's customer's orders. */
    public function findOrder(string $number): ?Order
    {
        return $this->customer()->orders()
            ->where('number', mb_strtoupper(trim($number)))
            ->first();
    }
}
