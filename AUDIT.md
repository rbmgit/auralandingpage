# Revisi tanpa R2 — hasil QA terbaru
 
- D1 ID pengguna sudah diisi. Tidak ada binding R2 di Wrangler source maupun build output.
- Build PASS, TypeScript --noEmit PASS, 9/9 tes autentikasi PASS.
- Preflight konfigurasi staging PASS tanpa R2, tanpa SITE_URL dan Access (terkunci fail-closed); partial Access tetap ditolak.
- D1 migrasi dan restore 1.622 produk dari snapshot lokal PASS dengan --local. Tidak ada penulisan remote.
- HTTP lokal tanpa R2: /, /katalog, /kategori, /tentang, /daftar-belanja, /robots.txt, /sitemap.xml, /api/shop?q=cup, /hero.webp, dan sampel halaman produk 200. Sitemap 1.637 URL; pencarian cup 114 hasil.
- /admin dan /api/admin tanpa token 403. Rute /media/<key> tanpa bucket 404, tidak crash. Upload admin dinonaktifkan melalui UI dan mendapat 503 eksplisit pada handler tanpa binding; tes upload dengan akun Access asli belum dilakukan.
- Aset publik, snapshot live, katalog, dan keranjang tidak berubah. Admin memiliki pemilih aset statis kategori/hero dan pemberitahuan bila upload tidak aktif.
- Belum deploy remote, belum import remote, belum tes akun Access asli atau browser visual lengkap. Supabase Storage belum diintegrasikan. Tidak ada aktivasi R2/billing.
 
## Riwayat audit paket sebelumnya (R2 masih diwajibkan saat itu)
 
# Audit dan QA — AURA PLASTIK V2
25 Des 2026 WIB. Hasil uji terhadap kode lokal, bukan deployment production.
 
## Perubahan
 
- Vite config menggunakan Vinext dan plugin Cloudflare asli dengan input wrangler.jsonc. Tidak menggunakan .openai/hosting.json atau runtime connector Sites. Worker tidak lagi memerlukan binding CONNECTORS maupun header autentikasi ChatGPT. File scaffold/template yang tidak digunakan masih ada di source; tidak masuk jalur build/runtime aktif.
- Wrangler memakai compatibility date 2026-05-15 agar cocok runtime yang dibundel dependency lock. Pengujian awal dengan tanggal Desember ditolak workerd 2026-05-22; setelah koreksi, preview Worker lokal berjalan.
- Binding DB dan BUCKET eksplisit. D1 schema dipertahankan. Bootstrap data bukan lagi saat request publik pertama; seed/restore melalui perintah terpisah. Preflight menolak ID placeholder serta konfigurasi domain/Access kosong.
- Admin hanya Cloudflare Access: token diverifikasi RSA SHA-256, issuer, AUD, iat, exp, nbf, email; key rotation ditangani pengambilan JWKS. Worker dan route admin memvalidasi akses. API admin tetap punya pemeriksaan origin dan X-Aura untuk POST, validasi input dan no-store.
- SEO: domain HTTPS dari SITE_URL, canonical dan Open Graph dinamis, robots.txt dinamis, XML sitemap dengan URL encoding/XML escaping. Produk terbit berstok positif saja, berdasarkan visibilitas kategori dan subkategori. Product/Store JSON-LD dipertahankan; address menjadi PostalAddress. Query pencarian, filter nonkategori, daftar belanja noindex. Staging default INDEX_PUBLIC=false memasang noindex, sitemap belum aktif.
- Semua file Store.tsx, Panels.tsx, shopping.tsx, shopping.css, globals.css, Admin.tsx, admin.css, import.ts, excel.ts, classify.ts dan aset statis yang asli masih ada dan byte-identik (35 file diperiksa; robots.txt statis lama dihapus, diganti route baru). Tidak merombak desain.
 
## Pemeriksaan actual
 
| Pemeriksaan | Hasil |
|---|---|
| npm ci (683 packages) | PASS |
| npm run build (Vinext 1.0.0-beta.5) | PASS, output dist/server/wrangler.json + dist/client |
| npx tsc --noEmit | PASS |
| npm run test | 9/9 PASS (JWT sah, token hilang, email/audience/issuer salah, expired, iat masa depan, alg salah, signature dimodifikasi) |
| preflight konfigurasi default | PASS: menolak placeholder dengan exit 1 |
| D1 schema migration lokal | PASS |
| seed awal 1.622 produk, 16 price NULL | PASS, idempotent pada SQLite |
| snapshot D1 live read-only dan restore D1 lokal | PASS, 1.622/1.622 produk; SQLite field-by-field 0 perbedaan; original slug utuh |
| HTTP /, /katalog, /kategori, /tentang | 200 |
| HTTP /daftar-belanja, /katalog?q=cup | 200 + noindex |
| HTTP /api/shop?q=cup | 200; total 114 hasil pada snapshot |
| HTTP /robots.txt | 200; sitemap host uji |
| HTTP /sitemap.xml | 200; 1.637 URL, XML valid, seluruh URL dari origin uji |
| HTTP produk dari sitemap | 200; canonical dan Product JSON-LD ada |
| HTTP produk tidak ada | 404 |
| HTTP /admin dan /api/admin tanpa token Access, dengan header ChatGPT palsu | 403 + noindex |
| HTTP staging konfigurasi default | 200 + X-Robots-Tag noindex; sitemap 503 sampai indexing diaktifkan |
| R2 lokal | CLI upload object uji, GET via media route 200, Content-Type image/webp dan byte identik |
 
Domain QA menggunakan https://aura.example sebagai nilai override runtime lokal; bukan domain user atau nilai yang disimpan default. Tidak ada test data (object R2 QA, database state, cache) ikut ZIP.
 
## Batas QA / keputusan tanpa domain atau akun Cloudflare user
 
- Deployment remote, DNS, Google Search Console, login Access dengan akun asli dan CRUD admin end-to-end belum dilakukan. Konfigurasi real wajib diisi. Auth sah diuji secara kriptografis dengan key uji lokal, bukan token Access akun pemilik.
- Desain dan implementasi UI byte-identik untuk file yang disebutkan. Browser visual regression dan interaksi frontend penuh (filter, localStorage, WhatsApp, upload Excel via admin) belum diuji ulang karena tidak melakukan sesi browser/auth production. Verifikasi di staging sebelum go-live.
- R2 remote belum dimigrasi atau diinventarisasi. Snapshot tidak punya referensi foto produk maupun custom config; aset statis tersedia. Ketahui perubahan setelah snapshot.
- Tidak semua 5.410 ID AuraPOS tersedia di file asli; yang ada 1.622 positif. Data live juga 1.622. Jangan menganggap stok nonaktif telah ikut.
- Dependency lock dipertahankan, termasuk Vinext beta. Belum ada audit CVE menyeluruh; jalankan npm audit dan evaluasi kompatibilitas upgrade sebelum production.
- Keranjang di origin lama tidak dapat otomatis dipindahkan. Domain baru + Search Console harus diaktifkan sendiri; tidak ada jaminan indexing/ranking.
- Tidak ada deploy atau perubahan pada Site existing. Semua perintah remote di panduan hanya untuk eksekusi pemilik setelah persetujuan.
 
## Gate go-live
Isi D1 UUID, R2 bucket, SITE_URL, issuer/AUD, email pemilik. Restore snapshot ke D1 baru. Uji Access policy dan data/media. Deploy staging dengan index=false. Uji browser; apabila valid, set final domain dan INDEX_PUBLIC=true, redeploy, verifikasi robots/sitemap, submit Search Console.
