<x-mail::message>
# Halo, {{ $user->name }}!

Administrator baru saja mengajukan perubahan alamat email login untuk akun Anda di **{{ config('app.name', 'Chris Property Signature') }}**.

<x-mail::panel>
- **Email Saat Ini:** {{ $user->email }}
- **Email Baru:** {{ $newEmail }}
</x-mail::panel>

Klik tombol di bawah ini untuk memverifikasi dan mengaktifkan alamat email baru Anda. Sebelum tautan ini diklik, Anda tetap dapat login menggunakan email lama Anda.

<x-mail::button :url="$verificationUrl" color="success">
Verifikasi Email Baru
</x-mail::button>

Tautan verifikasi ini berlaku selama **72 jam** dan hanya dapat digunakan satu kali.

Terima kasih,<br>
{{ config('app.name') }}
</x-mail::message>
