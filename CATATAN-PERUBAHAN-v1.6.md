# Catatan Perubahan v1.6 — Institut Mahaputra LMS

**Penting:** jangan menimpa `js/config.js` dengan versi dari zip ini. Isi `GAS_URL` dengan URL Web App Anda (berakhiran `/exec`) seperti sebelumnya.

## Perbaikan
1. **Impor pengguna**: memilih berkas dengan tombol browse sekarang langsung mengisi isi berkas dan menampilkan jumlah baris yang terbaca. Sebelumnya penangan pemilihan berkas tidak terpasang, sehingga isi harus ditempel manual.
2. **Hapus mata kuliah**: jika masih ada data terkait (enrolment, sesi presensi, tugas, materi, pengumpulan, remedial), pesan menyebut jumlah masing-masing. Tombol **Hapus Beserta Datanya** menghapus semuanya. Berkas Drive dipindah ke sampah, bukan dihapus permanen.
3. **Halaman Kelola Pengguna & Token**: panel "Generator Token PIN" dipindah ke jendela info (tombol ⓘ) agar tidak menutupi tabel. Tabel memakai lebar penuh.
4. **Tampilan HP**: tabel menjadi kartu bertingkat dengan label kolom, tab bisa digeser, dan chip tidak terpotong. Diuji di lebar 390 px.
5. **Aplikasi (PWA)**: bisa dipasang di HP dan desktop. Di Chrome/Edge, tekan tombol ⬇ di bilah atas. Di iPhone: Safari → Bagikan → Tambahkan ke Layar Utama.
6. **Notifikasi WhatsApp (Fonnte)**: menu **Notifikasi WA** untuk dosen dan admin. Pesan hanya dikirim atas instruksi dosen/admin, lewat antrean, maks. 25 pesan per menit. Jenis: kirim nilai, dosen tidak hadir, tugas baru, materi baru. Mahasiswa yang belum mengisi nomor WA di **Profil** akan dilewati.
7. **Panduan instalasi**: halaman panduan interaktif (`panduan-lms-mahaputra.html`), dengan tombol salin nama dan isi tiap berkas backend.

## Setelah mengganti Kode.gs
- Deploy: **Kelola deployment → Edit → Versi baru → Deploy** (URL `/exec` tetap).
- Jalankan `pasangTrigger_` sekali dari editor untuk memasang pemicu pengirim WA.
- Admin: menu **Notifikasi WA** → isi token Fonnte → **Simpan** → **Tes** → **Aktifkan**.

## Catatan
- Token Fonnte disimpan di Script Properties, tidak pernah ditampilkan penuh.
- Berkas `PANDUAN-INSTALASI.md` di zip ini masih versi lama. Gunakan panduan HTML terbaru.
