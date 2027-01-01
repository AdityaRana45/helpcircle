<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Offer;
use App\Models\Task;
use App\Support\HelpCircleFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OfferController extends Controller
{
    public function myOffers(Request $request): JsonResponse
    {
        $user = $request->user();

        $offers = Offer::query()
            ->where('helper_id', $user->id)
            ->with(['task.customer', 'task.selectedHelper', 'helper'])
            ->latest()
            ->get()
            ->map(function (Offer $offer) use ($user) {
                $payload = HelpCircleFormatter::offer($offer);
                $payload['task'] = $offer->task
                    ? HelpCircleFormatter::task($offer->task, $user)
                    : null;

                return $payload;
            })
            ->values()
            ->all();

        return response()->json([
            'offers' => $offers,
        ]);
    }

    public function store(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();

        if ($task->customer_id === $user->id) {
            return response()->json(['message' => 'You cannot send an offer on your own task.'], 422);
        }

        if ($task->status !== Task::STATUS_OPEN) {
            return response()->json(['message' => 'This task is no longer accepting offers.'], 422);
        }

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:100', 'max:10000'],
            'message' => ['required', 'string', 'max:1000'],
        ], [
            'amount.min' => 'Amount must be at least ₹100.',
            'amount.max' => 'Amount cannot exceed ₹10,000.',
        ]);

        $existing = Offer::where('task_id', $task->id)
            ->where('helper_id', $user->id)
            ->first();

        if ($existing) {
            if ($existing->status === Offer::STATUS_WITHDRAWN) {
                $existing->update([
                    'amount' => $validated['amount'],
                    'message' => $validated['message'],
                    'status' => Offer::STATUS_PENDING,
                ]);

                return response()->json([
                    'offer' => HelpCircleFormatter::offer($existing->fresh('helper')),
                ], 201);
            }

            return response()->json(['message' => 'You have already sent an offer for this task.'], 422);
        }

        $offer = Offer::create([
            'task_id' => $task->id,
            'helper_id' => $user->id,
            'amount' => $validated['amount'],
            'message' => $validated['message'],
            'status' => Offer::STATUS_PENDING,
        ]);

        return response()->json([
            'offer' => HelpCircleFormatter::offer($offer),
        ], 201);
    }

    public function accept(Request $request, Offer $offer): JsonResponse
    {
        $user = $request->user();

        $result = DB::transaction(function () use ($offer, $user) {
            $task = Task::whereKey($offer->task_id)->lockForUpdate()->firstOrFail();
            $lockedOffer = Offer::whereKey($offer->id)->lockForUpdate()->firstOrFail();

            if ($task->customer_id !== $user->id) {
                return ['error' => 'Only the task owner can accept an offer.', 'status' => 403];
            }

            if ($task->status !== Task::STATUS_OPEN) {
                return ['error' => 'A helper has already been selected or the task is not open.', 'status' => 422];
            }

            if ($lockedOffer->status !== Offer::STATUS_PENDING) {
                return ['error' => 'Only a pending offer can be accepted.', 'status' => 422];
            }

            $lockedOffer->update(['status' => Offer::STATUS_ACCEPTED]);

            Offer::where('task_id', $task->id)
                ->where('id', '!=', $lockedOffer->id)
                ->where('status', Offer::STATUS_PENDING)
                ->update(['status' => Offer::STATUS_DECLINED]);

            $task->update([
                'status' => Task::STATUS_ASSIGNED,
                'selected_helper_id' => $lockedOffer->helper_id,
                'accepted_offer_id' => $lockedOffer->id,
                'agreed_amount' => $lockedOffer->amount,
            ]);

            return ['task' => $task->fresh()];
        });

        if (isset($result['error'])) {
            return response()->json(['message' => $result['error']], $result['status']);
        }

        return response()->json([
            'task' => HelpCircleFormatter::task($result['task'], $user, true),
        ]);
    }

    public function decline(Request $request, Offer $offer): JsonResponse
    {
        $user = $request->user();
        $task = $offer->task;

        if ($task->customer_id !== $user->id) {
            return response()->json(['message' => 'Only the task owner can decline an offer.'], 403);
        }

        if ($offer->status !== Offer::STATUS_PENDING) {
            return response()->json(['message' => 'Only a pending offer can be declined.'], 422);
        }

        $offer->update(['status' => Offer::STATUS_DECLINED]);

        return response()->json([
            'offer' => HelpCircleFormatter::offer($offer->fresh('helper')),
        ]);
    }

    public function withdraw(Request $request, Offer $offer): JsonResponse
    {
        $user = $request->user();

        if ($offer->helper_id !== $user->id) {
            return response()->json(['message' => 'You can only withdraw your own offer.'], 403);
        }

        if ($offer->status !== Offer::STATUS_PENDING) {
            return response()->json(['message' => 'Only a pending offer can be withdrawn.'], 422);
        }

        $offer->update(['status' => Offer::STATUS_WITHDRAWN]);

        return response()->json([
            'offer' => HelpCircleFormatter::offer($offer->fresh('helper')),
        ]);
    }
}
