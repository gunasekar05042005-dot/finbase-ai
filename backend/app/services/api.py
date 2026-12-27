from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from rag_service import generate_answer


app = FastAPI(
    title="FinBase Support API",
    version="1.0.0"
)


class ChatRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    question: str = Field(
        min_length=1,
        max_length=1000,
        examples=[
            "What is the foreign currency markup fee on the FinBase Metal card?"
        ],
    )


class Source(BaseModel):

    id: str
    document: str
    page: int
    category: str
    similarity: float


class ChatResponse(BaseModel):

    answer: str
    grounded: bool
    sources: list[Source]


@app.get("/health")
def health():

    return {
        "status": "ok"
    }


@app.post("/api/chat", response_model=ChatResponse)
def chat(request: ChatRequest):

    try:

        return generate_answer(request.question)

    except Exception as error:

        print(
            "Chat request failed:",
            type(error).__name__
        )

        raise HTTPException(
            status_code=503,
            detail="FinBase could not process your question. Please try again.",
        ) from None