@extends('admin.layout')

@section('title', 'Ratings — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Ratings & Reviews ({{ $ratings->count() }})</h2>
        </div>

        <form method="GET" action="{{ route('admin.ratings') }}" class="filter-bar">
            <input type="text" name="search" value="{{ $search }}" placeholder="Server filter ratings by user name or review text..." class="input input-search">
            <button type="submit" class="btn btn-primary">Search</button>
            @if ($search !== '')
                <a href="{{ route('admin.ratings') }}" class="btn btn-soft">Clear</a>
            @endif
        </form>

        <div class="table-wrap">
            <table class="hc-datatable" data-page-length="15">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Task</th>
                        <th>From</th>
                        <th>To</th>
                        <th>Stars</th>
                        <th>Comment</th>
                        <th class="no-sort">Action</th>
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
                                <button type="button"
                                    class="btn btn-danger"
                                    data-ajax-delete
                                    data-confirm="Delete this rating?"
                                    data-url="{{ route('admin.ratings.destroy', $rating) }}">
                                    Delete
                                </button>
                            </td>
                        </tr>
                    @empty
                        <tr data-empty-row="1"><td colspan="7" class="muted">No ratings submitted yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection
