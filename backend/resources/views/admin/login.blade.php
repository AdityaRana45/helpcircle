<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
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
            max-width: 410px;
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
        input[type="email"], input[type="password"] {
            width: 100%;
            background: #E4EFEA;
            border: 1px solid #CFE0DA;
            border-radius: 14px;
            padding: 12px 14px;
            font-size: 14px;
            margin-bottom: 14px;
            outline: none;
        }
        .remember {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            color: #647973;
            margin-bottom: 18px;
        }
        button {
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
        button:hover { background: #0B7A5F; }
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
        <p class="sub">Sign in to manage users, posted tasks, and ratings.</p>

        @if (session('status'))
            <div class="status">{{ session('status') }}</div>
        @endif
        @if ($errors->any())
            <div class="alert">{{ $errors->first() }}</div>
        @endif

        <form method="POST" action="{{ route('admin.login.submit') }}">
            @csrf
            <label for="email">Admin Email</label>
            <input id="email" type="email" name="email" value="{{ old('email') }}" placeholder="Enter admin email" required autofocus>

            <label for="password">Password</label>
            <input id="password" type="password" name="password" placeholder="Enter admin password" required>

            <label class="remember">
                <input type="checkbox" name="remember"> Keep me signed in
            </label>

            <button type="submit">Sign In to Admin Panel</button>
        </form>
    </div>
</body>
</html>
