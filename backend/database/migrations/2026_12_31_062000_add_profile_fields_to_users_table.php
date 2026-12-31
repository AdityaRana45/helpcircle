<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone', 30)->nullable()->unique()->after('email');
            $table->string('neighborhood', 120)->nullable()->after('phone');
            $table->text('bio')->nullable()->after('neighborhood');
            $table->decimal('latitude', 10, 7)->nullable()->after('bio');
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
            $table->decimal('rating_avg', 3, 2)->default(0)->after('longitude');
            $table->unsignedInteger('rating_count')->default(0)->after('rating_avg');
            $table->unsignedInteger('completed_tasks_count')->default(0)->after('rating_count');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'phone',
                'neighborhood',
                'bio',
                'latitude',
                'longitude',
                'rating_avg',
                'rating_count',
                'completed_tasks_count',
            ]);
        });
    }
};
