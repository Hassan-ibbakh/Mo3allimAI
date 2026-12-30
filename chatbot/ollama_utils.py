"""
Petits wrappers autour de l'API HTTP locale d'Ollama (http://localhost:11434).
Pas de dependance au package pip 'ollama' pour rester le plus simple possible :
tout se fait avec `requests`.
"""
import os
import json
import requests

OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
EMBED_MODEL = os.environ.get("EMBED_MODEL", "bge-m3:latest")
CHAT_MODEL = os.environ.get("CHAT_MODEL", "qwen3:8b")
# Mode "reflexion" des modeles qui le proposent (qwen3...). Non defini : on
# laisse le comportement par defaut d'Ollama. "false" coupe la reflexion
# cachee : reponses bien plus rapides sur une petite machine sans GPU.
_THINK_ENV = os.environ.get("CHAT_THINK", "").strip().lower()
CHAT_THINK = {"true": True, "1": True, "false": False, "0": False}.get(_THINK_ENV)

_SESSION = requests.Session()


def embed_texts(texts, model: str = None, batch_size: int = 16):
    """
    Retourne une liste de vecteurs (list[float]) pour une liste de textes.
    Essaie d'abord l'endpoint batch /api/embed (Ollama >= 0.1.32), puis
    retombe sur /api/embeddings (un texte a la fois) si besoin.
    """
    model = model or EMBED_MODEL
    if not texts:
        return []

    vectors = []
    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        try:
            resp = _SESSION.post(
                f"{OLLAMA_HOST}/api/embed",
                json={"model": model, "input": batch},
                timeout=120,
            )
            resp.raise_for_status()
            data = resp.json()
            embs = data.get("embeddings")
            if embs and len(embs) == len(batch):
                vectors.extend(embs)
                continue
            raise ValueError("Reponse /api/embed inattendue, fallback...")
        except Exception:
            # Fallback : endpoint legacy, un texte a la fois
            for t in batch:
                r = _SESSION.post(
                    f"{OLLAMA_HOST}/api/embeddings",
                    json={"model": model, "prompt": t},
                    timeout=120,
                )
                r.raise_for_status()
                vectors.append(r.json()["embedding"])
    return vectors


def embed_text(text, model: str = None):
    return embed_texts([text], model=model)[0]


def chat_stream(messages, model: str = None, options: dict = None):
    """
    Generateur qui streame les morceaux de texte renvoyes par /api/chat.
    `messages` = [{"role": "system"|"user"|"assistant", "content": "..."}]
    """
    model = model or CHAT_MODEL
    payload = {
        "model": model,
        "messages": messages,
        "stream": True,
    }
    if CHAT_THINK is not None:
        payload["think"] = CHAT_THINK
    if options:
        payload["options"] = options

    with _SESSION.post(
        f"{OLLAMA_HOST}/api/chat", json=payload, stream=True, timeout=600
    ) as resp:
        resp.raise_for_status()
        for line in resp.iter_lines():
            if not line:
                continue
            chunk = json.loads(line.decode("utf-8"))
            if chunk.get("done"):
                break
            content = chunk.get("message", {}).get("content", "")
            if content:
                yield content


def chat_once(messages, model: str = None, options: dict = None) -> str:
    """
    Version NON streamee de chat_stream : renvoie la reponse complete d'un coup
    (au lieu d'un generateur de morceaux). Utile pour des appels courts et
    rapides ou on n'a pas besoin d'afficher le texte au fur et a mesure,
    typiquement la classification "cette question est-elle dans le perimetre ?".
    """
    model = model or CHAT_MODEL
    payload = {"model": model, "messages": messages, "stream": False}
    if CHAT_THINK is not None:
        payload["think"] = CHAT_THINK
    if options:
        payload["options"] = options

    resp = _SESSION.post(f"{OLLAMA_HOST}/api/chat", json=payload, timeout=60)
    resp.raise_for_status()
    return resp.json().get("message", {}).get("content", "")


def check_ollama():
    """Verifie que le serveur Ollama repond et liste les modeles disponibles."""
    try:
        r = _SESSION.get(f"{OLLAMA_HOST}/api/tags", timeout=5)
        r.raise_for_status()
        names = [m["name"] for m in r.json().get("models", [])]
        return True, names
    except Exception as e:
        return False, str(e)
