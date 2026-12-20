import os
from langchain_groq import ChatGroq
from app.config.config import GROQ_API_KEY, GROQ_MODEL_NAME
from app.common.logger import get_logger
from app.common.custom_exception import CustomException

logger = get_logger(__name__)

def load_llm(model_name: str = GROQ_MODEL_NAME, groq_api_key: str = None):
    try:
        logger.info("Loading LLM...")
        api_key = groq_api_key or GROQ_API_KEY or os.environ.get("GROQ_API_KEY")
        if not api_key:
            raise CustomException("GROQ_API_KEY is not set")
        llm = ChatGroq(
            model_name=model_name,
            groq_api_key=api_key,
            temperature=0.3,
            max_tokens=1024,
            )
        logger.info("LLM loaded successfully")
        return llm
    except Exception as e:
        logger.error(f"Error loading LLM: {str(e)}")
        raise CustomException("LLM loading failed", e)