<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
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
}
