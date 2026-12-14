# 📚 CiteLite

**Generator & Manajer Daftar Pustaka Ringan, Gratis, dan Open-Source untuk Mahasiswa.**

CiteLite membantu mahasiswa menyusun daftar pustaka makalah, jurnal, dan skripsi dengan cepat tanpa perlu login, tanpa backend, dan tanpa install aplikasi berat. Cukup masukkan **DOI** atau **judul artikel**, metadata akan diambil otomatis dari [CrossRef REST API](https://api.crossref.org/), lalu langsung diformat ke **APA 7th**, **IEEE**, **Chicago**, atau **BibTeX**.

---

## ✨ Fitur Utama

- **🔍 Pencarian Otomatis (DOI & Judul):** Ambil metadata jurnal/buku otomatis lewat CrossRef API (gratis, tanpa API key).
- **✍️ Input Manual:** Tambahkan referensi buku lokal, website, atau sumber tanpa DOI.
- **🎨 Multi-Format Sitasi:** Sekali klik pindah antara **APA 7th**, **IEEE**, **Chicago (Author-Date)**, dan **BibTeX**.
- **📁 Kelompokkan per Proyek:** Pisahkan referensi untuk *Skripsi*, *Makalah*, atau mata kuliah tertentu.
- **📋 One-Click Copy & Export:** Salin satu atau semua sitasi, export ke `.txt` dan `.bib`, serta **Backup / Import JSON**.
- **🌙 Dark Mode & 100% Privat:** Berjalan penuh di browser (`localStorage`), responsif di desktop maupun HP.
- **⚡ Zero Dependencies:** HTML, CSS, dan JavaScript murni (ES Modules) — langsung siap deploy ke GitHub Pages.

---

## 🚀 Cara Menjalankan Secara Lokal

Karena CiteLite menggunakan ES Modules standar tanpa proses build, cukup jalankan server statis apa saja:

```bash
# Menggunakan Node.js (npx serve)
npm run dev

# Atau menggunakan Python
python -m http.server 8000
```

Lalu buka alamat yang muncul di browser (misalnya `http://localhost:3000` atau `http://localhost:8000`).

### Menjalankan Unit Test

Tidak perlu `npm install` — menggunakan built-in test runner Node.js (v18+):

```bash
npm test
```

---

## 🌐 Deploy ke GitHub Pages

Repositori ini sudah dilengkapi workflow otomatis di `.github/workflows/pages.yml`:

1. Push kode ini ke repositori GitHub milikmu (branch `main`).
2. Buka **Settings → Pages → Build and deployment**.
3. Pilih **Source: GitHub Actions**.
4. Setiap kali kamu push ke `main`, unit test akan dijalankan dan aplikasi otomatis live di `https://<username>.github.io/<nama-repo>/`.

---

## 🗂️ Struktur Proyek

```text
citelite/
├── index.html                  # Halaman utama
├── styles.css                  # Styling responsif + Dark Mode
├── src/
│   ├── app.js                  # State & interaksi UI
│   ├── api/
│   │   └── crossref.js         # Client CrossRef REST API (DOI & pencarian judul)
│   └── utils/
│       ├── formatters.js       # Formatter APA 7th, IEEE, Chicago, BibTeX
│       └── storage.js          # Penyimpanan localStorage + Import/Export JSON
├── tests/
│   └── formatters.test.js      # Unit test formatter & parser DOI
├── .github/workflows/pages.yml # CI test & auto-deploy GitHub Pages
├── package.json
└── LICENSE
```

---

## 🗺️ Roadmap & Kontribusi

Kontribusi sangat terbuka! Beberapa ide pengembangan untuk *good first issues*:
- [ ] Tambah format sitasi **Vancouver** & **MLA 9th**
- [ ] Dukungan pencarian **ISBN** (via OpenLibrary API) dan **arXiv ID**
- [ ] Edit referensi yang sudah tersimpan langsung dari kartu
- [ ] Export ke format `.ris` (kompatibel dengan Mendeley/Zotero)

Silakan *fork* repositori ini, buat branch baru, dan kirim *Pull Request*.

---

## 📄 Lisensi

Dirilis di bawah lisensi [MIT](LICENSE).
