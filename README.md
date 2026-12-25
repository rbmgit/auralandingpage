# AURA PLASTIK V2 — Cloudflare standalone

Website full-stack Vinext + React + Cloudflare Workers dan D1; R2 opsional (default nonaktif). Desain V2 dan fungsi katalog, daftar belanja, WhatsApp, serta admin dipertahankan.

- **DEPLOYMENT.md**: konfigurasi Cloudflare, Access, deployment GitHub, SEO/Google.
- **MIGRATION.md**: status dan batas data.
- **AUDIT.md**: pengujian.
- **OPERASIONAL.md**: petunjuk toko.

Node >=22.13. `npm ci`, `npm run build`. Jangan deploy sebelum konfigurasi dan database siap. Preview dan production harus menggunakan D1 terpisah; R2 hanya jika diaktifkan. Admin dikunci secara default.
