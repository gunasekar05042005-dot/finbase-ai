
from pathlib import Path
import pymupdf

DATA_DIR = Path(__file__).resolve().parents[2] / "data"

CATEGORIES = {
    "sample_1.pdf": "Fixed Deposits and Wealth",
    "sample_2.pdf": "Payments and UPI",
    "sample_3.pdf": "Credit Cards",
    "sample_4.pdf": "Savings and Banking",
    "sample_5.pdf": "Personal Loans",
    "sample_6.pdf": "KYC and Security",
}


def load_documents():
    documents = []

    for filename, category in CATEGORIES.items():
        pdf_path = DATA_DIR / filename

        if not pdf_path.exists():
            raise FileNotFoundError(pdf_path)

        with pymupdf.open(pdf_path) as pdf:
            for page_number, page in enumerate(pdf, start=1):
                text = page.get_text("text")

                if text.strip():
                    documents.append({
                        "text": text,
                        "metadata": {
                            "source": filename,
                            "page": page_number,
                            "category": category,
                        }
                    })

            print(f"Loaded {filename}: {len(pdf)} pages")

    return documents


if __name__ == "__main__":
    documents = load_documents()

    print("\nTotal extracted pages:", len(documents))

    if documents:
        print("\nSample metadata:")
        print(documents[0]["metadata"])

        print("\nSample extracted text:")
        print(documents[0]["text"][:500])

    print("\nDocument extraction completed!")
