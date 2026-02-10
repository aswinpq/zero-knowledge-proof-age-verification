# ZK Age Verification

Private age verification using Zero-Knowledge Proofs (zkSNARKs). Prove you are over a required age without revealing your birthdate.

Built with **Circom**, **snarkjs (Groth16)**, and a **Chrome Extension (Manifest V3)**.

![Circom](https://img.shields.io/badge/Circom-zkSNARK-6C5CE7?style=flat-square)
![snarkjs](https://img.shields.io/badge/snarkjs-Groth16-00D2FF?style=flat-square)
![Chrome](https://img.shields.io/badge/Chrome-Extension%20MV3-00F5A0?style=flat-square)

---

## Overview

A user enters their birthdate in a browser extension. When visiting an age-gated website, the extension generates a cryptographic proof that the user meets the age requirement. The website verifies the proof mathematically. **No personal data is transmitted.**

```
Browser Extension                     Demo Website
+---------------------------+         +---------------------+
| Birthdate (private)       |  proof  | Receives proof      |
| Circom circuit generates  | ------> | Verifies via        |
| Groth16 proof (BN128)     |         | snarkjs.groth16     |
+---------------------------+         +---------------------+
  Birthdate NEVER leaves                Access Granted / Denied
```

---

## Features

| Feature | Description |
|---------|-------------|
| Multiple Age Thresholds | Supports 13+, 18+, and 21+ verification |
| Client-Side Only | All proof generation happens locally in the browser |
| Zero-Knowledge | Proof reveals only true/false, never the actual birthdate |
| Cryptographic Security | Groth16 proof on BN128 curve (industry standard) |
| Tamper-Proof | Mathematically impossible to forge a valid proof |
| Proof Details Panel | Inspect protocol, curve, public signals, and raw proof data |

---

## Project Structure

```
zkp-age-verification/
├── circuits/
│   ├── age_verify.circom           # Circom circuit (age comparison logic)
│   ├── build_circuit.ps1           # Build script (compile, setup, export)
│   ├── verification_key.json       # Public verification key
│   ├── age_verify_final.zkey       # Proving key
│   └── age_verify_js/              # Compiled WASM + witness generator
│
├── demo-website/
│   ├── index.html                  # Age gate page with threshold selector
│   ├── style.css                   # Dark theme UI
│   ├── verifier.js                 # snarkjs Groth16 verification logic
│   └── verification_key.json       # Verification key
│
├── extension/
│   ├── manifest.json               # Chrome Extension config (Manifest V3)
│   ├── background.js               # Service worker (badge management)
│   ├── content.js                  # Page-extension communication bridge
│   ├── popup/                      # Birthdate input UI
│   │   ├── popup.html
│   │   ├── popup.css
│   │   └── popup.js
│   ├── zkproof/                    # Bundled proof assets
│   │   ├── age_verify.wasm
│   │   ├── age_verify_final.zkey
│   │   ├── snarkjs.min.js
│   │   └── verification_key.json
│   └── icons/
│
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Chrome browser
- Circom compiler (included as `circom.exe`)

### 1. Build the Circuit

```powershell
cd circuits
npm install
.\build_circuit.ps1
```

### 2. Load the Chrome Extension

1. Open `chrome://extensions/`
2. Enable **Developer Mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `extension/` folder

### 3. Start the Demo Website

```powershell
cd demo-website
npx serve .
```

### 4. Usage

1. Click the extension icon and enter your birthdate, then click **Save Securely**
2. Visit `http://localhost:3000`
3. Select an age threshold (13+, 18+, or 21+)
4. Click **Verify My Age**
5. The extension generates a zero-knowledge proof, and the website verifies it

---

## Circuit Design

The Circom circuit (`age_verify.circom`) implements the following logic:

```
Private Inputs:  birthYear, birthMonth, birthDay       (never revealed)
Public Inputs:   currentYear, currentMonth, currentDay, minAge

Steps:
  1. Validate date ranges (month 1-12, day 1-31, year 1900-2100)
  2. Convert dates to day counts: year * 365 + month * 30 + day
  3. Assert: currentDays - birthDays >= minAge * 365
  4. Output: isOldEnough = 1
```

---

## Privacy Guarantees

### Public Signals

The only data visible to the verifier:

```json
["1", "2026", "2", "10", "18"]
```

| Index | Value | Meaning |
|-------|-------|---------|
| 0 | `1` | isOldEnough (boolean) |
| 1 | `2026` | Current year |
| 2 | `2` | Current month |
| 3 | `10` | Current day |
| 4 | `18` | Minimum age required |

**The birthdate does not appear in the public signals.** The verifier learns only whether the age requirement is satisfied.

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Circuit | Circom 2.0 |
| Proof System | snarkjs (Groth16 / BN128) |
| Extension | Chrome Manifest V3 |
| Frontend | Vanilla HTML, CSS, JavaScript |
| Storage | chrome.storage.local |

---

## License

MIT
