<?php

namespace Tests\Feature;

use App\Mail\PasswordResetOtpMail;
use App\Models\Task;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class HelpCircleFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_and_categories_endpoints(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertJson(['status' => 'ok', 'app' => 'HelpCircle']);

        $this->getJson('/api/categories')
            ->assertOk()
            ->assertJson(['categories' => Task::CATEGORIES]);
    }

    public function test_complete_neighbourhood_task_lifecycle(): void
    {
        $customerRes = $this->postJson('/api/auth/register', [
            'name' => 'Customer One',
            'email' => 'customer@example.com',
            'phone' => '9900000001',
            'password' => 'secret123',
            'neighborhood' => 'Koramangala',
            'city' => 'Bengaluru',
            'pincode' => '560034',
            'accepted_terms' => true,
            'latitude' => 12.9352,
            'longitude' => 77.6245,
        ])->assertCreated();

        $customerToken = $customerRes->json('token');
        $customerId = $customerRes->json('user.id');

        $helper1Res = $this->postJson('/api/auth/register', [
            'name' => 'Helper One',
            'email' => 'helper1@example.com',
            'phone' => '9900000002',
            'password' => 'secret123',
            'neighborhood' => 'Koramangala',
            'city' => 'Bengaluru',
            'pincode' => '560034',
            'accepted_terms' => true,
            'latitude' => 12.9360,
            'longitude' => 77.6250,
        ])->assertCreated();

        $helper1Token = $helper1Res->json('token');
        $helper1Id = $helper1Res->json('user.id');

        $helper2Res = $this->postJson('/api/auth/register', [
            'name' => 'Helper Two',
            'email' => 'helper2@example.com',
            'phone' => '9900000003',
            'password' => 'secret123',
            'neighborhood' => 'HSR Layout',
            'city' => 'Bengaluru',
            'pincode' => '560102',
            'accepted_terms' => true,
        ])->assertCreated();

        $helper2Token = $helper2Res->json('token');

        $this->postJson('/api/auth/login', [
            'login' => '9900000002',
            'password' => 'secret123',
        ])->assertOk()->assertJsonPath('user.id', $helper1Id);

        $taskRes = $this->asUserToken($customerToken)->postJson('/api/tasks', [
            'title' => 'Help move study desk',
            'description' => 'Need help moving a wooden study desk to the next room.',
            'category' => 'Moving',
            'budget' => 500,
            'location_name' => 'Koramangala',
            'address' => 'Flat 102, 4th Block',
            'landmark' => 'Near BDA Complex',
        ])->assertCreated();

        $taskId = $taskRes->json('task.id');
        $this->assertEquals(Task::STATUS_OPEN, $taskRes->json('task.status'));
        $this->assertStringContainsString('https://www.google.com/maps/search/?api=1&query=', (string) $taskRes->json('task.map_url'));

        $browseRes = $this->asUserToken($helper1Token)->getJson('/api/tasks?status=open')
            ->assertOk();
        $this->assertArrayNotHasKey('phone', $browseRes->json('tasks.0.customer'));

        $this->asUserToken($customerToken)->postJson("/api/tasks/{$taskId}/offers", [
            'amount' => 450,
            'message' => 'My own task',
        ])->assertStatus(422);

        $offer1Res = $this->asUserToken($helper1Token)->postJson("/api/tasks/{$taskId}/offers", [
            'amount' => 450,
            'message' => 'I have tools and can come at 5 PM.',
        ])->assertCreated();
        $offer1Id = $offer1Res->json('offer.id');

        $offer2Res = $this->asUserToken($helper2Token)->postJson("/api/tasks/{$taskId}/offers", [
            'amount' => 480,
            'message' => 'Available tomorrow morning.',
        ])->assertCreated();
        $offer2Id = $offer2Res->json('offer.id');

        $this->asUserToken($helper1Token)->postJson("/api/tasks/{$taskId}/offers", [
            'amount' => 400,
            'message' => 'Duplicate',
        ])->assertStatus(422);

        $this->asUserToken($helper1Token)->getJson("/api/tasks/{$taskId}/messages")
            ->assertStatus(403);

        $this->asUserToken($customerToken)->postJson("/api/offers/{$offer1Id}/accept")
            ->assertOk()
            ->assertJsonPath('task.status', Task::STATUS_ASSIGNED)
            ->assertJsonPath('task.pending_offers_count', 0)
            ->assertJsonPath('task.selected_helper_id', $helper1Id)
            ->assertJsonPath('task.agreed_amount', 450)
            ->assertJsonPath('task.selected_helper.phone', '9900000002');

        $this->assertDatabaseHas('offers', ['id' => $offer1Id, 'status' => 'accepted']);
        $this->assertDatabaseHas('offers', ['id' => $offer2Id, 'status' => 'declined']);

        $this->asUserToken($helper2Token)->getJson("/api/tasks/{$taskId}/messages")
            ->assertStatus(403);

        $this->asUserToken($helper1Token)->getJson("/api/tasks/{$taskId}")
            ->assertOk()
            ->assertJsonPath('task.customer.phone', '9900000001')
            ->assertJsonPath('task.permissions.can_chat', true)
            ->assertJsonPath('task.permissions.can_call', true);

        $this->asUserToken($customerToken)->postJson("/api/tasks/{$taskId}/messages", [
            'body' => 'Hi! Gate code is 1234.',
        ])->assertCreated();

        $this->asUserToken($helper1Token)->postJson("/api/tasks/{$taskId}/messages", [
            'body' => 'Got it, on my way!',
        ])->assertCreated();

        $this->asUserToken($customerToken)->getJson('/api/messages/inbox')
            ->assertOk()
            ->assertJsonPath('total_unread', 1)
            ->assertJsonPath('conversations.0.latest_message.body', 'Got it, on my way!');

        $this->asUserToken($helper1Token)->getJson("/api/tasks/{$taskId}/messages")
            ->assertOk()
            ->assertJsonCount(2, 'messages');

        $this->asUserToken($customerToken)->getJson("/api/tasks/{$taskId}/messages")
            ->assertOk()
            ->assertJsonCount(2, 'messages');

        $this->asUserToken($customerToken)->getJson('/api/messages/inbox')
            ->assertOk()
            ->assertJsonPath('total_unread', 0);

        $this->asUserToken($helper1Token)->postJson("/api/tasks/{$taskId}/complete")
            ->assertStatus(403);

        $this->asUserToken($customerToken)->postJson("/api/tasks/{$taskId}/complete")
            ->assertOk()
            ->assertJsonPath('task.status', Task::STATUS_COMPLETED);

        $this->assertDatabaseHas('users', [
            'id' => $helper1Id,
            'completed_tasks_count' => 1,
        ]);

        $rateRes = $this->asUserToken($customerToken)->postJson("/api/tasks/{$taskId}/ratings", [
            'stars' => 5,
            'comment' => 'Fast and polite, paid cash on completion!',
        ])->assertCreated();

        $this->assertEquals(Task::STATUS_CLOSED, $rateRes->json('task.status'));
        $this->assertFalse($rateRes->json('task.permissions.can_chat'));
        $this->assertFalse($rateRes->json('task.permissions.can_call'));

        $this->asUserToken($customerToken)->postJson("/api/tasks/{$taskId}/messages", [
            'body' => 'Trying to message after closed',
        ])->assertStatus(403);

        $this->asUserToken($customerToken)->getJson('/api/messages/inbox')
            ->assertOk()
            ->assertJsonCount(0, 'conversations');

        $this->assertDatabaseHas('users', [
            'id' => $helper1Id,
            'rating_avg' => 5,
            'rating_count' => 1,
        ]);

        $this->asUserToken($customerToken)->postJson("/api/tasks/{$taskId}/ratings", [
            'stars' => 4,
        ])->assertStatus(422);

        $this->asUserToken($helper1Token)->postJson("/api/tasks/{$taskId}/ratings", [
            'stars' => 5,
            'comment' => 'Great neighbor!',
        ])->assertCreated();

        $this->assertDatabaseHas('users', [
            'id' => $customerId,
            'rating_avg' => 5,
            'rating_count' => 1,
        ]);
    }

    public function test_forgot_password_otp_via_mail_and_reset(): void
    {
        Mail::fake();

        $this->postJson('/api/auth/register', [
            'name' => 'Reset User',
            'email' => 'reset@example.com',
            'phone' => '9900000099',
            'password' => 'oldpass123',
            'neighborhood' => 'Indiranagar',
            'city' => 'Bengaluru',
            'pincode' => '560038',
            'accepted_terms' => true,
        ])->assertCreated();

        $this->postJson('/api/auth/forgot-password', [
            'email' => 'reset@example.com',
        ])->assertOk();

        $capturedOtp = null;
        Mail::assertSent(PasswordResetOtpMail::class, function (PasswordResetOtpMail $mail) use (&$capturedOtp) {
            $capturedOtp = $mail->otp;

            return $mail->hasTo('reset@example.com') && strlen($mail->otp) === 6;
        });

        $this->assertNotNull($capturedOtp);

        // Wrong OTP fails
        $this->postJson('/api/auth/reset-password', [
            'email' => 'reset@example.com',
            'otp' => '000000' === $capturedOtp ? '111111' : '000000',
            'password' => 'newpass123',
        ])->assertStatus(422);

        // Correct OTP resets password
        $this->postJson('/api/auth/reset-password', [
            'email' => 'reset@example.com',
            'otp' => $capturedOtp,
            'password' => 'newpass123',
        ])->assertOk();

        // Old password fails, new password succeeds
        $this->postJson('/api/auth/login', [
            'login' => 'reset@example.com',
            'password' => 'oldpass123',
        ])->assertStatus(401);

        $this->postJson('/api/auth/login', [
            'login' => 'reset@example.com',
            'password' => 'newpass123',
        ])->assertOk();

        config(['services.brevo.key' => 'test-brevo-key']);
        Http::fake([
            'https://api.brevo.com/v3/smtp/email' => Http::response(['messageId' => '<abc@brevo>'], 201),
        ]);

        $this->postJson('/api/auth/forgot-password', [
            'email' => 'reset@example.com',
        ])->assertOk();

        Http::assertSent(fn ($req) => $req->url() === 'https://api.brevo.com/v3/smtp/email'
            && $req->hasHeader('api-key', 'test-brevo-key')
            && $req['to'][0]['email'] === 'reset@example.com');

        config([
            'services.brevo.key' => null,
            'services.mail_webhook.url' => 'https://script.google.com/macros/s/fake/exec',
            'services.mail_webhook.secret' => 'hc-secret',
        ]);
        Http::fake([
            'https://script.google.com/macros/s/fake/exec' => Http::response(['ok' => true], 200),
        ]);

        $this->postJson('/api/auth/forgot-password', [
            'email' => 'reset@example.com',
        ])->assertOk();

        Http::assertSent(fn ($req) => $req->url() === 'https://script.google.com/macros/s/fake/exec'
            && $req['secret'] === 'hc-secret'
            && $req['to'] === 'reset@example.com');
    }

    public function test_phone_must_be_10_digits_and_compliance_endpoints_work(): void
    {
        // Reject +91 prefix and require 10 digits + terms
        $this->postJson('/api/auth/register', [
            'name' => 'Bad Phone',
            'email' => 'badphone@example.com',
            'phone' => '+919876543210',
            'password' => 'secret123',
            'neighborhood' => 'Indiranagar',
            'city' => 'Bengaluru',
            'pincode' => '560038',
            'accepted_terms' => false,
        ])->assertStatus(422)->assertJsonValidationErrors(['phone', 'accepted_terms']);

        $res = $this->postJson('/api/auth/register', [
            'name' => 'Good User',
            'email' => 'good@example.com',
            'phone' => '9876543211',
            'password' => 'secret123',
            'neighborhood' => 'Indiranagar',
            'city' => 'Bengaluru',
            'pincode' => '560038',
            'accepted_terms' => true,
        ])->assertCreated();

        $token = $res->json('token');
        $userId = $res->json('user.id');

        // Report task works
        $taskRes = $this->asUserToken($token)->postJson('/api/tasks', [
            'title' => 'Sample task',
            'description' => 'Sample details',
            'category' => 'Delivery',
            'budget' => 100,
            'location_name' => 'Indiranagar',
            'address' => '12th Main',
        ])->assertCreated();

        $this->asUserToken($token)->postJson("/api/tasks/{$taskRes->json('task.id')}/report", [
            'reason' => 'Other',
            'details' => 'Test report',
        ])->assertCreated();

        // Account deletion works
        $this->asUserToken($token)->deleteJson('/api/auth/me')->assertOk();
        $this->assertDatabaseMissing('users', ['id' => $userId]);
    }

    public function test_task_and_offer_amounts_must_be_between_100_and_10000(): void
    {
        $ownerRes = $this->postJson('/api/auth/register', [
            'name' => 'Owner User',
            'email' => 'owner_amt@example.com',
            'phone' => '9876543212',
            'password' => 'secret123',
            'neighborhood' => 'Indiranagar',
            'city' => 'Bengaluru',
            'pincode' => '560038',
            'accepted_terms' => true,
        ])->assertCreated();
        $ownerToken = $ownerRes->json('token');

        $helperRes = $this->postJson('/api/auth/register', [
            'name' => 'Helper User',
            'email' => 'helper_amt@example.com',
            'phone' => '9876543213',
            'password' => 'secret123',
            'neighborhood' => 'Indiranagar',
            'city' => 'Bengaluru',
            'pincode' => '560038',
            'accepted_terms' => true,
        ])->assertCreated();
        $helperToken = $helperRes->json('token');

        // Reject < 100 and > 10000 on task creation
        foreach ([99, 10001] as $badAmount) {
            $this->asUserToken($ownerToken)->postJson('/api/tasks', [
                'title' => 'Amount Check',
                'description' => 'Check bounds',
                'category' => 'Delivery',
                'budget' => $badAmount,
                'location_name' => 'Indiranagar',
                'address' => '12th Main',
            ])->assertStatus(422)->assertJsonValidationErrors(['budget']);
        }

        // Accept 100 boundary
        $taskRes = $this->asUserToken($ownerToken)->postJson('/api/tasks', [
            'title' => 'Amount Check Min',
            'description' => 'Valid min amount',
            'category' => 'Delivery',
            'budget' => 100,
            'location_name' => 'Indiranagar',
            'address' => '12th Main',
        ])->assertCreated();
        $taskId = $taskRes->json('task.id');

        // Reject < 100 and > 10000 on offer submission
        foreach ([99, 10001] as $badOffer) {
            $this->asUserToken($helperToken)->postJson("/api/tasks/{$taskId}/offers", [
                'amount' => $badOffer,
                'message' => 'Test message',
            ])->assertStatus(422)->assertJsonValidationErrors(['amount']);
        }

        // Accept 10000 max boundary
        $this->asUserToken($helperToken)->postJson("/api/tasks/{$taskId}/offers", [
            'amount' => 10000,
            'message' => 'Valid max offer',
        ])->assertCreated()->assertJsonPath('offer.amount', 10000);
    }

    private function asUserToken(string $token): self
    {
        app('auth')->forgetGuards();

        return $this->withToken($token);
    }
}
