
import re

from langchain_text_splitters import RecursiveCharacterTextSplitter
from document_loader import load_documents
from preprocessing import preprocess_documents


CHUNK_SIZE = 700
CHUNK_OVERLAP = 100

SECTION_PATTERN = re.compile(
    r"(?m)^Section[ \t]+\d+(?:\.\d+)*[ \t]*:"
    r"[ \t]*[^\n]+"
)


def create_chunks(documents):

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=["\n\n", "\n", ". ", " ", ""],
        add_start_index=True
    )

    all_chunks = []
    current_sections = {}

    for document in documents:

        metadata = document["metadata"]
        source = metadata["source"]

        # Remove table-of-contents navigation entries
        text = re.sub(
            r"(?m)^[ \t]*•[ \t]*Section[ \t]+\d+[^\n]*",
            "",
            document["text"]
        ).strip()

        if not text:
            continue

        headings = list(SECTION_PATTERN.finditer(text))

        chunks = splitter.create_documents([text])

        for index, chunk in enumerate(chunks):

            start = chunk.metadata.get("start_index", 0)

            section = current_sections.get(
                source, "Document introduction"
            )

            for heading in headings:

                if heading.start() <= start:
                    section = heading.group().strip()
                else:
                    break

            chunk_metadata = metadata.copy()

            chunk_metadata["section"] = section

            chunk_metadata["chunk_id"] = (
                f"{source}_page_{metadata['page']}"
                f"_chunk_{index + 1}"
            )

            all_chunks.append({
                "text": chunk.page_content,
                "metadata": chunk_metadata
            })

        if headings:
            current_sections[source] = (
                headings[-1].group().strip()
            )

    return all_chunks


if __name__ == "__main__":

    documents = load_documents()

    cleaned_documents = preprocess_documents(documents)

    chunks = create_chunks(cleaned_documents)

    print("\nChunking completed successfully!")
    print("Original pages:", len(documents))
    print("Total chunks:", len(chunks))
    print("Chunk size:", CHUNK_SIZE)
    print("Chunk overlap:", CHUNK_OVERLAP)

    if chunks:

        print("\nSample chunk metadata:")
        print(chunks[len(chunks) // 2]["metadata"])

        print("\nSample chunk content:")
        print(chunks[len(chunks) // 2]["text"])

        print("\nLargest chunk length:")
        print(max(len(chunk["text"]) for chunk in chunks))
