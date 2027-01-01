<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Offer;
use App\Models\Rating;
use App\Models\Report;
use App\Models\SupportMessage;
use App\Models\Task;
use App\Models\User;
use App\Support\HelpCircleFormatter;
use App\Support\OtpMailer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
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
            'support' => SupportMessage::where('status', SupportMessage::STATUS_OPEN)->count(),
        ];
    }

    private function computeStats(): array
    {
        $avgRating = Rating::avg('stars');

        return [
            'total_users' => User::where('is_admin', false)->count(),
            'blocked_users' => User::where('is_admin', false)->where('is_blocked', true)->count(),
            'total_tasks' => Task::count(),
            'open_tasks' => Task::where('status', Task::STATUS_OPEN)->count(),
            'assigned_tasks' => Task::where('status', Task::STATUS_ASSIGNED)->count(),
            'completed_tasks' => Task::whereIn('status', [Task::STATUS_COMPLETED, Task::STATUS_CLOSED])->count(),
            'cancelled_tasks' => Task::where('status', Task::STATUS_CANCELLED)->count(),
            'total_offers' => Offer::count(),
            'pending_offers' => Offer::where('status', Offer::STATUS_PENDING)->count(),
            'total_ratings' => Rating::count(),
            'avg_rating' => $avgRating ? round((float) $avgRating, 1) : 0.0,
            'pending_reports' => Report::where('status', Report::STATUS_PENDING)->count(),
            'total_reports' => Report::count(),
            'open_support' => SupportMessage::where('status', SupportMessage::STATUS_OPEN)->count(),
            'total_support' => SupportMessage::count(),
        ];
    }

    public function dashboard(): View
    {
        $recentTasks = Task::with(['customer', 'selectedHelper'])
            ->withCount('offers')
            ->latest()
            ->limit(25)
            ->get();

        $pendingReports = Report::with(['reporter', 'reportedUser', 'task'])
            ->where('status', Report::STATUS_PENDING)
            ->latest()
            ->limit(15)
            ->get();

        $topHelpers = User::where('is_admin', false)
            ->orderByDesc('completed_tasks_count')
            ->orderByDesc('rating_avg')
            ->limit(10)
            ->get();

        return view('admin.dashboard', [
            'navCounts' => $this->navCounts(),
            'stats' => $this->computeStats(),
            'recentTasks' => $recentTasks,
            'pendingReports' => $pendingReports,
            'topHelpers' => $topHelpers,
        ]);
    }

    public function dashboardStats(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'stats' => $this->computeStats(),
            'navCounts' => $this->navCounts(),
            'refreshed_at' => now()->format('H:i:s'),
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
            ->limit(500)
            ->get();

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

    public function sendUserOtp(Request $request, User $user): JsonResponse
    {
        $target = $user->is_admin ? $user : $request->user();

        try {
            OtpMailer::sendForUser($target, 'HelpCircle Admin Password Change OTP');
        } catch (\Throwable $e) {
            Log::error('Admin edit user OTP send error: '.$e->getMessage());

            return response()->json([
                'ok' => false,
                'message' => 'Could not send OTP email right now. Please try again shortly.',
            ], 502);
        }

        return response()->json([
            'ok' => true,
            'message' => "6-digit OTP sent to {$target->email}.",
        ]);
    }

    public function updateUser(Request $request, User $user): RedirectResponse|JsonResponse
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
            'otp' => ['nullable', 'digits:6'],
            'is_blocked' => ['nullable', 'boolean'],
        ], [
            'phone.digits' => 'Phone number must be exactly 10 digits (without +91).',
            'pincode.digits' => 'Pincode must be exactly 6 digits.',
            'otp.digits' => 'OTP must be a 6-digit code sent to the admin email.',
        ]);

        if ($user->id === $request->user()->id && $request->boolean('is_blocked')) {
            return $this->errorResponse($request, 'action', 'You cannot block your own active admin account.');
        }

        // Require email OTP verification whenever changing an admin account password
        if ($user->is_admin && ! empty($validated['password'])) {
            $otp = trim((string) ($validated['otp'] ?? ''));
            if ($otp === '') {
                return $this->errorResponse($request, 'otp', 'Please enter the 6-digit OTP sent to the admin email to change an admin password.');
            }

            $otpError = OtpMailer::verifyAndConsume($user, $otp);
            if ($otpError !== null) {
                return $this->errorResponse($request, 'otp', $otpError);
            }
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

        $msg = "User \"{$user->name}\" updated.";
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'message' => $msg,
                'redirect' => route('admin.users'),
            ]);
        }

        return redirect()->route('admin.users')->with('status', $msg);
    }

    public function toggleBlockUser(Request $request, User $user): RedirectResponse|JsonResponse
    {
        if ($user->id === $request->user()->id || $user->is_admin) {
            return $this->errorResponse($request, 'action', 'Admin accounts cannot be blocked.');
        }

        $user->is_blocked = ! $user->is_blocked;
        $user->save();

        if ($user->is_blocked) {
            $user->tokens()->delete();
        }

        $label = $user->is_blocked ? 'blocked' : 'unblocked';
        $msg = "User \"{$user->name}\" {$label}.";

        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'is_blocked' => $user->is_blocked,
                'message' => $msg,
                'navCounts' => $this->navCounts(),
            ]);
        }

        return back()->with('status', $msg);
    }

    public function destroyUser(Request $request, User $user): RedirectResponse|JsonResponse
    {
        if ($user->id === $request->user()->id) {
            return $this->errorResponse($request, 'action', 'You cannot delete your own active admin account.');
        }

        if ($user->is_admin) {
            return $this->errorResponse($request, 'action', 'Admin accounts cannot be deleted from this table.');
        }

        $name = $user->name;
        $user->delete();
        $msg = "User \"{$name}\" deleted.";

        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'message' => $msg,
                'navCounts' => $this->navCounts(),
            ]);
        }

        return back()->with('status', $msg);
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
            ->limit(500)
            ->get();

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

    public function updateTask(Request $request, Task $task): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'category' => ['required', 'string', Rule::in(Task::CATEGORIES)],
            'budget' => ['required', 'numeric', 'min:100', 'max:10000'],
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
        ], [
            'budget.min' => 'Amount must be at least ₹100.',
            'budget.max' => 'Amount cannot exceed ₹10,000.',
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
        $msg = "Task \"{$task->title}\" updated.";

        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'message' => $msg,
                'redirect' => route('admin.tasks'),
            ]);
        }

        return redirect()->route('admin.tasks')->with('status', $msg);
    }

    public function destroyTask(Request $request, Task $task): RedirectResponse|JsonResponse
    {
        $title = $task->title;
        $task->delete();
        $msg = "Task \"{$title}\" deleted.";

        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'message' => $msg,
                'navCounts' => $this->navCounts(),
            ]);
        }

        return back()->with('status', $msg);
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
            ->limit(500)
            ->get();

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
            ->limit(500)
            ->get();

        return view('admin.ratings', [
            'navCounts' => $this->navCounts(),
            'ratings' => $ratings,
            'search' => $search,
        ]);
    }

    public function destroyRating(Request $request, Rating $rating): RedirectResponse|JsonResponse
    {
        DB::transaction(function () use ($rating) {
            $ratee = $rating->ratee;
            $rating->delete();
            $ratee?->refreshRatingStats();
        });

        $msg = 'Rating removed and user rating average updated.';
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'message' => $msg,
                'navCounts' => $this->navCounts(),
            ]);
        }

        return back()->with('status', $msg);
    }

    public function reports(): View
    {
        $reports = Report::query()
            ->with(['reporter', 'reportedUser', 'task'])
            ->latest()
            ->limit(500)
            ->get();

        return view('admin.reports', [
            'navCounts' => $this->navCounts(),
            'reports' => $reports,
        ]);
    }

    public function reviewReport(Request $request, Report $report): RedirectResponse|JsonResponse
    {
        $report->update(['status' => Report::STATUS_REVIEWED]);
        $msg = "Report #{$report->id} marked as reviewed.";

        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'message' => $msg,
                'navCounts' => $this->navCounts(),
            ]);
        }

        return back()->with('status', $msg);
    }

    public function support(): View
    {
        $supportMessages = SupportMessage::query()
            ->with('user')
            ->latest()
            ->limit(500)
            ->get();

        return view('admin.support', [
            'navCounts' => $this->navCounts(),
            'supportMessages' => $supportMessages,
        ]);
    }

    public function resolveSupport(Request $request, SupportMessage $supportMessage): RedirectResponse|JsonResponse
    {
        $supportMessage->update(['status' => SupportMessage::STATUS_RESOLVED]);
        $msg = "Support query #{$supportMessage->id} marked as resolved.";

        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'message' => $msg,
                'navCounts' => $this->navCounts(),
            ]);
        }

        return back()->with('status', $msg);
    }

    public function destroySupport(Request $request, SupportMessage $supportMessage): RedirectResponse|JsonResponse
    {
        $id = $supportMessage->id;
        $supportMessage->delete();
        $msg = "Support query #{$id} deleted.";

        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'message' => $msg,
                'navCounts' => $this->navCounts(),
            ]);
        }

        return back()->with('status', $msg);
    }

    public function profile(Request $request): View
    {
        return view('admin.profile', [
            'navCounts' => $this->navCounts(),
            'admin' => $request->user(),
        ]);
    }

    public function sendProfileOtp(Request $request): JsonResponse
    {
        $admin = $request->user();

        try {
            OtpMailer::sendForUser($admin, 'HelpCircle Admin Profile Password OTP');
        } catch (\Throwable $e) {
            Log::error('Admin profile OTP send error: '.$e->getMessage());

            return response()->json([
                'ok' => false,
                'message' => 'Could not send OTP email right now. Please try again shortly.',
            ], 502);
        }

        return response()->json([
            'ok' => true,
            'message' => "6-digit OTP sent to {$admin->email}.",
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse|JsonResponse
    {
        $admin = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($admin->id)],
            'phone' => ['nullable', 'digits:10', Rule::unique('users', 'phone')->ignore($admin->id)],
            'password' => ['nullable', 'string', 'min:6', 'confirmed'],
            'otp' => ['nullable', 'digits:6'],
        ], [
            'phone.digits' => 'Phone number must be exactly 10 digits (without +91).',
            'otp.digits' => 'OTP must be a 6-digit code sent to your admin email.',
        ]);

        if (! empty($validated['password'])) {
            $otp = trim((string) ($validated['otp'] ?? ''));
            if ($otp === '') {
                return $this->errorResponse($request, 'otp', 'Please enter the 6-digit OTP sent to your admin email before changing your password.');
            }

            $otpError = OtpMailer::verifyAndConsume($admin, $otp);
            if ($otpError !== null) {
                return $this->errorResponse($request, 'otp', $otpError);
            }
        }

        $admin->name = $validated['name'];
        $admin->email = $validated['email'];
        $admin->phone = $validated['phone'] ?? $admin->phone;
        if (! empty($validated['password'])) {
            $admin->password = $validated['password'];
        }
        $admin->save();

        $msg = 'Admin profile updated.';
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => true,
                'message' => $msg,
                'admin_name' => $admin->name,
            ]);
        }

        return back()->with('status', $msg);
    }

    private function errorResponse(Request $request, string $field, string $message): RedirectResponse|JsonResponse
    {
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'ok' => false,
                'message' => $message,
                'errors' => [$field => [$message]],
            ], 422);
        }

        return back()->withInput()->withErrors([$field => $message]);
    }
}
