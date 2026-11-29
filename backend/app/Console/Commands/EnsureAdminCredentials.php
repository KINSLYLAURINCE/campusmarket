<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Models\Wallet;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

class EnsureAdminCredentials extends Command
{
    protected $signature = 'admin:credentials';

    protected $description = 'Apply the configured admin email and password';

    public function handle(): int
    {
        $email = mb_strtolower(trim((string) config('services.demo.admin_email')));
        $password = (string) config('services.demo.admin_password');
        $knownPasswords = ['Admin123!', 'AdminPass123!', 'SeederAdminPass123!', 'Member123!', 'Password123!'];

        $passwordIsValid = Validator::make(
            ['password' => $password],
            ['password' => ['required', Password::min(16)->mixedCase()->numbers()->symbols()]]
        )->passes();

        if (
            ! filter_var($email, FILTER_VALIDATE_EMAIL)
            || ! $passwordIsValid
            || in_array($password, $knownPasswords, true)
        ) {
            $this->error('Admin credentials are not configured or the password is too weak.');

            return self::FAILURE;
        }

        $admin = User::query()->where('role', 'admin')->orderBy('id')->first();
        $conflict = User::query()->where('email', $email)->first();

        if ($conflict && (! $admin || $conflict->id !== $admin->id)) {
            $this->error('The configured admin email belongs to another account.');

            return self::FAILURE;
        }

        if (! $admin) {
            $admin = new User;
        }

        $attributes = [
            'email' => $email,
            'password' => Hash::make($password),
            'role' => 'admin',
            'is_verified' => true,
            'email_verified_at' => now(),
        ];

        if (! $admin->exists) {
            $attributes['name'] = 'Campus Admin';
            $attributes['phone'] = '+237670000001';
        }

        $admin->forceFill($attributes)->save();
        Wallet::firstOrCreate(['user_id' => $admin->id], ['balance_xaf' => 0]);

        $this->info('Admin credentials updated.');

        return self::SUCCESS;
    }
}
