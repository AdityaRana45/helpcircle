<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\OfferController;
use App\Http\Controllers\Api\PasswordResetController;
use App\Http\Controllers\Api\RatingController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SupportController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok', 'app' => 'HelpCircle']));
Route::get('/categories', [TaskController::class, 'categories']);
Route::post('/support', [SupportController::class, 'store'])->middleware('throttle:10,1');

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [PasswordResetController::class, 'sendOtp'])
        ->middleware('throttle:5,1');
    Route::post('/reset-password', [PasswordResetController::class, 'resetPassword'])
        ->middleware('throttle:10,1');
});

Route::middleware(['auth:sanctum', 'not_blocked'])->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::put('/auth/me', [AuthController::class, 'updateProfile']);
    Route::delete('/auth/me', [AuthController::class, 'deleteAccount']);

    Route::get('/users/{user}', [AuthController::class, 'showUser']);

    Route::get('/tasks', [TaskController::class, 'index']);
    Route::post('/tasks', [TaskController::class, 'store']);
    Route::get('/tasks/{task}', [TaskController::class, 'show']);
    Route::post('/tasks/{task}/complete', [TaskController::class, 'complete']);
    Route::post('/tasks/{task}/cancel', [TaskController::class, 'cancel']);
    Route::post('/tasks/{task}/report', [ReportController::class, 'store']);

    Route::get('/my-offers', [OfferController::class, 'myOffers']);
    Route::post('/tasks/{task}/offers', [OfferController::class, 'store']);
    Route::post('/offers/{offer}/accept', [OfferController::class, 'accept']);
    Route::post('/offers/{offer}/decline', [OfferController::class, 'decline']);
    Route::post('/offers/{offer}/withdraw', [OfferController::class, 'withdraw']);

    Route::get('/messages/inbox', [MessageController::class, 'inbox']);
    Route::get('/tasks/{task}/messages', [MessageController::class, 'index']);
    Route::post('/tasks/{task}/messages', [MessageController::class, 'store']);

    Route::post('/tasks/{task}/ratings', [RatingController::class, 'store']);
});
