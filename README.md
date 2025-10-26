# Decision Matrix Pro — Chrome Extension (v3.0)

A modern, reactive, and minimalistic Chrome extension that helps you make better decisions through structured evaluation and weighted scoring.

---

## 🧩 Overview

**Decision Matrix Pro** lets you define criteria and alternatives, assign weights, and instantly compute the best choice — all within a responsive, distraction-free interface right from your browser.

Built with a focus on **speed, stability, and UX elegance**, the extension implements a smart rendering engine that updates only changed inputs, preserving user focus even on dynamic state changes.

---

## ✨ Features (v3.0)

- 🎛️ **Smart Reactive UI** — Only re-renders modified sections to prevent input lag and focus loss.  
- 📊 **Weighted Scoring Engine** — Calculates total scores based on customizable criteria weights.  
- 💾 **Persistent Local Storage** — Automatically saves all data, so no work is lost during refresh.  
- 🌓 **Modern Dark Theme** — Sleek minimal aesthetic with a blue accent (`#007BFF`).  
- ⌨️ **User-Friendly Inputs** — Direct numeric fields (`1–10`) instead of sliders for fast edits.  
- 📤 **CSV Export Support** — Export your current matrix anytime for documentation or reporting.  

---

## 🧠 Architecture Overview

The extension uses a **smart reactive rendering model**:
- Centralized in-memory state (`matrixState`).
- Granular partial updates via `partialRender(targetID)` function.
- Strict function scoping to eliminate `ReferenceError` issues.
- Inline persistence sync to `chrome.storage.local`.

This architecture guarantees **focus stability**, **state isolation**, and **minimal DOM churn** — problems that were a major challenge in early versions (≤2.0).

---

## 🧾 Version History

| Version | Highlights |
|----------|-------------|
| **v1.0** | Basic matrix with manual updates and CSV export |
| **v2.0** | Introduced reactive architecture and experimental sliders |
| **v3.0** | Fixed focus bugs, replaced sliders with number inputs, added stable state management |

---

## 🧰 Tech Stack

| Component | Technology |
|------------|-------------|
| UI | Vanilla HTML/CSS (Dark Mode, Blue Accent) |
| Logic | JavaScript ES6+ (Functional, Reactive Style) |
| State Persistence | `chrome.storage.local` |
| Architecture | Smart Render + Controlled DOM Updates |
| Version | Manifest v3 |

---

## 🧪 Development

1. Clone the repo:
```bash
   git clone https://github.com/YourUsername/DecisionMatrixPro.git
```
2. Load into Chrome:
-Go to chrome://extensions/
-Enable Developer Mode
-Click Load unpacked
-Select the project folder

3. Open the extension popup — you’re ready to build your decision matrix 🧠

🗺️ Roadmap (Upcoming v4–v5)
🧾 Decision titles & CSV auto-naming
🎛️ Reset button with confirmation modal
🕒 Full history management (save, load, delete)
💎 More refined UI with modern card layout
🧑‍💻 Author
Hamidreza [@YourGitHubHandle]

.NET Developer • Product Thinker • Minimalist Engineer

📍 Tehran, Iran

📄 License
MIT License — free to use, modify, and share.

