<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title', 'HelpCircle Admin')</title>
    <style>
        :root {
            --bg: #E7F1ED;
            --surface: #F9FCFB;
            --surface-pure: #FFFFFF;
            --nav-dark: #253349;
            --primary: #10A37F;
            --primary-dark: #0B7A5F;
            --text: #162B25;
            --muted: #647973;
            --border: #DCE8E3;
            --danger-bg: #FEE2E2;
            --danger-text: #B91C1C;
            --shadow: 0 12px 26px rgba(37, 51, 73, 0.08), inset 0 2px 4px rgba(255, 255, 255, 0.9);
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: var(--bg);
            color: var(--text);
        }
        a { text-decoration: none; color: inherit; }

        /* Top Navbar */
        .topbar {
            background: var(--nav-dark);
            color: #fff;
            padding: 12px 28px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            box-shadow: 0 6px 20px rgba(20, 32, 48, 0.18);
        }
        .brand {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 19px;
            font-weight: 800;
        }
        .brand-badge {
            width: 34px;
            height: 34px;
            border-radius: 11px;
            background: #10B981;
            display: grid;
            place-items: center;
            font-size: 14px;
            font-weight: 900;
            color: #fff;
            box-shadow: inset 0 2px 4px rgba(255,255,255,0.4);
        }
        .brand span { color: #34D399; }
        .topnav-right {
            display: flex;
            align-items: center;
            gap: 18px;
            font-size: 13.5px;
            font-weight: 600;
        }
        .topnav-link {
            color: #CBD5E1;
            transition: color 0.15s;
        }
        .topnav-link:hover { color: #fff; }
        .topnav-pill {
            background: rgba(255,255,255,0.12);
            border: 1px solid rgba(255,255,255,0.16);
            padding: 7px 14px;
            border-radius: 999px;
            color: #fff;
        }
        .logout-btn {
            background: #10B981;
            color: #fff;
            border: none;
            padding: 8px 18px;
            border-radius: 999px;
            font-weight: 700;
            font-size: 13px;
            cursor: pointer;
            box-shadow: 0 4px 10px rgba(16, 185, 129, 0.35);
        }
        .logout-btn:hover { background: #059669; }

        /* Shell */
        .shell {
            max-width: 1360px;
            margin: 22px auto;
            padding: 0 20px 36px;
            display: grid;
            grid-template-columns: 245px 1fr;
            gap: 22px;
            align-items: start;
        }
        @media (max-width: 900px) {
            .shell { grid-template-columns: 1fr; }
        }

        /* Sidebar */
        .sidebar {
            background: var(--surface);
            border-radius: 24px;
            padding: 18px 14px;
            box-shadow: var(--shadow);
            border: 1px solid rgba(255,255,255,0.85);
        }
        .sidebar-label {
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 0.9px;
            color: var(--muted);
            padding: 4px 10px 10px;
        }
        .nav-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 10px 14px;
            border-radius: 14px;
            margin-bottom: 6px;
            font-size: 13.5px;
            font-weight: 700;
            color: var(--text);
            transition: all 0.15s ease;
        }
        .nav-item:hover { background: #E9F4F0; }
        .nav-item.active {
            background: linear-gradient(135deg, #10B981, #0E9F6E);
            color: #fff;
            box-shadow: 0 6px 14px rgba(16, 185, 129, 0.28);
        }
        .nav-count {
            background: #E4EFEA;
            color: var(--text);
            font-size: 11px;
            font-weight: 800;
            padding: 3px 9px;
            border-radius: 999px;
        }
        .nav-item.active .nav-count {
            background: rgba(255,255,255,0.24);
            color: #fff;
        }

        /* Main Cards */
        .main-col { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
        .clay-card {
            background: var(--surface);
            border-radius: 24px;
            padding: 22px 24px;
            box-shadow: var(--shadow);
            border: 1px solid rgba(255,255,255,0.9);
        }
        .chip-badge {
            display: inline-block;
            background: #D1FAE5;
            color: #065F46;
            font-size: 11.5px;
            font-weight: 800;
            padding: 4px 12px;
            border-radius: 999px;
            margin-bottom: 10px;
        }
        .hero-title { margin: 0 0 4px; font-size: 24px; font-weight: 800; }
        .hero-sub { margin: 0; font-size: 14px; color: var(--muted); }

        /* KPI Grid */
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
            gap: 14px;
        }
        .stat-card {
            background: var(--surface);
            border-radius: 20px;
            padding: 18px;
            box-shadow: var(--shadow);
            border: 1px solid rgba(255,255,255,0.9);
        }
        .stat-label { font-size: 12.5px; font-weight: 700; color: var(--muted); }
        .stat-value { font-size: 28px; font-weight: 900; margin-top: 6px; color: var(--text); }
        .stat-accent { color: var(--primary); }

        /* Tables & Forms */
        .card-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            flex-wrap: wrap;
            margin-bottom: 14px;
        }
        .card-title { margin: 0; font-size: 17px; font-weight: 800; }
        .filter-bar {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
            margin-bottom: 16px;
        }
        .input, .select {
            background: #EDF4F1;
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 10px 14px;
            font-size: 13.5px;
            color: var(--text);
            outline: none;
        }
        .input-search { flex: 1; min-width: 220px; }
        .btn {
            border: none;
            border-radius: 999px;
            padding: 9px 16px;
            font-size: 12.5px;
            font-weight: 700;
            cursor: pointer;
        }
        .btn-primary { background: var(--primary); color: #fff; }
        .btn-soft { background: #E4EFEA; color: var(--text); }
        .btn-danger { background: var(--danger-bg); color: var(--danger-text); }

        .table-wrap { overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
        th {
            text-align: left;
            color: var(--muted);
            font-size: 12px;
            font-weight: 800;
            padding: 10px 10px;
            border-bottom: 1px solid var(--border);
        }
        td {
            padding: 12px 10px;
            border-bottom: 1px solid #EEF4F1;
            vertical-align: top;
        }
        .status-pill {
            display: inline-block;
            padding: 4px 10px;
            border-radius: 999px;
            font-size: 11.5px;
            font-weight: 800;
            text-transform: capitalize;
        }
        .s-open, .s-accepted { background: #DCFCE7; color: #166534; }
        .s-assigned { background: #DBEAFE; color: #1E40AF; }
        .s-completed, .s-pending { background: #FEF3C7; color: #92400E; }
        .s-closed, .s-withdrawn { background: #E5E7EB; color: #374151; }
        .s-cancelled, .s-declined { background: #FEE2E2; color: #991B1B; }

        .alert {
            padding: 12px 16px;
            border-radius: 16px;
            font-size: 13.5px;
            font-weight: 700;
        }
        .alert-success { background: #DCFCE7; color: #166534; }
        .alert-error { background: #FEE2E2; color: #991B1B; }

        .pagination-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-top: 14px;
            font-size: 13px;
            color: var(--muted);
        }
        .page-links { display: flex; gap: 6px; }
        .page-btn {
            padding: 6px 12px;
            border-radius: 999px;
            background: #EDF4F1;
            color: var(--text);
            font-weight: 700;
            font-size: 12px;
        }
        .page-btn.active { background: var(--primary); color: #fff; }
        .muted { color: var(--muted); font-size: 12.5px; }
    </style>
</head>
<body>
    <header class="topbar">
        <a href="{{ route('admin.dashboard') }}" class="brand">
            <div class="brand-badge">HC</div>
            <div>Help<span>Circle</span></div>
        </a>
        <div class="topnav-right">
            <a href="{{ route('admin.dashboard') }}" class="topnav-link">Dashboard</a>
            <a href="{{ route('admin.users') }}" class="topnav-link">Users</a>
            <a href="{{ route('admin.tasks') }}" class="topnav-link">Tasks</a>
            <a href="{{ route('admin.offers') }}" class="topnav-link">Requests</a>
            <span class="topnav-pill">Admin ({{ auth()->user()->name }})</span>
            <form method="POST" action="{{ route('admin.logout') }}" style="margin:0;">
                @csrf
                <button type="submit" class="logout-btn">Logout</button>
            </form>
        </div>
    </header>

    <div class="shell">
        <aside class="sidebar">
            <div class="sidebar-label">ADMIN MENU</div>
            <a href="{{ route('admin.dashboard') }}" class="nav-item {{ request()->routeIs('admin.dashboard') ? 'active' : '' }}">
                <span>Dashboard</span>
            </a>
            <a href="{{ route('admin.users') }}" class="nav-item {{ request()->routeIs('admin.users') ? 'active' : '' }}">
                <span>Users</span>
                <span class="nav-count">{{ $navCounts['users'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.tasks') }}" class="nav-item {{ request()->routeIs('admin.tasks') ? 'active' : '' }}">
                <span>Tasks</span>
                <span class="nav-count">{{ $navCounts['tasks_total'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.offers') }}" class="nav-item {{ request()->routeIs('admin.offers') ? 'active' : '' }}">
                <span>Help Requests</span>
                <span class="nav-count">{{ $navCounts['offers'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.ratings') }}" class="nav-item {{ request()->routeIs('admin.ratings') ? 'active' : '' }}">
                <span>Ratings</span>
                <span class="nav-count">{{ $navCounts['ratings'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.reports') }}" class="nav-item {{ request()->routeIs('admin.reports') ? 'active' : '' }}">
                <span>Reports</span>
                <span class="nav-count">{{ $navCounts['reports'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.profile') }}" class="nav-item {{ request()->routeIs('admin.profile') ? 'active' : '' }}">
                <span>Admin Profile</span>
            </a>
        </aside>

        <main class="main-col">
            @if (session('status'))
                <div class="alert alert-success">{{ session('status') }}</div>
            @endif
            @if ($errors->any())
                <div class="alert alert-error">{{ $errors->first() }}</div>
            @endif

            @yield('content')
        </main>
    </div>
</body>
</html>
