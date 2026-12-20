# Catatan Perubahan: Modul Shift & Jadwal (Form Pembuatan Penugasan)

Repo: `attendace_system_billerpay` · Area: `admin/src/components/shift-schedule/`
Form yang dimaksud: wizard **"Penugasan per Jabatan"** (di kode: `TemplateWizard`, judul modal "Buat Template Jadwal").

---

## 1. Hal yang perlu Anda tahu lebih dulu

1. **Foto referensi stepper tidak ikut terkirim** (saya hanya menerima teks). Karena itu tampilan stepper saya buat berdasarkan pola stepper standar: lingkaran bernomor yang dihubungkan garis, dengan label dan subjudul. Seluruh tampilannya ada di **satu file** (`template-stepper.tsx`), jadi mudah disesuaikan. Kirim ulang fotonya dan saya samakan persis.
2. Instruksi *"(icon) 3, tags nama pegawai"* saya terjemahkan menjadi: ikon users + jumlah anggota di bawah nama grup, diikuti **daftar nama** (bukan tags). Alasannya ada di bagian 3.
3. Semua perubahan **belum di-commit/push** (akses saya ke repo hanya baca). Terapkan lewat zip atau patch (bagian 8).

---

## 2. Riset dan hasil audit

### Sumber yang saya pakai
| Sumber | Temuan yang saya terapkan |
|---|---|
| Visa Product Design System, pola *Wizard* (design.visa.com/patterns/wizard/usage) | Label langkah maksimal 3 kata, boleh ada subjudul; kelompokkan isian sesuai cara berpikir pengguna; tombol Kembali/Lanjut konsisten; boleh melompat ke langkah yang **sudah selesai** tetapi tidak boleh melompati langkah; diakhiri halaman review. |
| SaaS UI, pola *master-detail* (saasui.design) | Item terpilih harus jelas (aksen/highlight); tampilkan **status di daftar** tanpa harus membuka item; panel detail yang kosong harus berisi petunjuk, bukan area kosong; di layar sempit tumpuk daftar lalu detail. |
| W3C WAI, *Multi-page Forms* (w3.org/WAI/tutorials/forms/multi-page) | Tunjukkan jumlah langkah dan posisi saat ini; beri petunjuk status langkah (selesai/aktif) juga untuk pembaca layar; pengguna harus bisa kembali ke langkah selesai tanpa kehilangan isian. |
| Oracle Workforce Scheduling, catatan rilis kalender (docs.oracle.com) | Hanya relevan sebagian: tooltip pada shift. Sumber ini **tidak** membahas warna/legenda, jadi keputusan legenda murni dari audit saya, bukan dari sumber ini. |

### Audit kalender: sebelum vs sesudah
Sebelumnya ada **4 implementasi grid bulan** yang masing-masing berbeda. Tiga di antaranya (editor, preview review, kalender detail template) kini memakai satu set komponen (`calendar-ui.tsx`).

| Aspek | Sebelum | Sesudah |
|---|---|---|
| Header hari | "Senin" di kalender detail, "Sen" di yang lain | Singkat (SEN…MIN) di semua, Sab/Min merah |
| Tinggi sel | 68 / 84 / 84 / 92 px | 84 px |
| Badge tanggal | Lingkaran; chip teks "(5) Shift Pagi" di review; lingkaran kecil di kalender pegawai | Lingkaran seragam |
| Isi sel kerja | Editor hanya jam mulai; yang lain nama + rentang jam | Nama + rentang jam di semua |
| Legenda warna | Hanya di kalender detail | Editor, review, dan detail |
| Navigasi bulan | 3 susunan berbeda | Satu komponen `MonthNav` |
| Fungsi `isoWeekday` | Disalin di 3 file | Satu sumber |

---

## 3. Yang Anda minta, dan apa yang saya kerjakan

### Langkah 1 / stepper
- **Masa berlaku jadwal dipindah ke langkah 1** ("Info & masa berlaku"), tepat di bawah pilihan *Tipe template* karena bentuk inputnya bergantung pada tipe tersebut (rentang tanggal / bulan / tahun).
- Karena langkah 1 lapang, input masa berlaku tidak lagi berupa popover "buka-tutup-Selesai": tampil **langsung (inline)**, dengan ringkasan "Berlaku 16 Des 2026 – 22 Des 2026 · 7 hari". Tombol durasi cepat diberi keterangan jelas dan yang aktif ter-highlight.
- Pilihan *Tipe template* (Per Minggu / Per Bulan / Per Tahun) diubah dari dropdown menjadi **kontrol segmented** karena hanya 3 pilihan dan lebih baik terlihat semuanya sekaligus.
- Langkah 1 dibagi 3 kotak bertajuk: *Informasi dasar*, *Pola & masa berlaku*, *Tipe jadwal*.
- Di langkah 2 ada **bilah konteks** (jabatan · pola · periode · "Ubah di langkah 1") agar periode tetap terlihat walau inputnya sudah di langkah 1.
- **Stepper baru**: lingkaran bernomor + garis penghubung, langkah selesai berwarna hijau dengan centang (bisa diklik untuk kembali), langkah aktif biru, label + subjudul.

