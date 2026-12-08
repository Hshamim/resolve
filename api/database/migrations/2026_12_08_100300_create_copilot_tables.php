<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One Copilot chat per user per ticket. `history` is the exact Messages API transcript
        // (wire format, thinking blocks included) that is sent back on the next turn.
        Schema::create('copilot_conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->json('history');
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
            $table->index(['ticket_id', 'user_id', 'archived_at']);
        });

        // What the UI shows: the user's question, the assistant's answer, its action cards and draft.
        Schema::create('copilot_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained('copilot_conversations')->cascadeOnDelete();
            $table->string('role', 20);
            $table->text('text');
            $table->json('actions')->nullable();
            $table->json('draft')->nullable();
            $table->timestamps();
        });

        // One row per Messages API call: tokens and cost, for budgets and the usage page.
        Schema::create('copilot_turns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained('copilot_conversations')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('model');
            $table->string('stop_reason', 30)->nullable();
            $table->unsignedInteger('input_tokens')->default(0);
            $table->unsignedInteger('output_tokens')->default(0);
            $table->unsignedInteger('cache_read_tokens')->default(0);
            $table->unsignedInteger('cache_write_tokens')->default(0);
            $table->unsignedBigInteger('cost_micro_usd')->default(0);
            $table->unsignedInteger('duration_ms')->default(0);
            $table->timestamps();
            $table->index(['user_id', 'created_at']);
        });

        // Audit log: every tool the model asked to run, what it sent, and what happened.
        Schema::create('ai_actions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->nullable()->constrained('copilot_conversations')->nullOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('ticket_id')->nullable()->constrained()->nullOnDelete();
            $table->string('tool', 60);
            $table->string('label');
            $table->string('outcome', 20);
            $table->string('summary', 500);
            $table->json('input');
            $table->timestamps();
            $table->index(['outcome', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_actions');
        Schema::dropIfExists('copilot_turns');
        Schema::dropIfExists('copilot_messages');
        Schema::dropIfExists('copilot_conversations');
    }
};
