<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\PasswordResetOtpMail;
use App\Models\PasswordResetOtp;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class PasswordResetController extends Controller
{
    private const OTP_TTL_MINUTES = 10;
    private const MAX_ATTEMPTS = 5;

    public function sendOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:150'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if ($user) {
            $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

            DB::transaction(function () use ($user, $otp) {
                PasswordResetOtp::where('email', $user->email)
                    ->whereNull('used_at')
                    ->update(['used_at' => now()]);

                PasswordResetOtp::create([
                    'email' => $user->email,
                    'otp_hash' => Hash::make($otp),
                    'expires_at' => now()->addMinutes(self::OTP_TTL_MINUTES),
                ]);
            });

            try {
                $webhookUrl = trim((string) config('services.mail_webhook.url', ''));
                $brevoKey = trim((string) config('services.brevo.key', ''));
                $html = view('emails.password_reset_otp', [
                    'otp' => $otp,
                    'recipientName' => $user->name,
                    'expiresMinutes' => self::OTP_TTL_MINUTES,
                ])->render();

                if ($webhookUrl !== '') {
                    $resp = Http::timeout(12)
                        ->withHeaders(['Accept' => 'application/json'])
                        ->post($webhookUrl, [
                            'secret' => trim((string) config('services.mail_webhook.secret', '')),
                            'to' => $user->email,
                            'name' => $user->name,
                            'subject' => 'Your HelpCircle Password Reset OTP',
                            'html' => $html,
                            'text' => "Hi {$user->name}, your HelpCircle OTP is {$otp}. It expires in ".self::OTP_TTL_MINUTES.' minutes.',
                        ]);

                    if ($resp->failed() || ($resp->json('ok') === false)) {
                        Log::error('Mail webhook OTP send failed', ['status' => $resp->status(), 'body' => $resp->body()]);
                        return response()->json([
                            'message' => 'Could not send OTP email right now. Please try again shortly.',
                        ], 502);
                    }
                } elseif ($brevoKey !== '') {
                    $resp = Http::timeout(12)
                        ->withHeaders([
                            'api-key' => $brevoKey,
                            'Accept' => 'application/json',
                        ])
                        ->post('https://api.brevo.com/v3/smtp/email', [
                            'sender' => [
                                'name' => config('mail.from.name', 'HelpCircle'),
                                'email' => config('mail.from.address', 'adityaranacode@gmail.com'),
                            ],
                            'to' => [
                                ['email' => $user->email, 'name' => $user->name],
                            ],
                            'subject' => 'Your HelpCircle Password Reset OTP',
                            'htmlContent' => $html,
                        ]);

                    if ($resp->failed()) {
                        Log::error('Brevo OTP send failed', ['status' => $resp->status(), 'body' => $resp->body()]);
                        return response()->json([
                            'message' => 'Could not send OTP email right now. Please try again shortly.',
                        ], 502);
                    }
                } else {
                    Mail::to($user->email)->send(
                        new PasswordResetOtpMail($otp, $user->name, self::OTP_TTL_MINUTES)
                    );
                }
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

        $record = PasswordResetOtp::where('email', $user->email)
            ->whereNull('used_at')
            ->latest('id')
            ->first();

        if (! $record || $record->expires_at->isPast()) {
            return response()->json([
                'message' => 'Invalid or expired OTP. Please request a new one.',
            ], 422);
        }

        if ($record->attempts >= self::MAX_ATTEMPTS) {
            $record->update(['used_at' => now()]);

            return response()->json([
                'message' => 'Too many incorrect attempts. Please request a new OTP.',
            ], 422);
        }

        if (! Hash::check($validated['otp'], $record->otp_hash)) {
            $record->increment('attempts');

            return response()->json([
                'message' => 'Incorrect OTP. Please check your email and try again.',
            ], 422);
        }

        DB::transaction(function () use ($user, $record, $validated) {
            $user->update(['password' => $validated['password']]);
            $record->update(['used_at' => now()]);
            $user->tokens()->delete();
        });

        return response()->json([
            'message' => 'Password updated successfully. You can now log in.',
        ]);
    }
}
