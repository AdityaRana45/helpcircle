@extends('admin.layout')

@section('title', 'Help Requests — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Help Requests ({{ $offers->total() }})</h2>
        </div>

        <form method="GET" action="{{ route('admin.offers') }}" class="filter-bar">
            <input type="text" name="search" value="{{ $search }}" placeholder="Search by helper name, task title, or note..." class="input input-search">
            <select name="status" class="select">
                <option value="all" {{ $status === 'all' ? 'selected' : '' }}>All Statuses</option>
                <option value="pending" {{ $status === 'pending' ? 'selected' : '' }}>Pending</option>
                <option value="accepted" {{ $status === 'accepted' ? 'selected' : '' }}>Accepted</option>
                <option value="declined" {{ $status === 'declined' ? 'selected' : '' }}>Declined</option>
                <option value="withdrawn" {{ $status === 'withdrawn' ? 'selected' : '' }}>Withdrawn</option>
            </select>
            <button type="submit" class="btn btn-primary">Filter</button>
            @if ($search !== '' || $status !== 'all')
                <a href="{{ route('admin.offers') }}" class="btn btn-soft">Reset</a>
            @endif
        </form>

        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Task</th>
                        <th>Helper</th>
                        <th>Amount</th>
                        <th>Message</th>
                        <th>Status</th>
                        <th>Sent</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($offers as $offer)
                        <tr>
                            <td>#{{ $offer->id }}</td>
                            <td>
                                <strong>{{ $offer->task?->title ?? 'Deleted task' }}</strong><br>
                                <span class="muted">By {{ $offer->task?->customer?->name ?? '—' }}</span>
                            </td>
                            <td>{{ $offer->helper?->name ?? '—' }}</td>
                            <td>₹{{ number_format($offer->amount, 0) }}</td>
                            <td>{{ $offer->message }}</td>
                            <td><span class="status-pill s-{{ $offer->status }}">{{ $offer->status }}</span></td>
                            <td class="muted">{{ $offer->created_at?->format('d/m/Y') }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="muted">No help requests found.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        <div class="pagination-row">
            <div>Showing {{ $offers->firstItem() ?? 0 }}–{{ $offers->lastItem() ?? 0 }} of {{ $offers->total() }}</div>
            <div class="page-links">
                @if ($offers->onFirstPage())
                    <span class="page-btn muted">← Prev</span>
                @else
                    <a href="{{ $offers->previousPageUrl() }}" class="page-btn">← Prev</a>
                @endif
                <span class="page-btn active">{{ $offers->currentPage() }}</span>
                @if ($offers->hasMorePages())
                    <a href="{{ $offers->nextPageUrl() }}" class="page-btn">Next →</a>
                @else
                    <span class="page-btn muted">Next →</span>
                @endif
            </div>
        </div>
    </div>
@endsection
