<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('selected_helper_id')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedBigInteger('accepted_offer_id')->nullable()->index();
            $table->string('title', 140);
            $table->text('description');
            $table->string('category', 50)->index();
            $table->decimal('budget', 10, 2);
            $table->decimal('agreed_amount', 10, 2)->nullable();
            $table->string('location_name', 160);
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->timestamp('scheduled_for')->nullable();
            $table->string('status', 30)->default('open')->index();
            $table->string('payment_note', 120)->default('Direct cash / offline payment after completion');
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
