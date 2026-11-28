"""
Pipeline d'ingestion : cours/ (PDF, DOCX)  -->  decoupage en chunks  -->
embeddings (Ollama)  -->  stockage dans ChromaDB.

Usage :
    python ingest.py                      # ingestion normale
    python ingest.py --reset              # vide la collection avant de reingerer
    python ingest.py --cours-dir ./cours  # dossier source personnalise

Modele d'embedding par defaut : bge-m3 (multilingue, adapte a l'arabe/francais).
Les pages scannees / illisibles (BD, scans photo) sont detectees et ignorees
automatiquement : seul le texte "propre" est indexe.
"""
import argparse
import re
import unicodedata
import uuid
from pathlib import Path
import fitz  # pymupdf
import docx as docx_lib
import chromadb
from tqdm import tqdm

from ollama_utils import embed_texts, check_ollama, EMBED_MODEL

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
COURS_DIR_DEFAULT = "./cours"
CHROMA_DIR_DEFAULT = "./chroma_db"
COLLECTION_NAME = "cours_arabe"
CHUNK_SIZE = 900          # caracteres par chunk
CHUNK_OVERLAP = 150       # chevauchement entre chunks
MIN_PAGE_LEN = 15         # une page plus courte que ca n'est pas gardee
MIN_LETTER_RATIO = 0.5    # ratio min. de lettres reconnues pour garder une page
EMBED_BATCH_SIZE = 16
CHROMA_ADD_BATCH = 100

# Lettres latines accentuees (francais) + arabe + chiffres/ponctuation de base
_LETTER_RE = re.compile(r"[a-zA-Zàâäéèêëïîôöùûüçñ\u0600-\u06FF0-9]")

# Ponctuation de fin de phrase, latine ET arabe (؟ = point d'interrogation
# arabe, ۔ = point final ourdou/arabe, ، = virgule arabe). Utilisee pour
# eviter de couper un chunk en plein milieu d'une phrase arabe.
_SENTENCE_END_RE = re.compile(r"[.!?؟۔]")


# ---------------------------------------------------------------------------
# Extraction
# ---------------------------------------------------------------------------
def is_clean_text(text: str) -> bool:
    """Heuristique simple pour detecter une page scannee / illisible."""
    text = text.strip()
    if len(text) < MIN_PAGE_LEN:
        return False
    letters = _LETTER_RE.findall(text)
    ratio = len(letters) / max(len(text), 1)
    return ratio > MIN_LETTER_RATIO


def extract_pdf(path: Path):
    """Retourne une liste de (page_num, texte) pour les pages exploitables."""
    pages = []
    try:
        doc = fitz.open(path)
    except Exception as e:
        print(f"  [!] Impossible d'ouvrir {path.name} : {e}")
        return pages
    for i in range(doc.page_count):
        try:
            text = doc[i].get_text().strip()
        except Exception:
            continue
        if is_clean_text(text):
            pages.append((i + 1, text))
    doc.close()
    return pages


def extract_docx(path: Path):
    """Retourne le texte d'un .docx sous forme d'une seule 'page'."""
    try:
        d = docx_lib.Document(path)
    except Exception as e:
        print(f"  [!] Impossible d'ouvrir {path.name} : {e}")
        return []
    parts = [p.text for p in d.paragraphs if p.text.strip()]
    for table in d.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text.strip()]
            if cells:
                parts.append(" | ".join(cells))

    text = "\n".join(parts)
    return [(1, text)] if is_clean_text(text) else []


