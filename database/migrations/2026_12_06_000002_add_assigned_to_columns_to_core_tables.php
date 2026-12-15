<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const TARGET_TABLES = ['properties', 'customers', 'inquiries', 'sellers'];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        foreach (self::TARGET_TABLES as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->foreignUuid('assigned_to_user_id')
                    ->nullable()
                    ->constrained('users')
                    ->nullOnDelete();
                $table->index('assigned_to_user_id');

                $table->foreignId('assigned_to_role_id')
                    ->nullable()
                    ->constrained('roles')
                    ->nullOnDelete();
                $table->index('assigned_to_role_id');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        foreach (self::TARGET_TABLES as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->dropConstrainedForeignId('assigned_to_user_id');
                $table->dropConstrainedForeignId('assigned_to_role_id');
            });
        }
    }
};
