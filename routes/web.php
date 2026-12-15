<?php

use App\Http\Controllers\ClientController;
use App\Http\Controllers\NewLeadController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PropertyController;
use App\Http\Controllers\FacilityController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\BuyerPipelineController;
use App\Http\Controllers\PropertyPipelineController;
use App\Http\Controllers\PipelineController;
use App\Http\Controllers\DossierController;
use App\Http\Controllers\PublicLeadController;
use App\Http\Controllers\SellerController;
use App\Http\Controllers\DashboardController;
use App\Http\Middleware\EnsurePermission;
use App\Http\Middleware\EnsureUserIsActive;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', EnsureUserIsActive::class, EnsurePermission::class])->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

    Route::prefix('/inventory')->group(function () {
        Route::post('/', [PropertyController::class, 'store'])->name('inventory.store');

        Route::get('/', [PropertyController::class, 'index'])->name('inventory');

        Route::patch('/{id}/visibility', [PropertyController::class, 'toggleVisibility'])->name('inventory.visibility');

        Route::get('/detail/{id}', [PropertyController::class, 'show'])->name('inventory.detail');

        Route::get('/add', [PropertyController::class, 'create'])->name('inventory.add');

        Route::get('/edit/{id}', [PropertyController::class, 'edit'])->name('inventory.edit');
        Route::patch('/{id}', [PropertyController::class, 'update'])->name('inventory.update');
        Route::patch('/{id}/relist', [PropertyController::class, 'relist'])->name('inventory.relist');
    });

    Route::prefix('/customer')->group(function () {
        Route::get('/', [ClientController::class, 'index'])->name('customer');
        Route::post('/', [ClientController::class, 'store'])->name('customer.store');
        Route::get('/add', [ClientController::class, 'create'])->name('customer.add');
        Route::get('/detail/{id}', [ClientController::class, 'show'])->name('customer.detail');
        Route::post('/detail/{id}/follow-up', [ClientController::class, 'followUp'])->name('customer.follow-up');
        Route::patch('/detail/{id}/notes', [ClientController::class, 'updateNotes'])->name('customer.update-notes');
        Route::get('/edit/{id}', [ClientController::class, 'edit'])->name('customer.edit');
        Route::put('/{id}', [ClientController::class, 'update'])->name('customer.update');
    });

    Route::get('/pipelines', [PipelineController::class, 'index'])->name('pipelines.index');

    Route::patch('/buyer-pipeline/{id}/status', [BuyerPipelineController::class, 'updateStatus'])->name('buyer-pipeline.status');

    // Property Pipeline (Seller Supply — US 4.4)
    Route::patch('/property-pipeline/{id}/status', [PropertyPipelineController::class, 'updateStatus'])->name('property-pipeline.status');
    Route::patch('/property-pipeline/{id}/surveyed', [PropertyPipelineController::class, 'advanceToSurveyed'])->name('property-pipeline.surveyed');

    // Seller Pipeline
    Route::prefix('/seller')->group(function () {
        Route::get('/', [SellerController::class, 'index'])->name('seller.index');
        Route::get('/add', [SellerController::class, 'create'])->name('seller.create');
        Route::post('/', [SellerController::class, 'store'])->name('seller.store');
        // Picker modal: fetch unassigned draft properties & assign one to this seller
        Route::get('/properties/unassigned', [SellerController::class, 'unassignedProperties'])->name('seller.properties.unassigned');
        Route::get('/{seller}', [SellerController::class, 'show'])->name('seller.show');
        Route::get('/{seller}/edit', [SellerController::class, 'edit'])->name('seller.edit');
        Route::put('/{seller}', [SellerController::class, 'update'])->name('seller.update');
        Route::patch('/{seller}/notes', [SellerController::class, 'updateNotes'])->name('seller.update-notes');
        Route::post('/{seller}/property', [SellerController::class, 'storeProperty'])->name('seller.property.store');
        Route::patch('/{seller}/property/{property}/assign', [SellerController::class, 'assignProperty'])->name('seller.property.assign');
    });

    Route::prefix('/settings')->group(function () {
        Route::get('/', [FacilityController::class, 'index'])->name('settings.index');

        // Facilities
        Route::post('/facilities', [FacilityController::class, 'store'])->name('settings.facilities.store');
        Route::put('/facilities/{id}', [FacilityController::class, 'update'])->name('settings.facilities.update');
        Route::delete('/facilities/{id}', [FacilityController::class, 'destroy'])->name('settings.facilities.destroy');

        // Roles
        Route::post('/roles', [RoleController::class, 'store'])->name('settings.roles.store');
        Route::put('/roles/{id}', [RoleController::class, 'update'])->name('settings.roles.update');
        Route::delete('/roles/{id}', [RoleController::class, 'destroy'])->name('settings.roles.destroy');

        // Users
        Route::post('/users', [UserController::class, 'store'])->name('settings.users.store');
        Route::put('/users/{id}', [UserController::class, 'update'])->name('settings.users.update');
        Route::patch('/users/{id}/status', [UserController::class, 'toggleStatus'])->name('settings.users.toggle-status');
        Route::post('/users/{id}/resend-activation', [UserController::class, 'resendActivation'])->name('settings.users.resend-activation');
        Route::get('/users/{id}/assignments', [UserController::class, 'assignmentSummary'])->name('settings.users.assignments');
        Route::post('/users/{id}/reassign', [UserController::class, 'reassignData'])->name('settings.users.reassign');
    });

    Route::get('/new-lead', [NewLeadController::class, 'index'])->name('new-lead');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::post('/profile/logout-other-devices', [ProfileController::class, 'logoutOtherDevices'])
        ->name('profile.logout-other-devices');
});

// ── Dossier (Public — no auth) ─────────────────────────────────────────
Route::get('/dossier/{token}', [DossierController::class, 'show'])->name('dossier.show');

// ── Email Tracking & Redirect ──────────────────────────────────────────
Route::get('/api/follow-up/{inquiry}', [ClientController::class, 'trackEmailFollowUp'])->name('api.follow-up');

// ── Public API ─────────────────────────────────────────────────────────
Route::post('/api/leads', [PublicLeadController::class, 'store'])->name('api.leads.store');

require __DIR__ . '/auth.php';
