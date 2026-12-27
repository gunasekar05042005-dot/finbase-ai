
from embeddings import embed_query
from vector_store import get_collection


TOP_K = 4
MIN_SIMILARITY = 0.45


def retrieve_documents(question, top_k=TOP_K, category=None):

    question = question.strip()

    if not question:
        raise ValueError("Question cannot be empty.")

    if top_k < 1:
        raise ValueError("top_k must be at least 1.")

    collection = get_collection()

    if collection.count() == 0:
        return []

    query_embedding = embed_query(question)

    query_params = {
        "query_embeddings": [
            query_embedding.tolist()
        ],
        "n_results": min(top_k, collection.count()),
        "include": [
            "documents",
            "metadatas",
            "distances"
        ]
    }

    if category:
        query_params["where"] = {
            "category": category
        }

    results = collection.query(**query_params)

    retrieved_documents = []

    for index, text in enumerate(
        results["documents"][0]
    ):

        metadata = results["metadatas"][0][index]

        distance = results["distances"][0][index]

        similarity = 1 - distance

        # Reject irrelevant information
        if similarity < MIN_SIMILARITY:
            continue

        retrieved_documents.append({
            "text": text,
            "metadata": metadata,
            "distance": round(float(distance), 4),
            "similarity": round(float(similarity), 4)
        })

    return retrieved_documents


if __name__ == "__main__":

    questions = [
        "What is the foreign currency markup fee "
        "on the FinBase Metal card?",

        "What are the personal loan foreclosure charges?",

        "How can I complete my KYC verification?",

        "Who won the FIFA World Cup in 2022?"
    ]

    for question in questions:

        print("\n" + "=" * 70)
        print("QUESTION:", question)

        results = retrieve_documents(question)

        if not results:
            print(
                "No relevant information found "
                "in the knowledge base."
            )
            continue

        for index, result in enumerate(results, start=1):

            metadata = result["metadata"]

            print("\nResult:", index)
            print("Source:", metadata["source"])
            print("Page:", metadata["page"])
            print("Category:", metadata["category"])
            print("Section:", metadata["section"])
            print("Similarity:", result["similarity"])
            print("Content:", result["text"])

    print("\nRetrieval testing completed!")
