<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TicketMessageResource;
use App\Models\Ticket;
use App\Models\TicketMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TicketMessageController extends Controller
{
    public function reply(Request $request, Ticket $ticket): JsonResponse
    {
        $data = $request->validate([
            'body' => ['required', 'string', 'max:10000'],
            'via_copilot' => ['sometimes', 'boolean'],
        ]);

        // A real desk would hand this to the mail/chat provider here.
        $message = TicketMessage::create([
            'ticket_id' => $ticket->id,
            'author_type' => 'agent',
            'user_id' => $request->user()->id,
            'body' => $data['body'],
            'via_copilot' => $data['via_copilot'] ?? false,
        ]);

        $ticket->update(['status' => 'pending', 'last_message_at' => now()]);

        return (new TicketMessageResource($message->load('ticket.customer', 'user')))->response()->setStatusCode(201);
    }

    public function note(Request $request, Ticket $ticket): JsonResponse
    {
        $data = $request->validate(['body' => ['required', 'string', 'max:10000']]);

        $message = TicketMessage::create([
            'ticket_id' => $ticket->id,
            'author_type' => 'note',
            'user_id' => $request->user()->id,
            'body' => $data['body'],
        ]);

        return (new TicketMessageResource($message->load('ticket.customer', 'user')))->response()->setStatusCode(201);
    }
}
