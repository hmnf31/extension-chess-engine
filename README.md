# Lozza Human Style — Chess.com Extension

**Lozza Human Style** adalah ekstensi Chrome yang memberikan saran langkah catur langsung di chess.com dengan gaya bermain manusiawi. Ditenagai oleh **Lozza Chess Engine** — engine catur murni JavaScript dengan arsitektur NNUE — yang berjalan sepenuhnya di browser tanpa server eksternal.

**Lozza Human Style** is a Chrome extension that provides real-time chess move suggestions on chess.com with a human-like playing style. Powered by the **Lozza Chess Engine** — a pure JavaScript NNUE chess engine — running entirely in your browser with no external server.

Dibuat oleh / Created by **hmnf31**.

---

## Daftar Isi / Table of Contents

- [Indonesia](#indonesia)
  - [Mengapa Lozza?](#mengapa-lozza)
  - [Fitur Lengkap](#fitur-lengkap)
  - [Struktur Proyek](#struktur-proyek)
  - [Arsitektur](#arsitektur)
  - [Cara Install](#cara-install)
  - [Cara Penggunaan](#cara-penggunaan)
  - [Penjelasan Mode](#penjelasan-mode)
  - [Teknologi](#teknologi)
- [English](#english)
  - [Why Lozza?](#why-lozza)
  - [Features](#features)
  - [Project Structure](#project-structure)
  - [Architecture](#architecture)
  - [Installation](#installation)
  - [Usage](#usage)
  - [Mode Explanation](#mode-explanation)
  - [Tech Stack](#tech-stack)
- [Lisensi / License](#lisensi--license)

---

# Indonesia

## Mengapa Lozza?

| Alasan | Penjelasan |
|--------|-----------|
| **100% JavaScript** | Lozza ditulis murni dalam JavaScript — tidak perlu WebAssembly, tidak perlu binary tambahan. Cocok untuk ekstensi Chrome. |
| **NNUE (Efficiently Updated Neural Network)** | Lozza menggunakan NNUE yang sama dengan Stockfish modern, memberikan evaluasi posisi yang akurat. |
| **File ringan** | Bobot NNUE di-embed dalam base64 langsung di kode (~500KB). Total ukuran engine ~50KB kode + bobot, jauh lebih kecil dari Stockfish WASM (~2MB). |
| **UCI Compatible** | Mendukung protokol UCI (Universal Chess Interface) termasuk MultiPV, UCI_Elo, dan opsi standar lainnya. |
| **Berjalan di Web Worker** | Analisis berjalan di thread terpisah, tidak memblokir UI chess.com. |
| **Human Factor** | Fitur pembeda utama — Lozza bisa sengaja memilih langkah suboptimal agar terlihat seperti manusia bermain. |

## Fitur Lengkap

### Engine & Analysis

| Fitur | Detail |
|-------|--------|
| **Lozza NNUE Engine** | Engine catur murni JavaScript dengan neural network evaluation. |
| **5 Mode Analisis** | Easy, Medium, Hard, Master, ELO Mode — masing-masing dengan kedalaman dan konfigurasi berbeda. |
| **MultiPV** | Menampilkan hingga 3 langkah terbaik sekaligus. Bisa dimatikan jika hanya ingin 1 saran. |
| **ELO Strength Limiting** | Mode ELO memungkinkan engine bermain di kekuatan tertentu (800-2800 ELO). |
| **Human Factor** | Slider 0-100% yang mengontrol seberapa sering engine memilih langkah alternatif untuk simulasi permainan manusiawi. |
| **Pre-Analysis (Queue Mode)** | Engine menganalisis posisi saat giliran lawan, sehingga saran langsung muncul saat giliran Anda. |

### Visualisasi

| Fitur | Detail |
|-------|--------|
| **Arrow Mode** | Panah melengkung (bezier curve) dari square asal ke tujuan. Primer lebih tebal, alternatif lebih tipis. |
| **Highlight Mode** | Sorot warna pada square asal & tujuan — lebih subtle tanpa panah. |
| **Evaluation Bar** | Bar vertikal di samping papan menunjukkan evaluasi posisi (hijau = unggul, merah = tertinggal). |
| **Arrow Color** | Pilih warna panah: Hijau, Cyan, Biru, Oranye. |
| **Kepala Panah Besar** | Arrow head berukuran 70 unit (viewBox 800x800) — sangat jelas terlihat. |

### Widget UI

| Fitur | Detail |
|-------|--------|
| **Floating Widget** | Dashboard mengambang yang bisa di-drag ke posisi mana pun. |
| **3 Tab** | ENGINE (mode, human factor, multipv), INFO (status engine), ARROW (style, warna, eval bar). |
| **4 Tema** | Dark, Light, Purple, Green — dengan CSS custom properties. |
| **Status Indicator** | Dot hijau/merah menunjukkan koneksi engine. |
| **Toast Notification** | Notifikasi pop-up untuk setiap perubahan pengaturan. |

### Lainnya

| Fitur | Detail |
|-------|--------|
| **Persistent Settings** | Semua pengaturan tersimpan di chrome.storage.local — bertahan setelah browser restart. |
| **Service Worker** | Background script untuk relay settings antar tab. |
| **Castling Tracking** | Deteksi akurat hak castling dengan melacak pergerakan king/rook. |
| **FEN Parsing** | Baca posisi dari DOM chess.com dengan turn detection dari highlight squares. |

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

### Monitor Loop

`monitor()` berjalan setiap **400ms** dan melakukan:
1. Baca FEN dari DOM chess.com via `board.js`
2. Deteksi game baru — reset semua state jika posisi kembali ke awal
3. Deteksi perubahan posisi — trigger analisis jika giliran kita
4. Kontrol giliran — panah hanya ditampilkan saat giliran kita
5. Restore panah dari pendingArrows jika diperlukan

### Engine Worker

Lozza dijalankan sebagai **Web Worker** menggunakan Blob URL pattern:
1. `engine/lozza.js` di-fetch sebagai text
2. Dibungkus dalam Blob, Worker dibuat dari `URL.createObjectURL(blob)`
3. Komunikasi via **UCI protocol** melalui `postMessage` / `onmessage`

### SVG Arrow Rendering

Arrow digambar sebagai **SVG** yang di-inject ke dalam board element:
- **Coordinate system**: 800x800 viewBox (8 petak × 100 unit)
- **Body**: Bezier curve dengan bend 12% dari jarak
- **Kepala panah**: Polygon runcing, 70 unit untuk primer, 45 untuk sekunder
- **Border putih**: Outline tipis untuk kontras

## Cara Install

1. Clone repositori:
   ```bash
   git clone https://github.com/hmnf31/extension-chess-engine.git
   ```
2. Buka `chrome://extensions/`
3. Aktifkan **Developer mode**
4. Klik **Load unpacked**
5. Pilih folder `extension-chess-engine`
6. Buka [chess.com](https://chess.com) dan mulai permainan

## Cara Penggunaan

### 1. Pilih Mode (Tab ENGINE)

| Tombol | Depth | MultiPV | Human Factor |
|--------|-------|---------|-------------|
| **EASY** | 8 | 3 | 70% |
| **MEDIUM** | 12 | 3 | 50% (default) |
| **HARD** | 16 | 3 | 30% |
| **MASTER** | 18 | 1 | 0% |
| **ELO** | 18 | 1 | 20% (atur slider) |

### 2. Atur Human Factor

Slider **Human Factor** (0-100%):
- **0% (Robot)**: Selalu langkah terbaik
- **50% (Balanced)**: Kadang langkah alternatif — natural
- **100% (Human)**: Sering langkah alternatif — tidak akurat

Cara kerja: Random number 0-100 dibandingkan dengan HF. Jika `random < HF`, langkah terbaik kadang diganti dengan langkah ke-2/ke-3.

### 3. Queue Mode

Tombol **QUEUE** — engine menganalisis saat giliran lawan dengan kedalaman lebih rendah (-4 ply). Saran langsung muncul saat giliran Anda tiba.

### 4. Atur Arrow (Tab ARROW)

- Pilih **Arrow** (panah) atau **Highlight** (sorot kotak)
- Pilih warna panah
- Toggle **Evaluation Bar**

## Penjelasan Mode

| Mode | Depth | MultiPV | HF | UCI Limit | Deskripsi |
|------|-------|---------|----|-----------|-----------|
| 🟢 Easy | 8 | 3 | 70% | Ya (800) | Dangkal, sering salah — untuk pemula |
| 🟡 Medium | 12 | 3 | 50% | Ya (1500) | Seimbang — default |
| 🔴 Hard | 16 | 3 | 30% | Ya (2000) | Dalam, jarang salah |
| 🏆 Master | 18 | 1 | 0% | Tidak | Engine penuh — terbaik mutlak |
| 📊 ELO | 18 | 1 | 20% | Ya (variable) | Kekuatan diset slider (800-2800) |

## Teknologi

| Komponen | Teknologi |
|----------|-----------|
| Runtime | Chrome Extension Manifest V3 |
| Engine | Lozza Chess Engine (JavaScript, NNUE) |
| UI | Vanilla JS + CSS Custom Properties |
| Rendering | DOM injection (SVG + div) |
| Komunikasi | Web Worker + UCI Protocol |
| Storage | chrome.storage.local |
| Dependencies | **Zero — no bundler** |

---

# English

## Why Lozza?

| Reason | Explanation |
|--------|-------------|
| **100% JavaScript** | Lozza is written entirely in JavaScript — no WebAssembly needed, no extra binaries. Ideal for Chrome extensions. |
| **NNUE (Efficiently Updated Neural Network)** | Uses the same NNUE architecture as modern Stockfish, providing accurate position evaluation. |
| **Lightweight** | NNUE weights are base64-embedded directly in the code (~500KB). Total engine size ~50KB code + weights, much smaller than Stockfish WASM (~2MB). |
| **UCI Compatible** | Supports the Universal Chess Interface protocol including MultiPV, UCI_Elo, and other standard options. |
| **Runs in Web Worker** | Analysis runs in a separate thread, never blocks the chess.com UI. |
| **Human Factor** | Key differentiator — Lozza can intentionally pick suboptimal moves to simulate human-like play. |

## Features

### Engine & Analysis

| Feature | Detail |
|---------|--------|
| **Lozza NNUE Engine** | Pure JavaScript chess engine with neural network evaluation. |
| **5 Analysis Modes** | Easy, Medium, Hard, Master, ELO Mode — each with different depth and configuration. |
| **MultiPV** | Shows up to 3 best moves at once. Can be toggled off for single-move suggestions. |
| **ELO Strength Limiting** | ELO mode lets the engine play at a specific strength (800-2800 ELO). |
| **Human Factor** | 0-100% slider controlling how often the engine picks alternative moves for natural play. |
| **Pre-Analysis (Queue Mode)** | Analyzes during opponent's turn so suggestions appear instantly on your turn. |

### Visualization

| Feature | Detail |
|---------|--------|
| **Arrow Mode** | Curved bezier arrows from source to destination square. Primary thicker, alternatives thinner. |
| **Highlight Mode** | Color highlights on source & destination squares — more subtle, no arrows. |
| **Evaluation Bar** | Vertical bar beside the board showing position evaluation (green = advantage, red = disadvantage). |
| **Arrow Color** | Choose from Green, Cyan, Blue, Orange. |
| **Large Arrowhead** | 70-unit arrowhead (800x800 viewBox) — very clearly visible. |

### Widget UI

| Feature | Detail |
|---------|--------|
| **Floating Widget** | Draggable dashboard that can be positioned anywhere. |
| **3 Tabs** | ENGINE (mode, human factor, multipv), INFO (engine status), ARROW (style, color, eval bar). |
| **4 Themes** | Dark, Light, Purple, Green — powered by CSS custom properties. |
| **Status Indicator** | Green/red dot showing engine connection status. |
| **Toast Notifications** | Pop-up notifications for every setting change. |

### Other

| Feature | Detail |
|---------|--------|
| **Persistent Settings** | All preferences saved in chrome.storage.local — survive browser restarts. |
| **Service Worker** | Background script for relaying settings across tabs. |
| **Castling Tracking** | Accurate castling rights detection by tracking king/rook movement. |
| **FEN Parsing** | Reads board state from chess.com DOM with turn detection via highlight squares. |

## Project Structure

```
extension-chess-engine/
├── manifest.json                        # Chrome Extension config (MV3)
├── background/
│   └── service-worker.js                # Settings relay
├── content/
│   ├── state.js                         # Shared runtime state
│   ├── board.js                         # Board detection, FEN parser
│   ├── drawing.js                       # SVG arrow & highlight rendering
│   ├── engine.js                        # Lozza engine wrapper (Worker)
│   ├── widget.js                        # Floating widget UI
│   ├── widget.css                       # Widget styles
│   └── content.js                       # Monitor loop, boot
├── engine/
│   └── lozza.js                         # Lozza Chess Engine (~4783 lines)
├── popup/
│   ├── popup.html                       # Extension popup
│   ├── popup.js
│   └── popup.css
├── icons/ (16px, 48px, 128px)
└── README.md
```

### Load Order

```
state.js → board.js → drawing.js → engine.js → widget.js → content.js
```

Each module exposes its API via `window.Lozza*` globals.

## Architecture

### Data Flow

```
chess.com board (DOM)  ──poll(400ms)──▶  board.js (getFen)
                                               │
                                          FEN string
                                               │
                                               ▼
  engine.js  ──postMessage──▶  Web Worker (lozza.js)
  onmessage  ◀──UCI output──  (go depth X, UCI protocol)
       │
       ▼
  drawing.js  ──▶  SVG/Highlight injected into board
       │
       ▼
  content.js (monitor loop, turn control)
       │
       ▼
  widget.js (UI controls, themes)
```

### Monitor Loop

`monitor()` runs every **400ms**:
1. Read FEN from DOM via `board.js`
2. Detect new game — reset state if position returns to start
3. Detect position change — trigger analysis on our turn
4. Turn control — arrows shown only on our turn
5. Restore arrows from pendingArrows if needed

### Engine Worker

Lozza runs as a **Web Worker** via Blob URL:
1. Fetch `engine/lozza.js` as text
2. Wrap in Blob, create Worker from `URL.createObjectURL(blob)`
3. Communicate via **UCI protocol** (`postMessage` / `onmessage`)

### SVG Arrow Rendering

Arrows are injected as **SVG** into the board element:
- **ViewBox**: 800x800 (8 squares × 100 units)
- **Body**: Bezier curve with 12% bend
- **Arrowhead**: 70-unit polygon (primary), 45-unit (secondary)
- **White border**: Thin outline for contrast

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/hmnf31/extension-chess-engine.git
   ```
2. Open `chrome://extensions/`
3. Enable **Developer mode**
4. Click **Load unpacked**
5. Select the `extension-chess-engine` folder
6. Open [chess.com](https://chess.com) and start a game

## Usage

### 1. Select Mode (ENGINE Tab)

| Button | Depth | MultiPV | Human Factor |
|--------|-------|---------|-------------|
| **EASY** | 8 | 3 | 70% |
| **MEDIUM** | 12 | 3 | 50% (default) |
| **HARD** | 16 | 3 | 30% |
| **MASTER** | 18 | 1 | 0% |
| **ELO** | 18 | 1 | 20% (adjust slider) |

### 2. Adjust Human Factor

Slider (0-100%):
- **0% (Robot)**: Always best move
- **50% (Balanced)**: Occasional alternative — natural feel
- **100% (Human)**: Frequent alternatives — inaccurate

Algorithm: Random number 0-100 compared to HF. If `random < HF`, best move is sometimes replaced with 2nd/3rd best.

### 3. Queue Mode

**QUEUE** button — engine analyzes during opponent's turn at reduced depth (-4 ply). Results appear instantly when it's your turn.

### 4. Configure Arrows (ARROW Tab)

- Choose **Arrow** (curved lines) or **Highlight** (square highlights)
- Pick arrow color
- Toggle **Evaluation Bar**

## Mode Explanation

| Mode | Depth | MultiPV | HF | UCI Limit | Description |
|------|-------|---------|----|-----------|-------------|
| 🟢 Easy | 8 | 3 | 70% | Yes (800) | Shallow, frequent mistakes — for beginners |
| 🟡 Medium | 12 | 3 | 50% | Yes (1500) | Balanced — default |
| 🔴 Hard | 16 | 3 | 30% | Yes (2000) | Deep, rare mistakes |
| 🏆 Master | 18 | 1 | 0% | No | Full engine strength |
| 📊 ELO | 18 | 1 | 20% | Yes (variable) | Strength set via slider (800-2800) |

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Chrome Extension Manifest V3 |
| Engine | [Lozza Chess Engine](https://github.com/op12no2/lozza) (JS, NNUE) |
| UI | Vanilla JS + CSS Custom Properties |
| Rendering | DOM injection (SVG + div) |
| Communication | Web Worker + UCI Protocol |
| Storage | chrome.storage.local |
| Dependencies | **Zero — no bundler** |

---

## Lisensi / License

MIT — free to use, modify, and distribute.

---

Dibuat dengan ♟️ oleh **hmnf31** · Created with ♟️ by **hmnf31**
