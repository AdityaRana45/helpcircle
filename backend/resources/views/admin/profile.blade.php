@extends('admin.layout')

@section('title', 'Admin Profile — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Admin Profile</h2>
        </div>

        <form method="POST" action="{{ route('admin.profile.update') }}" style="max-width: 520px; display: grid; gap: 14px;">
            @csrf
            @method('PUT')

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Name</label>
                <input type="text" name="name" value="{{ old('name', $admin->name) }}" class="input" style="width:100%;" required>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Email</label>
                <input type="email" name="email" value="{{ old('email', $admin->email) }}" class="input" style="width:100%;" required>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Phone</label>
                <input type="text" name="phone" value="{{ old('phone', $admin->phone) }}" class="input" style="width:100%;">
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">New Password (leave blank to keep current)</label>
                <input type="password" name="password" class="input" style="width:100%;">
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Confirm New Password</label>
                <input type="password" name="password_confirmation" class="input" style="width:100%;">
            </div>

            <div>
                <button type="submit" class="btn btn-primary" style="padding: 11px 22px;">Save Admin Profile</button>
            </div>
        </form>
    </div>
@endsection
