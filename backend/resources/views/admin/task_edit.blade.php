@extends('admin.layout')

@section('title', 'Edit Task — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Edit Task #{{ $task->id }}</h2>
            <a href="{{ route('admin.tasks') }}" class="btn btn-soft">← Back to Tasks</a>
        </div>

        <form method="POST" action="{{ route('admin.tasks.update', $task) }}" style="max-width: 560px; display: grid; gap: 14px;">
            @csrf
            @method('PUT')

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Title</label>
                <input type="text" name="title" value="{{ old('title', $task->title) }}" class="input" style="width:100%;" required>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
                <div>
                    <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Category</label>
                    <select name="category" class="select" style="width:100%;">
                        @foreach ($categories as $cat)
                            <option value="{{ $cat }}" {{ old('category', $task->category) === $cat ? 'selected' : '' }}>{{ $cat }}</option>
                        @endforeach
                    </select>
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Status</label>
                    <select name="status" class="select" style="width:100%;">
                        @foreach ($statuses as $st)
                            <option value="{{ $st }}" {{ old('status', $task->status) === $st ? 'selected' : '' }}>{{ ucfirst($st) }}</option>
                        @endforeach
                    </select>
                </div>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Amount (₹100 – ₹10,000)</label>
                <input type="number" name="budget" min="100" max="10000" step="1" value="{{ old('budget', $task->budget) }}" class="input" style="width:100%;" required>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Area / Neighbourhood</label>
                <input type="text" name="location_name" value="{{ old('location_name', $task->location_name) }}" class="input" style="width:100%;" required>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Full Address</label>
                <input type="text" name="address" value="{{ old('address', $task->address) }}" class="input" style="width:100%;">
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Landmark</label>
                <input type="text" name="landmark" value="{{ old('landmark', $task->landmark) }}" class="input" style="width:100%;">
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Google Maps Link (auto-generated if blank)</label>
                <input type="url" name="map_url" value="{{ old('map_url', $task->map_url) }}" class="input" style="width:100%;">
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Details</label>
                <textarea name="description" rows="4" class="input" style="width:100%;" required>{{ old('description', $task->description) }}</textarea>
            </div>

            <div style="display:flex; gap:10px;">
                <button type="submit" class="btn btn-primary" style="padding: 11px 22px;">Save Task</button>
                <a href="{{ route('admin.tasks') }}" class="btn btn-soft" style="padding: 11px 20px;">Cancel</a>
            </div>
        </form>
    </div>
@endsection
