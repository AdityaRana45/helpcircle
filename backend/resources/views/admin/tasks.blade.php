@extends('admin.layout')

@section('title', 'Tasks — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Tasks ({{ $tasks->count() }})</h2>
        </div>

        <form method="GET" action="{{ route('admin.tasks') }}" class="filter-bar">
            <input type="text" name="search" value="{{ $search }}" placeholder="Server filter by title, area, address, or user..." class="input input-search">
            <select name="status" class="select">
                <option value="all" {{ $status === 'all' ? 'selected' : '' }}>All Statuses</option>
                <option value="open" {{ $status === 'open' ? 'selected' : '' }}>Open</option>
                <option value="assigned" {{ $status === 'assigned' ? 'selected' : '' }}>Helper Selected</option>
                <option value="completed" {{ $status === 'completed' ? 'selected' : '' }}>Completed</option>
                <option value="closed" {{ $status === 'closed' ? 'selected' : '' }}>Closed</option>
                <option value="cancelled" {{ $status === 'cancelled' ? 'selected' : '' }}>Cancelled</option>
            </select>
            <select name="category" class="select">
                <option value="all" {{ $category === 'all' ? 'selected' : '' }}>All Categories</option>
                @foreach ($categories as $cat)
                    <option value="{{ $cat }}" {{ $category === $cat ? 'selected' : '' }}>{{ $cat }}</option>
                @endforeach
            </select>
            <button type="submit" class="btn btn-primary">Filter</button>
            @if ($search !== '' || $status !== 'all' || $category !== 'all')
                <a href="{{ route('admin.tasks') }}" class="btn btn-soft">Reset</a>
            @endif
        </form>

        <div class="table-wrap">
            <table class="hc-datatable" data-page-length="15">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Task & Address</th>
                        <th>Category</th>
                        <th>Posted By</th>
                        <th>Helper</th>
                        <th>Amount</th>
                        <th>Requests</th>
                        <th>Status</th>
                        <th class="no-sort">Action</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($tasks as $task)
                        <tr>
                            <td>#{{ $task->id }}</td>
                            <td>
                                <strong>{{ $task->title }}</strong><br>
                                <span class="muted">{{ $task->location_name }}{{ $task->address ? ' • '.$task->address : '' }}</span>
                                @if ($task->map_url)
                                    <br><a href="{{ $task->map_url }}" target="_blank" rel="noopener" style="color:#0B7A5F; font-size:12px; font-weight:700;">Open Google Maps ↗</a>
                                @endif
                            </td>
                            <td>{{ $task->category }}</td>
                            <td>{{ $task->customer?->name ?? '—' }}</td>
                            <td>{{ $task->selectedHelper?->name ?? '—' }}</td>
                            <td>₹{{ number_format($task->agreed_amount ?? $task->budget, 0) }}</td>
                            <td>{{ $task->offers_count }}</td>
                            <td><span class="status-pill s-{{ $task->status }}">{{ $task->status }}</span></td>
                            <td>
                                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                    <a href="{{ route('admin.tasks.edit', $task) }}" class="btn btn-soft">Edit</a>
                                    <button type="button"
                                        class="btn btn-danger"
                                        data-ajax-delete
                                        data-confirm="Delete task {{ $task->title }}?"
                                        data-url="{{ route('admin.tasks.destroy', $task) }}">
                                        Delete
                                    </button>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr data-empty-row="1"><td colspan="9" class="muted">No tasks match your filter.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection
