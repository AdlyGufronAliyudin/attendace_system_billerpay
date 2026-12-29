# Design system admin

- Warna: `brand-*` untuk aksi dan status aktif. Teks: slate-900 (judul), slate-700 (isi), slate-500 (sekunder, paling pudar).
- Tipografi: `text-xl` judul halaman, `text-base` judul dialog, `text-sm` isi/tabel, `text-xs` header tabel dan label, `text-micro` (11px) hanya untuk kalender padat.
- Form: kontrol standar tinggi 32px, teks nilai 12px, padding horizontal 12px; label 12px dengan jarak 6px ke kontrol. Gunakan jarak 16px antarbidang dalam satu formulir.
- Radius: `rounded-lg` kontrol dan tabel, `rounded-2xl` dialog, `rounded-full` badge.
- Header tabel: class `table-head` pada `<thead>`. Tombol toolbar: tinggi 32px (`Button` ukuran `md`).
- Scrollbar diatur global di `globals.css`; jangan menambah gaya per komponen.
- Komponen: pakai `Button`, `Input`, `SearchInput`, `Badge`, `DataTable`, dan `fieldClass`; jangan menulis gaya tombol/input baru.
- Tinggi halaman daftar: `h-(--page-height)`.
- Kalender: pakai `shared/components/calendar` (`CalendarGrid`, `DayNumber`, `BlankCell`, `MonthNavigator`); jangan membuat grid atau navigasi bulan sendiri.
