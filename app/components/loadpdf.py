import os
from langchain_community.document_loaders import PyPDFLoader, DirectoryLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from app.common.logger import get_logger
from app.common.custom_exception import CustomException
from app.config.config import DATA_PATH, CHUNK_SIZE, CHUNK_OVERLAP


logger = get_logger(__name__)


def load_pdf_file():   
    try:
        if not os.path.exists(DATA_PATH):
    
            raise CustomException(f"Data path does not exist: {DATA_PATH}")
    
        logger.info(f"Loading PDF files from {DATA_PATH}")
    
        loader = DirectoryLoader(
            DATA_PATH,
            glob="*.pdf",
            loader_cls=PyPDFLoader
        )
    
        documents = loader.load()
    
        if not documents:
    
            logger.warning("No PDF files found or loaded from directory")
    
            return []
    
        logger.info(f"Successfully loaded {len(documents)} document(s)")
        
        return documents
    
    except Exception as e:

        logger.error(f"Error occurred while loading PDF files: {str(e)}")

        return []
def create_text_chunks(documents):
    try:
        if not documents:

            raise CustomException("No documents available for chunking")
        
        logger.info(f"Splitting {len(documents)} document(s) into chunks")

        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=CHUNK_SIZE,
            chunk_overlap=CHUNK_OVERLAP
        )
        text_chunks = text_splitter.split_documents(documents)

        logger.info(f"Successfully created {len(text_chunks)} chunks")

        return text_chunks
    
    except Exception as e:

        logger.error(f"Error occurred during chunking: {str(e)}")
        
        return []