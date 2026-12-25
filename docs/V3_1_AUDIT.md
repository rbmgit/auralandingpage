# Audit AURA PLASTIK V3.1 — static-first + search
Tanggal proyek: 25 Desember 2026. Tidak ada deployment, query, atau perubahan terhadap D1 produksi. Input: ZIP existing auralandingpage-main, log insiden, daftar produk/varian pemilik, cadangan SQL existing. Semua pengujian pada SQLite, mock dan Wrangler/workerd lokal.

## Root cause dan bukti
- Log pemilik: D1_ERROR account exceeded free daily row read limit; ~8.150 query, ~8 juta reads, 20 writes, 799 KB storage. Rata-rata ~982 reads/query. Ini kuota pembacaan, bukan disk penuh. Cloudflare Free D1 5 juta rows read/hari per account, reset 00:00 UTC (07 WIB). Window metrik bisa berbeda dari window kuota.
- Baseline db/core.ts getState() mengagregasi produk GROUP BY category/subcategory; EXPLAIN QUERY PLAN pada snapshot aktual: SCAN products USING COVERING INDEX category_idx, temporary B-tree GROUP BY dan ORDER BY. Index tersebut masih harus dilalui penuh. SQL list/search menghitung/facet/filter produk berulang, termasuk instr() yang tidak dapat menyaring dengan index B-tree biasa. Metadata dan page route memanggil context secara terpisah. Sitemap memanggil state dan membaca daftar slug. Semua tidak perlu berulang per pengunjung; indikasi request amplification yang terverifikasi di kode, namun kontribusi masing-masing terhadap insiden produksi, jumlah crawler/traffic, duplicate render yang benar-benar terjadi dan polling belum dapat diukur dari log pemilik.
- Catch-all app/[[...path]] sebelumnya menerima invalid path dan berpotensi memicu getState sebelum 404. /bot-connect.js dan /css/support_parent.css sekarang ditolak awal tanpa D1. Tidak ditemukan bukti infinite client polling; Finder memakai debounce. Query API tetap ada agar payload mobile kecil, tetapi search tidak query produk D1.
- Original admin tetap D1, SQL admin/import sengaja tidak diganti menjadi data statis. Existing R2/media dan auth tetap dipertahankan.

## Arsitektur
Sebelum: request SSR / API / sitemap -> query D1 state/products. Setelah: admin/import -> D1 primary -> snapshot satu row settings (public_catalog_v3_1) -> in-memory/edge cache 5 menit -> renderer/API. Bundled bootstrap sebagai emergency fallback jika snapshot belum tersedia; edge last-known-good disimpan hingga 7 hari best-effort. Cron tiap 15 menit hanya memeriksa revision log + published revision, publish jika berbeda. Tidak ada database, KV, R2 atau paid dependency baru; tidak ada schema migration. Snapshot berisi field publik dan atribut pencarian yang dibutuhkan server, bukan purchase cost/supplier prices/internal stock count. API tidak mengirim seluruh index ke browser. Harga jual publik existing tidak diubah. Fallback stok/harga diberi peringatan, Product Offer tidak diterbitkan pada fallback. Slug lama dipertahankan, produk tidak terbit/stock <=0 disaring saat publish.
- Cache warm: zero D1 read pada jalur katalog, bukan jaminan zero setiap request. Cold/miss: satu indexed settings row. Edge cache bersifat per lokasi, bisa eviction; concurrent cold starts dan CPU cost bisa berbeda. Tidak meng-cache admin/response HTML lintas user atau Cloudflare Access token.
- Publish konsisten melalui D1 batch dan CAS revision log; hanya sekali per operasi admin/import yang sukses, bukan satu kali per baris import. Bila publish gagal setelah DB commit, pesan admin eksplisit dan cron retry; manual publish tersedia. Perubahan eksternal tanpa log tidak terdeteksi otomatis sampai manual publish. Cache antar lokasi bisa tertinggal sekitar 5 menit, cron lag tambahan hingga 15 menit pada perubahan ber-log yang belum terpublikasi.
- D1 batas row 2 MB; snapshot saat uji sekitar 428 KB, limit aman 1.8 MB. Jika melewati limit publish gagal dan data terakhir tetap tersedia; pecah snapshot bila katalog tumbuh jauh lebih besar.

