<?php

namespace Tests\Feature;

use App\Mail\PasswordResetOtpMail;
use App\Models\Report;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_admin_login(): void
    {
        $this->get('/admin')->assertRedirect('/admin/login');
        $this->get('/admin/login')->assertOk()->assertSee('HelpCircle Admin');
    }

    public function test_non_admin_user_cannot_access_admin_panel(): void
    {
        $user = User::create([
            'name' => 'Regular User',
            'email' => 'user@example.com',
            'phone' => '9800000001',
            'neighborhood' => 'Indiranagar',
            'password' => 'secret123',
            'is_admin' => false,
        ]);

        $this->post('/admin/login', [
            'email' => 'user@example.com',
            'password' => 'secret123',
        ])->assertSessionHasErrors('email');

        $this->actingAs($user)
            ->get('/admin')
            ->assertRedirect('/admin/login');
    }

    public function test_admin_can_login_block_edit_and_delete_users_and_tasks(): void
    {
        $admin = User::create([
            'name' => 'Aditya Rana',
            'email' => 'adityaranacode@gmail.com',
            'phone' => '9000000000',
            'neighborhood' => 'HQ',
            'password' => 'admin123',
            'is_admin' => true,
        ]);

        $customer = User::create([
            'name' => 'Aarav',
            'email' => 'aarav@example.com',
            'phone' => '9800000002',
            'neighborhood' => 'Indiranagar',
            'password' => 'secret123',
        ]);

        $task = Task::create([
            'customer_id' => $customer->id,
            'title' => 'Deliver groceries',
            'description' => 'Drop at front door',
            'category' => 'Delivery',
            'budget' => 200,
            'location_name' => 'Indiranagar',
            'address' => '12th Main',
            'status' => Task::STATUS_OPEN,
        ]);

        $this->post('/admin/login', [
            'email' => 'adityaranacode@gmail.com',
            'password' => 'admin123',
        ])->assertRedirect('/admin');

        $this->get('/admin')
            ->assertOk()
            ->assertSee('Welcome back, Aditya Rana')
            ->assertSee('Deliver groceries');

        $this->get('/admin/users')
            ->assertOk()
            ->assertSee('Aarav');

        // Block user -> API login rejected (403)
        $this->post("/admin/users/{$customer->id}/toggle-block")->assertRedirect();
        $this->assertDatabaseHas('users', ['id' => $customer->id, 'is_blocked' => true]);

        $this->postJson('/api/auth/login', [
            'login' => 'aarav@example.com',
            'password' => 'secret123',
        ])->assertStatus(403);

        // Unblock & edit user
        $this->put("/admin/users/{$customer->id}", [
            'name' => 'Aarav Updated',
            'email' => 'aarav@example.com',
            'phone' => '9800000002',
            'neighborhood' => 'Koramangala',
            'city' => 'Bengaluru',
            'pincode' => '560034',
            'is_blocked' => 0,
        ])->assertRedirect('/admin/users');

        $this->assertDatabaseHas('users', [
            'id' => $customer->id,
            'name' => 'Aarav Updated',
            'is_blocked' => false,
        ]);

        // Edit task
        $this->put("/admin/tasks/{$task->id}", [
            'title' => 'Deliver groceries fast',
            'category' => 'Delivery',
            'budget' => 250,
            'location_name' => 'Koramangala',
            'address' => '5th Block',
            'description' => 'Updated note',
            'status' => Task::STATUS_CLOSED,
        ])->assertRedirect('/admin/tasks');

        $this->assertDatabaseHas('tasks', [
            'id' => $task->id,
            'title' => 'Deliver groceries fast',
            'status' => Task::STATUS_CLOSED,
        ]);

        $this->get('/admin/offers')->assertOk();
        $this->get('/admin/ratings')->assertOk();
        $this->get('/admin/reports')->assertOk();
        $this->get('/admin/profile')->assertOk();
        $this->get('/privacy-policy')->assertOk()->assertSee('HelpCircle Privacy Policy');
        $this->get('/terms')->assertOk()->assertSee('HelpCircle Terms of Use');

        // Delete task and user
        $this->delete("/admin/tasks/{$task->id}")->assertRedirect();
        $this->assertDatabaseMissing('tasks', ['id' => $task->id]);

        $this->delete("/admin/users/{$customer->id}")->assertRedirect();
        $this->assertDatabaseMissing('users', ['id' => $customer->id]);
    }

    public function test_admin_password_change_requires_email_otp_and_ajax_dashboard_works(): void
    {
        Mail::fake();

        $admin = User::create([
            'name' => 'Aditya Rana',
            'email' => 'adityaranacode@gmail.com',
            'phone' => '9000000000',
            'neighborhood' => 'HQ',
            'password' => 'admin123',
            'is_admin' => true,
        ]);

        $user = User::create([
            'name' => 'Test Neighbor',
            'email' => 'neighbor@example.com',
            'phone' => '9800000099',
            'neighborhood' => 'Indiranagar',
            'password' => 'secret123',
        ]);

        $report = Report::create([
            'reporter_id' => $user->id,
            'reported_user_id' => $user->id,
            'reason' => 'Spam',
            'status' => Report::STATUS_PENDING,
        ]);

        // Forgot password OTP on admin login (validates admin-only & resets via OTP)
        $this->postJson('/admin/forgot-password/send-otp', [
            'email' => 'adityaranacode@gmail.com',
        ])->assertOk()->assertJsonFragment(['message' => 'If that email belongs to an Admin account, a 6-digit OTP has been sent.']);

        $sentOtp = null;
        Mail::assertSent(PasswordResetOtpMail::class, function (PasswordResetOtpMail $mail) use (&$sentOtp) {
            $sentOtp = $mail->otp;
            return $mail->hasTo('adityaranacode@gmail.com');
        });
        $this->assertNotNull($sentOtp);

        $this->postJson('/admin/forgot-password/reset', [
            'email' => 'adityaranacode@gmail.com',
            'otp' => $sentOtp,
            'password' => 'newAdminPass1',
            'password_confirmation' => 'newAdminPass1',
        ])->assertOk();

        $this->assertTrue(Hash::check('newAdminPass1', $admin->fresh()->password));

        // Login with new password
        $this->post('/admin/login', [
            'email' => 'adityaranacode@gmail.com',
            'password' => 'newAdminPass1',
        ])->assertRedirect('/admin');

        // Profile update WITHOUT password change succeeds without OTP
        $this->putJson('/admin/profile', [
            'name' => 'Aditya Rana',
            'email' => 'adityaranacode@gmail.com',
            'phone' => '9000000000',
        ])->assertOk()->assertJsonPath('ok', true);

        // Changing password via Edit User #1 or Admin Profile WITHOUT OTP fails (422)
        $this->putJson('/admin/profile', [
            'name' => 'Aditya Rana',
            'email' => 'adityaranacode@gmail.com',
            'phone' => '9000000000',
            'password' => 'blockedNoOtp',
            'password_confirmation' => 'blockedNoOtp',
        ])->assertStatus(422);

        $this->putJson("/admin/users/{$admin->id}", [
            'name' => 'Aditya Rana',
            'email' => 'adityaranacode@gmail.com',
            'phone' => '9000000000',
            'password' => 'blockedNoOtp',
        ])->assertStatus(422);

        // Send OTP via Edit Admin User endpoint -> then update succeeds
        $this->postJson("/admin/users/{$admin->id}/send-otp")->assertOk()->assertJsonPath('ok', true);
        Mail::assertSent(PasswordResetOtpMail::class, function (PasswordResetOtpMail $mail) use (&$sentOtp) {
            $sentOtp = $mail->otp;
            return true;
        });

        $this->putJson("/admin/users/{$admin->id}", [
            'name' => 'Aditya Rana',
            'email' => 'adityaranacode@gmail.com',
            'phone' => '9000000000',
            'password' => 'finalAdminPass2',
            'otp' => $sentOtp,
        ])->assertOk()->assertJsonPath('ok', true);

        $this->assertTrue(Hash::check('finalAdminPass2', $admin->fresh()->password));

        // AJAX dashboard stats & report review & user toggle-block
        $this->getJson('/admin/dashboard/stats')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('stats.pending_reports', 1);

        $this->postJson("/admin/reports/{$report->id}/review")
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('navCounts.reports', 0);

        $this->postJson("/admin/users/{$user->id}/toggle-block")
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('is_blocked', true);

        // Contact Us / Support query from mobile API -> appears in Admin Panel & resolves/deletes via AJAX
        $supportRes = $this->postJson('/api/support', [
            'email' => 'neighbor@example.com',
            'phone' => '9800000099',
            'message' => 'Need help updating my neighborhood address.',
        ])->assertCreated()->assertJsonPath('support_message.status', 'open');

        $supportId = $supportRes->json('support_message.id');

        $this->get('/admin/support')
            ->assertOk()
            ->assertSee('Need help updating my neighborhood address.');

        $this->postJson("/admin/support/{$supportId}/resolve")
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('navCounts.support', 0);

        $this->deleteJson("/admin/support/{$supportId}")
            ->assertOk()
            ->assertJsonPath('ok', true);

        $this->assertDatabaseMissing('support_messages', ['id' => $supportId]);
    }
}
