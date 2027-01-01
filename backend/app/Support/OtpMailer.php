<?php

namespace App\Support;

use App\Mail\PasswordResetOtpMail;
use App\Models\PasswordResetOtp;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OtpMailer
{
    public const OTP_TTL_MINUTES = 10;
    public const MAX_ATTEMPTS = 5;

    /**
     * Generate a 6-digit OTP, invalidate previous unused OTPs for the user,
     * and deliver it via Webhook (HTTPS), Brevo API, or default Laravel Mail.
     *
     * @throws \RuntimeException when email delivery fails
     */
    public static function sendForUser(User $user, string $subject = 'Your HelpCircle Password Reset OTP'): void
    {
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
                    'subject' => $subject,
                    'html' => $html,
                    'text' => "Hi {$user->name}, your HelpCircle OTP is {$otp}. It expires in ".self::OTP_TTL_MINUTES.' minutes.',
                ]);

            if ($resp->failed() || ($resp->json('ok') === false)) {
                Log::error('Mail webhook OTP send failed', ['status' => $resp->status(), 'body' => $resp->body()]);
                throw new \RuntimeException('Could not send OTP email right now. Please try again shortly.');
            }

            return;
        }

        if ($brevoKey !== '') {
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
                    'subject' => $subject,
                    'htmlContent' => $html,
                ]);

            if ($resp->failed()) {
                Log::error('Brevo OTP send failed', ['status' => $resp->status(), 'body' => $resp->body()]);
                throw new \RuntimeException('Could not send OTP email right now. Please try again shortly.');
            }

            return;
        }

        Mail::to($user->email)->send(
            new PasswordResetOtpMail($otp, $user->name, self::OTP_TTL_MINUTES)
        );
    }

    /**
     * Verify and consume an active OTP for the user, returning null on success or an error message on failure.
     */
    public static function verifyAndConsume(User $user, string $otp): ?string
    {
        $record = PasswordResetOtp::where('email', $user->email)
            ->whereNull('used_at')
            ->latest('id')
            ->first();

        if (! $record || $record->expires_at->isPast()) {
            return 'Invalid or expired OTP. Please request a new OTP.';
        }

        if ($record->attempts >= self::MAX_ATTEMPTS) {
            $record->update(['used_at' => now()]);
            return 'Too many incorrect OTP attempts. Please request a new OTP.';
        }

        if (! Hash::check($otp, $record->otp_hash)) {
            $record->increment('attempts');
            return 'Incorrect OTP. Please check your email and try again.';
        }

        $record->update(['used_at' => now()]);

        return null;
    }
}
