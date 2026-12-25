# AURA PLASTIK V3.1 — Upgrade Cloudflare existing
**Gunakan panduan ini untuk auraplastik.com yang sudah online.** Dokumen V2 lain dipertahankan sebagai referensi, bukan instruksi reset database. Tidak ada deployment produksi yang dilakukan oleh pembuat ZIP.

## Sebelum deploy (Windows PowerShell 5.1)
1. Simpan backup Git/source saat ini. Jika Cloudflare masih kehabisan kuota D1, tunggu reset harian 00:00 UTC (07:00 WIB). Backup D1 hanya jika kuota memungkinkan:
   ```powershell
   cd D:\GITHUB\auralandingpage
   git status
   npx wrangler d1 export aura-plastik-db --remote --output "aura-before-v31.sql"
   ```
   Jaga backup di luar Git/public. **Jangan restore seed, jangan jalankan reset/migration, jangan buat D1 baru.**
2. Ekstrak ZIP, salin isi folder auralandingpage-main ke repo existing (bukan folder bertingkat). Review perubahan dan pastikan tidak ada public/robots.txt legacy, serta tidak ada vendor duplikat lama. Simpan konfigurasi Access/R2 yang telah Anda aktifkan sendiri bila ada. Target tetap Worker auralandingpage, D1 aura-plastik-db, SITE_URL=https://auraplastik.com, INDEX_PUBLIC=true.
3. Jalankan lokal:
   ```powershell
   npm ci
   npm test
   Remove-Item -Recurse -Force dist -ErrorAction SilentlyContinue
   npm run build
   npx tsc --noEmit --incremental false
   node scripts/check-production.mjs
   git status
   git diff
   ```
   ESLint existing belum bersih (lihat audit); build dan TypeScript lulus di lingkungan pengujian. Jangan push bila Git integration melakukan auto-deploy sebelum Anda menyetujui cutover.
4. **Hanya setelah persetujuan Anda**, deploy: `npm run deploy`. Pastikan output menunjukkan Worker + D1 binding yang sama dan Cron */15.
5. Setelah deployment, katalog dapat dibuka dengan snapshot cadangan walaupun D1 sementara gagal. Cron akan memeriksa versi tiap 15 menit, menerbitkan snapshot D1 ketika perlu, termasuk setelah kuota kembali. Jika telah mengatur Access, gunakan tombol Publikasikan katalog di admin. Manual alternatif (opsional): set CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN (D1 Edit) sebagai environment variables sementara pada shell Anda, lalu `npm run catalog:publish -- --remote`. Jangan simpan token di repo. Jangan jalankan ketika kuota gagal. Jangan lakukan kedua metode tanpa alasan.
6. Verifikasi:
   ```powershell
   curl.exe -I https://auraplastik.com
   curl.exe https://auraplastik.com/robots.txt
   curl.exe -I https://auraplastik.com/sitemap.xml
   curl.exe -I "https://auraplastik.com/api/shop?q=cup%2012%20oz"
   curl.exe -I https://auraplastik.com/bot-connect.js
   [xml]$s = curl.exe -s https://auraplastik.com/sitemap.xml
   $s.urlset.url.Count
   npx wrangler tail auralandingpage
   ```
   Harapkan 200 halaman valid, 404 URL bot, canonical domain utama, X-Aura-Catalog published pada API GET setelah publish (fallback sebelum itu). Untuk memastikan status API gunakan curl.exe -i tanpa -I. Jumlah URL berubah mengikuti katalog; 1677 pada backup uji. Tail: 'catalog refresh' sekali per cold/miss, 'catalog published' setelah pembaruan; cek D1 Rows Read dan Workers CPU/Errors pada dashboard. Pastikan cron aktif. Jangan load test production.
7. Search Console: URL Inspection homepage + beberapa produk/guide; gunakan sitemap.xml yang sama. Lihat docs/SEO-KEYWORD-STRATEGY.md.

## Rollback
Jika ada regresi, gunakan Cloudflare Workers & Pages > auralandingpage > Deployments > versi sebelumnya > rollback, atau checkout commit sebelum upgrade lalu build/deploy ulang; kembalikan konfigurasi sebelumnya termasuk cron. Tidak ada schema migration, row snapshot baru di settings tidak mengubah produk/harga/stok, versi sebelumnya mengabaikannya. Jangan menghapus row snapshot tanpa alasan, jangan rollback D1 ke backup jika tidak terjadi kerusakan data. Versi lama masih membawa masalah pembacaan berat, jadi gunakan rollback hanya bila benar-benar perlu. Review/monitor lagi.

## Perhatian
Admin masih terkunci jika Access vars kosong; R2 tetap opsional. Jika D1 tidak dapat dibaca, cadangan publik berlabel belum live: stok/harga tidak dapat dipastikan saat itu. Setelah pemulihan, verifikasi data aktual. Perubahan langsung ke tabel yang tidak menulis log memerlukan publish manual. Tidak ada jaminan Google ranking atau CPU Free Tier di production sebelum verifikasi.
