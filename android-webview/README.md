# Aplikasi Android WebView — DIPZ.STORE

Folder ini berisi proyek aplikasi Android WebView resmi untuk **DIPZ.STORE** (Kotlin + Gradle).

## Fitur Aplikasi WebView
- Tampilan layar penuh bertema gelap futuristik (`#05060D`, ungu neon, biru elektrik).
- Dukungan penuh JavaScript, LocalStorage, dan Cookie sesi untuk Login Pelanggan & Dashboard Admin.
- Tarik ke bawah untuk muat ulang (*Pull-to-Refresh*) dan navigasi tombol Kembali (*Back Button*).
- Penanganan tautan eksternal otomatis untuk **WhatsApp Customer Service**, **GoPay**, **ShopeePay**, **DANA**, dan **OVO**.
- Halaman kesalahan koneksi dengan tombol **Coba Lagi**.

## Cara Mengubah Alamat Website & Build APK
1. Buka `app/build.gradle.kts` dan ubah `STORE_URL` dari `"http://10.0.2.2:3000"` ke domain website **DIPZ.STORE** Anda (misal `"https://dipz.store"`).
2. Buka folder `android-webview` menggunakan **Android Studio**.
3. Pilih menu **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
4. File `.apk` siap dipasang di perangkat Android.
