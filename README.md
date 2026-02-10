# 🛡️ ZK Age Verification — Private Age Proofs with Zero-Knowledge

Prove you're over 18 (or any age) **without revealing your birthdate** — using zero-knowledge proofs (zkSNARKs).

![Tech](https://img.shields.io/badge/Circom-zkSNARK-6C5CE7?style=flat-square)
![Tech](https://img.shields.io/badge/snarkjs-Groth16-00D2FF?style=flat-square)
![Tech](https://img.shields.io/badge/Chrome-Extension%20MV3-00F5A0?style=flat-square)

## 🎯 What This Does

A user enters their birthdate in a **browser extension**. When visiting an age-gated website, the extension generates a **cryptographic proof** that the user is old enough — without ever sharing the actual birthdate. The website verifies the proof mathematically — no personal data exchanged.

```
┌─────────────────────────┐          ┌─────────────────────┐
│   Browser Extension     │          │   Demo Website      │
│                         │          │                     │
│  Birthdate → Circuit    │  proof   │  Receives proof     │
│  (private, local-only)  │ ──────►  │  Verifies with      │
│  Generates ZK proof     │          │  snarkjs.groth16    │
│  via Groth16/BN128      │          │  ✅ Access Granted  │
└─────────────────────────┘          └─────────────────────┘
         ❌ Birthdate NEVER leaves this box
```

## 🏗️ Project Structure

```
zkp age verifiction/
├── circuits/                    # zkSNARK Circuit
│   ├── age_verify.circom        # Circom circuit (age comparison)
│   ├── build_circuit.ps1        # Automated build script
│   ├── verification_key.json    # Public verification key
│   ├── age_verify_final.zkey    # Proving key
│   └── age_verify_js/           # Compiled WASM + witness generator
│
├── demo-website/                # Age-Gated Demo Site
│   ├── index.html               # Age gate + protected content
│   ├── style.css                # Premium dark theme UI
│   ├── verifier.js              # snarkjs Groth16 verifier
│   └── verification_key.json    # Verification key copy
│
├── extension/                   # Chrome Extension (Manifest V3)
│   ├── manifest.json            # Extension config
│   ├── background.js            # Service worker (proof generation)
│   ├── content.js               # Page ↔ extension bridge
│   ├── popup/                   # Birthdate input UI
│   │   ├── popup.html
│   │   ├── popup.css
│   │   └── popup.js
│   ├── zkproof/                 # Bundled proof assets
│   │   ├── age_verify.wasm
│   │   ├── age_verify_final.zkey
│   │   ├── snarkjs.min.js
│   │   └── verification_key.json
│   └── icons/                   # Extension icons
│
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Chrome browser
- circom compiler (included as `circom.exe`)

### 1. Build the Circuit (if not already built)
```powershell
cd circuits
npm install
.\build_circuit.ps1
```

### 2. Load the Chrome Extension
1. Open `chrome://extensions/`
2. Enable **Developer Mode** (top right)
3. Click **Load unpacked**
4. Select the `extension/` folder

### 3. Start the Demo Website
```powershell
cd demo-website
npx serve .
```

### 4. Try It Out
1. **Click the extension icon** → Enter a birthdate (e.g., `1990-05-15`) → Save
2. **Visit** `http://localhost:3000` (or the port shown by `serve`)
3. **Select an age threshold**: 13+, 18+, or 21+
4. **Click "Verify My Age"** → Extension generates proof → Website verifies
5. ✅ **Access Granted** if age ≥ threshold, ❌ **Denied** otherwise

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Multiple Age Thresholds** | Switch between 13+, 18+, and 21+ on the demo site |
| **Premium Dark UI** | Glassmorphism design with animated particles and glowing orbs |
| **Proof Details Panel** | View protocol, curve, public signals, and raw proof data |
| **Privacy Badges** | Visual indicators confirming no data is sent |
| **Extension Badge** | Green ✓ badge when birthdate is stored and ready |

## 🔒 Privacy & Security

| Feature | Detail |
|---------|--------|
| **No Server** | All proof generation is 100% client-side |
| **Local Storage** | Birthdate stored only in `chrome.storage.local` |
| **Zero-Knowledge** | Proof reveals ONLY true/false, not the birthdate |
| **Cryptographic** | Groth16 proof on BN128 curve — industry standard |
| **Tamper-Proof** | Mathematically impossible to forge a valid proof |

### What's in the Public Signals?
```json
["1", "2026", "2", "10", "18"]
 ↑      ↑      ↑    ↑     ↑
 │      │      │    │     └─ Minimum age required
 │      │      │    └─────── Current day
 │      │      └──────────── Current month
 │      └─────────────────── Current year
 └────────────────────────── isOldEnough (1 = yes)
```
**Notice: NO birthdate appears in public signals!** 🔐

## 🧮 Circuit Design

The Circom circuit (`age_verify.circom`) works as follows:

```
Private Inputs:  birthYear, birthMonth, birthDay  (NEVER revealed)
Public Inputs:   currentYear, currentMonth, currentDay, minAge

Logic:
  1. Validate date ranges (month 1-12, day 1-31, year 1900-2100)
  2. Convert dates to day-counts: year×365 + month×30 + day
  3. Prove: currentDays - birthDays ≥ minAge × 365
  4. Output: isOldEnough = 1
```

## 🛠️ Tech Stack

- **Circom 2.0** — Circuit definition language
- **snarkjs** — JavaScript zkSNARK implementation (Groth16)
- **Chrome Extension** — Manifest V3, service workers
- **Vanilla HTML/CSS/JS** — No framework dependencies

## 📝 License

MIT — Use freely for learning, portfolios, and real-world privacy tools.
