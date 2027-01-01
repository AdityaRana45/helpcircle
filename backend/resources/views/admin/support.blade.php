@extends('admin.layout')

@section('title', 'Support Queries — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Contact Us / Support Queries ({{ $supportMessages->count() }})</h2>
        </div>

        <div class="table-wrap">
            <table class="hc-datatable" data-page-length="15">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>User</th>
                        <th>Email & Phone</th>
                        <th>Query / Complaint</th>
                        <th>Status</th>
                        <th>Submitted</th>
                        <th class="no-sort">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($supportMessages as $item)
                        <tr>
                            <td>#{{ $item->id }}</td>
                            <td>
                                @if ($item->user)
                                    <strong>{{ $item->user->name }}</strong>
                                @else
                                    <span class="muted">Guest</span>
                                @endif
                            </td>
                            <td>
                                <strong>{{ $item->email }}</strong><br>
                                <span class="muted">{{ $item->phone }}</span>
                            </td>
                            <td style="max-width: 340px;">{{ $item->message }}</td>
                            <td data-support-status>
                                <span class="status-pill {{ $item->status === 'resolved' ? 's-open' : 's-pending' }}">
                                    {{ $item->status }}
                                </span>
                            </td>
                            <td class="muted">{{ $item->created_at?->format('d/m/Y H:i') }}</td>
                            <td>
                                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                                    @if ($item->status !== 'resolved')
                                        <button type="button"
                                            class="btn btn-primary"
                                            data-ajax-resolve-support
                                            data-url="{{ route('admin.support.resolve', $item) }}">
                                            Mark Resolved
                                        </button>
                                    @endif
                                    <button type="button"
                                        class="btn btn-danger"
                                        data-ajax-delete
                                        data-confirm="Delete support query #{{ $item->id }}?"
                                        data-url="{{ route('admin.support.destroy', $item) }}">
                                        Delete
                                    </button>
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr data-empty-row="1"><td colspan="7" class="muted">No support queries or complaints yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
@endsection
