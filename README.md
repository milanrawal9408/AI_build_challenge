# FRONTLINE — One-Day AI Build Challenge

**High-Reliability Customer Support Triage Engine**

Frontline AI is an automated customer message triage pipeline designed to transform unstructured, untrusted customer inputs into validated, structured JSON decisions that support teams can trust.

---

## Pipeline Overview

```
CUSTOMER MESSAGE
       ↓
LLM PROVIDER (gpt-4o-mini / zero-temp)
       ↓
VALIDATED STRUCTURED JSON (AJV Schema)
       ↓
UNCERTAINTY / GUARDRAILS (Confidence < 0.70 → Human)
       ↓
EVALUATION BENCHMARK (10 Ground Truth Samples)
       ↓
FULL REACT DASHBOARD
```

---

## Core Features

- **Prompt Injection Defense**: Explicit prompt boundary rules treat raw messages as untrusted input data.
- **Strict JSON Schema Enforcement**: Validates taxonomy (`Billing`, `Account`, `Technical Support`, `Refund`, `Product Information`, `Complaint`, `Security`, `Out of Scope`, `General Inquiry`) and `P0`-`P3` priority levels using `ajv`.
- **Uncertainty & Escalation Guardrails**: Automatically marks `needs_human: true` when `confidence < 0.70` or when ambiguous/adversarial inputs are detected.
- **Batch Processing**: Process the synthetic 40-message dataset in bulk and export results to `data/results.json`.
- **Honest Ground Truth Benchmark**: Evaluation engine compares triage predictions against `data/ground_truth.json` with per-field accuracy metrics and failure analysis.

---

## Quick Start

### 1. Backend Server Setup
```bash
cd server
npm install
npm run dev
```
The server runs on `http://localhost:5000`.

### 2. Frontend React Client Setup
```bash
cd client
npm install
npm run dev
```
The dashboard will open on `http://localhost:5173`.

---

## API Endpoints

- `POST /api/triage` - Classify a single customer message in real time.
- `POST /api/triage/batch` - Run batch triage over all 40 dataset items.
- `GET /api/dataset/messages` - Retrieve all synthetic dataset messages & results.
- `GET /api/dataset/messages/:id` - Inspect a single message detail.
- `POST /api/evaluation` - Execute ground truth benchmark evaluation.
- `GET /api/evaluation` - Retrieve latest benchmark evaluation results.
