@extends('admin.layout')

@section('title', 'Dashboard — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header" style="margin-bottom:0;">
            <div>
                <span class="chip-badge">Admin Control Panel</span>
                <h1 class="hero-title">Welcome back, {{ auth()->user()->name }}</h1>
                <p class="hero-sub">Fast live overview of HelpCircle users, tasks, requests, ratings, and safety reports.</p>
            </div>
            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <span class="muted" id="dashRefreshedAt">Updated now</span>
                <button type="button" class="btn btn-primary" id="btnRefreshDash">Refresh Stats</button>
            </div>
        </div>
    </div>

    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-label">Registered Users</div>
            <div class="stat-value" data-stat="total_users">{{ $stats['total_users'] }}</div>
            <div class="stat-sub"><span data-stat="blocked_users">{{ $stats['blocked_users'] }}</span> blocked</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Total Tasks</div>
            <div class="stat-value stat-accent" data-stat="total_tasks">{{ $stats['total_tasks'] }}</div>
            <div class="stat-sub"><span data-stat="open_tasks">{{ $stats['open_tasks'] }}</span> open • <span data-stat="assigned_tasks">{{ $stats['assigned_tasks'] }}</span> active</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Completed & Closed</div>
            <div class="stat-value stat-accent" data-stat="completed_tasks">{{ $stats['completed_tasks'] }}</div>
            <div class="stat-sub"><span data-stat="cancelled_tasks">{{ $stats['cancelled_tasks'] }}</span> cancelled</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Help Requests</div>
            <div class="stat-value" data-stat="total_offers">{{ $stats['total_offers'] }}</div>
            <div class="stat-sub"><span data-stat="pending_offers">{{ $stats['pending_offers'] }}</span> pending review</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Reviews & Avg Rating</div>
            <div class="stat-value"><span data-stat="avg_rating">★ {{ number_format($stats['avg_rating'], 1) }}</span></div>
            <div class="stat-sub"><span data-stat="total_ratings">{{ $stats['total_ratings'] }}</span> total ratings</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Pending Reports</div>
            <div class="stat-value {{ $stats['pending_reports'] > 0 ? 'stat-danger' : '' }}" data-stat="pending_reports">{{ $stats['pending_reports'] }}</div>
            <div class="stat-sub"><span data-stat="total_reports">{{ $stats['total_reports'] }}</span> total reports</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Support Queries</div>
            <div class="stat-value {{ $stats['open_support'] > 0 ? 'stat-accent' : '' }}" data-stat="open_support">{{ $stats['open_support'] }}</div>
            <div class="stat-sub"><span data-stat="total_support">{{ $stats['total_support'] }}</span> total • <a href="{{ route('admin.support') }}" style="color:#0B7A5F;">View ↗</a></div>
        </div>
    </div>

    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Pending Safety Reports ({{ $pendingReports->count() }})</h2>
            <a href="{{ route('admin.reports') }}" class="btn btn-soft">All Reports</a>
        </div>
        <div class="table-wrap">
            <table class="hc-datatable" data-page-length="5">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Reporter</th>
                        <th>Reported User</th>
                        <th>Task</th>
                        <th>Reason</th>
                        <th>Status</th>
                        <th class="no-sort">Quick Action</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($pendingReports as $report)
                        <tr>
                            <td>#{{ $report->id }}</td>
                            <td>{{ $report->reporter?->name ?? '—' }}</td>
                            <td>{{ $report->reportedUser?->name ?? '—' }}</td>
                            <td>{{ $report->task?->title ?? 'Deleted task' }}</td>
                            <td>
                                <strong>{{ $report->reason }}</strong><br>
                                <span class="muted">{{ $report->details ?: 'No notes' }}</span>
                            </td>
                            <td data-report-status><span class="status-pill s-pending">{{ $report->status }}</span></td>
                            <td>
                                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                    <button type="button" class="btn btn-primary" data-ajax-review-report data-url="{{ route('admin.reports.review', $report) }}">Mark Reviewed</button>
                                    @if ($report->reportedUser && ! $report->reportedUser->is_admin)
                                        <button type="button" class="btn btn-danger" data-ajax-toggle-block data-keep-danger="1" data-url="{{ route('admin.users.toggle-block', $report->reportedUser) }}">
                                            {{ $report->reportedUser->is_blocked ? 'Unblock User' : 'Block User' }}
                                        </button>
                                    @endif
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr data-empty-row="1"><td colspan="7" class="muted">All clear — no pending reports.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Recent Tasks ({{ $recentTasks->count() }})</h2>
            <a href="{{ route('admin.tasks') }}" class="btn btn-soft">View All Tasks</a>
        </div>
        <div class="table-wrap">
            <table class="hc-datatable" data-page-length="10">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Task</th>
                        <th>Category</th>
                        <th>Posted By</th>
                        <th>Selected Helper</th>
                        <th>Amount</th>
                        <th>Requests</th>
                        <th>Status</th>
                        <th class="no-sort">Action</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($recentTasks as $task)
                        <tr>
                            <td>#{{ $task->id }}</td>
                            <td>
                                <strong>{{ $task->title }}</strong><br>
                                <span class="muted">{{ $task->location_name }}</span>
                            </td>
                            <td>{{ $task->category }}</td>
                            <td>{{ $task->customer?->name ?? '—' }}</td>
                            <td>{{ $task->selectedHelper?->name ?? '—' }}</td>
                            <td>₹{{ number_format($task->agreed_amount ?? $task->budget, 0) }}</td>
                            <td>{{ $task->offers_count }}</td>
                            <td><span class="status-pill s-{{ $task->status }}">{{ $task->status }}</span></td>
                            <td>
                                <a href="{{ route('admin.tasks.edit', $task) }}" class="btn btn-soft">Edit</a>
                            </td>
                        </tr>
                    @empty
                        <tr data-empty-row="1"><td colspan="9" class="muted">No tasks posted yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Top Neighbourhood Helpers</h2>
            <a href="{{ route('admin.users') }}" class="btn btn-soft">All Users</a>
        </div>
        <div class="table-wrap">
            <table class="hc-datatable" data-page-length="10">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Neighborhood</th>
                        <th>Completed Tasks</th>
                        <th>Rating</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($topHelpers as $helper)
                        <tr>
                            <td>#{{ $helper->id }}</td>
                            <td><strong>{{ $helper->name }}</strong><br><span class="muted">{{ $helper->email }}</span></td>
                            <td>{{ $helper->phone ?? '—' }}</td>
                            <td>{{ $helper->neighborhood ?? '—' }}</td>
                            <td>{{ $helper->completed_tasks_count }}</td>
                            <td>★ {{ number_format($helper->rating_avg, 1) }} ({{ $helper->rating_count }})</td>
                        </tr>
                    @empty
                        <tr data-empty-row="1"><td colspan="6" class="muted">No users yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection

@push('scripts')
<script>
(function ($) {
    if (!$) return;
    $('#btnRefreshDash').on('click', function () {
        const $btn = $(this);
        $btn.prop('disabled', true).text('Refreshing...');
        $.get('{{ route('admin.dashboard.stats') }}')
            .done(function (res) {
                if (res.stats) {
                    Object.keys(res.stats).forEach(function (k) {
                        if (k === 'avg_rating') {
                            $('[data-stat="avg_rating"]').text('★ ' + Number(res.stats[k] || 0).toFixed(1));
                        } else {
                            $('[data-stat="' + k + '"]').text(res.stats[k]);
                        }
                    });
                    $('[data-stat="pending_reports"]').toggleClass('stat-danger', Number(res.stats.pending_reports) > 0);
                }
                window.hcUpdateNavCounts(res.navCounts);
                if (res.refreshed_at) {
                    $('#dashRefreshedAt').text('Updated at ' + res.refreshed_at);
                }
                window.hcToast('Dashboard stats refreshed.');
            })
            .fail(function (xhr) {
                window.hcToast(window.hcErrorMessage(xhr, 'Failed to refresh stats.'), true);
            })
            .always(function () {
                $btn.prop('disabled', false).text('Refresh Stats');
            });
    });
})(window.jQuery);
</script>
@endpush
