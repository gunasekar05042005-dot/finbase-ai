from pathlib import Path
import hashlib
import chromadb

from document_loader import load_documents, DATA_DIR
from preprocessing import preprocess_documents
from chunking import create_chunks
from embeddings import generate_embeddings, MODEL_NAME


DB_PATH = Path(__file__).resolve().parents[2] / "vector_store"

COLLECTION_NAME = "finbase_knowledge"


def get_dataset_hash():

    hasher = hashlib.sha256()

    for pdf in sorted(DATA_DIR.glob("*.pdf")):
        hasher.update(pdf.name.encode())
        hasher.update(pdf.read_bytes())

    # Rebuild if the processing code changes
    for filename in [
        "document_loader.py",
        "preprocessing.py",
        "chunking.py",
        "embeddings.py",
        "vector_store.py"
    ]:
        path = Path(__file__).parent / filename
        hasher.update(path.read_bytes())

    hasher.update(MODEL_NAME.encode())

    return hasher.hexdigest()


def get_client():

    return chromadb.PersistentClient(
        path=str(DB_PATH)
    )


def get_collection():

    client = get_client()

    return client.get_collection(
        name=COLLECTION_NAME
    )


def build_vector_store():

    client = get_client()

    dataset_hash = get_dataset_hash()

    collection = client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"}
    )

    metadata = collection.metadata or {}

    # Avoid unnecessary embedding generation
    if (
        metadata.get("dataset_hash") == dataset_hash
        and collection.count() > 0
        and collection.count() == metadata.get("chunk_count")
    ):
        print("Knowledge base already indexed.")
        print("Stored chunks:", collection.count())

        return collection

    documents = load_documents()

    cleaned = preprocess_documents(documents)

    chunks = create_chunks(cleaned)

    if not chunks:
        raise ValueError("No document chunks found.")

    embeddings = generate_embeddings(chunks)

    # Replace outdated index
    client.delete_collection(COLLECTION_NAME)

    collection = client.create_collection(
        name=COLLECTION_NAME,
        metadata={
            "hnsw:space": "cosine",
            "embedding_model": MODEL_NAME
        }
    )

    batch_size = 100

    for start in range(0, len(chunks), batch_size):

        batch = chunks[start:start + batch_size]

        collection.upsert(
            ids=[
                chunk["metadata"]["chunk_id"]
                for chunk in batch
            ],
            documents=[
                chunk["text"]
                for chunk in batch
            ],
            metadatas=[
                chunk["metadata"]
                for chunk in batch
            ],
            embeddings=embeddings[
                start:start + len(batch)
            ].tolist()
        )

    collection.modify(
        metadata={
            "dataset_hash": dataset_hash,
            "embedding_model": MODEL_NAME,
            "chunk_count": len(chunks)
        }
    )

    print("\nVector database created successfully!")
    print("Collection:", COLLECTION_NAME)
    print("Stored chunks:", collection.count())
    print("Database location:", DB_PATH)

    return collection


if __name__ == "__main__":

    collection = build_vector_store()

    sample = collection.get(
        limit=1,
        include=["documents", "metadatas"]
    )

    print("\nSample stored record:")
    print(sample)

    print("\nVector storage completed!")
