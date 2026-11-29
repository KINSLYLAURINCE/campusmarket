<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('listings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->text('description');
            $table->unsignedBigInteger('price_xaf');
            $table->string('category', 50);
            $table->string('condition', 30);
            $table->string('status', 20)->default('active');
            $table->string('image_path')->nullable();
            $table->unsignedInteger('reports_count')->default(0);
            $table->softDeletes();
            $table->timestamps();
            $table->index(['status', 'category']);
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('listings');
    }
};
