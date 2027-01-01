<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\OtpMailer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\View\View;

class AdminAuthController extends Controller
{
    public function showLogin(Request $request): View|RedirectResponse
    {
        if ($request->user()?->is_admin) {
            return redirect()->route('admin.dashboard');
        }

        return view('admin.login');
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            return back()
                ->withInput($request->only('email'))
                ->withErrors(['email' => 'Invalid email or password.']);
        }

        $request->session()->regenerate();

        if (! Auth::user()->is_admin) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return back()
                ->withInput($request->only('email'))
                ->withErrors(['email' => 'This account does not have admin access.']);
        }

        return redirect()->intended(route('admin.dashboard'));
    }

    public function sendForgotOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
        ]);

        $email = strtolower(trim($validated['email']));
        $admin = User::whereRaw('LOWER(email) = ?', [$email])
            ->where('is_admin', true)
            ->first();

        if ($admin) {
            try {
                OtpMailer::sendForUser($admin, 'HelpCircle Admin Password Reset OTP');
            } catch (\Throwable $e) {
                Log::error('Admin forgot OTP error: '.$e->getMessage());

                return response()->json([
                    'message' => 'Could not send OTP email right now. Please try again shortly.',
                ], 502);
            }
        }

        return response()->json([
            'message' => 'If that email belongs to an Admin account, a 6-digit OTP has been sent.',
        ]);
    }

    public function resetForgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
            'otp' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:6', 'max:100', 'confirmed'],
        ]);

        $email = strtolower(trim($validated['email']));
        $admin = User::whereRaw('LOWER(email) = ?', [$email])
            ->where('is_admin', true)
            ->first();

        if (! $admin) {
            return response()->json([
                'message' => 'Invalid or expired OTP.',
            ], 422);
        }

        $error = DB::transaction(function () use ($admin, $validated) {
            $otpError = OtpMailer::verifyAndConsume($admin, $validated['otp']);
            if ($otpError !== null) {
                return $otpError;
            }

            $admin->update(['password' => $validated['password']]);

            return null;
        });

        if ($error !== null) {
            return response()->json(['message' => $error], 422);
        }

        return response()->json([
            'message' => 'Admin password reset! You can now sign in with your new password.',
        ]);
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('admin.login')->with('status', 'Logged out successfully.');
    }
}
