@extends('admin.layout')

@section('title', 'Reports — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">User & Task Reports ({{ $reports->count() }})</h2>
        </div>

        <div class="table-wrap">
            <table class="hc-datatable" data-page-length="15">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Reporter</th>
                        <th>Reported User</th>
                        <th>Task</th>
                        <th>Reason & Details</th>
                        <th>Status</th>
                        <th class="no-sort">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($reports as $report)
                        <tr>
                            <td>#{{ $report->id }}</td>
                            <td>{{ $report->reporter?->name ?? '—' }}</td>
                            <td>{{ $report->reportedUser?->name ?? '—' }}</td>
                            <td>{{ $report->task?->title ?? 'Deleted task' }}</td>
                            <td>
                                <strong>{{ $report->reason }}</strong><br>
                                <span class="muted">{{ $report->details ?: 'No extra notes' }}</span>
                            </td>
                            <td data-report-status>
                                <span class="status-pill {{ $report->status === 'reviewed' ? 's-open' : 's-pending' }}">
                                    {{ $report->status }}
                                </span>
                            </td>
                            <td>
                                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                    @if ($report->status !== 'reviewed')
                                        <button type="button"
                                            class="btn btn-primary"
                                            data-ajax-review-report
                                            data-url="{{ route('admin.reports.review', $report) }}">
                                            Mark Reviewed
                                        </button>
                                    @endif
                                    @if ($report->reportedUser && ! $report->reportedUser->is_admin)
                                        <button type="button"
                                            class="btn btn-danger"
                                            data-ajax-toggle-block
                                            data-keep-danger="1"
                                            data-url="{{ route('admin.users.toggle-block', $report->reportedUser) }}">
                                            {{ $report->reportedUser->is_blocked ? 'Unblock User' : 'Block User' }}
                                        </button>
                                    @endif
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr data-empty-row="1"><td colspan="7" class="muted">No reports submitted yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection
