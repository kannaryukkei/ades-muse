# Clone hangat (warm clone) — Fase 23

Jangan clone baru per kerjaan bila clone hangat bisa dipakai. Clone
penuh mengunduh ulang seluruh histori + node_modules yang sudah ada;
menyegarkan clone kerja yang sudah ada jauh lebih murah.

## Cara pakai

```sh
# Segarkan clone kerja ke origin/main persis:
node scripts/sync-work-clone.mjs --clone ~/workspace/proof-barbershop/repo

# Default --clone adalah root repo ini, jadi dari dalam repo cukup:
node scripts/sync-work-clone.mjs
```

## Aturan

- **Menolak bila working tree kotor** (perubahan tracked yang belum
  di-commit), kecuali `--force` eksplisit. `reset --hard` membuang
  perubahan itu — penolakan ini yang mencegah kerja hilang diam-diam.
  File untracked tidak dihitung kotor.
- **File untracked tidak disentuh** — `git reset --hard` tidak
  menghapus untracked, jadi `runs/` dan `qa/` yang untracked di clone
  kerja tetap ada sesudah sync. Ini diverifikasi test
  (`test/sync-work-clone.test.mjs`), bukan asumsi.
- **Hanya `fetch + reset --hard origin/main`** — tidak ada push,
  tidak ada merge. Bila `origin/main` tidak ada, skrip gagal
  eksplisit dan tidak me-reset ke apa pun.
- **Jangan pakai clone kerja sungguhan sebagai fixture test** —
  test memakai repo git fixture di `/tmp` yang dibuat test itu sendiri.
