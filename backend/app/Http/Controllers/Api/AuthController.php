<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\HelpCircleFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'phone' => ['required', 'digits:10', 'unique:users,phone'],
            'password' => ['required', 'string', 'min:6', 'max:100'],
            'neighborhood' => ['required', 'string', 'max:120'],
            'city' => ['required', 'string', 'max:100'],
            'pincode' => ['required', 'digits:6'],
            'bio' => ['nullable', 'string', 'max:500'],
            'accepted_terms' => ['accepted'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
        ], [
            'phone.digits' => 'Phone number must be exactly 10 digits (without +91).',
            'pincode.digits' => 'Pincode must be exactly 6 digits.',
            'accepted_terms.accepted' => 'Please confirm you are 18+ and accept the Terms & Privacy Policy.',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'password' => $validated['password'],
            'neighborhood' => $validated['neighborhood'],
            'city' => $validated['city'],
            'pincode' => $validated['pincode'],
            'bio' => $validated['bio'] ?? null,
            'latitude' => $validated['latitude'] ?? null,
            'longitude' => $validated['longitude'] ?? null,
            'terms_accepted_at' => now(),
        ]);

        $token = $user->createToken('mobile-app')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => HelpCircleFormatter::user($user, true),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'login' => ['nullable', 'string', 'max:150'],
            'email' => ['nullable', 'string', 'max:150'],
            'password' => ['required', 'string'],
        ]);

        $identifier = trim((string) ($validated['login'] ?? $validated['email'] ?? ''));

        if ($identifier === '') {
            return response()->json([
                'message' => 'Email or 10-digit phone number is required.',
            ], 422);
        }

        $user = User::where('email', $identifier)
            ->orWhere('phone', $identifier)
            ->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid credentials.',
            ], 401);
        }

        if ($user->is_blocked) {
            return response()->json([
                'message' => 'Your account has been blocked by the administrator.',
            ], 403);
        }

        $token = $user->createToken('mobile-app')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => HelpCircleFormatter::user($user, true),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logged out successfully.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => HelpCircleFormatter::user($request->user(), true),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:100'],
            'phone' => ['sometimes', 'digits:10', Rule::unique('users', 'phone')->ignore($user->id)],
            'neighborhood' => ['sometimes', 'string', 'max:120'],
            'city' => ['sometimes', 'string', 'max:100'],
            'pincode' => ['sometimes', 'digits:6'],
            'bio' => ['nullable', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
        ], [
            'phone.digits' => 'Phone number must be exactly 10 digits (without +91).',
            'pincode.digits' => 'Pincode must be exactly 6 digits.',
        ]);

        $user->update($validated);

        return response()->json([
            'user' => HelpCircleFormatter::user($user->fresh(), true),
        ]);
    }

    public function deleteAccount(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->is_admin) {
            return response()->json([
                'message' => 'Admin accounts cannot be deleted from the mobile app.',
            ], 403);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json([
            'message' => 'Your account has been permanently deleted.',
        ]);
    }

    public function showUser(User $user): JsonResponse
    {
        $ratings = $user->receivedRatings()
            ->with(['rater', 'ratee'])
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn ($rating) => HelpCircleFormatter::rating($rating))
            ->values()
            ->all();

        return response()->json([
            'user' => HelpCircleFormatter::user($user),
            'ratings' => $ratings,
        ]);
    }
}
