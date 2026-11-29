<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('listings', function (Blueprint $table): void {
            $table->unsignedInteger('quantity')->default(1)->after('status');
            $table->unsignedInteger('quantity_sold')->default(0)->after('quantity');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->unsignedInteger('quantity')->default(1)->after('seller_id');
        });

        DB::table('listings')->where('status', 'sold')->update(['quantity' => 0]);

        DB::table('listings')->chunkById(100, function ($listings): void {
            foreach ($listings as $listing) {
                $sold = (int) DB::table('orders')
                    ->where('listing_id', $listing->id)
                    ->where('status', 'paid')
                    ->sum('quantity');

                $available = max(0, (int) $listing->quantity - $sold);

                DB::table('listings')->where('id', $listing->id)->update([
                    'quantity' => $available,
                    'quantity_sold' => $sold,
                    'status' => $available === 0 ? 'sold' : 'active',
                ]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn('quantity');
        });

        Schema::table('listings', function (Blueprint $table): void {
            $table->dropColumn(['quantity', 'quantity_sold']);
        });
    }
};
