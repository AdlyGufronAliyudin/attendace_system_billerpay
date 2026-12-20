# Catatan Perubahan – Kalender Jadwal (modul Shift & Jadwal)

Cakupan: halaman **Kalender Jadwal** (`/schedule_overview`) dan **Detail Jadwal Pegawai** (`/schedule_overview/[userId]`).
Semua perubahan ada di `admin/` (frontend). **Backend tidak diubah.**

---

## 1. Riset UI/UX (ringkas) dan dampaknya ke desain

| Temuan riset | Penerapan |
|---|---|
| Tampilan **bulan** dipakai sebagai ringkasan besar untuk melihat pola dan celah jadwal, sedangkan detail ada di tampilan lebih kecil (Zoho Shifts). Rentang waktu diganti lewat panah/pemilih (Microsoft Shifts). | Index sekarang satu bulan penuh (baris = pegawai, kolom = tanggal). Detail pegawai tetap kalender bulanan. |
| **Warna tidak boleh jadi satu-satunya penanda** (WCAG 1.4.1). Pasangkan dengan teks/ikon, dan sediakan legend. | Status di blok utama selalu punya ikon + teks (✓ Hadir, ⏰ Telat, ✕ Alpa, dst). Kotak warna kecil punya tooltip + legend. |
| Date picker modern: judul bulan bisa diklik untuk memilih bulan/tahun, ada tombol "Hari ini" (SAP Fiori, Syncfusion, Material). | `MonthPicker`: klik "Desember 2026 ▾" → pilih tahun (‹ ›) + 12 bulan, plus tombol "Bulan ini". |

## 2. Ketidakefisienan / ketidakkonsistenan yang ditemukan di versi lama

- Index hanya 7 hari; tombol mundur minggu hanya muncul setelah maju, sehingga navigasi ke masa lalu aneh.
- Label cuti tidak konsisten: index menampilkan "Izin" untuk `LAINNYA`, sedangkan detail menampilkan "Cuti".
- Index menampilkan kode shift (P/S/M), detail menampilkan nama; tanggal lampau tetap menampilkan shift.
- Tag kehadiran hanya ada di detail, tidak ada di index; warna/arti tag tidak punya legend.
- Kode duplikat (`toLocalISODate` menduplikasi `toISODate`, `LEAVE_LABEL` ada dua versi).
- Index memanggil `/shifts` padahal `AssignmentFormModal` tidak memakai prop `shifts` (request sia-sia).
- **Bug di detail pegawai:** tombol *Edit Shift* di menu tanggal menutup menu tapi tidak membuka form apa pun, karena `AssignmentFormModal` di-import tetapi tidak pernah dirender. Sekarang sudah dirender.
- Bila absensi gagal dimuat, semua tanggal lampau berisiko tampil "Alpa" palsu. Sekarang status ditandai "tidak diketahui" dan tidak dilabeli Alpa.

## 3. Yang dikerjakan (sesuai permintaan)

### Index kalender jadwal
1. **Tabel satu bulan penuh** (tgl 1 sampai akhir bulan, 28–31 kolom). Kolom Nama dan header menempel saat di-scroll; kolom hari ini disorot; Sabtu/Minggu diberi tanda.
2. **Nomor tanggal** + nama hari pada header kolom.
3. **Mark kalender menampilkan nama shift** (bukan kode), plus jam. Hari dengan 2 shift menampilkan nama saja agar muat.
4. **Tanggal yang sudah lewat** berubah menjadi **validasi kehadiran**: ✓ Hadir (+jam masuk), ⏰ Telat (+menit), ✕ Alpa, Izin, Sakit, Cuti, Libur. Hari ini dan masa depan tetap menampilkan shift.
5. **Pemilih bulan**: `Desember 2026 ▾` `‹` `Bulan ini` `›`. Bulan disimpan di URL (`?month=2026-11`) agar tombol kembali dari halaman detail membawa Anda ke bulan yang sama.
6. Legend warna ditaruh di atas tabel. Filter tanggal lama dihapus karena digantikan pemilih bulan; filter jabatan tetap ada.

### Detail jadwal pegawai
1. Header: `‹` (kembali) → **foto profil** → nama + jabatan. Kode pegawai dihapus. Tombol "Kembali" di bagian bawah dihapus karena sudah digantikan `‹`. Jika belum ada foto, tampil ikon default.
2. **Sel kalender**: blok warna shift ±75% tinggi, sisanya ±25% strip **netral** berisi **kotak warna kecil** (tag) sebagai validasi kehadiran.
3. **Tanggal lewat**: info shift diganti ✓ Hadir / Telat / Alpa / dst. Nama dan jam shift tetap bisa dilihat dengan mengarahkan kursor ke sel (tooltip).
4. **Legend warna di Ringkasan**, contoh: `■ Izin  0 hari`. Hitungannya diturunkan dari tag yang sama dengan yang tampil di kalender, jadi pasti cocok.
5. **Pilihan bulan** pada kontrol `‹ Bulan ini ›` (judul bulan menjadi tombol pemilih).

