# Figma-Playwright UI Fidelity Validation

An automated system for validating Angular web implementations against Figma design sources. This tool reconcile "Design Intent" with "Browser Reality" by performing atomic data validation on spatial and visual properties.

## 🚀 Key Features

- **Atomic Data Validation:** Compares exact pixel dimensions (width/height) and coordinates between Figma nodes and DOM elements.
- **AI-Powered Reasoning:** When a deterministic mismatch is found, the system invokes **Gemini 1.5** to analyze the discrepancy and suggest specific CSS fixes.
- **Persistent Caching:** Implements a local `.figma-cache/` to avoid Figma API rate-limiting (Error 429) during repeated test runs.
- **Human-Readable Reports:** Generates clean Markdown reports in `fidelity-reports/` with comparison tables and AI recommendations.
- **Figma Explorer Tool:** A utility to map out a Figma file's node IDs to simplify test configuration.

## 🛠️ Tech Stack

| Layer                | Technology           |
| :------------------- | :------------------- |
| **Orchestration**    | Node.js / TypeScript |
| **Web Interaction**  | Playwright           |
| **Design Source**    | Figma REST API       |
| **AI Reasoning**     | Gemini 1.5 Pro/Flash |
| **Target Framework** | Angular              |

---

## 📋 Prerequisites

- **Node.js** (v20+)
- **pnpm** (preferred)
- **Figma Personal Access Token**
- **Gemini API Key** (Google AI Studio)

## ⚙️ Setup Tutorial

### 1. Installation

Clone the repository and install dependencies:

```bash
pnpm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory:

```env
FIGMA_ACCESS_TOKEN=your_figma_token
GEMINI_API_KEY=your_gemini_api_key
```

### 3. Install Playwright Browsers

```bash
npx playwright install chromium
```

---

## 🏃 Running the System

### 1. Find Node IDs (Explorer Tool)

To test a specific component, you need its Figma Node ID. Use the explorer to list the document structure:

```bash
npx ts-node src/figma/explorer.ts
```

### 2. Execute Fidelity Tests

Run the automated test suite. The orchestrator will fetch design data, crawl the web app, and perform the diff:

```bash
pnpm run test tests/medisearch.spec.ts
```

### 3. Review Reports

If a test fails, a detailed report is generated in the `fidelity-reports/` directory:

- **Location:** `./fidelity-reports/report_[URL]_[Timestamp].md`
- **Content:** Includes a side-by-side comparison table and AI-suggested code fixes.

---

## 🏗️ Architecture & Workflow

1. **Input:** Configured with a Figma File Key, Node ID, and Web Selector.
2. **Extraction:**
    - **Figma:** Pulls raw node JSON (cached locally in `.figma-cache/`).
    - **Web:** Playwright crawls the DOM to extract computed styles and bounding boxes.
3. **Deterministic Diff:** A local script compares numeric values. If they match within a 1px tolerance, the test passes.
4. **AI Analysis:** If values mismatch, the JSON data is sent to Gemini to interpret the "why" and provide a "how-to-fix" suggestion.
5. **Final Output:** A structured Markdown report is saved for the developer.

---

## 📂 Project Structure

- `src/figma/`: Figma API integration and persistent caching logic.
- `src/web/`: Playwright crawler for DOM data extraction.
- `src/diff/`: Deterministic engine for pixel comparison.
- `src/ai/`: Integration with Gemini for reasoning.
- `src/orchestrator.ts`: The main controller coordinating the workflow.
- `fidelity-reports/`: Human-readable test summaries (generated on failure).
- `.figma-cache/`: Local JSON storage for Figma node data.

---

_Developed as part of the Automated UI Validation Specification._
