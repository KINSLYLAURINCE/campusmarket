<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

return new class extends Migration
{
    private const TABLES = [
        'users',
        'listings',
        'orders',
        'reports',
        'comments',
        'audit_logs',
        'wallets',
        'transactions',
    ];

    public function up(): void
    {
        $mysql = DB::getDriverName() === 'mysql';

        if ($mysql) {
            DB::statement('DROP TRIGGER IF EXISTS audit_logs_no_update');
        }

        try {
            foreach (self::TABLES as $tableName) {
                DB::table($tableName)
                    ->whereNull('public_id')
                    ->chunkById(500, function (Collection $rows) use ($tableName): void {
                        foreach ($rows as $row) {
                            DB::table($tableName)
                                ->where('id', $row->id)
                                ->update(['public_id' => (string) Str::uuid()]);
                        }
                    });
            }
        } finally {
            if ($mysql) {
                DB::statement("CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Audit logs are immutable.'");
            }
        }
    }

    public function down(): void {}
};
