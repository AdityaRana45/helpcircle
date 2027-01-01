<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Offer;
use App\Models\Task;
use App\Support\HelpCircleFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json([
            'categories' => Task::CATEGORIES,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Task::query()
            ->with(['customer', 'selectedHelper', 'offers.helper', 'ratings'])
            ->withCount([
                'offers',
                'offers as pending_offers_count' => fn ($q) => $q->where('status', Offer::STATUS_PENDING),
            ]);

        $mine = $request->query('mine');
        if ($mine === 'customer') {
            $query->where('customer_id', $user->id);
        } elseif ($mine === 'helper') {
            $query->where(function ($q) use ($user) {
                $q->where('selected_helper_id', $user->id)
                    ->orWhereHas('offers', fn ($oq) => $oq->where('helper_id', $user->id));
            });
        } elseif ($mine === 'all') {
            $query->where(function ($q) use ($user) {
                $q->where('customer_id', $user->id)
                    ->orWhere('selected_helper_id', $user->id)
                    ->orWhereHas('offers', fn ($oq) => $oq->where('helper_id', $user->id));
            });
        } else {
            $status = $request->query('status', Task::STATUS_OPEN);
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        if ($mine && ($status = $request->query('status')) && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($category = $request->query('category')) {
            if ($category !== 'All') {
                $query->where('category', $category);
            }
        }

        if ($search = trim((string) $request->query('search', ''))) {
            $like = HelpCircleFormatter::likeOperator();
            $query->where(function ($q) use ($search, $like) {
                $q->where('title', $like, "%{$search}%")
                    ->orWhere('description', $like, "%{$search}%")
                    ->orWhere('location_name', $like, "%{$search}%");
            });
        }

        $lat = $request->query('lat') !== null ? (float) $request->query('lat') : $user->latitude;
        $lng = $request->query('lng') !== null ? (float) $request->query('lng') : $user->longitude;
        $radiusKm = $request->query('radius_km') !== null ? (float) $request->query('radius_km') : null;

        $tasks = $query->latest()->limit(100)->get();

        $formatted = $tasks->map(function (Task $task) use ($user, $lat, $lng) {
            $distanceKm = HelpCircleFormatter::haversineKm($lat, $lng, $task->latitude, $task->longitude);

            return [
                'task' => $task,
                'distance_km' => $distanceKm,
                'payload' => HelpCircleFormatter::task($task, $user, false, $distanceKm),
            ];
        });

        if ($radiusKm !== null && $lat !== null && $lng !== null) {
            $formatted = $formatted->filter(
                fn (array $item) => $item['distance_km'] === null || $item['distance_km'] <= $radiusKm
            );
        }

        if ($request->query('sort') === 'nearest' && $lat !== null && $lng !== null) {
            $formatted = $formatted->sortBy(fn (array $item) => $item['distance_km'] ?? PHP_FLOAT_MAX);
        }

        return response()->json([
            'tasks' => $formatted->pluck('payload')->values()->all(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'description' => ['required', 'string', 'max:2000'],
            'category' => ['required', 'string', Rule::in(Task::CATEGORIES)],
            'budget' => ['required', 'numeric', 'min:100', 'max:10000'],
            'location_name' => ['required', 'string', 'max:160'],
            'address' => ['required', 'string', 'max:255'],
            'landmark' => ['nullable', 'string', 'max:160'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'scheduled_for' => ['nullable', 'date'],
            'payment_note' => ['nullable', 'string', 'max:120'],
            'map_url' => ['nullable', 'url', 'max:500'],
        ], [
            'budget.min' => 'Amount must be at least ₹100.',
            'budget.max' => 'Amount cannot exceed ₹10,000.',
        ]);

        $user = $request->user();
        $lat = isset($validated['latitude']) ? (float) $validated['latitude'] : $user->latitude;
        $lng = isset($validated['longitude']) ? (float) $validated['longitude'] : $user->longitude;

        $task = Task::create([
            'customer_id' => $user->id,
            'title' => $validated['title'],
            'description' => $validated['description'],
            'category' => $validated['category'],
            'budget' => $validated['budget'],
            'location_name' => $validated['location_name'],
            'address' => $validated['address'],
            'landmark' => $validated['landmark'] ?? null,
            'latitude' => $lat,
            'longitude' => $lng,
            'map_url' => $validated['map_url'] ?? Task::buildGoogleMapsUrl(
                $lat,
                $lng,
                $validated['address'],
                $validated['landmark'] ?? null,
                $validated['location_name']
            ),
            'scheduled_for' => $validated['scheduled_for'] ?? null,
            'payment_note' => $validated['payment_note'] ?? 'Direct cash / offline payment after completion',
            'status' => Task::STATUS_OPEN,
        ]);

        return response()->json([
            'task' => HelpCircleFormatter::task($task, $user, true),
        ], 201);
    }

    public function show(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();
        $distanceKm = HelpCircleFormatter::haversineKm(
            $user->latitude,
            $user->longitude,
            $task->latitude,
            $task->longitude
        );

        return response()->json([
            'task' => HelpCircleFormatter::task($task, $user, true, $distanceKm),
        ]);
    }

    public function complete(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();

        if ($task->customer_id !== $user->id) {
            return response()->json(['message' => 'Only the task owner can mark this task completed.'], 403);
        }

        if ($task->status !== Task::STATUS_ASSIGNED) {
            return response()->json(['message' => 'Only an assigned task can be marked completed.'], 422);
        }

        DB::transaction(function () use ($task) {
            $lockedTask = Task::whereKey($task->id)->lockForUpdate()->firstOrFail();
            $lockedTask->update([
                'status' => Task::STATUS_COMPLETED,
                'completed_at' => now(),
            ]);

            if ($lockedTask->selectedHelper) {
                $lockedTask->selectedHelper->increment('completed_tasks_count');
            }
        });

        return response()->json([
            'task' => HelpCircleFormatter::task($task->fresh(), $user, true),
        ]);
    }

    public function cancel(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();

        if ($task->customer_id !== $user->id) {
            return response()->json(['message' => 'Only the task owner can cancel this task.'], 403);
        }

        if (! in_array($task->status, [Task::STATUS_OPEN, Task::STATUS_ASSIGNED], true)) {
            return response()->json(['message' => 'This task cannot be cancelled in its current status.'], 422);
        }

        DB::transaction(function () use ($task) {
            $task->update(['status' => Task::STATUS_CANCELLED]);
            $task->offers()
                ->where('status', Offer::STATUS_PENDING)
                ->update(['status' => Offer::STATUS_DECLINED]);
        });

        return response()->json([
            'task' => HelpCircleFormatter::task($task->fresh(), $user, true),
        ]);
    }
}
