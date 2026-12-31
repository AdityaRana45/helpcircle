<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Rating;
use App\Models\Task;
use App\Models\User;
use App\Support\HelpCircleFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RatingController extends Controller
{
    public function store(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();

        if (! $task->isParticipant($user)) {
            return response()->json(['message' => 'Only task participants can submit a rating.'], 403);
        }

        if (! in_array($task->status, [Task::STATUS_COMPLETED, Task::STATUS_CLOSED], true)) {
            return response()->json(['message' => 'You can rate after the task is marked completed.'], 422);
        }

        $validated = $request->validate([
            'stars' => ['required', 'integer', 'between:1,5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        $rateeId = $task->customer_id === $user->id
            ? $task->selected_helper_id
            : $task->customer_id;

        if (! $rateeId) {
            return response()->json(['message' => 'No counterpart found to rate for this task.'], 422);
        }

        $alreadyRated = Rating::where('task_id', $task->id)
            ->where('rater_id', $user->id)
            ->exists();

        if ($alreadyRated) {
            return response()->json(['message' => 'You have already rated this task.'], 422);
        }

        $rating = DB::transaction(function () use ($task, $user, $rateeId, $validated) {
            $rating = Rating::create([
                'task_id' => $task->id,
                'rater_id' => $user->id,
                'ratee_id' => $rateeId,
                'stars' => $validated['stars'],
                'comment' => $validated['comment'] ?? null,
            ]);

            $ratee = User::findOrFail($rateeId);
            $ratee->refreshRatingStats();

            if ($task->customer_id === $user->id && $task->status === Task::STATUS_COMPLETED) {
                $task->update([
                    'status' => Task::STATUS_CLOSED,
                    'closed_at' => now(),
                ]);
            }

            return $rating;
        });

        return response()->json([
            'rating' => HelpCircleFormatter::rating($rating),
            'task' => HelpCircleFormatter::task($task->fresh(), $user, true),
        ], 201);
    }
}
