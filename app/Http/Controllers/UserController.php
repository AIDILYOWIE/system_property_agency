<?php

namespace App\Http\Controllers;

use App\Mail\AccountActivationMail;
use App\Mail\VerifyNewEmailMail;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class UserController extends Controller
{
    // ─── Store (Create User — US 5.2 & US 6.2) ────────────────────────────────

    public function store(Request $request): RedirectResponse
    {
        $credentialMode = $request->input('credential_mode', 'activation_email');

        $rules = [
            'name'                 => ['required', 'string', 'max:255'],
            'email'                => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone'                => ['required', 'string', 'max:20'],
            'role_id'              => ['required', 'exists:roles,id'],
            'status'               => ['required', 'in:active,suspended'],
            'credential_mode'      => ['nullable', 'in:activation_email,temporary_password'],
            'permission_overrides' => ['nullable', 'array'],
        ];

        if ($credentialMode === 'temporary_password') {
            $rules['password'] = [
                'required',
                'string',
                'min:8',
                'regex:/^(?=.*[a-zA-Z])(?=.*\d).+$/',
            ];
        }

        $validated = $request->validate($rules, [
            'name.required'     => 'Nama lengkap wajib diisi.',
            'email.required'    => 'Email wajib diisi.',
            'email.email'       => 'Format email tidak valid.',
            'email.unique'      => 'Email sudah digunakan oleh akun lain.',
            'phone.required'    => 'Nomor WhatsApp wajib diisi.',
            'role_id.required'  => 'Role wajib dipilih.',
            'password.required' => 'Temporary password wajib diisi.',
            'password.min'      => 'Password wajib minimal 8 karakter.',
            'password.regex'    => 'Password wajib mengandung kombinasi huruf dan angka.',
        ]);

        $phone = $this->formatPhone($validated['phone']);

        if (User::where('phone', $phone)->exists()) {
            throw ValidationException::withMessages([
                'phone' => 'Nomor WhatsApp sudah terdaftar pada akun lain.',
            ]);
        }

        if ($credentialMode === 'temporary_password') {
            User::create([
                'name'                  => $validated['name'],
                'email'                 => strtolower(trim($validated['email'])),
                'email_verified_at'     => null,
                'phone'                 => $phone,
                'role_id'               => $validated['role_id'],
                'status'                => $validated['status'],
                'password'              => Hash::make($validated['password']),
                'permission_overrides'  => $validated['permission_overrides'] ?? null,
                'activation_token_hash' => null,
                'must_change_password'  => true,
            ]);

            return redirect()->back()->with(
                'success',
                'Akun karyawan berhasil dibuat dengan Temporary Password. Karyawan wajib mengganti password saat login pertama.'
            );
        }

        // Primary Path (US 6.2): Send 72-hour Single-Email Activation & Verification Link
        $rawToken = Str::random(40);

        $user = User::create([
            'name'                  => $validated['name'],
            'email'                 => strtolower(trim($validated['email'])),
            'email_verified_at'     => null,
            'phone'                 => $phone,
            'role_id'               => $validated['role_id'],
            'status'                => $validated['status'],
            'password'              => Hash::make(Str::random(40)),
            'permission_overrides'  => $validated['permission_overrides'] ?? null,
            'activation_token_hash' => hash('sha256', $rawToken),
            'must_change_password'  => false,
        ]);

        $this->sendActivationEmail($user, $rawToken);

        return redirect()->back()->with(
            'success',
            'Akun karyawan berhasil dibuat. Email aktivasi & verifikasi (berlaku 72 jam) telah dikirim ke ' . $user->email . '.'
        );
    }

    // ─── Update (Edit User — US 5.2 & US 6.2 Rule 5) ──────────────────────────

    public function update(Request $request, string $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        if ($user->isSuperAdmin()) {
            return redirect()->back()->with('error', 'Akun Super Admin tidak dapat diubah.');
        }

        $validated = $request->validate(
            [
                'name'                 => ['required', 'string', 'max:255'],
                'email'                => ['required', 'email', 'max:255', 'unique:users,email,' . $id],
                'phone'                => ['required', 'string', 'max:20'],
                'role_id'              => ['required', 'exists:roles,id'],
                'status'               => ['required', 'in:active,suspended'],
                'password'             => ['nullable', 'string', 'min:8', 'regex:/^(?=.*[a-zA-Z])(?=.*\d).+$/'],
                'permission_overrides' => ['nullable', 'array'],
            ],
            [
                'email.unique'   => 'Email sudah digunakan oleh akun lain.',
                'phone.required' => 'Nomor WhatsApp wajib diisi.',
                'password.min'   => 'Password wajib minimal 8 karakter.',
                'password.regex' => 'Password wajib mengandung kombinasi huruf dan angka.',
            ]
        );

        // Prevent assigning Super Admin role to another user
        $role = Role::find($validated['role_id']);
        if ($role && $role->is_system && $user->id !== Auth::id()) {
            return redirect()->back()->with('error', 'Role Super Admin tidak dapat di-assign ke user lain.');
        }

        $phone = $this->formatPhone($validated['phone']);

        if (User::where('phone', $phone)->where('id', '!=', $user->id)->exists()) {
            throw ValidationException::withMessages([
                'phone' => 'Nomor WhatsApp sudah terdaftar pada akun lain.',
            ]);
        }

        $newEmail = strtolower(trim($validated['email']));
        $emailChanged = $newEmail !== strtolower($user->email);

        $data = [
            'name'                 => $validated['name'],
            'phone'                => $phone,
            'role_id'              => $validated['role_id'],
            'status'               => $validated['status'],
            'permission_overrides' => $validated['permission_overrides'] ?? null,
        ];

        if ($request->filled('password')) {
            $data['password']              = Hash::make($validated['password']);
            $data['must_change_password']  = true;
            $data['activation_token_hash'] = null;
        }

        $message = 'Data karyawan berhasil diperbarui.';

        if ($emailChanged) {
            if ($user->isPendingActivation() && ! $request->filled('password')) {
                // Account never activated yet: update email directly & send fresh 72h activation link
                $rawToken                      = Str::random(40);
                $data['email']                 = $newEmail;
                $data['activation_token_hash'] = hash('sha256', $rawToken);
                $user->update($data);

                $this->sendActivationEmail($user, $rawToken);

                return redirect()->back()->with(
                    'success',
                    'Data karyawan diperbarui dan email aktivasi baru telah dikirim ke ' . $newEmail . '.'
                );
            }

            // US 6.2 Rule 5: Safe Email Change Verification (keep old login email active until new email verified)
            $rawToken                         = Str::random(40);
            $data['pending_email']            = $newEmail;
            $data['pending_email_token_hash'] = hash('sha256', $rawToken);
            $user->update($data);

            $verificationUrl = URL::temporarySignedRoute(
                'account.verify-new-email',
                now()->addHours(72),
                ['user' => $user->id, 'token' => $rawToken]
            );

            Mail::to($newEmail)->send(new VerifyNewEmailMail($user, $newEmail, $verificationUrl));

            $message = 'Data karyawan diperbarui. Link verifikasi telah dikirim ke ' . $newEmail . ' (email login lama tetap aktif hingga diverifikasi).';
        } else {
            $user->update($data);
        }

        // Immediately revoke active sessions if status was changed to suspended
        if ($validated['status'] === 'suspended') {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        return redirect()->back()->with('success', $message);
    }

    // ─── Resend Activation Email (US 6.2 Rule 3) ──────────────────────────────

    public function resendActivation(string $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        if ($user->email_verified_at !== null) {
            return redirect()->back()->with('error', 'Akun ini sudah terverifikasi dan aktif.');
        }

        // Generate a fresh token hash (automatically invalidates any previous activation link)
        $rawToken = Str::random(40);

        $user->forceFill([
            'activation_token_hash' => hash('sha256', $rawToken),
        ])->save();

        $this->sendActivationEmail($user, $rawToken);

        return redirect()->back()->with(
            'success',
            'Email aktivasi baru (berlaku 72 jam) berhasil dikirim ulang ke ' . $user->email . '.'
        );
    }

    // ─── Toggle Status (Suspend / Activate) ───────────────────────────────────

    public function toggleStatus(string $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        if ($user->isSuperAdmin()) {
            return redirect()->back()->with('error', 'Akun Super Admin tidak dapat dinonaktifkan.');
        }

        $newStatus = $user->status === 'active' ? 'suspended' : 'active';
        $user->update(['status' => $newStatus]);

        // Immediately revoke all sessions for suspended users
        if ($newStatus === 'suspended') {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        $msg = $newStatus === 'suspended' ? 'Akun berhasil dinonaktifkan.' : 'Akun berhasil diaktifkan.';

        return redirect()->back()->with('success', $msg);
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    private function sendActivationEmail(User $user, string $rawToken): void
    {
        $user->loadMissing('role:id,name');

        $activationUrl = URL::temporarySignedRoute(
            'account.activation.show',
            now()->addHours(72),
            [
                'user'  => $user->id,
                'token' => $rawToken,
            ]
        );

        Mail::to($user->email)->send(new AccountActivationMail($user, $activationUrl));
    }

    /** Normalise phone: strip non-digits, convert 08xx → 628xx. */
    private function formatPhone(string $phone): string
    {
        $clean = preg_replace('/\D/', '', $phone);

        if (str_starts_with($clean, '08')) {
            $clean = '628' . substr($clean, 2);
        } elseif (str_starts_with($clean, '8') && strlen($clean) <= 12) {
            $clean = '628' . substr($clean, 1);
        }

        return $clean;
    }
}
