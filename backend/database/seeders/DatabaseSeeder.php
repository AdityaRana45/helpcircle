<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'adityaranacode@gmail.com'],
            [
                'name' => 'Aditya Rana',
                'phone' => '9000000000',
                'neighborhood' => 'HQ',
                'city' => 'Bengaluru',
                'pincode' => '560038',
                'bio' => 'HelpCircle Platform Administrator',
                'password' => 'admin123',
                'is_admin' => true,
                'terms_accepted_at' => now(),
            ]
        );
    }
}
