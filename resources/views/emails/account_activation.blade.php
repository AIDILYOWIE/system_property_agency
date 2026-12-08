<x-mail::message>
# Halo, {{ $user->name }}!

Akun kerja Anda telah terdaftar pada portal internal **{{ config('app.name', 'Chris Property Signature') }}**.

<x-mail::panel>
**Detail Akun Anda:**
- **Nama Lengkap:** {{ $user->name }}
- **Email Login:** {{ $user->email }}
- **Peran (Role):** {{ $roleName }}
</x-mail::panel>

Untuk mengaktifkan akun sekaligus memverifikasi kepemilikan email ini, silakan klik tombol di bawah untuk membuat password Anda:

<x-mail::button :url="$activationUrl" color="success">
Aktifkan Akun & Buat Password
</x-mail::button>

Tautan aktivasi ini bersifat rahasia, hanya dapat digunakan **satu kali**, dan berlaku selama **72 jam**. Jika tautan sudah kedaluwarsa, silakan hubungi Owner/Administrator untuk mengirim ulang email aktivasi.

Terima kasih,<br>
{{ config('app.name') }}
</x-mail::message>
