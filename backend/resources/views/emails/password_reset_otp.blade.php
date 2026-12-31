<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>HelpCircle Password Reset OTP</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #E8F2EE; padding: 24px; color: #132A24;">
    <div style="max-width: 480px; margin: 0 auto; background: #FFFFFF; border-radius: 18px; padding: 24px; border: 1px solid #D3E3DD;">
        <h2 style="margin-top: 0; color: #11997E;">HelpCircle Password Reset</h2>
        <p>Hi {{ $recipientName }},</p>
        <p>Use the 6-digit OTP below to reset your HelpCircle password:</p>
        <div style="background: #E0F5EE; border-radius: 12px; padding: 14px; text-align: center; margin: 18px 0;">
            <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0B6E5A;">{{ $otp }}</span>
        </div>
        <p style="font-size: 13px; color: #5C746D;">
            This OTP expires in {{ $expiresMinutes }} minutes. If you didn't request a password reset, you can safely ignore this email.
        </p>
    </div>
</body>
</html>
