@extends('admin.layout')

@section('title', 'Edit User — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">
                Edit User #{{ $editedUser->id }}
                @if ($editedUser->is_admin)
                    <span class="status-pill s-assigned" style="margin-left:8px;">Admin Account</span>
                @endif
            </h2>
            <a href="{{ route('admin.users') }}" class="btn btn-soft">← Back to Users</a>
        </div>

        <form id="editUserForm" method="POST" action="{{ route('admin.users.update', $editedUser) }}" style="max-width: 560px; display: grid; gap: 14px;">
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

            @if ($editedUser->is_admin)
                <div style="background:#EDF4F1; border:1px solid #CFE0DA; border-radius:18px; padding:16px; display:grid; gap:12px;">
                    <div style="font-size:13px; font-weight:800; color:#065F46;">
                        Reset Admin Password (Requires Email OTP)
                    </div>
                    <div class="muted" style="margin-top:-6px;">
                        Leave password blank to save profile changes without OTP. Changing an admin password sends a 6-digit verification OTP to <strong>{{ $editedUser->email }}</strong>.
                    </div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">New Password (optional)</label>
                        <input type="password" id="editUserPassword" name="password" placeholder="Leave blank to keep current password" class="input" style="width:100%; background:#FFFFFF;">
                    </div>
                    <div>
                        <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">6-Digit Email OTP</label>
                        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                            <input type="text" id="editUserOtp" name="otp" maxlength="6" inputmode="numeric" placeholder="Enter 6-digit OTP" class="input" style="flex:1; min-width:160px; background:#FFFFFF;">
                            <button type="button" id="btnSendUserOtp" class="btn btn-soft" style="padding:10px 16px;">Send OTP to Admin Email</button>
                        </div>
                        <div id="editUserOtpNotice" class="muted" style="margin-top:6px;"></div>
                    </div>
                </div>
            @else
                <div>
                    <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Reset Password (optional)</label>
                    <input type="password" name="password" placeholder="Leave blank to keep current password" class="input" style="width:100%;">
                </div>

                <label style="display:flex; align-items:center; gap:8px; font-size:13.5px; font-weight:700;">
                    <input type="checkbox" name="is_blocked" value="1" {{ old('is_blocked', $editedUser->is_blocked) ? 'checked' : '' }}>
                    Block this user from logging in or using the app
                </label>
            @endif

            <div style="display:flex; gap:10px;">
                <button type="submit" id="btnSaveUser" class="btn btn-primary" style="padding: 11px 22px;">Save User</button>
                <a href="{{ route('admin.users') }}" class="btn btn-soft" style="padding: 11px 20px;">Cancel</a>
            </div>
        </form>
    </div>
@endsection

@push('scripts')
<script>
(function ($) {
    if (!$) return;

    $('#btnSendUserOtp').on('click', function () {
        const $btn = $(this);
        $btn.prop('disabled', true).text('Sending OTP...');
        $('#editUserOtpNotice').text('');

        $.post('{{ route('admin.users.send-otp', $editedUser) }}')
            .done(function (res) {
                const msg = res.message || 'OTP sent to admin email.';
                $('#editUserOtpNotice').css('color', '#065F46').text(msg);
                window.hcToast(msg);
                $('#editUserOtp').trigger('focus');
            })
            .fail(function (xhr) {
                const msg = window.hcErrorMessage(xhr, 'Failed to send OTP.');
                $('#editUserOtpNotice').css('color', '#B91C1C').text(msg);
                window.hcToast(msg, true);
            })
            .always(function () {
                $btn.prop('disabled', false).text('Send OTP to Admin Email');
            });
    });

    $('#editUserForm').on('submit', function (e) {
        e.preventDefault();
        const $form = $(this);
        const $btn = $('#btnSaveUser');
        $btn.prop('disabled', true).text('Saving...');

        $.ajax({
            url: $form.attr('action'),
            method: 'POST',
            data: $form.serialize()
        })
        .done(function (res) {
            window.hcToast(res.message || 'User updated.');
            if (res.redirect) {
                setTimeout(function () { window.location.href = res.redirect; }, 500);
            }
        })
        .fail(function (xhr) {
            window.hcToast(window.hcErrorMessage(xhr, 'Could not update user.'), true);
            $btn.prop('disabled', false).text('Save User');
        });
    });
})(window.jQuery);
</script>
@endpush
