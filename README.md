# Medical-Doc-RAG-sys

A Retrieval-Augmented Generation (RAG) web chatbot for medical Q&A, built with Flask, LangChain, FAISS, HuggingFace sentence embeddings, and Groq LLMs. It answers questions strictly from *The Gale Encyclopedia of Medicine (2nd Edition)* using semantic retrieval over a local FAISS vector store.

## Features

- **Grounded Medical Q&A**: Retrieves the top `k=3` most relevant document chunks from FAISS and instructs the LLM to answer strictly from the provided context — responding *"I don't know."* when the answer is not found.
- **Ready-to-Run Vector Store**: Includes a pre-built FAISS index under `vectorstore/db_faiss/` so you can start querying immediately, plus a reusable ingestion pipeline (`app/components/dataloader.py`) for indexing new or updated PDFs.
- **Interactive MED-BOT UI**: Dark clinical-futuristic Flask chat interface featuring an animated SVG robot (**MED-BOT**) with live visual states — **Idle** (gentle hover, blinking, mouse eye tracking), **Listening** (head tilt while typing), **Thinking** (scanning visor laser, spinning neural ring, floating thought cloud, and multi-step RAG progress text), and **Speaking** (5-bar LED voice equalizer mouth and adaptive typewriter answer reveal). Supports clickable starter medical questions, AJAX `POST /ask` & `POST /clear` (no full-page reloads), and safe XSS-escaped rendering.
- **Logging & Error Handling**: Centralized daily file and console logging (`logs/log_YYYY-MM-DD.log`) and structured `CustomException` tracebacks anchored to the project root.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Web Framework | Flask |
| RAG Orchestration | LangChain (`0.3.x`), `langchain-community` |
| Vector Database | FAISS (`faiss-cpu`) |
| Embeddings | HuggingFace `sentence-transformers/all-MiniLM-L6-v2` |
| LLM Provider | Groq via `langchain-groq` (default: `openai/gpt-oss-20b`) |
| PDF Loading | `pypdf` (`PyPDFLoader` / `DirectoryLoader`) |

## How It Works

### 1. Document Ingestion Pipeline (`app/components/dataloader.py`)
1. Loads all PDF files from `data/` using `DirectoryLoader` and `PyPDFLoader`.
2. Splits documents into overlapping chunks via `RecursiveCharacterTextSplitter` (`CHUNK_SIZE=1000`, `CHUNK_OVERLAP=150`).
3. Embeds each chunk with `sentence-transformers/all-MiniLM-L6-v2` in batches of `16`.
4. Persists the resulting index to `vectorstore/db_faiss/`.

### 2. Query Pipeline (`app/components/rag.py`)
1. Accepts a user question asynchronously via `POST /ask` (with `POST /` form fallback) while **MED-BOT** displays live thinking status updates.
2. Runs similarity search against the FAISS vector store to fetch the top `k=3` relevant chunks.
3. Injects the retrieved context and question into a grounded `PromptTemplate`.
4. Queries the Groq LLM (`temperature=0.3`, `max_tokens=1024`) and returns the answer for MED-BOT to reveal in the chat session.

## Project Structure

```text
Medical-Doc-RAG-sys/
├── app/
│   ├── application.py            # Flask web server, routes (/, /ask, /clear), session & nl2br filter
│   ├── common/
│   │   ├── custom_exception.py   # Structured exception formatting
│   │   └── logger.py             # Daily file + console logger (logs/)
│   ├── components/
│   │   ├── dataloader.py         # End-to-end PDF ingestion CLI entry point
│   │   ├── embedding.py          # HuggingFace embeddings initializer
│   │   ├── llm.py                # Groq LLM loader
│   │   ├── loadpdf.py            # PDF loading and text chunking
│   │   ├── rag.py                # RetrievalQA chain assembly
│   │   └── vector_store.py       # FAISS save/load helpers
│   ├── config/
│   │   └── config.py             # Env loading, paths, model & chunking config
│   ├── static/
│   │   ├── app.js                # MED-BOT state machine, eye tracking, AJAX chat & typewriter
│   │   └── style.css             # Clinical-futuristic layout & SVG robot animations
│   └── templates/
│       └── index.html            # MED-BOT animated robot UI template
├── data/
│   └── The_GALE_ENCYCLOPEDIA_of_MEDICINE_SECOND.pdf
├── vectorstore/
│   └── db_faiss/                 # Pre-built FAISS index (index.faiss, index.pkl)
├── req.txt                       # Python dependencies
└── setup.py                      # Editable package metadata (MedTech)
```

## Getting Started

### Prerequisites

- Python **3.10+**
- A [Groq API key](https://console.groq.com/)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Gitodear/Medical-Doc-RAG-sys.git
   cd Medical-Doc-RAG-sys
   ```

2. Create and activate a virtual environment:
   - **Windows (PowerShell):**
     ```powershell
     python -m venv venv
     venv\Scripts\activate
     ```
   - **macOS / Linux:**
     ```bash
     python -m venv venv
     source venv/bin/activate
     ```

3. Install dependencies:
   ```bash
   pip install -e .
   ```
   (Or install directly from `req.txt` with `pip install -r req.txt`.)

### Configuration

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key_here
# Optional: override the default Groq model
# GROQ_MODEL_NAME=openai/gpt-oss-20b
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GROQ_API_KEY` | Yes | — | API key used to authenticate with Groq |
| `GROQ_MODEL_NAME` | No | `openai/gpt-oss-20b` | Groq chat model name for answer generation |

## Usage

### Run the Web App

```bash
python -m app.application
```

Open `http://127.0.0.1:5000` in your browser.

> **Note:** On the first run, `sentence-transformers/all-MiniLM-L6-v2` will be downloaded and cached locally from HuggingFace. Subsequent startups load it from cache.

### Rebuild the Vector Store (Optional)

If you add, remove, or replace PDF files in `data/`, rebuild the FAISS index before restarting the app:

```bash
python -m app.components.dataloader
```

## Disclaimer

This project is intended strictly for **educational and informational purposes**. It is not a medical device and must not be used as a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider regarding any medical condition.
