<?php

namespace App\Http\Controllers\Api;

use App\Copilot\CopilotAgent;
use App\Enums\ActionOutcome;
use App\Http\Controllers\Controller;
use App\Http\Resources\AiActionResource;
use App\Models\AiAction;
use App\Models\CopilotTurn;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class AiActivityController extends Controller
{
    public function actions(Request $request): JsonResponse
    {
        $data = $request->validate([
            'outcome' => ['nullable', Rule::enum(ActionOutcome::class)],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $page = AiAction::query()
            ->with(['user', 'ticket'])
            ->when(! Gate::allows('view-team-activity'), fn (Builder $query) => $query->where('user_id', $request->user()->id))
            ->when($data['outcome'] ?? null, fn (Builder $query, string $outcome) => $query->where('outcome', $outcome))
            ->latest('id')
            ->paginate(25);

        return response()->json([
            'data' => AiActionResource::collection($page->items()),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function usage(Request $request): JsonResponse
    {
        $team = Gate::allows('view-team-activity');
        $user = $request->user();

        // Everything on this screen covers the last 7 days (today included).
        $start = now()->subDays(6)->startOfDay();
        $turns = fn () => CopilotTurn::query()->where('created_at', '>=', $start)
            ->when(! $team, fn (Builder $query) => $query->where('user_id', $user->id));
        $actions = fn () => AiAction::query()->where('created_at', '>=', $start)
            ->when(! $team, fn (Builder $query) => $query->where('user_id', $user->id));

        $daily = $turns()->get(['created_at', 'cost_micro_usd'])
            ->groupBy(fn (CopilotTurn $turn) => $turn->created_at->toDateString());

        $lastSevenDays = collect(range(6, 0))->map(function (int $daysAgo) use ($daily) {
            $date = now()->subDays($daysAgo)->toDateString();
            $rows = $daily->get($date, collect());

            return ['date' => $date, 'cost_usd' => round($rows->sum('cost_micro_usd') / 1_000_000, 4), 'turns' => $rows->count()];
        })->values();

        $outcomes = $actions()->selectRaw('outcome, count(*) as total')->groupBy('outcome')->pluck('total', 'outcome');

        $byUser = $turns()->selectRaw('user_id, sum(cost_micro_usd) as cost, count(*) as turns')->groupBy('user_id')->get()
            ->map(fn ($row) => [
                'user' => ['id' => (int) $row->user_id, 'name' => User::find($row->user_id)?->name ?? 'Deleted user'],
                'cost_usd' => round($row->cost / 1_000_000, 4),
                'turns' => (int) $row->turns,
            ])->sortByDesc('cost_usd')->values();

        $todayTurns = $turns()->where('created_at', '>=', now()->startOfDay());

        return response()->json([
            'today' => [
                'cost_usd' => round((clone $todayTurns)->sum('cost_micro_usd') / 1_000_000, 4),
                'turns' => (clone $todayTurns)->count(),
                'limit_usd_per_user' => (float) config('copilot.daily_budget_usd'),
                'my_spend_usd' => round(CopilotAgent::spentTodayMicroUsd($user) / 1_000_000, 4),
            ],
            'last_7_days' => $lastSevenDays,
            'outcomes' => collect(ActionOutcome::cases())->mapWithKeys(fn (ActionOutcome $outcome) => [$outcome->value => (int) ($outcomes[$outcome->value] ?? 0)]),
            'top_tools' => $actions()->selectRaw('tool, count(*) as count')->groupBy('tool')->orderByDesc('count')->limit(8)->get()
                ->map(fn ($row) => ['tool' => $row->tool, 'count' => (int) $row->count]),
            'by_user' => $byUser,
        ]);
    }
}