### Langkah "Grup & penugasan" (shift rotasi)
| Permintaan | Hasil |
|---|---|
| Hapus "Atur shift grup ini" | Dihapus. Kotak grup sendiri yang diklik. |
| Tombol *Tambah anggota* ke atas, di samping nama grup | Baris atas kotak grup: `[Nama grup] [Tambah anggota] [hapus]`. |
| Ikon users + jumlah + nama pegawai | Di bawahnya: `(ikon) 3 anggota` lalu **daftar nama** (dengan kode pegawai dan tombol keluarkan). |
| Form shift per grup muncul saat kotak grup diklik | Pola master-detail: daftar grup di kiri, form shift grup terpilih muncul di kanan. Sebelum ada yang diklik, panel kanan menampilkan petunjuk dan daftar status tiap grup. Ada tombol "Tutup". Fokus keyboard ke dalam kotak grup juga memilihnya. |
| "0 anggota belum punya grup", *Bagi rata*, *Tambah grup* dipindah ke atas dan dipisah dari kotak grup | Menjadi **bilah status** selebar penuh di atas: kuning bila masih ada pegawai tanpa grup, hijau bila sudah 0. Gayanya sengaja berbeda dari kotak grup (bukan kartu putih berbingkai abu). |

**Kenapa daftar, bukan tags?** Nama pegawai panjangnya bervariasi sehingga tags terpotong tidak rata dan makin berantakan jika anggota banyak; daftar rapi sejajar, bisa menampilkan kode pegawai, tombol keluarkan selalu di kolom yang sama, dan tingginya dibatasi (scroll) agar kotak grup tidak melar. Jika Anda tetap lebih suka tags, bagian itu ada di `template-group-step.tsx`, blok komentar "Anggota: ikon users + jumlah".

**Tambahan di kotak grup:** baris status di bawah tiap kotak ("1 hari kerja/minggu · 8 jam/minggu", atau peringatan "Shift belum diatur"/alasan jadwal belum valid). Dengan begitu pengguna tahu grup mana yang belum lengkap tanpa membuka satu per satu.

### "Perjelas design, system, UI, UX"
- Preset shift (Pagi/Siang/Sore/Malam) di form shift diubah dari dropdown "Quick akses" di **bawah** menjadi **chip "Pilih cepat" di atas**: pilih preset dulu, baru sesuaikan detail. Berlaku di semua tempat yang memakai editor shift ini.
- Tiga kalender diseragamkan (tabel bagian 2), plus legenda warna dan tooltip pada tiap sel.
- Tinggi dialog wizard dinaikkan (46rem menjadi 52rem) karena langkah grup sekarang punya bilah tambahan di atas. Dilakukan lewat prop opsional `height` di `Modal`, default-nya tidak berubah sehingga dialog lain tak terpengaruh.

---

## 4. Perbaikan kecil yang ikut saya lakukan (di luar daftar Anda)
1. **Tautan "Perbaiki" saat konflik masa berlaku** sebelumnya menuju langkah 1, padahal input masa berlaku ada di langkah 2/3, jadi salah arah. Sekarang sudah benar karena inputnya memang di langkah 1.
2. **Celah menyimpan masa berlaku tidak valid:** pengguna bisa kembali ke input masa berlaku, merusaknya, lalu melompat ke Review lewat stepper dan menekan Simpan. Sekarang (a) lompat maju lewat stepper memvalidasi langkah-langkah yang dilewati, dan (b) review memblokir simpan bila masa berlaku tidak valid.
3. Peringatan lint (dependency hooks) di `template-wizard.tsx` ikut hilang.

---

## 5. Daftar file

**Baru (2)**
- `admin/src/components/shift-schedule/calendar-ui.tsx`: komponen kalender bersama (grid, sel hari, legenda, navigasi bulan)
- `admin/src/components/shift-schedule/template-stepper.tsx`: stepper

