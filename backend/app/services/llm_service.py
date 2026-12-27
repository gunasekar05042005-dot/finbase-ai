import atexit
import os
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from google import genai


ENV_PATH = Path(__file__).resolve().parents[2] / ".env"

load_dotenv(ENV_PATH)


MODEL_NAME = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.5-flash-lite"
)


@lru_cache(maxsize=1)
def get_gemini_client():

    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is missing from backend/.env"
        )

    client = genai.Client(api_key=api_key)

    atexit.register(client.close)

    return client


def test_connection():

    client = get_gemini_client()

    response = client.models.generate_content(
        model=MODEL_NAME,
        contents="Reply only with: Gemini connection successful."
    )

    print("Model:", MODEL_NAME)
    print("Response:", response.text)


if __name__ == "__main__":

    test_connection()