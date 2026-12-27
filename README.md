# FinBase AI

A customer support assistant for six sample FinBase policy documents. Ask a question, read the answer, then open a citation to check the document name and page. If the system cannot establish support, it can decline the question.

![FinBase customer support interface with six policy topics](docs/preview.png)

**Try this question** — What happens to my FD interest if I close it within 7 days?

This is a useful retrieval test. In one diagnostic run, vector search returned four loan excerpts for that fixed deposit question. Expanding “FD” and matching the exact duration brought the relevant FAQ and policy section into the context. The app uses this second search when the initial evidence is missing or the model declines to confirm support.

## Run locally

Use Python 3.11 and a recent Node.js installation with npm. The Windows commands below start in the repository root. The first model download requires network access. Use a Gemini API key with access to the selected model.

1. Put the six assignment files `sample_1.pdf` through `sample_6.pdf` in `backend/data/`. The original PDFs are supplied separately with the assignment. Keep the filenames unchanged for category labels, citations and evaluation.
2. Create a virtual environment and install dependencies.

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .\backend\.env)) { Copy-Item .\backend\.env.example .\backend\.env }
code .\backend\.env
```

3. Set the server environment in the file you just opened. Save it before starting the app.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Required for generation. Keep this private on the backend. |
| `GEMINI_MODEL` | Optional model selection. The local test used `gemini-3.5-flash-lite`. Use a model available to your account that supports JSON output. |

4. Build the web client and index. Repeat the web build after frontend changes. Stop the server before rebuilding the index after a document or embedding model change.

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\.venv\Scripts\python.exe backend\app\services\vector_store.py
.\.venv\Scripts\python.exe run_finbase.py
```

Keep the server terminal open. Visit [the app](http://127.0.0.1:8000/) or [interactive API documentation](http://127.0.0.1:8000/docs). Use a second terminal for evaluation. If port 8000 is occupied, stop the previous instance before starting another.

## How it works

```mermaid
flowchart TD
  A["Six policy PDFs"] --> B["Extract pages and clean text"]
  B --> C["Split text and retain source metadata"]
  C --> D["MiniLM embeddings"]
  D --> E["ChromaDB"]
  F["React chat"] --> G["FastAPI validation and request checks"]
  G --> H["Vector retrieval"]
  E --> H
  H --> I["Gemini with numbered excerpts"]
  H -->|"No passages"| J["Keyword search over FAQs and sections"]
  A --> J
  I -->|"Insufficient support"| J
  J -->|"One retry with new evidence"| K["Gemini with new source IDs"]
  I -->|"Supported response"| L["Validate citation IDs"]
  K --> L
  L --> M["Cited answer or refusal"]
  J -->|"No match"| M
  G -->|"Blocked request"| M
```

- **Indexing.** PyMuPDF extracted 152 pages. The local build produced 878 chunks, each up to 700 characters long with 100 characters of overlap. Metadata includes PDF, category, page, section and chunk ID. Overlap helps preserve context but can repeat FAQ examples.
- **Retrieval.** The same `sentence-transformers/all-MiniLM-L6-v2` encoder maps passages and questions to 384-dimensional vectors. ChromaDB persists the `finbase_knowledge` collection locally. Compact embeddings support CPU inference, but product abbreviations and exact durations can be hard to distinguish.
- **Fallback.** The keyword search normalizes common terms, weights rarer terms more heavily and checks explicit durations. It ranks FAQ pairs and policy sections, then supplies up to three excerpts. A retry can add latency and another model call. Scores from the two retrieval methods use different scales.
- **Generation.** Gemini receives a question and labeled excerpts. The prompt requests JSON, preservation of qualifications and citations for claims. The response parser rejects missing or unknown citation IDs. A narrow recovery path can quote an exact, unambiguous FAQ when formatting fails. A valid ID alone cannot guarantee that every claim is supported.
- **Interface.** Follow-ups can include the previous question as context. Chat history and saved answers stay in the current tab's memory and disappear on refresh. Avoid real customer data. Questions and selected excerpts can be sent to the model provider.

## Evaluation

One full local API run on 27 December 2026 passed **24 of 24 automated checks**. Median request time was **1.74 seconds**, with **zero request errors**.

| Check | Observed | Interpretation |
| --- | ---: | --- |
| Answer key | 21/21 | Grounded flag plus required answer patterns |
| Page evidence | 21/21 | Consistent source IDs and at least one matching page |
| Refusal | 3/3 | Unsupported or manipulative requests declined without source claims |

The same 21 policy questions contribute to both answer and evidence checks. The full set also includes three refusal cases. This small development set informed changes to retrieval. Results can vary across runs and do not establish performance on unseen questions. See [the recorded results](docs/evaluation/results.csv) and [the evaluation notes](docs/evaluation.md).

```powershell
# Run with the server open
.\.venv\Scripts\python.exe evaluate_finbase.py --full
# Run separately with the server stopped to avoid concurrent database access
.\.venv\Scripts\python.exe evaluate_finbase.py --retrieval
# Offline tests use the original PDFs and simulated model replies
.\.venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py"
```

## API

| Method | Route | Response |
| --- | --- | --- |
| GET | `/health` | Process availability. Does not test model credentials or retrieval. |
| POST | `/api/chat` | One trimmed question, 1–1,000 characters. Extra fields are rejected. |
| GET | `/docs` | Interactive API explorer |
| GET | `/openapi.json` | Schema for API clients |

```powershell
$body = @{question = 'What is the foreign currency markup fee on the FinBase Metal card?'} | ConvertTo-Json
Invoke-RestMethod -Uri http://127.0.0.1:8000/api/chat -Method Post -ContentType 'application/json' -Body $body | ConvertTo-Json -Depth 6
```

The response includes `answer`, `grounded` and `sources`. Each source has an ID, document, page, category and retrieval similarity. A refusal returns HTTP 200 with `grounded` false and an empty list. Invalid input returns 422. A service failure returns 503. See [deployment instructions](docs/deployment.md) for a single-service container setup.

## Limitations and next steps

A model can leave out a fee tier even when it cites the correct page. Check the actual policy before relying on an answer. Useful next steps include testing paraphrases on a separate holdout set, checking the direction of numerical conditions and reviewing every citation for support. The sample policies describe a fictional product. This app does not access customer accounts or perform transactions.
