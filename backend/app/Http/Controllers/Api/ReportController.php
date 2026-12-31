<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Report;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function store(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:100'],
            'details' => ['nullable', 'string', 'max:1000'],
        ]);

        $reportedUserId = $task->customer_id === $user->id
            ? $task->selected_helper_id
            : $task->customer_id;

        Report::create([
            'reporter_id' => $user->id,
            'task_id' => $task->id,
            'reported_user_id' => $reportedUserId,
            'reason' => $validated['reason'],
            'details' => $validated['details'] ?? null,
            'status' => Report::STATUS_PENDING,
        ]);

        return response()->json([
            'message' => 'Thank you. Your report has been sent to HelpCircle Admin for review.',
        ], 201);
    }
}
