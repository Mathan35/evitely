<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'account_type')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->string('account_type', 20)->default('individual')->after('plan')->index();
            });
        }

        // Keep the existing directory table `business_profiles` untouched.
        if (! Schema::hasTable('business_accounts')) {
            Schema::create('business_accounts', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
                $table->string('business_name');
                $table->string('contact_phone', 40)->nullable();
                $table->string('gstin', 20)->nullable();
                $table->string('billing_name')->nullable();
                $table->string('status', 20)->default('pending')->index();
                $table->string('plan_key', 40)->nullable();
                $table->timestamp('plan_ends_at')->nullable();
                $table->unsignedInteger('included_publishes')->default(0);
                $table->unsignedSmallInteger('included_live_days')->default(30);
                $table->json('price_override')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
                $table->string('rejection_reason')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('business_customers')) {
            Schema::create('business_customers', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->string('name');
                $table->string('email')->nullable();
                $table->string('phone', 40)->nullable();
                $table->text('notes')->nullable();
                $table->timestamp('archived_at')->nullable()->index();
                $table->timestamps();
                $table->index(['user_id', 'name']);
            });
        }

        if (! Schema::hasColumn('events', 'business_customer_id')) {
            Schema::table('events', function (Blueprint $table): void {
                $table->foreignId('business_customer_id')->nullable()->after('user_id')->constrained('business_customers')->nullOnDelete();
            });
        }

        if (! Schema::hasTable('business_publish_slots')) {
            Schema::create('business_publish_slots', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->string('source', 20);
                $table->unsignedBigInteger('source_id')->nullable();
                $table->unsignedInteger('remaining')->default(0);
                $table->unsignedSmallInteger('live_days')->default(30);
                $table->timestamp('expires_at')->nullable()->index();
                $table->timestamps();
                $table->index(['user_id', 'remaining']);
            });
        }

        if (! Schema::hasTable('event_credit_allocations')) {
            Schema::create('event_credit_allocations', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('event_id')->unique()->constrained('events')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->unsignedInteger('allocated')->default(0);
                $table->unsignedInteger('remaining')->default(0);
                $table->timestamps();
            });
        }

        if (! Schema::hasColumn('coupon_campaigns', 'audience')) {
            Schema::table('coupon_campaigns', function (Blueprint $table): void {
                $table->string('audience', 20)->default('individual')->after('applies_to');
                $table->string('grant_type', 20)->default('discount')->after('audience');
                $table->unsignedInteger('event_count')->nullable()->after('grant_type');
                $table->string('plan_key', 40)->nullable()->after('event_count');
                $table->unsignedSmallInteger('live_days')->nullable()->after('plan_key');
            });
        }

        if (! Schema::hasColumn('user_coupons', 'audience')) {
            Schema::table('user_coupons', function (Blueprint $table): void {
                $table->string('audience', 20)->default('individual')->after('applies_to');
                $table->string('grant_type', 20)->default('discount')->after('audience');
                $table->unsignedInteger('remaining_events')->nullable()->after('grant_type');
                $table->string('plan_key', 40)->nullable()->after('remaining_events');
                $table->unsignedSmallInteger('live_days')->nullable()->after('plan_key');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('user_coupons', 'audience')) {
            Schema::table('user_coupons', function (Blueprint $table): void {
                $table->dropColumn(['audience', 'grant_type', 'remaining_events', 'plan_key', 'live_days']);
            });
        }

        if (Schema::hasColumn('coupon_campaigns', 'audience')) {
            Schema::table('coupon_campaigns', function (Blueprint $table): void {
                $table->dropColumn(['audience', 'grant_type', 'event_count', 'plan_key', 'live_days']);
            });
        }

        Schema::dropIfExists('event_credit_allocations');
        Schema::dropIfExists('business_publish_slots');

        if (Schema::hasColumn('events', 'business_customer_id')) {
            Schema::table('events', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('business_customer_id');
            });
        }

        Schema::dropIfExists('business_customers');
        Schema::dropIfExists('business_accounts');

        if (Schema::hasColumn('users', 'account_type')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->dropColumn('account_type');
            });
        }
    }
};
