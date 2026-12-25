# SEO V3 — strategi kata pencarian

Riset kualitatif SERP Indonesia: query "grosir cup plastik Tegal Slawi kemasan makanan supplier gelas plastik Jawa Tengah" menghasilkan direktori toko Tegal, daftar toko grosir/distributor dan halaman grosir cup regional. Hasil regional menggunakan istilah cup/gelas plastik, ukuran oz, pembelian dus, reseller dan bisnis minuman. Riset ini tidak mengukur volume atau ranking aktual AURA PLASTIK; Search Console menjadi sumber data impression/click setelah deploy.

| Cluster / contoh query target | Landing intent |
|---|---|
| toko plastik Slawi, toko plastik Tegal, Aura Plastik, toko kemasan terdekat, grosir plastik Tegal | / dan /tentang (lokasi nyata) |
| supplier kemasan Tegal, distributor cup Tegal, grosir cup Jawa Tengah, toko plastik grosir Slawi, kulakan cup, supplier packaging untuk UMKM | /grosir |
| cup plastik 12 oz, 14 oz, 16 oz, 18 oz, 22 oz, cup datar, cup oval, cup mekar, cup PP Starindo, Polycup slim/big, gelas es teh | /panduan/cup-pp-datar-oval + katalog dan produk yang cocok |
| cup PET PLP, Starindo, PET datar, oval, souffle, 8/10/12/14/16/18/22 oz | /panduan/cup-pet |
| cup inject, injection Victory, LC, natural, frosted, 360/380/400/500/700 ml | /panduan/cup-injection |
| cup datar warna 12 oz, 14 oz, frosted clear, merah, burgundy, tosca, hijau, oranye, biru royal, silver, kuning, putih, hitam, pink, lid warna | /panduan/cup-warna |
| tutup cup 92,5 mm, 93 mm, 95 mm, 78 mm, 98 mm, lid datar, dome, sippy, strawless, HIPS, PLP, Starindo, Victory, LC | /panduan/tutup-cup-lid |
| paper cup kopi 9 oz, cold cup 12/16/22 oz, double wall, paper bowl 360/500/650/800 ml SB, lid paper bowl | /panduan/paper-cup-bowl |
| thinwall, kotak makan, rice bowl, mika makanan, dus snack box, tray aluminium, catering | /panduan/kemasan-makanan dan kategori |
| plastik PP PE OPP, kresek, standing pouch, plastik klip, bubble wrap, lakban | /panduan/plastik-packing dan kategori |
| bakery, loyang, cake case, mika kue, paper bag, kertas kraft, bahan kue, sendok/garpu, balon, hampers, alat rumah tangga | masing-masing kategori asli |
| nama/merek/SKU/ukuran produk yang benar-benar diterbitkan | /produk/{slug-lama}; /merek/{brand-slug} untuk merek dengan >=2 produk |
| Tegal, Slawi, Jawa Tengah, Brebes, Pemalang, Pekalongan | /grosir, lokasi toko Slawi; konfirmasi pengiriman/pengambilan, tidak menjanjikan cabang/layanan di wilayah tersebut |

Sumber daftar referensi spesifikasi: gambar daftar produk yang diberikan pemilik (bukan stok terverifikasi) dan tiga daftar warna. Semua spesifikasi direpresentasikan sebagai materi bantuan inquiry; tidak ada harga supplier, fake product atau official distributor claim. Kata pencarian kombinasi geografis hanya strategi internal; tidak disalin sebagai blok kata kunci ke halaman.

## Sumber riset
- Google Search Essentials: https://developers.google.com/search/docs/essentials
- Google SEO Starter Guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Google spam policies (doorway pages dan keyword stuffing): https://developers.google.com/search/docs/essentials/spam-policies
- Google crawlable links: https://developers.google.com/search/docs/crawling-indexing/links-crawlable
- Google pagination: https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading
- Google Business Profile ranking: https://support.google.com/business/answer/7091
- Contoh pola SERP pasar lokal/regional: https://jejakpiknik.com/toko-plastik-tegal/ dan https://solo.co.id/grosir-cup-plastik/ (observasi jenis istilah, bukan endorsement atau volume).

## Setelah go-live
1. Verifikasi URL Inspection homepage, produk, merek dan panduan; submit hanya sitemap.xml yang sama.
2. Lengkapi Google Business Profile AURA PLASTIK dengan nama asli, alamat, kategori, jam, foto toko nyata, domain. Jaga konsistensi kontak.
3. Pantau Search Console > Performance > Queries dan Pages pada 7/28/90 hari: impressions, clicks, CTR, position. Gunakan data untuk membuat konten yang lebih berguna, bukan mengulang keyword.
4. Periksa Search Console > Pages untuk noindex/404/crawl error yang tidak diharapkan. 404 produk tidak terbit adalah benar.
5. Jika merek atau varian referensi benar-benar tersedia, impor dari AuraPOS atau masukkan melalui Admin, lalu publikasikan katalog. Produk yang belum ada tidak akan dipalsukan.
