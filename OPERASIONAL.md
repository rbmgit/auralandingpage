# AURA PLASTIK Slawi

Proyek tersendiri. UI React dan TypeScript, Worker Vinext, basis data D1, penyimpanan berkas R2. Data produk awal khusus server berasal dari dua ekspor AuraPOS 24 Desember 2026. Tidak ada sambungan ke basis data POS.

## Aktivasi pemilik

Pertahankan akses privat khusus pemilik. Buka /admin memakai akun pemilik saat AURA_ACCESS bernilai owner-preview. Masuk melalui ChatGPT. ID pengguna yang diverifikasi platform disimpan satu kali di D1. Pengunjung lain tidak bisa mengganti pemilik melalui antarmuka. Sebelum memperluas akses situs, pastikan dasbor bisa dibuka, hapus variabel AURA_ACCESS dan deploy perubahan pengaturan. Jangan mengekspos Worker di luar gerbang identitas Sites. Jika domain berubah, sesuaikan canonical, sitemap, robots dan pemeriksaan origin.

## Katalog

Pada kunjungan pertama, satu transaksi menyiapkan produk berstok positif. Harga menggunakan satuan UTAMA yang cocok. Panel Produk mengatur detail, galeri hingga lima foto, kategori dan status. Stok harus positif serta produk harus terbit pada kategori dan subkategori yang terlihat. Arsip tetap disimpan. Gunakan Tinjau kategori untuk barang ambigu dan Tanya Harga untuk melengkapi harga. Produk pilihan dikelola secara editorial, tanpa klaim angka penjualan.

Untuk mengubah gambar kategori atau produk gunakan JPG, PNG atau WebP hingga 3 MB. Setelah selesai unggah, tekan Simpan perubahan. Galeri pelanggan hanya boleh diisi foto SKU terverifikasi. Gambar kategori dan kampanye merupakan ilustrasi generatif. Perubahan hero paling cocok dengan foto horizontal 3:2 dan bidang kosong di sisi kiri. Pakai dua baris teks untuk efek garis oranye.

## Impor

Di Impor Excel pilih dua .xlsx AuraPOS asli dengan kolom pada lembar pertama. Batas 5 MB per berkas, 15.000 baris data dan 7.000 perubahan per proses. Jangan gunakan makro, tautan eksternal, formula, atau kolom perubahan sebagai pengganti nilai saat ini. Periksa pratinjau lalu konfirmasi impor. Jika ada edit bersamaan, periksa kembali. Produk baru berasal dari pasangan ID yang sama dan masuk katalog bila stok positif. Duplikat ID stok dan harga utama atau perbedaan satuan produk aktif memblokir proses. Produk manual memiliki awalan MAN- tersendiri.

- Inkremental hanya memproses ID yang ada dalam file stok.
- Snapshot penuh mengatur stok nol untuk ID AuraPOS yang hilang. Hanya pakai bila kedua file lengkap. Catatan produk tetap ada.
- Foto, deskripsi, spesifikasi, status terbit, status unggulan dan kurasi manual dipertahankan. Untuk ID AuraPOS, nilai stok, satuan dan harga jual mengikuti ekspor selanjutnya.
- Riwayat menampilkan 100 aktivitas terbaru. Lihat perubahan sebelum mengonfirmasi snapshot.

Daftar belanja tersimpan pada perangkat pengunjung. Saat dibuka, harga dan ketersediaan diperiksa kembali. Maksimal 100 jenis produk per daftar. Konfirmasi akhir dilakukan oleh toko melalui WhatsApp. Situs tidak menagih pembayaran.
