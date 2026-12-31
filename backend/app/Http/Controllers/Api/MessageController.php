<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Message;
use App\Models\Task;
use App\Support\HelpCircleFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MessageController extends Controller
{
    public function index(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();

        if (! $task->isParticipant($user) || ! $task->allowsContactSharing()) {
            return response()->json(['message' => 'Chat is available only between the customer and selected helper.'], 403);
        }

        $query = $task->messages()->with('sender');

        if ($afterId = $request->query('after_id')) {
            $query->where('id', '>', (int) $afterId);
        }

        $messages = $query->get();

        $task->messages()
            ->where('sender_id', '!=', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json([
            'messages' => $messages->map(fn (Message $message) => HelpCircleFormatter::message($message))->values()->all(),
        ]);
    }

    public function store(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();

        if (! $task->isParticipant($user) || ! $task->allowsContactSharing()) {
            return response()->json(['message' => 'Chat is available only between the customer and selected helper.'], 403);
        }

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $message = Message::create([
            'task_id' => $task->id,
            'sender_id' => $user->id,
            'body' => trim($validated['body']),
        ]);

        return response()->json([
            'message' => HelpCircleFormatter::message($message),
        ], 201);
    }
}
