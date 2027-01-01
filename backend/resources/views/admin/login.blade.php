<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>HelpCircle Admin Login</title>
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0;
            min-height: 100vh;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #E7F1ED;
            color: #162B25;
            display: grid;
            place-items: center;
            padding: 20px;
        }
        .card {
            width: 100%;
            max-width: 420px;
            background: #F9FCFB;
            border-radius: 28px;
            padding: 28px;
            box-shadow: 0 18px 36px rgba(37, 51, 73, 0.12), inset 0 2px 6px rgba(255,255,255,0.95);
            border: 1px solid rgba(255,255,255,0.9);
        }
        .logo {
            width: 54px;
            height: 54px;
            border-radius: 18px;
            background: #10A37F;
            color: #fff;
            display: grid;
            place-items: center;
            font-weight: 900;
            font-size: 20px;
            margin: 0 auto 12px;
        }
        h1 { margin: 0 0 4px; text-align: center; font-size: 24px; font-weight: 900; }
        p.sub { margin: 0 0 20px; text-align: center; color: #647973; font-size: 13.5px; }
        label { display: block; font-size: 13px; font-weight: 700; margin-bottom: 6px; }
        input[type="email"], input[type="password"], input[type="text"] {
            width: 100%;
            background: #E4EFEA;
            border: 1px solid #CFE0DA;
            border-radius: 14px;
            padding: 12px 14px;
            font-size: 14px;
            margin-bottom: 14px;
            outline: none;
        }
        input:focus { border-color: #10A37F; background: #fff; }
        .row-between {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 18px;
            font-size: 13px;
        }
        .remember {
            display: flex;
            align-items: center;
            gap: 8px;
            color: #647973;
            margin: 0;
        }
        .link-btn {
            background: none;
            border: none;
            color: #0B7A5F;
            font-weight: 700;
            font-size: 13px;
            cursor: pointer;
            padding: 0;
            width: auto;
            box-shadow: none;
        }
        .btn-primary {
            width: 100%;
            background: #10A37F;
            color: #fff;
            border: none;
            border-radius: 16px;
            padding: 13px;
            font-size: 15px;
            font-weight: 800;
            cursor: pointer;
            box-shadow: 0 6px 14px rgba(16, 163, 127, 0.28);
        }
        .btn-primary:hover { background: #0B7A5F; }
        .btn-primary:disabled { opacity: 0.65; cursor: not-allowed; }
        .alert {
            background: #FEE2E2;
            color: #991B1B;
            padding: 10px 12px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 700;
            margin-bottom: 14px;
        }
        .status {
            background: #DCFCE7;
            color: #166534;
            padding: 10px 12px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 700;
            margin-bottom: 14px;
        }
    </style>
</head>
<body>
    <div class="card">
        <div class="logo">HC</div>
        <h1>HelpCircle Admin</h1>
        <p class="sub" id="loginSub">Sign in to manage users, posted tasks, and ratings.</p>

        @if (session('status'))
            <div class="status">{{ session('status') }}</div>
        @endif
        @if ($errors->any())
            <div class="alert">{{ $errors->first() }}</div>
        @endif
        <div id="ajaxMsg" style="display:none;"></div>

        <form id="loginForm" method="POST" action="{{ route('admin.login.submit') }}">
            @csrf
            <label for="email">Admin Email</label>
            <input id="email" type="email" name="email" value="{{ old('email') }}" placeholder="Enter admin email" required autofocus>

            <label for="password">Password</label>
            <input id="password" type="password" name="password" placeholder="Enter admin password" required>

            <div class="row-between">
                <label class="remember">
                    <input type="checkbox" name="remember"> Keep me signed in
                </label>
                <button type="button" class="link-btn" id="btnShowForgot">Forgot Password?</button>
            </div>

            <button type="submit" class="btn-primary">Sign In to Admin Panel</button>
        </form>

        <div id="forgotPanel" style="display:none;">
            <div id="forgotStep1">
                <label for="forgotEmail">Admin Email</label>
                <input id="forgotEmail" type="email" placeholder="adityaranacode@gmail.com">
                <button type="button" id="btnSendForgotOtp" class="btn-primary">Send 6-Digit OTP to Admin Email</button>
            </div>

            <div id="forgotStep2" style="display:none;">
                <label for="forgotOtp">6-Digit OTP</label>
                <input id="forgotOtp" type="text" maxlength="6" inputmode="numeric" placeholder="Enter OTP from email">

                <label for="forgotNewPass">New Password</label>
                <input id="forgotNewPass" type="password" placeholder="Min 6 characters">

                <label for="forgotNewPassConfirm">Confirm Password</label>
                <input id="forgotNewPassConfirm" type="password" placeholder="Re-enter password">

                <button type="button" id="btnResetForgotPass" class="btn-primary">Verify OTP & Reset Password</button>
            </div>

            <div style="text-align:center; margin-top:14px;">
                <button type="button" class="link-btn" id="btnBackToLogin">← Back to Admin Login</button>
            </div>
        </div>
    </div>

    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
    <script>
    (function () {
        if (!window.jQuery) return;
        const $ = window.jQuery;
        $.ajaxSetup({
            headers: {
                'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content'),
                'Accept': 'application/json'
            }
        });

        function showMsg(text, isErr) {
            $('#ajaxMsg')
                .attr('class', isErr ? 'alert' : 'status')
                .text(text)
                .show();
        }

        $('#btnShowForgot').on('click', function () {
            $('#forgotEmail').val($('#email').val());
            $('#loginForm').hide();
            $('#forgotPanel').show();
            $('#forgotStep1').show();
            $('#forgotStep2').hide();
            $('#loginSub').text('Verify your email with a 6-digit OTP to reset Admin password.');
            $('#ajaxMsg').hide();
        });

        $('#btnBackToLogin').on('click', function () {
            $('#forgotPanel').hide();
            $('#loginForm').show();
            $('#loginSub').text('Sign in to manage users, posted tasks, and ratings.');
        });

        $('#btnSendForgotOtp').on('click', function () {
            const email = $('#forgotEmail').val().trim();
            if (!email) { showMsg('Enter your admin email.', true); return; }
            const $btn = $(this).prop('disabled', true).text('Sending OTP...');

            $.post('{{ route('admin.forgot.send-otp') }}', { email: email })
                .done(function (res) {
                    showMsg(res.message || 'OTP sent.', false);
                    $('#forgotStep1').hide();
                    $('#forgotStep2').show();
                })
                .fail(function (xhr) {
                    const msg = (xhr.responseJSON && xhr.responseJSON.message) || 'Could not send OTP.';
                    showMsg(msg, true);
                })
                .always(function () {
                    $btn.prop('disabled', false).text('Send 6-Digit OTP to Admin Email');
                });
        });

        $('#btnResetForgotPass').on('click', function () {
            const $btn = $(this).prop('disabled', true).text('Resetting...');
            $.post('{{ route('admin.forgot.reset') }}', {
                email: $('#forgotEmail').val().trim(),
                otp: $('#forgotOtp').val().trim(),
                password: $('#forgotNewPass').val(),
                password_confirmation: $('#forgotNewPassConfirm').val()
            })
            .done(function (res) {
                showMsg(res.message || 'Password updated! Sign in now.', false);
                $('#email').val($('#forgotEmail').val().trim());
                $('#password').val('');
                $('#forgotPanel').hide();
                $('#loginForm').show();
            })
            .fail(function (xhr) {
                const json = xhr.responseJSON;
                let msg = (json && json.message) || 'Failed to reset password.';
                if (json && json.errors) {
                    const k = Object.keys(json.errors)[0];
                    if (k) msg = json.errors[k][0];
                }
                showMsg(msg, true);
            })
            .always(function () {
                $btn.prop('disabled', false).text('Verify OTP & Reset Password');
            });
        });
    })();
    </script>
</body>
</html>
