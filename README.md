# Lozza Human Style — Chess.com Extension

**Lozza Human Style** adalah ekstensi Chrome yang memberikan **saran langkah catur langsung di chess.com** dengan gaya bermain manusiawi. Ditenagai oleh **Lozza Chess Engine** — engine catur murni JavaScript dengan arsitektur NNUE (Neural Network) — yang berjalan sepenuhnya di browser tanpa server eksternal.

Dibuat oleh **FajarsadBoy**.

---

## Daftar Isi

- [Mengapa Lozza?](#mengapa-lozza)
- [Fitur Lengkap](#fitur-lengkap)
- [Struktur Proyek](#struktur-proyek)
- [Arsitektur](#arsitektur)
- [Cara Install](#cara-install)
- [Cara Penggunaan](#cara-penggunaan)
- [Penjelasan Mode](#penjelasan-mode)
- [Teknologi](#teknologi)
- [Cara Berkontribusi](#cara-berkontribusi)

---

## Mengapa Lozza?

Ekstensi ini memakai **Lozza Chess Engine** (oleh Colin Jenkins) karena beberapa alasan:

| Alasan | Penjelasan |
|--------|-----------|
| **100% JavaScript** | Lozza ditulis murni dalam JavaScript — tidak perlu WebAssembly, tidak perlu binary tambahan. Cocok untuk ekstensi Chrome. |
| **NNUE (Efficiently Updated Neural Network)** | Lozza menggunakan NNUE yang sama dengan Stockfish modern, memberikan evaluasi posisi yang akurat. |
| **File ringan** | Bobot NNUE di-embed dalam base64 langsung di kode (~500KB). Total ukuran engine ~50KB kode + bobot, jauh lebih kecil dari Stockfish WASM (~2MB). |
| **UCI Compatible** | Mendukung protokol UCI (Universal Chess Interface) termasuk MultiPV, UCI_Elo, dan opsi standar lainnya. |
| **Berjalan di Web Worker** | Analisis berjalan di thread terpisah, tidak memblokir UI chess.com. |
| **Human Factor** | Fitur pembeda utama — Lozza bisa "sengaja" memilih langkah suboptimal agar terlihat seperti manusia bermain. |

---

## Fitur Lengkap

### 🎮 Engine & Analysis

| Fitur | Detail |
|-------|--------|
| **Lozza NNUE Engine** | Engine catur murni JavaScript dengan neural network evaluation. |
| **5 Mode Analisis** | Easy, Medium, Hard, Master, ELO Mode — masing-masing dengan kedalaman dan konfigurasi berbeda. |
| **MultiPV (Multi Principal Variation)** | Menampilkan hingga **3 langkah terbaik** sekaligus. Bisa dimatikan jika hanya ingin 1 saran. |
| **ELO Strength Limiting** | Mode ELO memungkinkan engine bermain di kekuatan tertentu (800-2800 ELO) via UCI_Elo. |
| **Human Factor** | Slider 0-100% yang mengontrol seberapa sering engine memilih langkah alternatif (2nd/3rd best) untuk simulasi permainan manusiawi. |
| **Pre-Analysis (Queue Mode)** | Engine menganalisis posisi saat giliran lawan, sehingga saran langsung muncul saat giliran Anda. |

### 🎯 Visualisasi

| Fitur | Detail |
|-------|--------|
| **Arrow Mode** | Panah melengkung (bezier curve) dari square asal ke tujuan. Primer lebih tebal, alternatif lebih tipis. |
| **Highlight Mode** | Sorot warna pada square asal & tujuan — lebih subtle tanpa panah. |
| **Evaluation Bar** | Bar vertikal di samping papan menunjukkan evaluasi posisi (hijau = unggul, merah = tertinggal, nilai dalam pawn). |
| **Arrow Color** | Pilih warna panah: Hijau, Cyan, Biru, Oranye. |
| **Kepala Panah Besar** | Arrow head berukuran 70 unit (viewBox 800x800) — sangat jelas terlihat. |

### 🧩 Widget UI

| Fitur | Detail |
|-------|--------|
| **Floating Widget** | Dashboard mengambang yang bisa di-drag ke posisi mana pun. |
| **3 Tab** | ENGINE (mode, human factor, multipv), INFO (status engine), ARROW (style, warna, eval bar). |
| **4 Tema** | Dark, Light, Purple, Green — dengan CSS custom properties. |
| **Status Indicator** | Dot hijau/merah menunjukkan koneksi engine. |
| **Toast Notification** | Notifikasi pop-up untuk setiap perubahan pengaturan. |
| **Auto-minimize** | Widget bisa diminimalkan/disembunyikan. |

### ⚙️ Lainnya

| Fitur | Detail |
|-------|--------|
| **Persistent Settings** | Semua pengaturan tersimpan di `chrome.storage.local` — bertahan setelah browser restart. |
| **Service Worker** | Background script untuk relay settings antar tab. |
| **Castling Tracking** | Deteksi akurat hak castling dengan melacak pergerakan king/rook. |
| **FEN Parsing** | Baca posisi dari DOM chess.com dengan turn detection dari highlight squares. |
| **Mendukung Promosi** | Panah untuk gerakan promosi (5 karakter). |

---

## Struktur Proyek

```
extension-chess-engine/
├── manifest.json                        # Konfigurasi Chrome Extension (MV3)
├── background/
│   └── service-worker.js                # Background script — relay settings
├── content/
│   ├── state.js                         # Shared runtime state (window.LozzaState)
│   ├── board.js                         # Board detection, FEN parser
│   ├── drawing.js                       # SVG arrow & highlight rendering
│   ├── engine.js                        # Lozza engine wrapper (Web Worker)
│   ├── widget.js                        # Floating widget UI & event handlers
│   ├── widget.css                       # Widget styles (CSS custom properties)
│   └── content.js                       # Monitor loop, boot sequence
├── engine/
│   └── lozza.js                         # Lozza Chess Engine (NNNE, ~4783 lines)
├── popup/
│   ├── popup.html                       # Extension popup
│   ├── popup.js                         # Popup logic
│   └── popup.css                        # Popup styles
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### Load Order (manifest.json)

```
state.js → board.js → drawing.js → engine.js → widget.js → content.js
```

Setiap modul mengekspos API melalui objek global `window.Lozza*`:
- `window.LozzaState` — state bersama
- `window.LozzaBoard` — deteksi board & FEN
- `window.LozzaDraw` — rendering arrow/highlight
- `window.LozzaEngine` — wrapper engine
- `window.LozzaWidget` — widget UI

---

## Arsitektur

### Alur Kerja

```
chess.com board (DOM)
       │
       ▼
┌─────────────┐     polling (400ms)
│  board.js   │ ◄──────────────────────┐
│  getFen()   │                        │
└──────┬──────┘                        │
       │ FEN string                     │
       ▼                                │
┌─────────────┐                        │
│  engine.js  │  ┌──────────────────┐   │
│  analyze()  │─▶│ Web Worker       │   │
│             │  │ (lozza.js)       │   │
│  onmessage  │◀─│ UCI protocol     │   │
│             │  │ go depth X       │   │
└──────┬──────┘  └──────────────────┘   │
       │ bestmove / info                │
       ▼                                │
┌─────────────┐                        │
│  drawing.js │  render SVG arrows      │
│  draw()     │  atau highlight         │
└─────────────┘                         │
       │                                │
       ▼                                │
┌─────────────┐     setiap 400ms        │
│  content.js │──── monitor() ──────────┘
│  setup()    │
└─────────────┘
       │
       ▼
┌─────────────┐
│  widget.js  │  floating UI
│  widget.css │  themes, controls
└─────────────┘
```

### Monitor Loop (`content.js`)

`monitor()` berjalan setiap **400ms** dan melakukan:

1. **Baca FEN** dari DOM chess.com via `board.js`
2. **Deteksi game baru** — jika posisi kembali ke posisi awal setelah game berjalan, reset semua state
3. **Deteksi perubahan posisi** — jika FEN berubah, trigger analisis (jika giliran kita) atau pre-analysis (jika queue mode aktif)
4. **Kontrol giliran** — panah hanya ditampilkan saat giliran kita; panah dihapus saat giliran lawan
5. **Restore panah** — jika panah hilang (misal karena resize), restore dari pendingArrows

### Engine Worker (`engine.js` + `lozza.js`)

Lozza dijalankan sebagai **Web Worker** menggunakan Blob URL pattern:

1. `engine/lozza.js` di-fetch sebagai text
2. Dibungkus dalam Blob `new Blob([code], {type: 'application/javascript'})`
3. Worker dibuat dari `URL.createObjectURL(blob)`
4. Komunikasi via **UCI protocol** melalui `postMessage` / `onmessage`

**UCI commands yang digunakan:**
- `uci` — inisialisasi engine
- `isready` / `readyok` — cek kesiapan
- `ucinewgame` — reset hash table (saat game baru)
- `setoption name MultiPV value N` — jumlah variasi yang ditampilkan
- `setoption name UCI_LimitStrength value true/false` — batasi kekuatan engine
- `setoption name UCI_Elo value N` — target ELO (800-2800)
- `position fen ...` — set posisi
- `go depth N` — mulai analisis hingga kedalaman N
- `stop` — hentikan analisis yang sedang berjalan

**Output yang diproses:**
- `info depth X score cp Y pv ...` — info analisis (dengan/senza multipv)
- `info depth X score mate Y pv ...` — forced mate
- `bestmove e2e4` — langkah terbaik

### SVG Arrow Rendering (`drawing.js`)

Arrow digambar menggunakan **SVG** yang di-inject langsung ke dalam board element:

- **Coordinate system**: 800x800 viewBox (8 petak × 100 unit per petak)
- **Body**: Bezier curve (`Q` path command) dengan bend 12% dari jarak
- **Kepala panah**: Polygon runcing, 70 unit untuk primer, 45 untuk sekunder
- **Border putih**: Outline tipis di kepala panah untuk kontras

### FEN Parsing (`board.js`)

FEN dibangun dari DOM chess.com:

- Posisi bidak dari class `.piece. {w|b}{k|q|r|b|n|p}.square-XX`
- Giliran dari `.highlight` — square yang di-highlight adalah langkah terakhir
- Hak castling dari tracking pergerakan king/rook (flag di state, direset saat game baru)

---

## Cara Install

### Chrome / Edge / Brave

1. Download atau clone repositori ini:
   ```bash
   git clone https://github.com/hmnf31/extension-chess-engine.git
   ```
2. Buka `chrome://extensions/` (atau `edge://extensions/`)
3. Aktifkan **Developer mode** (toggle di pojok kanan atas)
4. Klik **Load unpacked**
5. Pilih folder `extension-chess-engine`
6. Extension muncul dengan nama **"Lozza Human Style"**
7. Buka [chess.com](https://chess.com) dan mulai permainan

### Android (Lemur Browser)

1. Install [Lemur Browser](https://lemurbrowser.com/) dari Play Store
2. Buka `chrome://extensions/` di Lemur
3. Aktifkan Developer mode
4. Load unpacked dari folder yang sama

---

## Cara Penggunaan

### 1. Buka chess.com

Extension aktif otomatis saat Anda membuka chess.com. Widget akan muncul di pojok kanan atas layar.

### 2. Atur Mode

Klik tab **ENGINE** di widget:

| Tombol | Deskripsi |
|--------|-----------|
| **EASY** | Kedalaman 8, MultiPV 3, Human Factor 70% |
| **MEDIUM** | Kedalaman 12, MultiPV 3, Human Factor 50% (default) |
| **HARD** | Kedalaman 16, MultiPV 3, Human Factor 30% |
| **MASTER** | Kedalaman 18, MultiPV 1, Human Factor 0% (engine murni) |
| **ELO** | Kedalaman 18, MultiPV 1, kekuatan diset sesuai slider ELO |

### 3. Atur Human Factor

Slider **Human Factor** (0-100%):
- **0% (Robot)**: Engine selalu menampilkan langkah terbaik
- **50% (Balanced)**: Kadang memilih langkah ke-2/ke-3 — natural
- **100% (Human)**: Sering memilih langkah alternatif — lebih tidak akurat

*Cara kerja*: Random number 0-100 dibandingkan dengan HF. Jika `random < HF`, langkah terbaik kadang diganti dengan langkah ke-2 atau ke-3 (probabilitas: 60% ke-2, 25% ke-3, sisanya tetap ke-1).

### 4. MultiPV

Toggle **MultiPV** (show 3 moves) untuk mengaktifkan/mematikan tampilan multi-variasi:
- **ON**: Menampilkan hingga 3 panah (hijau = terbaik, biru = alternatif), hanya pada mode dengan MultiPV > 1
- **OFF**: Hanya 1 panah (best move)

### 5. Queue Mode

Tombol **QUEUE** — engine menganalisis saat giliran lawan dengan kedalaman reduced (-4 ply). Hasil analisis disimpan, dan saran langsung muncul saat giliran Anda tiba. Berguna untuk permainan cepat (bullet/blitz).

### 6. Atur Arrow

Klik tab **ARROW** di widget:

| Kontrol | Fungsi |
|---------|--------|
| **Arrow / Highlight** | Pilih antara panah melengkung atau sorot kotak |
| **Warna** | Hijau, Cyan, Biru, Oranye |
| **Evaluation Bar** | Toggle untuk menampilkan/sembunyikan bar evaluasi |

### 7. Info Status

Klik tab **INFO** untuk melihat:
- Status engine (Connected/Disconnected)
- Mode aktif
- Kedalaman analisis saat ini
- Status MultiPV (ON/OFF)
- Human Factor aktif

### 8. Tema

Klik ikon **🎨** di toolbar atau buka panel **THEME** dari advanced settings untuk memilih tema: Dark, Light, Purple, Green.

### 9. Drag & Minimize

- **Drag**: Seret header widget untuk memindahkan posisi
- **Minimize**: Klik tombol `−` di header untuk mengecilkan widget
- **Hide**: Klik tombol **HIDE** untuk menyembunyikan widget (reload halaman untuk memunculkan kembali)

---

## Penjelasan Mode

### Perbandingan Mode

| Mode | Depth | MultiPV | Human Factor | UCI Limit | Deskripsi |
|------|-------|---------|-------------|-----------|-----------|
| 🟢 Easy | 8 | 3 | 70% | Ya (800) | Analisis dangkal, sering salah — cocok untuk pemula |
| 🟡 Medium | 12 | 3 | 50% | Ya (1500) | Seimbang — default, natural |
| 🔴 Hard | 16 | 3 | 30% | Ya (2000) | Analisis dalam, jarang salah |
| 🏆 Master | 18 | 1 | 0% | Tidak | Engine penuh — langkah terbaik mutlak |
| 📊 ELO | 18 | 1 | 20% | Ya (variable) | Kekuatan diset sesuai slider (800-2800) |

### Mode ELO Detail

Slider ELO (800-2800) menggunakan fitur `UCI_Elo` bawaan Lozza untuk membatasi kekuatan engine:
- **800-1200**: Sangat lemah, banyak kesalahan
- **1300-1700**: Tingkat menengah
- **1800-2200**: Tingkat mahir
- **2300-2800**: Tingkat master (engine tetap kuat)
- **Master mode**: `UCI_LimitStrength = false` — engine bermain dengan kekuatan penuh tanpa batasan

### MultiPV Detail

MultiPV (Multi Principal Variation) memerintahkan engine untuk menghitung dan menampilkan beberapa kemungkinan langkah terbaik:
- **MultiPV = 3**: Engine menghitung 3 langkah terbaik dengan evaluasi masing-masing
- **MultiPV = 1**: Engine hanya menghitung 1 langkah terbaik (lebih cepat)
- Mode Easy/Medium/Hard: MultiPV = 3 (jika toggle ON)
- Mode Master/ELO: MultiPV = 1 (tidak terpengaruh toggle)

---

## Teknologi

| Komponen | Teknologi |
|----------|-----------|
| **Runtime** | Chrome Extension Manifest V3 |
| **Engine** | [Lozza Chess Engine](https://github.com/op12no2/lozza) (JavaScript, NNUE) |
| **UI** | Vanilla JavaScript + CSS Custom Properties |
| **Rendering** | DOM injection (SVG arrows + div highlights) |
| **Komunikasi** | Web Worker (Blob URL) + UCI Protocol |
| **Storage** | `chrome.storage.local` |
| **Dependencies** | **Zero dependencies, no bundler** |

---

## Cara Berkontribusi

### Menambahkan Mode Baru

Edit `MODE_CONFIG` di `content/engine.js`:

```js
const MODE_CONFIG = {
    'easy':   { depth: 8,  multiPV: 3, elo: 800 },
    'medium': { depth: 12, multiPV: 3, elo: 1500 },
    'hard':   { depth: 16, multiPV: 3, elo: 2000 },
    'master': { depth: 18, multiPV: 1, elo: 2800 },
    'elo':    { depth: 18, multiPV: 1, elo: 1500 }
};
```

### Menambahkan Warna Arrow Baru

Tambah opsi di `content/widget.js` di bagian ARROW tab HTML, dan di `loadWidgetSettings()`.

### Board Detection Rusak?

Jika chess.com mengubah struktur DOM, update fungsi `findBoard()` dan `getFen()` di `content/board.js`.

### Menambahkan Fitur Baru

1. Tambah state di `content/state.js`
2. Tambah logic di modul yang sesuai (`engine.js`, `drawing.js`, dll)
3. Tambah UI di `content/widget.js` + `content/widget.css`
4. Simpan setting di `chrome.storage.local`

---

## Lisensi

MIT — bebas digunakan, dimodifikasi, dan didistribusikan.

---

Dibuat dengan ♟️ oleh **FajarsadBoy**
