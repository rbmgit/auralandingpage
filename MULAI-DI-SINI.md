# AURA PLASTIK — versi tanpa R2
D1 sudah diisi: aura-plastik-db (66150687-5d06-4aad-95c0-84cd34dc5427). Tidak perlu VPS, R2, atau kartu kredit untuk mengaktifkan R2. Layanan Workers dan D1 tetap mengikuti kuota akun Cloudflare.
 
1. Extract ZIP ke folder baru. Jalankan PowerShell **di folder yang berisi package.json**.
2. Jalankan:
 
```powershell
npm ci
npx wrangler login
npx wrangler whoami
npx wrangler d1 migrations apply DB --remote --config wrangler.jsonc
npx wrangler d1 execute DB --remote --config wrangler.jsonc --file migration-data/live-snapshot.sql
npx wrangler d1 execute DB --remote --config wrangler.jsonc --command "SELECT count(*) AS total FROM products;"
```
 
Harus 1622 pada D1 baru. Jangan mengulang restore bila sudah terisi; ini SQL INSERT untuk database kosong. Periksa akun dan target sebelum perintah remote.
 
3. Upload isi folder ZIP ke repo GitHub **privat** auralandingpage. Jangan upload node_modules, dist, .wrangler, .env atau token. Jika repo lama berisi file berbeda, gunakan branch baru atau backup sebelum mengganti source.
4. Cloudflare Git integration: project auralandingpage, root /, build npm run build, deploy npm run deploy, NODE_VERSION=22 (Node 22 terbaru), preview builds OFF, Protect entire website with Access OFF.
5. Deploy staging. SITE_URL masih kosong, INDEX_PUBLIC=false, admin terkunci sampai Access diatur. Untuk mengaktifkan admin, isi tiga Access vars sesuai DEPLOYMENT.md.
6. Setelah URL HTTPS final diketahui dan halaman public diuji, isi SITE_URL tanpa slash akhir, INDEX_PUBLIC menjadi string "true", redeploy, submit sitemap.xml di Google Search Console. Admin tetap terlindung walau public indexing aktif.
 
**Fitur foto:** desain/gambar bawaan tetap tersedia. Admin dapat menambah produk tanpa foto dan memilih gambar statis kategori/hero. Upload foto (file baru) tidak aktif sampai bucket R2 ditambahkan atau adapter lain diimplementasikan. Supabase Storage adalah opsi berikutnya, belum terhubung pada versi ini. Lihat DEPLOYMENT.md untuk detail.
