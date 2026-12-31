@extends('admin.layout')

@section('title', 'Reports — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">User & Task Reports ({{ $reports->total() }})</h2>
        </div>

        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Reporter</th>
                        <th>Reported User</th>
                        <th>Task</th>
                        <th>Reason & Details</th>
                        <th>Status</th>
                        <th>Actions</th>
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
                            <td>
                                <span class="status-pill {{ $report->status === 'reviewed' ? 's-open' : 's-pending' }}">
                                    {{ $report->status }}
                                </span>
                            </td>
                            <td>
                                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                    @if ($report->status !== 'reviewed')
                                        <form method="POST" action="{{ route('admin.reports.review', $report) }}" style="margin:0;">
                                            @csrf
                                            <button type="submit" class="btn btn-primary">Mark Reviewed</button>
                                        </form>
                                    @endif
                                    @if ($report->reportedUser && ! $report->reportedUser->is_admin)
                                        <form method="POST" action="{{ route('admin.users.toggle-block', $report->reportedUser) }}" style="margin:0;">
                                            @csrf
                                            <button type="submit" class="btn btn-danger">
                                                {{ $report->reportedUser->is_blocked ? 'Unblock User' : 'Block User' }}
                                            </button>
                                        </form>
                                    @endif
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="muted">No reports submitted yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        <div class="pagination-row">
            <div>Showing {{ $reports->firstItem() ?? 0 }}–{{ $reports->lastItem() ?? 0 }} of {{ $reports->total() }}</div>
            <div class="page-links">
                @if ($reports->onFirstPage())
                    <span class="page-btn muted">← Prev</span>
                @else
                    <a href="{{ $reports->previousPageUrl() }}" class="page-btn">← Prev</a>
                @endif
                <span class="page-btn active">{{ $reports->currentPage() }}</span>
                @if ($reports->hasMorePages())
                    <a href="{{ $reports->nextPageUrl() }}" class="page-btn">Next →</a>
                @else
                    <span class="page-btn muted">Next →</span>
                @endif
            </div>
        </div>
    </div>
@endsection
