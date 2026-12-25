# Status migrasi data — 25 Desember 2026 WIB
 
## Snapshot live yang disertakan (direkomendasikan)
Pembacaan **read-only** dilakukan pada database Site lama, tabel products, settings, log. Seluruh halaman products (1622 baris) diterima tanpa truncation dan tanpa ID duplikat. Hasil logis disimpan sebagai migration-data/live-snapshot.sql (INSERT saja, tidak berisi schema). Ini bukan backup R2 atau dump transaksional resmi. Pembacaan paginated tidak mengunci database sumber; jika ada perubahan selama pengambilan/cutover, ulangi backup terbaru dan bandingkan.
 
| Item | Hasil |
|---|---:|
| Produk live yang dibaca | 1.622 |
| Produk dengan stok positif | 1.622 |
| Status published | 1.622 |
| Harga NULL / Tanya Harga | 16 |
| Slug unik yang dipertahankan | 1.622 |
| Produk dengan referensi gambar | 0 |
| Setting live yang disalin | init (1) |
| Log aktivitas yang disalin | 1 |
| Pemilik ChatGPT lama yang tidak disalin | 1 (sengaja; auth baru Cloudflare Access) |
 
Seluruh nilai produk, init dan log dibandingkan dengan hasil restore SQLite: 0 perbedaan per baris/kolom. SHA-256 SQL: 9a09eee13e2c8425a9208f314d54c9c1fb6ecd86509dd58b8080dc3810375411. Snapshot juga berhasil diimpor ke Wrangler D1 lokal. **Tidak ada penulisan ke hosting lama atau akun Cloudflare production.** Tidak ada claim restore remote.
 
Snapshot produk asli dari ZIP: hanya 1.622 baris positif; 3.690 stok nol dan 98 negatif dari rekap awal tidak ada dalam file. Keduanya tidak dikarang kembali. Jika ingin memasukkan semua ID untuk admin, gunakan dua ekspor AuraPOS terkini melalui import incremental/full snapshot sesuai kebutuhan setelah deployment.
 
## Cara menggunakan
Pilih restore live terlebih dahulu pada D1 **baru**, kosong, dan schema sudah dimigrasi. Jangan jalankan seed dan snapshot live di database yang sama. Rincian perintah ada di DEPLOYMENT.md.
 
Sebelum cutover, cek perubahan website lama setelah snapshot tanggal ini. Jika terdapat perubahan, buat dump terbaru dari sumber yang berwenang, pertahankan tabel products, settings (kecuali owner lama) dan log, selesaikan perbedaan, gunakan staging D1 baru untuk restore. Jangan pernah melakukan full snapshot POS dari file tidak lengkap. Simpan backup target sebelum migrasi:
 
```powershell
npx wrangler d1 export DB --remote --config wrangler.jsonc --output backup-before-deploy.sql
```
 
## R2 (opsional, default nonaktif)
R2 lama belum diinventarisasi/diekspor penuh. Snapshot database ini tidak memiliki product images maupun konfigurasi hero/kategori yang mengacu pada /media/; semua aset tampilan default berada di public/ dan ikut ZIP. Mungkin ada object R2 tidak direferensikan, objek baru, atau upload setelah snapshot. Periksa sumber sebelum cutover; transfer object yang masih diperlukan dengan **key persis sama** dan metadata content-type (image/jpeg, image/png atau image/webp). Jangan menebak atau mengganti foto produk.
 
Jika R2 suatu saat diaktifkan, untuk setiap object yang diperoleh secara sah dari backup sumber:
```powershell
npx wrangler r2 object put aura-plastik-media/OBJECT-KEY --remote --file ./backup-media/OBJECT-KEY --content-type image/webp
```
 
Sesuaikan content-type sesuai file. Uji /media/OBJECT-KEY HTTP 200 dan gambar benar. Bucket tidak harus public; media diakses melalui Worker. Bandingkan daftar key, ukuran dan checksum bila tersedia. Tidak ada klaim pemindahan R2 live.
 
## Keranjang dan cutover
Daftar belanja disimpan pada browser via localStorage (per origin); keranjang pengunjung di domain ChatGPT lama tidak otomatis pindah ke domain baru. Snapshot mempertahankan slug live, konfigurasi dan format keranjang source. Jika domain berbeda, pengguna perlu memilih kembali isi keranjang. Data checkout bukan transaksi pembayaran.
 
Migrasi produksi baru dianggap selesai jika jumlah dan sampling produk, slug, media, admin, stok/harga, pengaturan toko dan alur WhatsApp lulus di domain final, serta perubahan live terakhir telah dibandingkan.
