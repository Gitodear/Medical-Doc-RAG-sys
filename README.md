# Medical-Doc-RAG-sys

A Retrieval-Augmented Generation (RAG) web chatbot built with Flask, LangChain, FAISS, HuggingFace embeddings (`sentence-transformers/all-MiniLM-L6-v2`), and Groq LLM (`openai/gpt-oss-20b`).

## Setup

1. Create and activate a virtual environment, then install dependencies:
   ```bash
   python -m venv venv
   venv\Scripts\activate
   pip install -e .
   ```
   (Or install directly from `req.txt` with `pip install -r req.txt`.)

2. Create a `.env` file in the project root with your Groq API key:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   # Optional: override default model (openai/gpt-oss-20b)
   # GROQ_MODEL_NAME=openai/gpt-oss-20b
   ```

3. (Optional) If rebuilding the FAISS vector store from PDFs in `data/`:
   ```bash
   python -m app.components.dataloader
   ```

## Run

```bash
python -m app.application
```

Then open `http://127.0.0.1:5000` in your browser.