**Diubah (10)**
- `.../shift-schedule/template-wizard.tsx`: struktur langkah 1, stepper, bilah konteks, validasi lompat langkah
- `.../shift-schedule/template-group-step.tsx`: ditulis ulang (master-detail, bilah status atas, daftar anggota)
- `.../shift-schedule/template-validity-picker.tsx`: dari popover menjadi inline
- `.../shift-schedule/template-form.ts`: deskripsi langkah, label langkah baru, helper `periodLabel`, validasi masa berlaku di langkah 1
- `.../shift-schedule/template-schedule-editor.tsx`: memakai kalender bersama; slot `validity` dibuang
- `.../shift-schedule/template-calendar.tsx`: memakai kalender bersama
- `.../shift-schedule/template-review.tsx`: memakai kalender bersama + legenda
- `.../shift-schedule/shift-inline-editor.tsx`: chip preset di atas
- `.../shift-schedule/template-tab.tsx`: tinggi modal + teks deskripsi (2 baris)
- `admin/src/components/ui/modal.tsx`: prop opsional `height`

---

## 6. Cara saya memverifikasi
- `tsc --noEmit`: **tidak ada error baru** (jumlahnya sama dengan sebelum saya mengubah apa pun: 30, semuanya di luar modul ini, lihat bagian 7).
- `eslint` pada seluruh folder `shift-schedule` dan `modal.tsx`: bersih.
- Saya menjalankan wizard asli di browser (Chrome, data pegawai tiruan) dan memeriksa 16 skenario, semuanya lulus tanpa error console: klik grup memunculkan form; tambah anggota (3 orang); Bagi rata; atur shift dua grup; pindah grup mengganti form; Tutup kembali ke petunjuk; lanjut ke review; lompat langkah ditolak saat nama dikosongkan; kalender bulanan (klik tanggal, preset, salin 7 hari, preview review); tampilan layar 390px.
- **Belum teruji:** koneksi ke backend sungguhan (saya memakai respons tiruan), simpan ke API, serta halaman lain di luar modul ini. Font Noto Sans tidak bisa diunduh di lingkungan saya sehingga lebar teks bisa sedikit berbeda dari tampilan Anda.

---

## 7. Temuan di luar tugas (tidak saya ubah, mohon dipertimbangkan)
1. **Bug CSS global, berdampak ke seluruh aplikasi.** Di `admin/src/app/globals.css`, aturan `button, input, textarea, select { font: inherit; }` berada **di luar `@layer`**. Di Tailwind v4, CSS tanpa layer selalu mengalahkan utility, sehingga `text-xs`, `text-sm`, `font-medium` pada semua tombol dan input **diabaikan** (ukuran font mengikuti induknya). Perbaikan satu baris: bungkus dengan `@layer base { ... }` atau hapus (preflight Tailwind sudah melakukan hal yang sama). Saya sudah mengujinya dan tampilan modul ini tetap rapi, tetapi ukuran font di halaman lain akan berubah, jadi cek halaman lain setelahnya.
2. **File backend salah folder:** `admin/src/components/schedules/reports.service.ts` berisi kode NestJS + Prisma dan tidak diimpor di mana pun di admin. File ini penyebab 28 dari 30 error `tsc`, dan berpotensi menggagalkan `next build` (build penuh tidak saya jalankan). Kemungkinan seharusnya ada di folder `api`.
3. **Istilah tidak konsisten:** tombol bertuliskan "Penugasan per Jabatan", modalnya "Buat Template Jadwal", tabelnya "Template". Pilih satu istilah agar pengguna tidak bingung (itu juga istilah yang Anda pakai: "penugasan").
4. **Kalender pegawai** (`schedules/user-month-calendar.tsx`) belum saya sentuh: tinggi sel 92px, badge lebih kecil, font 9–10px, dan tata letak sel berbeda. Komponen ini dipakai di halaman `schedule_overview/[userId]`; bisa diseragamkan dengan `calendar-ui.tsx` pada tahap berikutnya (perlu hati-hati karena sel di sana juga menampilkan data absensi).
5. Saran opsional dari W3C: tuliskan juga "Langkah 2 dari 3" pada judul halaman. Stepper sudah menunjukkan posisi, tapi pengulangan teks akan membantu pembaca layar.

---

## 8. Cara menerapkan
- **Zip:** ekstrak ke root repo (struktur folder sudah sama, `admin/src/...`), timpa file yang ada.
- **Patch:** dari root repo jalankan `git apply perubahan-shift-jadwal.patch`.
- Setelah itu, dari folder `admin`: `npm run lint` dan `npx tsc --noEmit`.
