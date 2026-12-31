<?php

namespace Database\Seeders;

use App\Models\Offer;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::create([
            'name' => 'Aditya Rana',
            'email' => 'adityaranacode@gmail.com',
            'phone' => '9000000000',
            'neighborhood' => 'HQ',
            'city' => 'Bengaluru',
            'pincode' => '560038',
            'bio' => 'HelpCircle Platform Administrator',
            'password' => 'admin123',
            'is_admin' => true,
            'terms_accepted_at' => now(),
        ]);

        $customer = User::create([
            'name' => 'Aarav Sharma',
            'email' => 'aarav@helpcircle.local',
            'phone' => '9876543210',
            'neighborhood' => 'Indiranagar',
            'city' => 'Bengaluru',
            'pincode' => '560038',
            'bio' => 'Working from home, happy to connect with neighbours.',
            'latitude' => 12.9784,
            'longitude' => 77.6408,
            'password' => 'password123',
            'rating_avg' => 4.8,
            'rating_count' => 5,
            'terms_accepted_at' => now(),
        ]);

        $helper = User::create([
            'name' => 'Priya Nair',
            'email' => 'priya@helpcircle.local',
            'phone' => '9811122233',
            'neighborhood' => 'Indiranagar',
            'city' => 'Bengaluru',
            'pincode' => '560038',
            'bio' => 'Handy with shopping, moving, and quick deliveries.',
            'latitude' => 12.9760,
            'longitude' => 77.6380,
            'password' => 'password123',
            'rating_avg' => 4.9,
            'rating_count' => 12,
            'completed_tasks_count' => 12,
            'terms_accepted_at' => now(),
        ]);

        $task1 = Task::create([
            'customer_id' => $customer->id,
            'title' => 'Pick up pharmacy order from 100ft Road',
            'description' => 'Need someone nearby to pick up a prepaid medicine packet from Apollo Pharmacy and drop it at 12th Main.',
            'category' => 'Delivery',
            'budget' => 150,
            'location_name' => 'Indiranagar',
            'address' => 'House 24, 12th Main Road',
            'landmark' => 'Near Indiranagar Metro',
            'latitude' => 12.9784,
            'longitude' => 77.6408,
            'status' => Task::STATUS_OPEN,
        ]);

        Task::create([
            'customer_id' => $customer->id,
            'title' => 'Weekly grocery shopping from nearby market',
            'description' => 'Need help buying fresh vegetables and fruits from the local market and dropping them home.',
            'category' => 'Shopping',
            'budget' => 250,
            'location_name' => 'Indiranagar',
            'address' => 'Flat 3B, 12th Main Road',
            'landmark' => 'Opposite Park Gate',
            'latitude' => 12.9784,
            'longitude' => 77.6408,
            'status' => Task::STATUS_OPEN,
        ]);

        Task::create([
            'customer_id' => $helper->id,
            'title' => 'Help move 2 bookshelves to ground floor',
            'description' => 'Moving two medium wooden shelves down one flight of stairs.',
            'category' => 'Moving',
            'budget' => 350,
            'location_name' => 'Indiranagar',
            'address' => '18, 80ft Road',
            'landmark' => 'Near SBI Bank',
            'latitude' => 12.9760,
            'longitude' => 77.6380,
            'status' => Task::STATUS_OPEN,
        ]);

        Offer::create([
            'task_id' => $task1->id,
            'helper_id' => $helper->id,
            'amount' => 150,
            'message' => 'I am walking near 100ft Road right now and can deliver in 20 minutes.',
            'status' => Offer::STATUS_PENDING,
        ]);
    }
}
