<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'HelpCircle Admin')</title>
    <link rel="stylesheet" href="https://cdn.datatables.net/1.13.8/css/jquery.dataTables.min.css">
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
            position: sticky;
            top: 0;
            z-index: 40;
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
            gap: 16px;
            font-size: 13.5px;
            font-weight: 600;
            flex-wrap: wrap;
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
            max-width: 1380px;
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
            position: sticky;
            top: 76px;
        }
        @media (max-width: 900px) {
            .sidebar { position: static; }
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
            margin-bottom: 8px;
        }
        .hero-title { margin: 0 0 4px; font-size: 24px; font-weight: 800; }
        .hero-sub { margin: 0; font-size: 14px; color: var(--muted); }

        /* KPI Grid */
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
            gap: 14px;
        }
        .stat-card {
            background: var(--surface);
            border-radius: 20px;
            padding: 18px;
            box-shadow: var(--shadow);
            border: 1px solid rgba(255,255,255,0.9);
            transition: transform 0.15s ease;
        }
        .stat-card:hover { transform: translateY(-2px); }
        .stat-label { font-size: 12.5px; font-weight: 700; color: var(--muted); }
        .stat-value { font-size: 28px; font-weight: 900; margin-top: 6px; color: var(--text); }
        .stat-sub { font-size: 12px; color: var(--muted); margin-top: 4px; font-weight: 600; }
        .stat-accent { color: var(--primary); }
        .stat-danger { color: var(--danger-text); }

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
            margin-bottom: 14px;
            align-items: center;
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
        .input:focus, .select:focus {
            border-color: var(--primary);
            background: #FFFFFF;
        }
        .input-search { flex: 1; min-width: 220px; }
        .btn {
            border: none;
            border-radius: 999px;
            padding: 9px 16px;
            font-size: 12.5px;
            font-weight: 700;
            cursor: pointer;
            transition: opacity 0.15s, background 0.15s;
            display: inline-flex;
            align-items: center;
            gap: 6px;
        }
        .btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .btn-primary { background: var(--primary); color: #fff; }
        .btn-primary:hover:not(:disabled) { background: var(--primary-dark); }
        .btn-soft { background: #E4EFEA; color: var(--text); }
        .btn-soft:hover:not(:disabled) { background: #D4E6DF; }
        .btn-danger { background: var(--danger-bg); color: var(--danger-text); }
        .btn-danger:hover:not(:disabled) { background: #FECACA; }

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
        tbody tr:hover { background: #F2F9F6; }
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
        .muted { color: var(--muted); font-size: 12.5px; }

        /* Clay DataTables Styling */
        .dataTables_wrapper .dataTables_filter input,
        .dataTables_wrapper .dataTables_length select {
            background: #EDF4F1;
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 7px 12px;
            font-size: 13px;
            color: var(--text);
            outline: none;
            margin: 0 6px;
        }
        .dataTables_wrapper .dataTables_filter input:focus {
            border-color: var(--primary);
            background: #FFFFFF;
        }
        .dataTables_wrapper .dataTables_info,
        .dataTables_wrapper .dataTables_length,
        .dataTables_wrapper .dataTables_filter {
            font-size: 13px;
            color: var(--muted);
            font-weight: 600;
            margin-bottom: 10px;
        }
        .dataTables_wrapper .dataTables_paginate {
            margin-top: 12px;
            font-size: 12.5px;
        }
        .dataTables_wrapper .dataTables_paginate .paginate_button {
            border-radius: 999px !important;
            border: none !important;
            padding: 5px 12px !important;
            margin: 0 2px !important;
            font-weight: 700;
            color: var(--text) !important;
            background: #EDF4F1 !important;
        }
        .dataTables_wrapper .dataTables_paginate .paginate_button.current,
        .dataTables_wrapper .dataTables_paginate .paginate_button.current:hover {
            background: var(--primary) !important;
            color: #fff !important;
        }
        .dataTables_wrapper .dataTables_paginate .paginate_button:hover:not(.disabled):not(.current) {
            background: #D4E6DF !important;
            color: var(--text) !important;
        }
        table.dataTable.no-footer {
            border-bottom: 1px solid var(--border);
        }

        /* Toast Banner */
        #hcToast {
            position: fixed;
            top: 76px;
            right: 24px;
            z-index: 9999;
            min-width: 260px;
            max-width: 420px;
            padding: 13px 18px;
            border-radius: 16px;
            font-size: 13.5px;
            font-weight: 700;
            box-shadow: 0 14px 30px rgba(15, 23, 42, 0.18);
            display: none;
        }
        #hcToast.toast-ok { background: #DCFCE7; color: #166534; border: 1px solid #86EFAC; }
        #hcToast.toast-err { background: #FEE2E2; color: #991B1B; border: 1px solid #FCA5A5; }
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
            <a href="{{ route('admin.profile') }}" class="topnav-pill" id="topbarAdminName">Admin ({{ auth()->user()->name }})</a>
            <form method="POST" action="{{ route('admin.logout') }}" style="margin:0;">
                @csrf
                <button type="submit" class="logout-btn">Logout</button>
            </form>
        </div>
    </header>

    <div id="hcToast" role="status" aria-live="polite"></div>

    <div class="shell">
        <aside class="sidebar">
            <div class="sidebar-label">ADMIN MENU</div>
            <a href="{{ route('admin.dashboard') }}" class="nav-item {{ request()->routeIs('admin.dashboard') ? 'active' : '' }}">
                <span>Dashboard</span>
            </a>
            <a href="{{ route('admin.users') }}" class="nav-item {{ request()->routeIs('admin.users*') ? 'active' : '' }}">
                <span>Users</span>
                <span class="nav-count" data-nav-count="users">{{ $navCounts['users'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.tasks') }}" class="nav-item {{ request()->routeIs('admin.tasks*') ? 'active' : '' }}">
                <span>Tasks</span>
                <span class="nav-count" data-nav-count="tasks_total">{{ $navCounts['tasks_total'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.offers') }}" class="nav-item {{ request()->routeIs('admin.offers') ? 'active' : '' }}">
                <span>Help Requests</span>
                <span class="nav-count" data-nav-count="offers">{{ $navCounts['offers'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.ratings') }}" class="nav-item {{ request()->routeIs('admin.ratings') ? 'active' : '' }}">
                <span>Ratings</span>
                <span class="nav-count" data-nav-count="ratings">{{ $navCounts['ratings'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.reports') }}" class="nav-item {{ request()->routeIs('admin.reports') ? 'active' : '' }}">
                <span>Reports</span>
                <span class="nav-count" data-nav-count="reports">{{ $navCounts['reports'] ?? 0 }}</span>
            </a>
            <a href="{{ route('admin.support') }}" class="nav-item {{ request()->routeIs('admin.support*') ? 'active' : '' }}">
                <span>Support</span>
                <span class="nav-count" data-nav-count="support">{{ $navCounts['support'] ?? 0 }}</span>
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

    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
    <script src="https://cdn.datatables.net/1.13.8/js/jquery.dataTables.min.js"></script>
    <script>
    (function () {
        if (!window.jQuery) return;
        const $ = window.jQuery;
        const csrfToken = $('meta[name="csrf-token"]').attr('content');

        $.ajaxSetup({
            headers: {
                'X-CSRF-TOKEN': csrfToken,
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            }
        });

        let toastTimer = null;
        window.hcToast = function (msg, isError) {
            const $t = $('#hcToast');
            $t.removeClass('toast-ok toast-err')
              .addClass(isError ? 'toast-err' : 'toast-ok')
              .text(msg)
              .stop(true, true)
              .fadeIn(140);
            clearTimeout(toastTimer);
            toastTimer = setTimeout(function () { $t.fadeOut(220); }, 3800);
        };

        window.hcUpdateNavCounts = function (counts) {
            if (!counts) return;
            Object.keys(counts).forEach(function (key) {
                $('[data-nav-count="' + key + '"]').text(counts[key]);
            });
        };

        window.hcErrorMessage = function (xhr, fallback) {
            const json = xhr && xhr.responseJSON;
            if (json) {
                if (json.errors) {
                    const firstKey = Object.keys(json.errors)[0];
                    if (firstKey && json.errors[firstKey][0]) return json.errors[firstKey][0];
                }
                if (json.message) return json.message;
            }
            return fallback || 'Request failed. Please try again.';
        };

        $(function () {
            if ($.fn && $.fn.DataTable) {
                $('table.hc-datatable').each(function () {
                    const $tbl = $(this);
                    if ($tbl.find('tbody tr[data-empty-row]').length > 0) return;
                    const pageLen = parseInt($tbl.data('page-length') || '10', 10);
                    $tbl.DataTable({
                        pageLength: pageLen,
                        lengthMenu: [[10, 25, 50, 100], [10, 25, 50, 100]],
                        order: [[0, 'desc']],
                        language: {
                            search: '',
                            searchPlaceholder: 'Instant filter rows...',
                            lengthMenu: 'Show _MENU_'
                        },
                        columnDefs: [
                            { orderable: false, targets: 'no-sort' }
                        ]
                    });
                });
            }

            // AJAX Block / Unblock toggle
            $(document).on('click', '[data-ajax-toggle-block]', function (e) {
                e.preventDefault();
                const $btn = $(this);
                const url = $btn.data('url');
                const $row = $btn.closest('tr');
                $btn.prop('disabled', true);

                $.post(url)
                    .done(function (res) {
                        const blocked = !!res.is_blocked;
                        const $statusCell = $row.find('[data-user-status]');
                        if ($statusCell.length) {
                            $statusCell.html(
                                blocked
                                    ? '<span class="status-pill s-cancelled">Blocked</span>'
                                    : '<span class="status-pill s-open">Active</span>'
                            );
                        }
                        if ($btn.data('keep-danger')) {
                            $btn.text(blocked ? 'Unblock User' : 'Block User');
                        } else {
                            $btn.toggleClass('btn-primary', blocked)
                                .toggleClass('btn-soft', !blocked)
                                .text(blocked ? 'Unblock' : 'Block');
                        }
                        window.hcUpdateNavCounts(res.navCounts);
                        window.hcToast(res.message || 'User status updated.');
                    })
                    .fail(function (xhr) {
                        window.hcToast(window.hcErrorMessage(xhr, 'Could not update user status.'), true);
                    })
                    .always(function () {
                        $btn.prop('disabled', false);
                    });
            });

            // AJAX Delete row (Users, Tasks, Ratings)
            $(document).on('click', '[data-ajax-delete]', function (e) {
                e.preventDefault();
                const $btn = $(this);
                const promptText = $btn.data('confirm') || 'Are you sure you want to delete this item?';
                if (!window.confirm(promptText)) return;

                const url = $btn.data('url');
                const $tr = $btn.closest('tr');
                const $table = $tr.closest('table');
                $btn.prop('disabled', true);

                $.ajax({ url: url, method: 'DELETE' })
                    .done(function (res) {
                        if ($.fn && $.fn.DataTable && $.fn.DataTable.isDataTable($table[0])) {
                            $table.DataTable().row($tr).remove().draw(false);
                        } else {
                            $tr.fadeOut(180, function () { $tr.remove(); });
                        }
                        window.hcUpdateNavCounts(res.navCounts);
                        window.hcToast(res.message || 'Deleted successfully.');
                    })
                    .fail(function (xhr) {
                        $btn.prop('disabled', false);
                        window.hcToast(window.hcErrorMessage(xhr, 'Delete failed.'), true);
                    });
            });

            // AJAX Mark Report Reviewed / Support Resolved
            $(document).on('click', '[data-ajax-review-report], [data-ajax-resolve-support]', function (e) {
                e.preventDefault();
                const $btn = $(this);
                const url = $btn.data('url');
                const isSupport = $btn.is('[data-ajax-resolve-support]');
                const $tr = $btn.closest('tr');
                $btn.prop('disabled', true);

                $.post(url)
                    .done(function (res) {
                        const targetCell = isSupport ? '[data-support-status]' : '[data-report-status]';
                        const badgeText = isSupport ? 'resolved' : 'reviewed';
                        $tr.find(targetCell).html('<span class="status-pill s-open">' + badgeText + '</span>');
                        $btn.fadeOut(150, function () { $btn.remove(); });
                        window.hcUpdateNavCounts(res.navCounts);
                        window.hcToast(res.message || 'Status updated.');
                    })
                    .fail(function (xhr) {
                        $btn.prop('disabled', false);
                        window.hcToast(window.hcErrorMessage(xhr, 'Could not update status.'), true);
                    });
            });
        });
    })();
    </script>
    @stack('scripts')
</body>
</html>
