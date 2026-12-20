import os
from app.components.loadpdf import load_pdf_file, create_text_chunks
from app.components.vector_store import save_vector_store
from app.config.config import DB_FAISS_PATH
from app.common.logger import get_logger
from app.common.custom_exception import CustomException

logger = get_logger(__name__)


def process_and_store_pdfs():
    try:
        logger.info("Starting PDF processing pipeline...")

        documents = load_pdf_file()

        if not documents:
            raise CustomException("No documents loaded")

        text_chunks = create_text_chunks(documents)

        if not text_chunks:
            raise CustomException("Chunking failed")

        vector_store = save_vector_store(text_chunks)

        logger.info("PDF processing and vector store creation completed successfully ")

        return vector_store

    except Exception as e:
        logger.error(f"Pipeline failed: {str(e)}")
        raise CustomException(e)


if __name__ == "__main__":
    process_and_store_pdfs()