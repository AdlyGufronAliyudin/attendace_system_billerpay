# Arsitektur Frontend Admin

    src/
      app/        Routing saja: page.tsx tipis, hanya merender View dari feature
      features/   Satu folder per domain: api/ hooks/ components/ utils/ types.ts
      shared/     Dipakai lintas domain: api/ components/ hooks/ lib/ providers/ config/

## Aturan
- Arah import: app -> features -> shared. `shared` tidak boleh meng-import `features`.
- UI (components) tidak memanggil fetch; pakai `features/<x>/api` di atas `shared/api/api-client.ts`.
- State dan pemuatan data ada di hooks.
- Gaya dasar diubah di `shared/components/ui`.
- Nama file kebab-case.

## Contoh acuan
`features/overtime` dan `features/leave-requests`. Halaman daftar baru memakai `usePaginatedList` + `ListPage`.

## Request API
Semua lewat `features/<x>/api` (autentikasi tetap di `shared/lib/auth.ts`).
