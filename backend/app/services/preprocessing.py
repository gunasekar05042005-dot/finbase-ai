import re
import unicodedata
from document_loader import load_documents


def clean_text(text):
    # Normalize Unicode characters
    text = unicodedata.normalize("NFC", text)

    # Standardize line endings
    text = text.replace("\r\n", "\n")
    text = text.replace("\r", "\n")

    # Remove unnecessary invisible characters
    text = text.replace("\u200b", "")
    text = text.replace("\ufeff", "")

    # Remove extra horizontal spaces
    text = re.sub(r"[ \t]+", " ", text)

    # Remove internal navigation link formatting
    text = re.sub(
        r"\[([^\]]+)\]\(#section-[^)]+\)",
        r"\1",
        text
    )

    # Remove excessive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


def preprocess_documents(documents):
    cleaned_documents = []

    for document in documents:
        cleaned_text = clean_text(document["text"])

        if cleaned_text:
            cleaned_documents.append({
                "text": cleaned_text,
                "metadata": document["metadata"].copy()
            })

    return cleaned_documents


if __name__ == "__main__":
    documents = load_documents()
    cleaned = preprocess_documents(documents)

    print("\nPreprocessing completed!")
    print("Original pages:", len(documents))
    print("Cleaned pages:", len(cleaned))

    print("\nSample cleaned text from each PDF:")

    seen = set()

    for document in cleaned:
        source = document["metadata"]["source"]

        if source not in seen:
            print("\n" + "=" * 50)
            print(document["metadata"])
            print(document["text"][:500])
            seen.add(source)
