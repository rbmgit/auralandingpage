# AURA PLASTIK V2 — Cloudflare tanpa R2
Panduan untuk pemilik (Windows PowerShell atau terminal). **Jangan deploy ke Worker lama sebelum backup dan validasi.** Paket ini tidak melakukan deployment otomatis. Node.js >=22.13 (disarankan 22 LTS terbaru atau 24 LTS).
 
## 1. Persiapan GitHub
Ekstrak ZIP dan unggah **isi** folder proyek (package.json, package-lock.json, app/, db/, public/, worker/, wrangler.jsonc, dst.) ke root repo privat. Jangan upload .env, .dev.vars, token API, backup database di repo publik, node_modules, .wrangler atau dist. SQL katalog berisi data toko; repo privat disarankan.
 
```powershell
npm ci
npx wrangler login
npx wrangler whoami
```
 
Gunakan akun Cloudflare sendiri. D1 aura-plastik-db sudah dibuat; ID 66150687-5d06-4aad-95c0-84cd34dc5427 sudah diisi. Verifikasi akun benar sebelum perintah remote. Nama Worker sudah diatur auralandingpage; jika itu Worker existing, pakai nama staging berbeda dulu dan jangan menimpa produksi tanpa persetujuan. R2 tidak diperlukan dan tidak dikonfigurasi dalam paket ini. Tidak perlu aktivasi billing R2.
 
## 2. Database: pilih **satu** jalur
Paket tidak otomatis melakukan seed pada request pengunjung. Inisialisasi dilakukan secara eksplisit agar pertama kali website dibuka tidak gagal karena batas query Worker.
 
Untuk D1 baru:
```powershell
npx wrangler d1 migrations apply DB --remote --config wrangler.jsonc
```
 
**A. Backup live tersedia:** gunakan backup aktual (lihat MIGRATION.md). Untuk SQL berisi INSERT saja dan schema baru kosong, jalankan:
```powershell
npx wrangler d1 execute DB --remote --config wrangler.jsonc --file migration-data/live-snapshot.sql
```
Hanya gunakan file ini jika benar-benar terdapat dalam ZIP dan MIGRATION.md menandai snapshot lengkap. Untuk dump D1 eksternal yang juga berisi CREATE TABLE, impor ke database kosong terpisah tanpa menjalankan migrasi schema dahulu, lalu verifikasi tabel/migration history. Jangan mencampur seed dengan restore.
 
**B. Fresh start jika tidak ada backup:** gunakan snapshot bawaan tanggal 24 Des 2026 (1.622 produk positif, 16 tanpa harga valid; bukan seluruh 5.410 ID AuraPOS).
```powershell
npx wrangler d1 execute DB --remote --config wrangler.jsonc --file migration-data/seed-products.sql
```
URL produk fresh-start dibentuk deterministik; tidak sama dengan slug lama yang acak. Untuk mempertahankan slug, gambar dan kurasi admin gunakan snapshot live.
 
Validasi D1:
```powershell
npx wrangler d1 execute DB --remote --config wrangler.jsonc --command "SELECT count(*) total, sum(stock>0) positive, sum(price IS NULL) no_price FROM products;"
npx wrangler d1 execute DB --remote --config wrangler.jsonc --command "SELECT key FROM settings; SELECT count(*) FROM log;"
```
Harus ada setting init. Bandingkan hasil dengan backup. Pastikan harga NULL tampil Tanya Harga, stok nol/negatif tidak tampil, kategori disembunyikan tetap tersembunyi.
 
## 3. Domain dan keamanan admin
Di Cloudflare pilih domain final HTTPS milik AURA PLASTIK. Domain belum diberikan, jadi konfigurasi default kosong. Untuk cutover, set custom domain melalui Workers & Pages > Worker > Settings > Domains & Routes. Domain staging bisa memakai URL workers.dev yang nyata selama pengujian. SITE_URL tidak boleh diakhiri slash.
 