# ---------------------------------------------------------------------------
# Chunking
# ---------------------------------------------------------------------------
def chunk_text(text: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP):
    """Decoupage glissant qui essaie de couper sur une fin de phrase, puis
    un saut de ligne, puis un espace (dans cet ordre de preference), pour
    eviter de couper une phrase (notamment en arabe) en plein milieu."""
    # NFC : recompose les caracteres decomposes par certains extracteurs
    # PDF (accents et diacritiques arabes notamment), source frequente de
    # texte legerement corrompu transmis ensuite au modele.
    text = unicodedata.normalize("NFC", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    if len(text) <= size:
        return [text] if text else []
    chunks = []
    start = 0
    n = len(text)
    while start < n:
        end = min(start + size, n)
        if end < n:
            # 1) essaie de couper juste apres une fin de phrase (. ! ? ؟ ۔)
            cut = -1
            for m in _SENTENCE_END_RE.finditer(text, start, end):
                if m.end() > start + size // 2:
                    cut = m.end()
            # 2) sinon, un saut de ligne
            if cut == -1:
                nl = text.rfind("\n", start, end)
                if nl > start + size // 2:
                    cut = nl
            # 3) sinon, un espace
            if cut == -1:
                sp = text.rfind(" ", start, end)
                if sp > start + size // 2:
                    cut = sp
            if cut != -1:
                end = cut
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= n:
            break
        start = max(end - overlap, start + 1)
    return chunks


# ---------------------------------------------------------------------------
# Pipeline principal
# ---------------------------------------------------------------------------
def collect_documents(cours_dir: Path):
    """Parcourt le dossier et retourne une liste de chunks prets a indexer."""
    records = []
    files = sorted(
        [p for p in cours_dir.iterdir() if p.suffix.lower() in (".pdf", ".docx")]
    )
    if not files:
        print(f"Aucun fichier .pdf/.docx trouve dans {cours_dir}")
        return records
    for path in files:
        print(f"\n[+] {path.name}")
        if path.suffix.lower() == ".pdf":
            pages = extract_pdf(path)
        else:
            pages = extract_docx(path)

        if not pages:
            print("    -> aucune page de texte exploitable (probablement scanne), ignore")
            continue

        total_pages_kept = len(pages)
        n_chunks_file = 0
        for page_num, text in pages:
            for chunk in chunk_text(text):
                records.append(
                    {
                        "id": str(uuid.uuid4()),
                        "text": chunk,
                        "source": path.name,
                        "page": page_num,
                    }
                )
                n_chunks_file += 1
        print(f"    -> {total_pages_kept} page(s) exploitable(s), {n_chunks_file} chunk(s)")

    return records


def build_index(records, chroma_dir: str, reset: bool):
    client = chromadb.PersistentClient(path=chroma_dir)

    if reset:
        try:
            client.delete_collection(COLLECTION_NAME)
            print(f"Collection '{COLLECTION_NAME}' reinitialisee.")
        except Exception:
            pass

    collection = client.get_or_create_collection(
        name=COLLECTION_NAME, metadata={"hnsw:space": "cosine"}
    )

    print(f"\nEmbedding + indexation de {len(records)} chunks (modele : {EMBED_MODEL})...")
    for i in tqdm(range(0, len(records), CHROMA_ADD_BATCH)):
        batch = records[i : i + CHROMA_ADD_BATCH]
        texts = [r["text"] for r in batch]
        # embeddings par sous-lots plus petits (plus stable pour Ollama)
        vectors = []
        for j in range(0, len(texts), EMBED_BATCH_SIZE):
            vectors.extend(embed_texts(texts[j : j + EMBED_BATCH_SIZE]))
        collection.add(
            ids=[r["id"] for r in batch],
            embeddings=vectors,
            documents=texts,
            metadatas=[{"source": r["source"], "page": r["page"]} for r in batch],
        )

    print(f"\nTermine. {collection.count()} chunks au total dans la collection '{COLLECTION_NAME}'.")


def main():
    parser = argparse.ArgumentParser(description="Ingestion des cours dans ChromaDB")
    parser.add_argument("--cours-dir", default=COURS_DIR_DEFAULT)
    parser.add_argument("--chroma-dir", default=CHROMA_DIR_DEFAULT)
    parser.add_argument("--reset", action="store_true", help="Vide la collection avant d'ingerer")
    args = parser.parse_args()
    ok, info = check_ollama()
    if not ok:
        print(f"[!] Impossible de joindre Ollama sur localhost:11434 ({info}).")
        print("    Lance 'ollama serve' puis reessaie.")
        return
    if EMBED_MODEL not in info:
        print(f"[!] Attention : le modele '{EMBED_MODEL}' n'apparait pas dans `ollama list`.")
        print(f"    Modeles disponibles : {info}")
        print(f"    -> lance : ollama pull {EMBED_MODEL}")
    cours_dir = Path(args.cours_dir)
    if not cours_dir.exists():
        print(f"[!] Dossier introuvable : {cours_dir}")
        return
    records = collect_documents(cours_dir)
    if not records:
        print("Rien a indexer, on s'arrete la.")
        return

    build_index(records, args.chroma_dir, args.reset)


if __name__ == "__main__":
    main()
