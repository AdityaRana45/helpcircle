@extends('admin.layout')

@section('title', 'Ratings — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Ratings & Reviews ({{ $ratings->total() }})</h2>
        </div>

        <form method="GET" action="{{ route('admin.ratings') }}" class="filter-bar">
            <input type="text" name="search" value="{{ $search }}" placeholder="Search ratings by user name or review text..." class="input input-search">
            <button type="submit" class="btn btn-primary">Search</button>
            @if ($search !== '')
                <a href="{{ route('admin.ratings') }}" class="btn btn-soft">Clear</a>
            @endif
        </form>

        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Task</th>
                        <th>From</th>
                        <th>To</th>
                        <th>Stars</th>
                        <th>Comment</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($ratings as $rating)
                        <tr>
                            <td>#{{ $rating->id }}</td>
                            <td>{{ $rating->task?->title ?? 'Deleted task' }}</td>
                            <td>{{ $rating->rater?->name ?? '—' }}</td>
                            <td>{{ $rating->ratee?->name ?? '—' }}</td>
                            <td><strong>{{ $rating->stars }} ★</strong></td>
                            <td>{{ $rating->comment ?: '—' }}</td>
                            <td>
                                <form method="POST" action="{{ route('admin.ratings.destroy', $rating) }}" onsubmit="return confirm('Delete this rating?')">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="btn btn-danger">Delete</button>
                                </form>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="muted">No ratings submitted yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        <div class="pagination-row">
            <div>Showing {{ $ratings->firstItem() ?? 0 }}–{{ $ratings->lastItem() ?? 0 }} of {{ $ratings->total() }}</div>
            <div class="page-links">
                @if ($ratings->onFirstPage())
                    <span class="page-btn muted">← Prev</span>
                @else
                    <a href="{{ $ratings->previousPageUrl() }}" class="page-btn">← Prev</a>
                @endif
                <span class="page-btn active">{{ $ratings->currentPage() }}</span>
                @if ($ratings->hasMorePages())
                    <a href="{{ $ratings->nextPageUrl() }}" class="page-btn">Next →</a>
                @else
                    <span class="page-btn muted">Next →</span>
                @endif
            </div>
        </div>
    </div>
@endsection
