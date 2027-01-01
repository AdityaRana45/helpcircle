<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Offer;
use App\Models\Rating;
use App\Models\Report;
use App\Models\Task;
use App\Models\User;
use App\Support\HelpCircleFormatter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class AdminPanelController extends Controller
{
    private function navCounts(): array
    {
        return [
            'users' => User::where('is_admin', false)->count(),
            'tasks_open' => Task::where('status', Task::STATUS_OPEN)->count(),
            'tasks_total' => Task::count(),
            'offers' => Offer::where('status', Offer::STATUS_PENDING)->count(),
            'ratings' => Rating::count(),
            'reports' => Report::where('status', Report::STATUS_PENDING)->count(),
        ];
    }

    public function dashboard(): View
    {
        $stats = [
            'total_users' => User::where('is_admin', false)->count(),
            'total_tasks' => Task::count(),
            'open_tasks' => Task::where('status', Task::STATUS_OPEN)->count(),
            'assigned_tasks' => Task::where('status', Task::STATUS_ASSIGNED)->count(),
            'completed_tasks' => Task::whereIn('status', [Task::STATUS_COMPLETED, Task::STATUS_CLOSED])->count(),
            'total_offers' => Offer::count(),
            'total_ratings' => Rating::count(),
        ];

        $recentTasks = Task::with(['customer', 'selectedHelper'])
            ->withCount('offers')
            ->latest()
            ->limit(8)
            ->get();

        $topHelpers = User::where('is_admin', false)
            ->orderByDesc('completed_tasks_count')
            ->orderByDesc('rating_avg')
            ->limit(5)
            ->get();

        return view('admin.dashboard', [
            'navCounts' => $this->navCounts(),
            'stats' => $stats,
            'recentTasks' => $recentTasks,
            'topHelpers' => $topHelpers,
        ]);
    }

    public function users(Request $request): View
    {
        $search = trim((string) $request->query('search', ''));
        $status = $request->query('status', 'all');

        $users = User::query()
            ->withCount(['postedTasks', 'assignedTasks', 'offers'])
            ->when($status === 'blocked', fn ($q) => $q->where('is_blocked', true))
            ->when($status === 'active', fn ($q) => $q->where('is_blocked', false))
            ->when($search !== '', function ($query) use ($search) {
                $like = HelpCircleFormatter::likeOperator();
                $query->where(function ($q) use ($search, $like) {
                    $q->where('name', $like, "%{$search}%")
                        ->orWhere('email', $like, "%{$search}%")
                        ->orWhere('phone', $like, "%{$search}%")
                        ->orWhere('neighborhood', $like, "%{$search}%");
                });
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return view('admin.users', [
            'navCounts' => $this->navCounts(),
            'users' => $users,
            'search' => $search,
            'status' => $status,
        ]);
    }

    public function editUser(User $user): View
    {
        return view('admin.user_edit', [
            'navCounts' => $this->navCounts(),
            'editedUser' => $user,
        ]);
    }

    public function updateUser(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'digits:10', Rule::unique('users', 'phone')->ignore($user->id)],
            'neighborhood' => ['nullable', 'string', 'max:120'],
            'city' => ['nullable', 'string', 'max:100'],
            'pincode' => ['nullable', 'digits:6'],
            'bio' => ['nullable', 'string', 'max:500'],
            'password' => ['nullable', 'string', 'min:6'],
            'is_blocked' => ['nullable', 'boolean'],
        ], [
            'phone.digits' => 'Phone number must be exactly 10 digits (without +91).',
            'pincode.digits' => 'Pincode must be exactly 6 digits.',
        ]);

        if ($user->id === $request->user()->id && $request->boolean('is_blocked')) {
            return back()->withErrors(['action' => 'You cannot block your own active admin account.']);
        }

        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->phone = $validated['phone'] ?? null;
        $user->neighborhood = $validated['neighborhood'] ?? null;
        $user->city = $validated['city'] ?? null;
        $user->pincode = $validated['pincode'] ?? null;
        $user->bio = $validated['bio'] ?? null;
        if (! $user->is_admin) {
            $user->is_blocked = $request->boolean('is_blocked');
        }
        if (! empty($validated['password'])) {
            $user->password = $validated['password'];
        }
        $user->save();

        if ($user->is_blocked) {
            $user->tokens()->delete();
        }

        return redirect()->route('admin.users')->with('status', "User \"{$user->name}\" updated.");
    }

    public function toggleBlockUser(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id || $user->is_admin) {
            return back()->withErrors(['action' => 'Admin accounts cannot be blocked.']);
        }

        $user->is_blocked = ! $user->is_blocked;
        $user->save();

        if ($user->is_blocked) {
            $user->tokens()->delete();
        }

        $label = $user->is_blocked ? 'blocked' : 'unblocked';

        return back()->with('status', "User \"{$user->name}\" {$label}.");
    }

    public function destroyUser(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id) {
            return back()->withErrors(['action' => 'You cannot delete your own active admin account.']);
        }

        if ($user->is_admin) {
            return back()->withErrors(['action' => 'Admin accounts cannot be deleted from this table.']);
        }

        $user->delete();

        return back()->with('status', "User \"{$user->name}\" deleted.");
    }

    public function tasks(Request $request): View
    {
        $search = trim((string) $request->query('search', ''));
        $status = $request->query('status', 'all');
        $category = $request->query('category', 'all');

        $tasks = Task::query()
            ->with(['customer', 'selectedHelper'])
            ->withCount('offers')
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->when($category !== 'all', fn ($q) => $q->where('category', $category))
            ->when($search !== '', function ($query) use ($search) {
                $like = HelpCircleFormatter::likeOperator();
                $query->where(function ($q) use ($search, $like) {
                    $q->where('title', $like, "%{$search}%")
                        ->orWhere('location_name', $like, "%{$search}%")
                        ->orWhere('address', $like, "%{$search}%")
                        ->orWhereHas('customer', fn ($cq) => $cq->where('name', $like, "%{$search}%"));
                });
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return view('admin.tasks', [
            'navCounts' => $this->navCounts(),
            'tasks' => $tasks,
            'search' => $search,
            'status' => $status,
            'category' => $category,
            'categories' => Task::CATEGORIES,
        ]);
    }

    public function editTask(Task $task): View
    {
        return view('admin.task_edit', [
            'navCounts' => $this->navCounts(),
            'task' => $task,
            'categories' => Task::CATEGORIES,
            'statuses' => [
                Task::STATUS_OPEN,
                Task::STATUS_ASSIGNED,
                Task::STATUS_COMPLETED,
                Task::STATUS_CLOSED,
                Task::STATUS_CANCELLED,
            ],
        ]);
    }

    public function updateTask(Request $request, Task $task): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'category' => ['required', 'string', Rule::in(Task::CATEGORIES)],
            'budget' => ['required', 'numeric', 'min:1'],
            'location_name' => ['required', 'string', 'max:160'],
            'address' => ['nullable', 'string', 'max:255'],
            'landmark' => ['nullable', 'string', 'max:160'],
            'description' => ['required', 'string', 'max:2000'],
            'map_url' => ['nullable', 'url', 'max:500'],
            'status' => ['required', 'string', Rule::in([
                Task::STATUS_OPEN,
                Task::STATUS_ASSIGNED,
                Task::STATUS_COMPLETED,
                Task::STATUS_CLOSED,
                Task::STATUS_CANCELLED,
            ])],
        ]);

        $validated['map_url'] = ! empty($validated['map_url'])
            ? $validated['map_url']
            : Task::buildGoogleMapsUrl(
                $task->latitude,
                $task->longitude,
                $validated['address'] ?? null,
                $validated['landmark'] ?? null,
                $validated['location_name']
            );

        $task->update($validated);

        return redirect()->route('admin.tasks')->with('status', "Task \"{$task->title}\" updated.");
    }

    public function destroyTask(Task $task): RedirectResponse
    {
        $title = $task->title;
        $task->delete();

        return back()->with('status', "Task \"{$title}\" deleted.");
    }

    public function offers(Request $request): View
    {
        $search = trim((string) $request->query('search', ''));
        $status = $request->query('status', 'all');

        $offers = Offer::query()
            ->with(['task.customer', 'helper'])
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->when($search !== '', function ($query) use ($search) {
                $like = HelpCircleFormatter::likeOperator();
                $query->where(function ($q) use ($search, $like) {
                    $q->where('message', $like, "%{$search}%")
                        ->orWhereHas('helper', fn ($hq) => $hq->where('name', $like, "%{$search}%"))
                        ->orWhereHas('task', fn ($tq) => $tq->where('title', $like, "%{$search}%"));
                });
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return view('admin.offers', [
            'navCounts' => $this->navCounts(),
            'offers' => $offers,
            'search' => $search,
            'status' => $status,
        ]);
    }

    public function ratings(Request $request): View
    {
        $search = trim((string) $request->query('search', ''));

        $ratings = Rating::query()
            ->with(['task', 'rater', 'ratee'])
            ->when($search !== '', function ($query) use ($search) {
                $like = HelpCircleFormatter::likeOperator();
                $query->where(function ($q) use ($search, $like) {
                    $q->where('comment', $like, "%{$search}%")
                        ->orWhereHas('rater', fn ($rq) => $rq->where('name', $like, "%{$search}%"))
                        ->orWhereHas('ratee', fn ($rq) => $rq->where('name', $like, "%{$search}%"));
                });
            })
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return view('admin.ratings', [
            'navCounts' => $this->navCounts(),
            'ratings' => $ratings,
            'search' => $search,
        ]);
    }

    public function destroyRating(Rating $rating): RedirectResponse
    {
        DB::transaction(function () use ($rating) {
            $ratee = $rating->ratee;
            $rating->delete();
            $ratee?->refreshRatingStats();
        });

        return back()->with('status', 'Rating removed and user rating average updated.');
    }

    public function reports(): View
    {
        $reports = Report::query()
            ->with(['reporter', 'reportedUser', 'task'])
            ->latest()
            ->paginate(15);

        return view('admin.reports', [
            'navCounts' => $this->navCounts(),
            'reports' => $reports,
        ]);
    }

    public function reviewReport(Report $report): RedirectResponse
    {
        $report->update(['status' => Report::STATUS_REVIEWED]);

        return back()->with('status', "Report #{$report->id} marked as reviewed.");
    }

    public function profile(Request $request): View
    {
        return view('admin.profile', [
            'navCounts' => $this->navCounts(),
            'admin' => $request->user(),
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $admin = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($admin->id)],
            'phone' => ['nullable', 'string', 'max:30', Rule::unique('users', 'phone')->ignore($admin->id)],
            'password' => ['nullable', 'string', 'min:6', 'confirmed'],
        ]);

        $admin->name = $validated['name'];
        $admin->email = $validated['email'];
        $admin->phone = $validated['phone'] ?? $admin->phone;
        if (! empty($validated['password'])) {
            $admin->password = $validated['password'];
        }
        $admin->save();

        return back()->with('status', 'Admin profile updated.');
    }
}
