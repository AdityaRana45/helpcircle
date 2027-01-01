@extends('admin.layout')

@section('title', 'Users — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Users ({{ $users->count() }})</h2>
        </div>

        <form method="GET" action="{{ route('admin.users') }}" class="filter-bar">
            <input type="text" name="search" value="{{ $search }}" placeholder="Server filter by name, email, phone, or area..." class="input input-search">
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
            <table class="hc-datatable" data-page-length="15">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>User</th>
                        <th>Phone</th>
                        <th>Area</th>
                        <th>Posted</th>
                        <th>Completed</th>
                        <th>Status</th>
                        <th class="no-sort">Actions</th>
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
                            <td data-user-status>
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
                                        <button type="button"
                                            class="btn {{ $u->is_blocked ? 'btn-primary' : 'btn-soft' }}"
                                            data-ajax-toggle-block
                                            data-url="{{ route('admin.users.toggle-block', $u) }}">
                                            {{ $u->is_blocked ? 'Unblock' : 'Block' }}
                                        </button>
                                        <button type="button"
                                            class="btn btn-danger"
                                            data-ajax-delete
                                            data-confirm="Delete user {{ $u->name }}?"
                                            data-url="{{ route('admin.users.destroy', $u) }}">
                                            Delete
                                        </button>
                                    @endif
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr data-empty-row="1"><td colspan="8" class="muted">No users found.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection
