@extends('admin.layout')

@section('title', 'Dashboard — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <span class="chip-badge">Admin Control Panel</span>
        <h1 class="hero-title">Welcome back, {{ auth()->user()->name }}</h1>
        <p class="hero-sub">Live overview of HelpCircle users, posted tasks, active helpers, and completed jobs.</p>
    </div>

    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-label">Registered Users</div>
            <div class="stat-value">{{ $stats['total_users'] }}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Total Tasks Posted</div>
            <div class="stat-value stat-accent">{{ $stats['total_tasks'] }}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Open Tasks</div>
            <div class="stat-value">{{ $stats['open_tasks'] }}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Helper Selected</div>
            <div class="stat-value">{{ $stats['assigned_tasks'] }}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Completed & Closed</div>
            <div class="stat-value stat-accent">{{ $stats['completed_tasks'] }}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Help Requests Sent</div>
            <div class="stat-value">{{ $stats['total_offers'] }}</div>
        </div>
    </div>

    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Recent Tasks ({{ $recentTasks->count() }})</h2>
            <a href="{{ route('admin.tasks') }}" class="btn btn-soft">View All Tasks</a>
        </div>
        <div class="table-wrap">
            <table>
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
                        </tr>
                    @empty
                        <tr><td colspan="8" class="muted">No tasks posted yet.</td></tr>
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
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Neighborhood</th>
                        <th>Completed Tasks</th>
                        <th>Rating</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($topHelpers as $helper)
                        <tr>
                            <td><strong>{{ $helper->name }}</strong><br><span class="muted">{{ $helper->email }}</span></td>
                            <td>{{ $helper->neighborhood ?? '—' }}</td>
                            <td>{{ $helper->completed_tasks_count }}</td>
                            <td>★ {{ number_format($helper->rating_avg, 1) }} ({{ $helper->rating_count }})</td>
                        </tr>
                    @empty
                        <tr><td colspan="4" class="muted">No users yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection
