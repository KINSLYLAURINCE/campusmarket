<?php

namespace Database\Seeders;

use App\Models\Listing;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $adminEmail = mb_strtolower(trim((string) config('services.demo.admin_email')));
        $adminPassword = (string) config('services.demo.admin_password');
        $knownPasswords = ['Admin123!', 'AdminPass123!', 'SeederAdminPass123!', 'Member123!', 'Password123!'];

        $passwordIsValid = Validator::make(
            ['password' => $adminPassword],
            ['password' => ['required', Password::min(16)->mixedCase()->numbers()->symbols()]]
        )->passes();

        if (! filter_var($adminEmail, FILTER_VALIDATE_EMAIL) || $adminPassword === '') {
            throw new RuntimeException('Admin credentials are required for database seeding.');
        }

        if (! $passwordIsValid || in_array($adminPassword, $knownPasswords, true)) {
            throw new RuntimeException('The configured admin password is too weak.');
        }

        $conflict = User::query()->where('email', $adminEmail)->first();

        if ($conflict && $conflict->role !== 'admin') {
            throw new RuntimeException('The configured admin email belongs to another account.');
        }

        $admin = User::query()->where('role', 'admin')->orderBy('id')->first();

        if (! $admin) {
            $admin = $conflict ?? new User;
            $admin->forceFill([
                'name' => 'Campus Admin',
                'email' => $adminEmail,
                'password' => Hash::make($adminPassword),
                'role' => 'admin',
                'phone' => '+237670000001',
                'is_verified' => true,
                'email_verified_at' => now(),
            ])->save();
        }

        $memberPassword = (string) config('services.demo.member_password');

        if ($memberPassword === '') {
            $memberPassword = Str::password(16);
        }

        $member = User::firstOrNew(['email' => 'member@campusmarket.test']);
        if (! $member->exists) {
            $member->forceFill([
                'name' => 'Amina Njeri',
                'password' => Hash::make($memberPassword),
                'role' => 'member',
                'phone' => '+237670000002',
                'is_verified' => true,
                'email_verified_at' => now(),
            ])->save();
        }

        Wallet::firstOrCreate(['user_id' => $admin->id], ['balance_xaf' => 0]);
        Wallet::firstOrCreate(['user_id' => $member->id], ['balance_xaf' => 25000]);

        $source = base_path('../frontend/public/images/listings');
        $target = storage_path('app/private/listings');
        File::ensureDirectoryExists($target);

        $images = [
            'bicycle.jpg',
            'books.webp',
            'lamp.jpg',
            'speaker.jpg',
            'pencils.jpg',
            'backpack.jpg',
        ];

        foreach ($images as $image) {
            if (File::exists($source.DIRECTORY_SEPARATOR.$image)) {
                File::copy($source.DIRECTORY_SEPARATOR.$image, $target.DIRECTORY_SEPARATOR.$image);
            }
        }

        $listings = [
            ['title' => 'Campus bicycle', 'description' => 'Reliable commuter bike, recently serviced.', 'price_xaf' => 45000, 'category' => 'Transport', 'condition' => 'Good', 'quantity' => 1, 'image' => 'bicycle.jpg'],
            ['title' => 'Photography textbooks', 'description' => 'Two clean copies, ideal for first-year students.', 'price_xaf' => 8500, 'category' => 'Books', 'condition' => 'Like new', 'quantity' => 2, 'image' => 'books.webp'],
            ['title' => 'Desk lamp', 'description' => 'Warm LED lamp for late-night study sessions.', 'price_xaf' => 6500, 'category' => 'Furniture', 'condition' => 'Good', 'quantity' => 1, 'image' => 'lamp.jpg'],
            ['title' => 'Bluetooth speaker', 'description' => 'Portable speaker with strong battery life.', 'price_xaf' => 12000, 'category' => 'Electronics', 'condition' => 'Like new', 'quantity' => 3, 'image' => 'speaker.jpg'],
            ['title' => 'Drawing pencil set', 'description' => 'Complete set for design and architecture coursework.', 'price_xaf' => 3500, 'category' => 'Supplies', 'condition' => 'New', 'quantity' => 4, 'image' => 'pencils.jpg'],
            ['title' => 'Everyday backpack', 'description' => 'Durable backpack with padded laptop sleeve.', 'price_xaf' => 15000, 'category' => 'Fashion', 'condition' => 'Good', 'quantity' => 2, 'image' => 'backpack.jpg'],
        ];

        foreach ($listings as $listing) {
            $record = Listing::withTrashed()->firstOrNew([
                'user_id' => $member->id,
                'title' => $listing['title'],
            ]);
            if (! $record->exists) {
                $record->forceFill([
                    'description' => $listing['description'],
                    'price_xaf' => $listing['price_xaf'],
                    'category' => $listing['category'],
                    'condition' => $listing['condition'],
                    'status' => 'active',
                    'quantity' => $listing['quantity'],
                    'quantity_sold' => 0,
                    'image_path' => File::exists($target.DIRECTORY_SEPARATOR.$listing['image'])
                        ? 'listings/'.$listing['image']
                        : null,
                ])->save();
            }
        }
    }
}