## Hasil uji
| Uji | Hasil |
|---|---|
| Build Vinext | PASS, semua 7 route patterns |
| TypeScript npx tsc --noEmit | PASS |
| Unit tests | 15/15 PASS termasuk Access, snapshot filter/slug, search/SKU/alias, pagination/facets/cart, perubahan stok/visibility, cache expiry/invalidasi/quota mock |
| Local preview D1 belum punya schema | homepage, katalog, produk, kategori, query, sitemap, robots, grosir, guide, cart 200 dengan fallback; merek Starindo 200 setelah fix allowlist |
| Unknown path /bot-connect.js, /css/support_parent.css; unknown product | 404 |
| Unauthenticated admin & admin API | 403 |
| Static hero asset | 200 |
| Sitemap parse | 1677 URL valid pada snapshot uji; 1637 lama + 40 landing baru |
| SEO fallback | canonical domain final; cart noindex; no Product Offer jika data belum live |
| Local D1 restore+publish | PASS via temporary QA dispatch to actual scheduled worker function; 1622 products, revision 1, 1628 rows read |
| Local cold public API | 1 rows_read, 1 query |
| Local warm HTTP | 30 request campuran homepage/API/sitemap, semua 200; tidak ada refresh D1 tambahan pada log |
| Production preflight | PASS; Access kosong dan R2 tidak aktif sesuai input |
| ESLint | belum bersih; baseline 79 temuan (56 error, 23 warning); lint V3.1 juga belum PASS (antara lain plain anchor untuk crawlable links, React effects existing, explicit any existing). |

### Benchmark setara
Skrip npm run catalog:benchmark menjalankan 1000 request publik simulasi berurutan (1 request/detik, satu isolate, jenis akses bergantian). Dataset aktif 1622. Baseline sengaja hanya menghitung query agregasi getState, bukan query tambahan, sebagai lower bound:
- Baseline: 1000 aggregate queries x minimum 1622 rows visited = 1.622.000 rows.
- V3.1: 4 snapshot reads = 4 row-equivalents (TTL 300 detik). EXPLAIN: SEARCH settings USING INDEX sqlite_autoindex_settings_1 (key=?).
- Penurunan simulasi lower-bound 99,99975%. Ini bukan projected produksi atau pengukuran billing. Actual local log cold 1/warm 30 zero seperti tabel. Publikasi dan cron terpisah dari skenario baca publik. Jangan bandingkan waktu SQLite vs Cloudflare network sebagai latency produksi.

## File dan perubahan
- db/catalog-config.ts, catalog-data.ts, catalog-reader.ts, public-catalog.ts, catalog-publish.ts, catalog-bootstrap.json: config, public snapshot, filter/search/reader, publish/fallback.
- db/core.ts: public query jalur lama dihapus; admin preserved.
- app/[[...path]]/page.tsx, app/seo.ts, app/model.ts, app/Store.tsx dan CSS: metadata, schema, brand/guides/grosir, internal links/pagination, label stale. Layout/warna/kartu/navigation utama tetap. Tidak membuat stok atau supplier listing palsu.
- app/api/shop/route.ts, app/sitemap.xml/route.ts: snapshot.
- app/api/admin/route.ts dan app/admin/Admin.tsx: resync, feedback saat error, publish setelah commit; import & auth tetap.
- worker/index.ts, wrangler.jsonc: early invalid route, noindex private, recovery cron.
- scripts/catalog-bootstrap.mjs, publish-catalog.mjs, benchmark-catalog.mjs, tests/catalog.test.mjs: generator/tools/QA. package.json, tsconfig.json: scripts/typing; existing lock tetap.
- docs/SEO-KEYWORD-STRATEGY.md, KEYWORD-CATALOG-MAP.csv, V3_1_AUDIT.md, MULAI-DI-SINI-V3.1.md and README: documentation. Nested vendor duplicate removed; CSS/license preserved.

## Limitasi dan release gate
- Belum diuji: CPU Workers Free Tier nyata, cache multi-POP/cold concurrency nyata, Cron delivery produksi (Wrangler test endpoint lokal mengalami error; dispatch langsung fungsi scheduled lulus), autentikasi Cloudflare Access nyata dan end-to-end authenticated admin/import Excel, visual pixel/mobile browser regression, load production, serta Search Console rank/volume. Existing CSS/markup dipertahankan kecuali tambahan konten/links dan status snapshot. npm build menggunakan dependency installation existing yang kompatibel; fresh npm ci tidak dijalankan di lingkungan terisolasi. Jangan menyatakan production verified; lakukan cutover sesuai checklist.
- Admin tetap terkunci sampai dikonfigurasi. Saat quota D1 habis, admin tidak bisa menulis secara andal; public fallback dapat dibuka namun tidak menjamin stok live. Tidak perlu upgrade paid untuk menerapkan ini, tetapi Free Tier punya limit CPU/request juga. Fallback bawa public selling prices existing, tidak pernah membawa harga supplier.
- Google ranking tidak dijamin; keyword map adalah target, bukan keyword yang sudah menghasilkan impressions. Regional coverage adalah inquiry ke toko Slawi, bukan branch/alamat/delivery palsu.
- Cloudflare docs: https://developers.cloudflare.com/d1/platform/pricing/ ; https://developers.cloudflare.com/d1/platform/limits/ ; https://developers.cloudflare.com/workers/platform/limits/
- Rollback dan langkah deployment: MULAI-DI-SINI-V3.1.md.
