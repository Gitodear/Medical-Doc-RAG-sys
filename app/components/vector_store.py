from langchain_community.vectorstores import FAISS
import os
from app.common.logger import get_logger
from app.common.custom_exception import CustomException
from app.components.embedding import get_huggingface_embeddings

from app.config.config import DB_FAISS_PATH

logger = get_logger(__name__)

def load_vector_store():
    try:
        if os.path.exists(DB_FAISS_PATH):
            logger.info("Loading FAISS vector store...")
            embedding_model = get_huggingface_embeddings()
            vector_store = FAISS.load_local(
                DB_FAISS_PATH,
                embedding_model,
                allow_dangerous_deserialization=True
            )
            logger.info("Vector store loaded successfully")
            return vector_store
        else:
            logger.error("FAISS path does not exist")
            raise FileNotFoundError("Vector DB not found")
    except Exception as e:
        logger.error(f"Error loading vector store: {str(e)}")
        raise CustomException(e)

def save_vector_store(text_chunks):
    try:
        if not text_chunks:
            raise CustomException("No text chunks provided for vector store")
        logger.info("Creating FAISS vector store...")
        embedding_model = get_huggingface_embeddings()
        batch_size = 16
        vector_store = None
        for i in range(0, len(text_chunks), batch_size):
            batch = text_chunks[i:i+batch_size]
            if vector_store is None:
                vector_store = FAISS.from_documents(batch, embedding_model)
            else:
                vector_store.add_documents(batch)
        vector_store.save_local(DB_FAISS_PATH)
        logger.info(f"Vector store saved at {DB_FAISS_PATH}")
        return vector_store
    except Exception as e:
        logger.error(f"Error saving vector store: {str(e)}")
        raise CustomException("Vector store creation failed", e)