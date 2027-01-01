<?php

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\AdminPanelController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => redirect()->route('admin.dashboard'));
Route::view('/privacy-policy', 'legal.privacy')->name('legal.privacy');
Route::view('/terms', 'legal.terms')->name('legal.terms');

Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/login', [AdminAuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AdminAuthController::class, 'login'])->name('login.submit');
    Route::post('/forgot-password/send-otp', [AdminAuthController::class, 'sendForgotOtp'])->name('forgot.send-otp');
    Route::post('/forgot-password/reset', [AdminAuthController::class, 'resetForgotPassword'])->name('forgot.reset');

    Route::middleware(['auth', 'admin'])->group(function () {
        Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');

        Route::get('/', [AdminPanelController::class, 'dashboard'])->name('dashboard');
        Route::get('/dashboard/stats', [AdminPanelController::class, 'dashboardStats'])->name('dashboard.stats');
        Route::get('/users', [AdminPanelController::class, 'users'])->name('users');
        Route::get('/users/{user}/edit', [AdminPanelController::class, 'editUser'])->name('users.edit');
        Route::post('/users/{user}/send-otp', [AdminPanelController::class, 'sendUserOtp'])->name('users.send-otp');
        Route::put('/users/{user}', [AdminPanelController::class, 'updateUser'])->name('users.update');
        Route::post('/users/{user}/toggle-block', [AdminPanelController::class, 'toggleBlockUser'])->name('users.toggle-block');
        Route::delete('/users/{user}', [AdminPanelController::class, 'destroyUser'])->name('users.destroy');

        Route::get('/tasks', [AdminPanelController::class, 'tasks'])->name('tasks');
        Route::get('/tasks/{task}/edit', [AdminPanelController::class, 'editTask'])->name('tasks.edit');
        Route::put('/tasks/{task}', [AdminPanelController::class, 'updateTask'])->name('tasks.update');
        Route::delete('/tasks/{task}', [AdminPanelController::class, 'destroyTask'])->name('tasks.destroy');

        Route::get('/offers', [AdminPanelController::class, 'offers'])->name('offers');

        Route::get('/ratings', [AdminPanelController::class, 'ratings'])->name('ratings');
        Route::delete('/ratings/{rating}', [AdminPanelController::class, 'destroyRating'])->name('ratings.destroy');

        Route::get('/reports', [AdminPanelController::class, 'reports'])->name('reports');
        Route::post('/reports/{report}/review', [AdminPanelController::class, 'reviewReport'])->name('reports.review');

        Route::get('/support', [AdminPanelController::class, 'support'])->name('support');
        Route::post('/support/{supportMessage}/resolve', [AdminPanelController::class, 'resolveSupport'])->name('support.resolve');
        Route::delete('/support/{supportMessage}', [AdminPanelController::class, 'destroySupport'])->name('support.destroy');

        Route::get('/profile', [AdminPanelController::class, 'profile'])->name('profile');
        Route::post('/profile/send-otp', [AdminPanelController::class, 'sendProfileOtp'])->name('profile.send-otp');
        Route::put('/profile', [AdminPanelController::class, 'updateProfile'])->name('profile.update');
    });
});
