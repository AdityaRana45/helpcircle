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
    public function inbox(Request $request): JsonResponse
    {
        $user = $request->user();

        $tasks = Task::query()
            ->with(['customer', 'selectedHelper', 'offers.helper', 'ratings'])
            ->whereNotNull('selected_helper_id')
            ->whereIn('status', [
                Task::STATUS_ASSIGNED,
                Task::STATUS_COMPLETED,
            ])
            ->where(function ($q) use ($user) {
                $q->where('customer_id', $user->id)
                    ->orWhere('selected_helper_id', $user->id);
            })
            ->withCount([
                'messages as unread_count' => fn ($q) => $q
                    ->where('sender_id', '!=', $user->id)
                    ->whereNull('read_at'),
            ])
            ->latest('updated_at')
            ->get();

        $taskIds = $tasks->pluck('id');
        $latestByTask = collect();
        if ($taskIds->isNotEmpty()) {
            $latestByTask = Message::query()
                ->with('sender')
                ->whereIn('task_id', $taskIds)
                ->latest('id')
                ->get()
                ->unique('task_id')
                ->keyBy('task_id');
        }

        $conversations = $tasks->map(function (Task $task) use ($user, $latestByTask) {
            $latest = $latestByTask->get($task->id);
            return [
                'task' => HelpCircleFormatter::task($task, $user),
                'unread_count' => (int) ($task->unread_count ?? 0),
                'latest_message' => $latest ? HelpCircleFormatter::message($latest) : null,
                'sort_ts' => $latest?->id ?? 0,
            ];
        })->sortByDesc('sort_ts')->values()->map(function (array $item) {
            unset($item['sort_ts']);
            return $item;
        })->all();

        $totalUnread = array_sum(array_column($conversations, 'unread_count'));

        return response()->json([
            'conversations' => $conversations,
            'total_unread' => (int) $totalUnread,
        ]);
    }

    public function index(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();

        if (! $task->isParticipant($user) || ! $task->allowsChatHistory()) {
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
            $msg = $task->status === Task::STATUS_CLOSED
                ? 'This task is reviewed and closed. Chat is now closed.'
                : 'Chat is available only between the customer and selected helper.';
            return response()->json(['message' => $msg], 403);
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
