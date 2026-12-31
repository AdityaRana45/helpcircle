@extends('admin.layout')

@section('title', 'Users — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Users ({{ $users->total() }})</h2>
        </div>

        <form method="GET" action="{{ route('admin.users') }}" class="filter-bar">
            <input type="text" name="search" value="{{ $search }}" placeholder="Search users by name, email, phone, or area..." class="input input-search">
            <select name="status" class="select">
                <option value="all" {{ ($status ?? 'all') === 'all' ? 'selected' : '' }}>All Users</option>
                <option value="active" {{ ($status ?? 'all') === 'active' ? 'selected' : '' }}>Active</option>
                <option value="blocked" {{ ($status ?? 'all') === 'blocked' ? 'selected' : '' }}>Blocked</option>
            </select>
            <button type="submit" class="btn btn-primary">Filter</button>
            @if ($search !== '' || ($status ?? 'all') !== 'all')
                <a href="{{ route('admin.users') }}" class="btn btn-soft">Clear</a>
            @endif
        </form>

        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>User</th>
                        <th>Phone</th>
                        <th>Area</th>
                        <th>Posted</th>
                        <th>Completed</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($users as $u)
                        <tr>
                            <td>#{{ $u->id }}</td>
                            <td>
                                <strong>{{ $u->name }}</strong>
                                @if ($u->is_admin)
                                    <span class="status-pill s-assigned">Admin</span>
                                @endif
                                <br>
                                <span class="muted">{{ $u->email }}</span>
                            </td>
                            <td>{{ $u->phone ?? '—' }}</td>
                            <td>{{ $u->neighborhood ?? '—' }}</td>
                            <td>{{ $u->posted_tasks_count }}</td>
                            <td>{{ $u->completed_tasks_count }} (★ {{ number_format($u->rating_avg, 1) }})</td>
                            <td>
                                @if ($u->is_blocked)
                                    <span class="status-pill s-cancelled">Blocked</span>
                                @else
                                    <span class="status-pill s-open">Active</span>
                                @endif
                            </td>
                            <td>
                                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                    <a href="{{ route('admin.users.edit', $u) }}" class="btn btn-soft">Edit</a>
                                    @if (! $u->is_admin)
                                        <form method="POST" action="{{ route('admin.users.toggle-block', $u) }}" style="margin:0;">
                                            @csrf
                                            <button type="submit" class="btn {{ $u->is_blocked ? 'btn-primary' : 'btn-soft' }}">
                                                {{ $u->is_blocked ? 'Unblock' : 'Block' }}
                                            </button>
                                        </form>
                                        <form method="POST" action="{{ route('admin.users.destroy', $u) }}" style="margin:0;" onsubmit="return confirm('Delete user {{ $u->name }}?')">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="btn btn-danger">Delete</button>
                                        </form>
                                    @endif
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="8" class="muted">No users found.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        <div class="pagination-row">
            <div>Showing {{ $users->firstItem() ?? 0 }}–{{ $users->lastItem() ?? 0 }} of {{ $users->total() }}</div>
            <div class="page-links">
                @if ($users->onFirstPage())
                    <span class="page-btn muted">← Prev</span>
                @else
                    <a href="{{ $users->previousPageUrl() }}" class="page-btn">← Prev</a>
                @endif
                <span class="page-btn active">{{ $users->currentPage() }}</span>
                @if ($users->hasMorePages())
                    <a href="{{ $users->nextPageUrl() }}" class="page-btn">Next →</a>
                @else
                    <span class="page-btn muted">Next →</span>
                @endif
            </div>
        </div>
    </div>
@endsection
