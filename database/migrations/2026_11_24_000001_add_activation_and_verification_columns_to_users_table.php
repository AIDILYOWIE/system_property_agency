<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'email_verified_at')) {
                $table->timestamp('email_verified_at')->nullable()->after('email');
            }
            $table->string('activation_token_hash', 64)->nullable()->after('last_login_at');
            $table->boolean('must_change_password')->default(false)->after('activation_token_hash');
            $table->string('pending_email')->nullable()->after('must_change_password');
            $table->string('pending_email_token_hash', 64)->nullable()->after('pending_email');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'email_verified_at',
                'activation_token_hash',
                'must_change_password',
                'pending_email',
                'pending_email_token_hash',
            ]);
        });
    }
};
