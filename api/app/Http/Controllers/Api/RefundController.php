<?php

namespace App\Http\Controllers\Api;

use App\Enums\RefundStatus;
use App\Exceptions\RefundNotAllowed;
use App\Http\Controllers\Controller;
use App\Http\Resources\RefundResource;
use App\Models\Refund;
use App\Services\RefundService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class RefundController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['nullable', Rule::enum(RefundStatus::class)],
        ]);

        $refunds = Refund::query()
            ->with(['order.customer', 'requester', 'decider'])
            ->where('status', $data['status'] ?? RefundStatus::PendingApproval->value)
            ->when(! $request->user()->isManager(), fn ($query) => $query->where('requested_by', $request->user()->id))
            ->latest()
            ->limit(200)
            ->get();

        return response()->json(['data' => RefundResource::collection($refunds)]);
    }

    public function approve(Request $request, Refund $refund, RefundService $service): RefundResource|JsonResponse
    {
        return $this->decide($request, $refund, fn (?string $note) => $service->approve($refund, $request->user(), $note));
    }

    public function reject(Request $request, Refund $refund, RefundService $service): RefundResource|JsonResponse
    {
        return $this->decide($request, $refund, fn (?string $note) => $service->reject($refund, $request->user(), $note));
    }

    private function decide(Request $request, Refund $refund, \Closure $action): RefundResource|JsonResponse
    {
        Gate::authorize('decide-refunds');

        $data = $request->validate(['note' => ['nullable', 'string', 'max:500']]);

        try {
            $refund = $action($data['note'] ?? null);
        } catch (RefundNotAllowed $e) {
            return response()->json(['message' => $e->getMessage(), 'code' => 'refund_not_allowed'], 422);
        }

        return new RefundResource($refund->load(['order.customer', 'requester', 'decider']));
    }
}
