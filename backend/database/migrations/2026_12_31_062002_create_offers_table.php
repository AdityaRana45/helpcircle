<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained('tasks')->cascadeOnDelete();
            $table->foreignId('helper_id')->constrained('users')->cascadeOnDelete();
            $table->decimal('amount', 10, 2);
            $table->text('message');
            $table->string('status', 20)->default('pending')->index();
            $table->timestamps();

            $table->unique(['task_id', 'helper_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('offers');
    }
};
