<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('events', function (Blueprint $table): void {
            if (! Schema::hasColumn('events', 'guest_claim_token')) {
                $table->string('guest_claim_token', 64)->nullable()->unique()->after('user_id');
            }
            if (! Schema::hasColumn('events', 'guest_expires_at')) {
                $table->timestamp('guest_expires_at')->nullable()->after('guest_claim_token');
            }
        });

        $driver = Schema::getConnection()->getDriverName();
        if ($driver === 'mysql') {
            DB::statement('ALTER TABLE events MODIFY user_id BIGINT UNSIGNED NULL');
        } elseif ($driver === 'pgsql') {
            DB::statement('ALTER TABLE events ALTER COLUMN user_id DROP NOT NULL');
        } else {
            Schema::table('events', function (Blueprint $table): void {
                $table->foreignId('user_id')->nullable()->change();
            });
        }
    }

    public function down(): void
    {
        Schema::table('events', function (Blueprint $table): void {
            if (Schema::hasColumn('events', 'guest_expires_at')) {
                $table->dropColumn('guest_expires_at');
            }
            if (Schema::hasColumn('events', 'guest_claim_token')) {
                $table->dropUnique(['guest_claim_token']);
                $table->dropColumn('guest_claim_token');
            }
        });

        // Do not force user_id NOT NULL on down — orphaned guest rows may exist.
    }
};
