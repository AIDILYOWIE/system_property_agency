<?php

namespace App\Http\Requests\Auth;

use Illuminate\Auth\Events\Lockout;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ];
    }

    /**
     * Custom validation messages in Indonesian.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.required' => 'Email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'password.required' => 'Password wajib diisi.',
        ];
    }

    /**
     * Attempt to authenticate the request's credentials.
     *
     * @throws ValidationException
     */
    public function authenticate(): void
    {
        $this->ensureIsNotRateLimited();

        $credentials = $this->only('email', 'password');
        $provider = Auth::getProvider();
        $user = $provider->retrieveByCredentials($credentials);

        if (! $user || ! $provider->validateCredentials($user, $credentials)) {
            RateLimiter::hit($this->throttleKey(), 60);

            throw ValidationException::withMessages([
                'email' => 'Email atau password salah.',
            ]);
        }

        // Only reveal suspended status after verifying credentials (anti-enumeration)
        if ($user->status === 'suspended') {
            $this->clearThrottleAndLockoutSession();

            throw ValidationException::withMessages([
                'email' => 'Akun Anda telah dinonaktifkan. Hubungi Administrator.',
            ]);
        }

        $remember = $this->boolean('remember');

        if ($remember) {
            $guard = Auth::guard('web');
            if (method_exists($guard, 'setRememberDuration')) {
                // US 6.1 Rule 8: Keep "Ingat Saya" sessions active for 30 days
                $guard->setRememberDuration(60 * 24 * 30);
            }
        }

        Auth::login($user, $remember);

        // US 6.1 Rule 9 & US 5.2: Record login timestamp and client IP
        $user->forceFill([
            'last_login_at' => now(),
            'last_login_ip' => substr((string) $this->ip(), 0, 45),
        ])->save();

        $this->clearThrottleAndLockoutSession();
    }

    /**
     * Ensure the login request is not rate limited.
     *
     * @throws ValidationException
     */
    public function ensureIsNotRateLimited(): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey(), 5)) {
            $this->clearLockoutSession();

            return;
        }

        event(new Lockout($this));

        $seconds = max(1, RateLimiter::availableIn($this->throttleKey()));

        if ($this->hasSession()) {
            $this->session()->put('login_lockout', [
                'email' => (string) $this->input('email'),
                'expires_at' => now()->timestamp + $seconds,
            ]);
        }

        throw ValidationException::withMessages([
            'email' => "Terlalu banyak percobaan. Coba lagi dalam {$seconds} detik.",
        ]);
    }

    /**
     * Remove active login lockout metadata from the current session.
     */
    private function clearLockoutSession(): void
    {
        if ($this->hasSession()) {
            $this->session()->forget('login_lockout');
        }
    }

    /**
     * Reset both the rate limiter counter and session lockout metadata.
     */
    private function clearThrottleAndLockoutSession(): void
    {
        RateLimiter::clear($this->throttleKey());
        $this->clearLockoutSession();
    }

    /**
     * Build the canonical login rate limiting key for an email and IP pair.
     */
    public static function throttleKeyFor(string $email, ?string $ip): string
    {
        return Str::transliterate(Str::lower(trim($email)) . '|' . ($ip ?? ''));
    }

    /**
     * Get the rate limiting throttle key for the request.
     */
    public function throttleKey(): string
    {
        return self::throttleKeyFor($this->string('email'), $this->ip());
    }
}
