<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedBigInteger('role_id')->nullable()->after('email');
            $table->string('phone', 20)->nullable()->unique()->after('role_id');
            $table->enum('status', ['active', 'suspended'])->default('active')->after('phone');
            $table->json('permission_overrides')->nullable()->after('status');
            $table->timestamp('last_login_at')->nullable()->after('permission_overrides');

            $table->foreign('role_id')->references('id')->on('roles')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['role_id']);
            $table->dropColumn(['role_id', 'phone', 'status', 'permission_overrides', 'last_login_at']);
        });
    }
};
