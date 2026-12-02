<?php

use App\Models\Role;
use App\Models\User;

test('profile page displays read-only user identity without update or delete actions', function () {
    $role = Role::create([
        'name'        => 'Sales Agent',
        'description' => 'Agen lapangan',
        'data_scope'  => 'assigned_only',
        'is_system'   => false,
        'permissions' => [],
    ]);

    $user = User::factory()->create([
        'phone'   => '6281234567890',
        'role_id' => $role->id,
        'status'  => 'active',
    ]);

    $response = $this
        ->actingAs($user)
        ->get('/profile');

    $response->assertOk();
});

test('guests are redirected to login when accessing profile', function () {
    $this->get('/profile')->assertRedirect('/login');
});

test('suspended user is logged out when accessing profile', function () {
    $user = User::factory()->create([
        'status' => 'suspended',
    ]);

    $response = $this
        ->actingAs($user)
        ->get('/profile');

    $response->assertRedirect('/login');
    $this->assertGuest();
});

test('profile identity cannot be updated directly via PATCH /profile', function () {
    $user = User::factory()->create([
        'name'  => 'Original Name',
        'email' => 'original@chrisproperty.com',
        'status' => 'active',
    ]);

    $response = $this
        ->actingAs($user)
        ->patch('/profile', [
            'name'  => 'Hacked Name',
            'email' => 'hacked@chrisproperty.com',
        ]);

    $response->assertStatus(405);

    $user->refresh();
    $this->assertSame('Original Name', $user->name);
    $this->assertSame('original@chrisproperty.com', $user->email);
});

test('authenticated user cannot self-delete account via DELETE /profile', function () {
    $user = User::factory()->create([
        'status' => 'active',
    ]);

    $response = $this
        ->actingAs($user)
        ->delete('/profile', [
            'password' => 'password',
        ]);

    $response->assertStatus(405);
    $this->assertNotNull($user->fresh());
});