Autentikasi: **Cloudflare Zero Trust Access, bukan ChatGPT dan bukan password default**. Toko publik tidak boleh diproteksi seluruhnya.
 
1. Buka Zero Trust > Access > Applications > Add an application > Self-hosted. Buat **satu aplikasi** dengan path `/admin` dan `/api/admin` pada host yang sama (tambahkan juga path turunan bila perlu sesuai UI). Kedua path harus memakai AUD yang sama.
2. Policy Allow hanya email pengelola yang ditentukan; aktifkan login One-time PIN atau IdP sendiri. Tidak boleh ada Bypass/Everyone policy. Atur masa sesi wajar (misalnya 8 jam). Verifikasi dari browser incognito bahwa /admin menampilkan login Access.
3. Salin team domain (mis. https://nama-tim.cloudflareaccess.com), Application Audience/AUD dari aplikasi Access, dan email pengelola. Masukkan ke `wrangler.jsonc`:
 
```json
"vars": {
  "SITE_URL": "https://domain-final-milik-anda",
  "INDEX_PUBLIC": "false",
  "ACCESS_TEAM_DOMAIN": "https://nama-tim.cloudflareaccess.com",
  "ACCESS_AUD": "AUD-aplikasi-yang-sebenarnya",
  "ADMIN_EMAIL": "email-pengelola-yang-sebenarnya"
}
```
 
Worker juga melakukan verifikasi kriptografis JWT RS256, issuer, audience, expiry dan email; request tanpa token yang sah ditolak 403 walau melewati URL Worker alternatif. Header identitas ChatGPT lama tidak dipercaya. Tidak ada pemilik yang bisa mendaftarkan dirinya dari browser. Tanpa konfigurasi Access, dashboard admin sengaja terkunci. Untuk logout gunakan fasilitas Access (`/cdn-cgi/access/logout` pada domain aplikasi). Jika satu aplikasi tidak dapat memiliki kedua path, jangan membuat dua AUD berbeda tanpa mengubah validasi.
 
## 4. Build & deployment
Setelah pengaturan di atas, validasi build lokal:
```powershell
npm run test
npm run build
node scripts/check-production.mjs
```
Node versi 22 terbaru diperlukan untuk menjalankan tes TypeScript langsung. Build menghasilkan dist/server/wrangler.json dan dist/client; Wrangler otomatis menemukan konfigurasi output Vite.
 
### Cloudflare dashboard (Git integration)
- Project name / Worker name: auralandingpage (atau nama staging persis di wrangler.jsonc).
- Root directory: kosong atau ./ jika package.json berada di root.
- Build command: `npm run build`
- Deploy command: `npm run deploy`
- Node version environment variable: NODE_VERSION = 22 (atau 24).
- Preview builds: OFF dahulu.
- Protect with Cloudflare Access **untuk seluruh website**: OFF. Access admin diatur terpisah pada dua path di atas.
- Commit wrangler.jsonc yang telah diisi. Jangan meletakkan credential di Git. Deploy script menolak D1 placeholder, konfigurasi Access parsial, serta domain yang belum valid apabila indexing diaktifkan. Staging dapat di-deploy dengan SITE_URL kosong, INDEX_PUBLIC=false dan seluruh Access vars kosong; admin tetap terkunci 403.
- Alternatif CLI setelah build: `npm run deploy`.
 
Jangan klik Deploy sebelum database benar-benar siap dan target Worker benar. Deployment Git akan membangun ulang ketika push; jangan push konfigurasi staging ke branch produksi tanpa review. Jangan set INDEX_PUBLIC=true dulu.
 
## 5. Uji sebelum indexing
- Halaman /, /katalog, /kategori, /tentang, /produk/[slug] merespons HTTP 200 dan HTML server memuat konten produk.
- Cek filter, pencarian, daftar belanja (localStorage), tambah/kurangi jumlah dan WhatsApp.
- Cek /admin dan /api/admin tanpa akses -> login Access di edge atau 403 dari Worker; akun sah dapat buka dashboard dan lakukan pengujian CRUD pada staging. Uji Excel preview. Upload gambar sengaja dinonaktifkan sampai storage opsional dikonfigurasi.
- Gambar bawaan dari folder public tetap tampil tanpa R2. Upload foto admin nonaktif; /media/<key> yang tidak tersedia mengembalikan 404 tanpa crash. Admin dapat memilih aset bawaan untuk kategori/hero.
- Uji mobile dan desktop. Pastikan nomor, alamat, harga dan jam buka benar.
- Confirm domain, SSL, HTTP 200 dan canonical. Set SITE_URL hanya ke host final, INDEX_PUBLIC menjadi string "true", build dan deploy ulang setelah semua uji selesai.
- /robots.txt menampilkan sitemap domain benar, /sitemap.xml HTTP 200 dan semua URL absolut domain final. /admin dan /api/ diblokir via robots dan dilindungi Access; jangan menganggap robots.txt sebagai keamanan.
- Filter, sort, pencarian dan keranjang tidak diindeks. Produk hanya muncul di sitemap ketika dipublikasikan, kategori terlihat dan stok positif. URL produk tidak tersedia harus mengembalikan 404.
 
## 6. Naik Google
1. Buka https://search.google.com/search-console/ dan pilih Add property > Domain untuk domain kustom sendiri. Salin TXT verifikasi ke Cloudflare DNS (jangan hapus record existing).
2. Setelah verified dan INDEX_PUBLIC=true, di Sitemaps masukkan sitemap.xml pada property yang sesuai.
3. URL Inspection: cek halaman beranda, /katalog, kategori utama dan beberapa produk. Test live URL > Request indexing bila layak. Jangan submit ulang berulang kali.
4. Pantau Pages/Indexing, Sitemaps, Performance; perbaiki crawl errors. Pastikan tidak ada noindex, 403 Access, canonical domain lama, atau 5xx untuk halaman publik.
5. Lengkapi Google Business Profile AURA PLASTIK dengan nama, alamat toko, nomor WhatsApp/telepon, jam buka dan link website yang konsisten. Hubungkan website dari profil bisnis. Gunakan foto outlet dan produk asli.
 
Google menentukan sendiri kapan dan apakah halaman diindeks; SEO bukan garansi ranking halaman pertama. Product schema tanpa foto/price dapat tidak memenuhi syarat rich results; jangan membuat review atau foto palsu.
 
Referensi resmi:
- https://developers.cloudflare.com/workers/vite-plugin/reference/migrating-from-wrangler-dev/
- https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
- https://developers.cloudflare.com/d1/reference/migrations/
- https://developers.cloudflare.com/r2/
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl
- https://search.google.com/search-console/

## 7. Penyimpanan foto opsional
Default: tidak ada binding BUCKET. Semua desain dan aset bawaan tetap tersedia lewat Cloudflare static assets. Snapshot live saat ini tidak memuat referensi foto R2. Tidak ada foto dummy pengganti produk.

Jika nantinya R2 diaktifkan, buat bucket dan tambahkan kembali ke wrangler.jsonc:
```json
"r2_buckets": [{"binding": "BUCKET", "bucket_name": "aura-plastik-media"}]
```
Pastikan koma JSON benar dan bucket benar-benar ada. Build/deploy ulang setelah pengujian. Upload kembali tersedia otomatis ketika binding BUCKET aktif.

Alternatif Supabase Storage dapat diintegrasikan nanti dengan bucket, project URL, server-side credential, kebijakan akses dan adapter upload/fetch tersendiri. **Adapter Supabase belum diimplementasikan dalam paket ini**; tidak ada service-role key di frontend atau Git. Ketentuan kuota dan billing provider harus diperiksa saat mengaktifkan. Jangan menyimpan gambar besar di D1 hanya agar menghindari R2.
