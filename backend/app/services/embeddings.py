from functools import lru_cache
from sentence_transformers import SentenceTransformer

from document_loader import load_documents
from preprocessing import preprocess_documents
from chunking import create_chunks


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


@lru_cache(maxsize=1)
def get_embedding_model():

    print("Loading embedding model...")

    model = SentenceTransformer(
        MODEL_NAME,
        device="cpu"
    )

    return model


def generate_embeddings(chunks):

    model = get_embedding_model()

    texts = [chunk["text"] for chunk in chunks]

    embeddings = model.encode(
        texts,
        batch_size=32,
        show_progress_bar=True,
        normalize_embeddings=True,
        convert_to_numpy=True
    )

    return embeddings


def embed_query(question):

    model = get_embedding_model()

    return model.encode(
        question,
        normalize_embeddings=True,
        convert_to_numpy=True
    )


if __name__ == "__main__":

    documents = load_documents()

    cleaned_documents = preprocess_documents(documents)

    chunks = create_chunks(cleaned_documents)

    print("\nTotal chunks:", len(chunks))

    embeddings = generate_embeddings(chunks)

    print("\nEmbedding generation completed!")
    print("Model:", MODEL_NAME)
    print("Total embeddings:", len(embeddings))
    print("Embedding shape:", embeddings.shape)
    print("Vector dimensions:", embeddings.shape[1])

    print("\nFirst 10 values of sample vector:")
    print(embeddings[0][:10])

    query = "What are the personal loan foreclosure charges?"

    query_embedding = embed_query(query)

    print("\nSample query:", query)
    print("Query embedding shape:", query_embedding.shape)
