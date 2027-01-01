<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\OtpMailer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PasswordResetController extends Controller
{
    public function sendOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if ($user) {
            try {
                OtpMailer::sendForUser($user);
            } catch (\Throwable $e) {
                Log::error('OTP mail error: '.$e->getMessage());

                return response()->json([
                    'message' => 'Email service could not send OTP right now. Please try again shortly.',
                ], 502);
            }
        }

        return response()->json([
            'message' => 'If an account exists for that email, a 6-digit OTP has been sent.',
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
            'otp' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:6', 'max:100'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if (! $user) {
            return response()->json([
                'message' => 'Invalid or expired OTP.',
            ], 422);
        }

        $error = DB::transaction(function () use ($user, $validated) {
            $otpError = OtpMailer::verifyAndConsume($user, $validated['otp']);
            if ($otpError !== null) {
                return $otpError;
            }

            $user->update(['password' => $validated['password']]);
            $user->tokens()->delete();

            return null;
        });

        if ($error !== null) {
            return response()->json(['message' => $error], 422);
        }

        return response()->json([
            'message' => 'Password updated successfully. You can now log in.',
        ]);
    }
}
