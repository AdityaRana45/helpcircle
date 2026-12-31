# HelpCircle

Neighbourhood task-sharing app built with **React Native (Expo)** in `frontend/` (Claymorphism UI) and **Laravel 12** in `backend/`, ready for **Render** deployment and **Google Play Console** release builds.

No in-app payment integration is used — customers and selected helpers settle directly by cash or any offline method after task completion.

## 1. Run the Laravel Backend Locally

```bat
cd backend
php artisan migrate --seed
php artisan serve --host=0.0.0.0 --port=8000
```

Run tests:

```bat
cd backend
php artisan test
```

Seeded demo accounts (password: `password123`):
- `aarav@helpcircle.local` (`+919876543210`)
- `priya@helpcircle.local` (`+919811122233`)

Admin Panel (`http://127.0.0.1:8000/admin`):
- `adityaranacode@gmail.com` / `admin123`

## 2. Run the React Native (Expo) Frontend

In Android Studio / VS Code terminal:

```powershell
cd frontend
npm run android
```

- Android Emulator automatically connects to `http://10.0.2.2:8000/api`.
- Web (`npm run web`) automatically connects to `http://127.0.0.1:8000/api`.
- To point to Render in production, set `EXPO_PUBLIC_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api`.

## 3. Deploy Backend to Render, SMTP OTP & Google Play

- **SMTP Forgot Password OTP:** Set `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT=587`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, and `MAIL_FROM_NAME=HelpCircle` in `backend/.env` (locally) or in Render environment variables. (When `MAIL_MAILER=log` in local dev, OTP emails are written to `backend/storage/logs/laravel.log`.)
- **Render:** Push to GitHub and deploy via `render.yaml` Blueprint (Docker Web Service + PostgreSQL).
- **Google Play Console:** Configure EAS (`npx eas-cli build -p android`) or run `npx expo prebuild --platform android` and build a signed `.aab` in Android Studio.
