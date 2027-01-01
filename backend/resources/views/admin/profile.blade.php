@extends('admin.layout')

@section('title', 'Admin Profile — HelpCircle Admin')

@section('content')
    <div class="clay-card">
        <div class="card-header">
            <h2 class="card-title">Admin Profile</h2>
            <span class="chip-badge" style="margin-bottom:0;">Email OTP Protected Password Change</span>
        </div>

        <form id="adminProfileForm" method="POST" action="{{ route('admin.profile.update') }}" style="max-width: 540px; display: grid; gap: 14px;">
            @csrf
            @method('PUT')

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Name</label>
                <input type="text" name="name" value="{{ old('name', $admin->name) }}" class="input" style="width:100%;" required>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Admin Email</label>
                <input type="email" name="email" value="{{ old('email', $admin->email) }}" class="input" style="width:100%;" required>
            </div>

            <div>
                <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Phone</label>
                <input type="text" name="phone" value="{{ old('phone', $admin->phone) }}" class="input" style="width:100%;">
            </div>

            <div style="background:#EDF4F1; border:1px solid #CFE0DA; border-radius:18px; padding:16px; display:grid; gap:12px;">
                <div style="font-size:13px; font-weight:800; color:#065F46;">
                    Change Admin Password (Optional — Requires Email OTP)
                </div>
                <div class="muted" style="margin-top:-6px;">
                    Leave password blank to update only your name, email, or phone. To change password, send a 6-digit OTP to <strong>{{ $admin->email }}</strong>.
                </div>

                <div>
                    <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">New Password</label>
                    <input type="password" id="profilePassword" name="password" placeholder="Min 6 characters (optional)" class="input" style="width:100%; background:#FFFFFF;">
                </div>

                <div>
                    <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">Confirm New Password</label>
                    <input type="password" id="profilePasswordConfirm" name="password_confirmation" placeholder="Re-enter new password" class="input" style="width:100%; background:#FFFFFF;">
                </div>

                <div>
                    <label style="display:block; font-size:13px; font-weight:700; margin-bottom:6px;">6-Digit Email OTP</label>
                    <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                        <input type="text" id="profileOtpInput" name="otp" maxlength="6" inputmode="numeric" placeholder="Enter 6-digit OTP" class="input" style="flex:1; min-width:160px; background:#FFFFFF;">
                        <button type="button" id="btnSendProfileOtp" class="btn btn-soft" style="padding:10px 16px;">Send OTP to Email</button>
                    </div>
                    <div id="profileOtpNotice" class="muted" style="margin-top:6px;"></div>
                </div>
            </div>

            <div>
                <button type="submit" id="btnSaveProfile" class="btn btn-primary" style="padding: 11px 22px;">Save Admin Profile</button>
            </div>
        </form>
    </div>
@endsection

@push('scripts')
<script>
(function ($) {
    if (!$) return;

    $('#btnSendProfileOtp').on('click', function () {
        const $btn = $(this);
        $btn.prop('disabled', true).text('Sending OTP...');
        $('#profileOtpNotice').text('');

        $.post('{{ route('admin.profile.send-otp') }}')
            .done(function (res) {
                const msg = res.message || 'OTP sent to your admin email.';
                $('#profileOtpNotice').css('color', '#065F46').text(msg);
                window.hcToast(msg);
                $('#profileOtpInput').trigger('focus');
            })
            .fail(function (xhr) {
                const msg = window.hcErrorMessage(xhr, 'Failed to send OTP.');
                $('#profileOtpNotice').css('color', '#B91C1C').text(msg);
                window.hcToast(msg, true);
            })
            .always(function () {
                $btn.prop('disabled', false).text('Send OTP to Email');
            });
    });

    $('#adminProfileForm').on('submit', function (e) {
        e.preventDefault();
        const $form = $(this);
        const $btn = $('#btnSaveProfile');
        $btn.prop('disabled', true).text('Saving...');

        $.ajax({
            url: $form.attr('action'),
            method: 'POST',
            data: $form.serialize()
        })
        .done(function (res) {
            if (res.admin_name) {
                $('#topbarAdminName').text('Admin (' + res.admin_name + ')');
            }
            $('#profilePassword, #profilePasswordConfirm, #profileOtpInput').val('');
            $('#profileOtpNotice').text('');
            window.hcToast(res.message || 'Admin profile updated.');
        })
        .fail(function (xhr) {
            window.hcToast(window.hcErrorMessage(xhr, 'Could not update profile.'), true);
        })
        .always(function () {
            $btn.prop('disabled', false).text('Save Admin Profile');
        });
    });
})(window.jQuery);
</script>
@endpush
