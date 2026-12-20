from app.common.logger import get_logger
from app.common.custom_exception import CustomException
from app.components.llm import load_llm
from app.components.vector_store import load_vector_store
from langchain_core.prompts import PromptTemplate
from langchain.chains import RetrievalQA

logger = get_logger(__name__)


def get_rag_chain():
    try:
        logger.info("Initializing RAG pipeline...")

        vector_store = load_vector_store()

        retriever = vector_store.as_retriever(
            search_type="similarity",
            search_kwargs={"k": 3}
        )

        llm = load_llm()

        prompt = PromptTemplate(
            input_variables=["context", "question"],
            template="""
Use only the provided context to answer the question.
If the answer is not in the context, say "I don't know."

Context:
{context}

Question:
{question}

Answer:
"""
        )

        rag_chain = RetrievalQA.from_chain_type(
            llm=llm,
            chain_type="stuff",
            retriever=retriever,
            return_source_documents=False,
            chain_type_kwargs={"prompt": prompt}
        )

        logger.info("RAG pipeline initialized successfully")

        return rag_chain

    except Exception as e:
        logger.error(f"Error initializing RAG pipeline: {str(e)}")
        raise CustomException("RAG initialization failed", e)
    