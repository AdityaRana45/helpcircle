@extends('admin.layout')

@section('title', 'Edit User — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Edit User #{{ $editedUser->id }}</h2>
            <a href="{{ route('admin.users') }}" class="btn btn-soft">← Back to Users</a>
        </div>

        <form method="POST" action="{{ route('admin.users.update', $editedUser) }}" style="max-width: 560px; display: grid; gap: 14px;">
            @csrf
            @method('PUT')

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Name</label>
                <input type="text" name="name" value="{{ old('name', $editedUser->name) }}" class="input" style="width:100%;" required>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Email</label>
                <input type="email" name="email" value="{{ old('email', $editedUser->email) }}" class="input" style="width:100%;" required>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Phone (10 digits, no +91)</label>
                <input type="text" name="phone" maxlength="10" value="{{ old('phone', $editedUser->phone) }}" class="input" style="width:100%;">
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Area / Neighborhood</label>
                <input type="text" name="neighborhood" value="{{ old('neighborhood', $editedUser->neighborhood) }}" class="input" style="width:100%;">
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
                <div>
                    <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">City</label>
                    <input type="text" name="city" value="{{ old('city', $editedUser->city) }}" class="input" style="width:100%;">
                </div>
                <div>
                    <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Pincode (6 digits)</label>
                    <input type="text" name="pincode" maxlength="6" value="{{ old('pincode', $editedUser->pincode) }}" class="input" style="width:100%;">
                </div>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Bio</label>
                <textarea name="bio" rows="3" class="input" style="width:100%;">{{ old('bio', $editedUser->bio) }}</textarea>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Reset Password (optional)</label>
                <input type="password" name="password" placeholder="Leave blank to keep current password" class="input" style="width:100%;">
            </div>

            @if (! $editedUser->is_admin)
                <label style="display:flex; align-items:center; gap:8px; font-size:13.5px; font-weight:700;">
                    <input type="checkbox" name="is_blocked" value="1" {{ old('is_blocked', $editedUser->is_blocked) ? 'checked' : '' }}>
                    Block this user from logging in or using the app
                </label>
            @endif

            <div style="display:flex; gap:10px;">
                <button type="submit" class="btn btn-primary" style="padding: 11px 22px;">Save User</button>
                <a href="{{ route('admin.users') }}" class="btn btn-soft" style="padding: 11px 20px;">Cancel</a>
            </div>
        </form>
    </div>
@endsection
