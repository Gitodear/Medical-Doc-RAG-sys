from langchain_huggingface import HuggingFaceEmbeddings
from app.common.logger import get_logger
from app.common.custom_exception import CustomException

logger = get_logger(__name__)

def get_huggingface_embeddings():
    """Initialize your huggingface model"""
    try:
        model = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
        logger.info("Loaded HuggingFace embeddings model")
        
        return model
     
    except Exception as e:
        logger.error(f"Failed to load embeddings model: {str(e)}")
        
        raise CustomException("Failed to load embeddings model", e)