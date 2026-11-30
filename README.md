# Portofolio Erlangga Bintang Pratama

Portfolio satu halaman dengan React, Vite, dan Tailwind CSS. Endpoint GitHub Activity dan form kontak tersedia di `api/` untuk Vercel, serta ikut berjalan melalui middleware development Vite.

## Menjalankan aplikasi

```sh
npm install
npm run dev
```

Buka URL lokal yang ditampilkan Vite. Untuk membuat build produksi lokal:

```sh
npm run build
npm run preview
```

Pengujian endpoint memakai mock dan tidak mengirim email sungguhan:

```sh
npm test
```

## CV

CV final ada di `img project/CV.png`. Versi yang ditampilkan dan diunduh ada di `public/CV-Erlangga-Bintang-Pratama.pdf`; sumber gambar untuk memperbarui PDF berada di `public/CV-Erlangga-Bintang-Pratama.png`. Untuk mengganti dokumen, perbarui kedua file tersebut dan `cvPath` / `cvImagePath` di `src/data.js` bila nama file berubah.

## Memperbarui projek

Data projek ada di `src/data.js`. Isi `image` dengan path screenshot asli dan `liveUrl` dengan URL demo ketika tersedia. Kartu sengaja menampilkan status screenshot yang belum tersedia hingga aset ditambahkan. Alt text setiap gambar disimpan bersama datanya.

## Environment untuk email

Salin `.env.example` menjadi `.env.local` untuk development atau isi environment variables pada Vercel:

- `RESEND_API_KEY`: API key Resend, hanya dibaca endpoint server.
- `CONTACT_FROM_EMAIL`: alamat pengirim yang sudah diverifikasi di Resend, misalnya `Portfolio <hello@domainmu.com>`.
- `GITHUB_TOKEN` (opsional): token read-only untuk menaikkan batas GitHub API.

Form hanya menampilkan sukses setelah Resend menerima permintaan. Jika konfigurasi email belum tersedia, pesan tetap berada di form dan alamat email langsung tersedia sebagai alternatif.

## Deploy ke Vercel

Import repository ini di Vercel. Konfigurasi `vercel.json` memakai `npm run build` dan output `dist`; folder `api/` menjadi Vercel Functions. Tambahkan environment variables yang diperlukan di pengaturan project Vercel. Deployment production belum dilakukan.