### Arti kotak warna kecil (legend)
Hadir (hijau) · Terlambat (oranye) · Alpa (merah) · Izin (kuning) · Sakit (pink) · Cuti (biru) · Libur (abu) · Lembur (ungu) · **Tanpa check-out** (cyan, validasi tambahan: tanggal lampau yang punya check-in tetapi tidak punya check-out).

## 4. Daftar file

**Baru** (semua di `admin/src/components/schedules/`)
- `day-status.tsx` – satu-satunya sumber status, warna, ikon, dan hitungan harian (dipakai index, detail, ringkasan)
- `day-cell.tsx` – sel kalender 75/25 (ukuran `md` untuk detail, `sm` untuk tabel bulanan)
- `overview-month-table.tsx` – tabel bulan penuh untuk index
- `month-navigator.tsx` – `MonthPicker`, `MonthStepper`, `MonthNavigator`
- `status-legend.tsx` – legend ringkas di atas tabel
- `attendance-api.ts` – pengambilan absensi (per pegawai, maksimal 6 request paralel)

**Diubah**
- `admin/src/app/(admin)/(shift&schadule)/schedule_overview/page.tsx` (ditulis ulang, 824 → ±300 baris)
- `admin/src/app/(admin)/(shift&schadule)/schedule_overview/[userId]/page.tsx`
- `user-month-calendar.tsx`, `user-month-stats.ts`, `month-grid.ts` (tambah `parseMonthParam`)

Cara pasang: salin folder `admin/` dari paket ini ke atas repo (struktur path sama dengan repo). Tidak ada dependensi baru.

## 5. Keputusan desain dan asumsi (mohon dikoreksi bila kurang pas)

- "Kemarin atau yang sudah terlewat" saya artikan **tanggal < hari ini**. Hari ini tetap menampilkan shift, tetapi tag absensinya (mis. Hadir) sudah muncul.
- Pada tanggal lewat, **warna shift tetap dipertahankan** sebagai latar blok, dan teks info shift diganti status di dalam pill putih (agar terbaca di warna shift apa pun).
- **Alpa** = tanggal lampau, terjadwal kerja (bukan libur/izin), dan tidak ada absensi.
- Kotak warna kecil sengaja tanpa teks sesuai permintaan. Agar tetap ramah buta warna, status utama selalu ada teks + ikon, dan setiap kotak punya tooltip.
- Label `LAINNYA` disamakan menjadi **Cuti** di semua tempat.

## 6. Verifikasi

Sudah dilakukan:
- `tsc --noEmit` dan `eslint` pada semua file yang diubah/baru: **bersih**.
- Uji logika `buildDayView` dan `computeMonthStats` dengan data contoh (masa depan, hari ini, hadir, telat, tanpa check-out, lembur, alpa, absensi tidak diketahui, izin/sakit/cuti, libur, kosong): lulus.
- Render halaman asli di Chromium (`next dev`) dengan **API tiruan** dan data karangan. Lihat `preview-mock-data/*.png`. Itu bukan data asli Anda.

**Belum** dilakukan: uji dengan backend/database asli Anda, dan `next build` penuh (sandbox saya tidak bisa mengambil Google Fonts, dan repo punya error TypeScript lama, lihat bagian 7). Mohon cek manual terutama alur klik sel → modal atur jadwal dan data absensi asli.

## 7. Temuan lain (tidak saya ubah)

- `admin/src/components/schedules/reports.service.ts` adalah salinan kode **backend** (NestJS) yang nyasar di folder frontend dan tidak diimpor di mana pun. Ia menghasilkan banyak error TypeScript di `admin`. Sebaiknya dihapus.
- `admin/src/app/(admin)/employees/new/page.tsx` dan `employees/[id]/edit/page.tsx` punya error TypeScript lama (prop `EmployeeForm` kurang). Ini akan menggagalkan `next build`.
- `overtime-form-modal.tsx` (schedules) punya error lint `set-state-in-effect` lama.
- Judul modal tanggal masih "Atur Jadwal Hari Ini" walau tanggalnya bukan hari ini. Untuk tanggal lampau, modal juga belum menampilkan detail absensi (jam masuk/pulang).
- **Performa:** absensi diambil per pegawai (mis. 10 pegawai = 10 request kecil, paralel maks. 6). Untuk halaman 50–100 pegawai, disarankan menambah parameter `userIds` (atau endpoint bulk) di `GET /reports/attendance`. Karena backend memakai `forbidNonWhitelisted`, perubahan itu harus dilakukan di backend dulu sebelum frontend memakainya.
