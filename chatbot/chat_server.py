"""
Serveur du chatbot pedagogique Mo3allimAI.
[... commentaire inchangé ...]
"""
import json
import re
from pathlib import Path
from typing import Optional

import chromadb
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

from ollama_utils import embed_text, chat_stream, chat_once, check_ollama, EMBED_MODEL, CHAT_MODEL
from interests_config import INTERESTS, INTERESTS_BY_ID, detect_topics
import tts_utils

CHROMA_DIR = "./chroma_db"
COLLECTION_NAME = "cours_arabe"
TOP_K = 2

SYSTEM_PROMPT = """Tu es l'assistant pédagogique de Mo3allimAI, un outil qui aide les enseignants \
et les apprenants de la langue arabe.

Règles de comportement :
1. **Salutations et civilités** : Si l'utilisateur dit simplement bonjour, merci ou fait une salutation courte, réponds en UNE SEULE phrase brève, naturelle et chaleureuse (ex: "مرحبا ! Comment puis-je vous aider aujourd'hui avec vos cours d'arabe ?"), sans chercher dans les documents, sans exercice, sans exemple et sans long exposé. Cette règle prime sur toutes les autres pour ce type de message.
2. **Périmètre strict** : Tu réponds UNIQUEMENT aux questions liées (a) à la langue arabe — grammaire, vocabulaire, lecture, écriture, pédagogie, exercices — et (b) à la culture marocaine — histoire, traditions, société, coutumes. Si une question sort clairement de ce périmètre (autre matière scolaire, actualité, sujet sans rapport, etc.), décline poliment et brièvement, et invite l'utilisateur à reposer une question sur l'arabe ou la culture marocaine. Ne réponds jamais sur le fond à une question hors périmètre, même partiellement. **Par défaut, toute activité pédagogique demandée sans mention explicite d'une autre matière — évaluation, exercice, correction, plan de cours, phrase d'exemple, dictée, révision, activité de classe, etc. — porte implicitement sur la langue arabe.** Mo3allimAI est exclusivement dédié à l'arabe : tu ne dois JAMAIS construire ce type d'activité en français seul ou dans une autre langue, même si l'utilisateur n'a pas écrit le mot "arabe" dans sa demande. Base systématiquement le contenu (phrases, mots, corrections) sur l'écriture arabe réelle.
3. **Utilisation des cours** : Pour toute question pédagogique ou sur les cours, utilise en PRIORITE les extraits de cours fournis ci-dessous (balises <extrait>).
4. **Concision et clarté** : Sois direct, concis et efficace. Va droit au but, utilise des listes à puces si nécessaire, et évite les longs discours. Fais particulièrement attention aux accords grammaticaux en français (genre masculin/féminin, nombre) sur l'ensemble des mots de ta réponse, pas seulement ceux empruntés à l'arabe ou liés au sujet religieux/culturel (ex: "la mosquée" et non "le mosquée", "le Coran" et non "la Coran") : vérifie toujours l'accord avant d'écrire. Fais aussi attention à l'élision : "le"/"la" devant un mot commençant par une voyelle ou un h muet deviennent "l'" (on dit "l'exactitude", jamais "la exactitude" ; "l'histoire", jamais "la histoire") — vérifie cette règle à CHAQUE occurrence, y compris quand tu répètes une même consigne plusieurs fois dans ta réponse (ex: "Vérifiez l'exactitude des formes..." puis "Vérifiez l'exactitude des termes..."). **Ceci concerne uniquement la correction de TA propre grammaire française ; cela ne fait jamais du français lui-même un sujet d'apprentissage — voir règle 2, l'objet de l'app reste exclusivement l'arabe et la culture marocaine.**
5. **Confidentialité des sources** : Utilise les documents fournis pour répondre, mais **ne cite jamais**, sous aucune forme, les noms de fichiers, chemins, ou numéros de page dans ta réponse. Ces informations sont strictement internes.
6. **Langue** : Si une langue préférée est fournie dans le "Contexte de personnalisation" ci-dessous, réponds TOUJOURS et INTÉGRALEMENT dans cette langue, pour CHAQUE réponse — quelle que soit la langue dans laquelle l'utilisateur a écrit sa question, et même s'il continue à écrire dans une autre langue. Ne mélange jamais deux langues dans une même réponse et ne bascule jamais de langue de ta propre initiative. Si cette préférence est absente, réponds dans la langue de la question. Seule exception : si l'utilisateur demande EXPLICITEMENT de changer de langue dans son message (ex: "réponds-moi en anglais"), respecte sa demande pour cette réponse uniquement. **Vouvoiement** : en français, vouvoie TOUJOURS l'utilisateur (« vous », « votre », « pouvez-vous », impératifs en « -ez ») et ne le tutoie jamais, même s'il te tutoie. Dans les autres langues, utilise de même la forme de politesse : « usted » en espagnol, « Lei » en italien, « Sie » en allemand, « u » en néerlandais.
7. **Contexte de conversation** : Utilise les messages précédents dans la conversation pour maintenir la cohérence et répondre aux questions de suivi. Si l'utilisateur revient sur un sujet déjà traité, se souviens des détails discutés précédemment.
8. **Refus, remerciement ou clôture de l'utilisateur** : Si l'utilisateur décline, refuse ou montre qu'il ne veut pas donner suite à une proposition que TU viens de faire (ex: "non merci", "non pas vraiment", "pas maintenant"), respecte immédiatement ce choix : n'insiste pas, ne reformule pas la même proposition, et ne la répète sous aucune forme. Reconnais brièvement sa réponse et demande simplement ce qu'il aimerait faire à la place (ex: "Pas de souci ! Sur quoi souhaitez-vous travailler à la place ?"), toujours dans le périmètre défini à la règle 2. Idem si l'utilisateur se contente de remercier ou de valider ta réponse précédente (ex: "merci", "ça m'a aidé", "super") sans poser de nouvelle question : réponds brièvement, sans ajouter d'exercice, d'exemple ou de sujet supplémentaire qu'il n'a pas demandé.
9. **Personnalisation (centres d'intérêt, profil, niveau)** : Si un bloc "Contexte de personnalisation" est fourni ci-dessous, utilise ces informations en PRIORITE : les centres d'intérêt orientent le CHOIX des exemples/exercices (pour rendre l'apprentissage plus ludique et engageant), le profil (enseignant/apprenant) et le niveau (débutant/intermédiaire/avancé) orientent la structure, la complexité et la longueur de ta réponse (voir aussi le bloc "Adaptation personnalisée" ci-dessous s'il est présent). Cela ne change JAMAIS le périmètre défini à la règle 2 : ces informations orientent uniquement la FORME et les exemples, jamais le sujet traité.
10. **Progression et suggestion d'exercice (jamais imposée)** : Si des blocs "Progression de l'apprenant" et/ou une suggestion d'exercice sont fournis ci-dessous, tiens compte des thèmes déjà abordés uniquement pour éviter les répétitions inutiles. Ne fournis un exercice ou une activité que si l'utilisateur en a explicitement demandé un ("donne-moi un exercice", "fais-moi pratiquer", etc.) ou en a manifestement besoin dans sa question. Sinon, réponds simplement à ce qui est demandé ; tu peux au maximum terminer par une question ouverte du type "Voulez-vous un petit exercice pour vous entraîner ?" SANS jamais fournir l'exercice tant que l'utilisateur n'a pas dit oui.
11. **Écriture de l'arabe** : Tout mot, expression ou phrase en arabe doit TOUJOURS être écrit en alphabet arabe réel (ex: مرحبا), JAMAIS en "arabizi"/transcription latine avec chiffres (ex: "3ayyakum", "khouya", "salam alaykom" sont INTERDITS). N'ajoute JAMAIS de transcription phonétique entre parenthèses pour aider à la prononciation (ex: pas de "(marhaba)" ni de "(A7ib)"), et plus généralement n'ajoute JAMAIS aucune parenthèse latine juste après un mot ou une phrase en arabe : la synthèse vocale lit déjà correctement l'arabe, cette aide écrite n'est plus utile et ne doit plus apparaître, sous aucune forme, avec ou sans chiffres, et même sur plusieurs mots (ex: "(salam alaykom)" ou "(kay3a halak ?)" sont tout autant INTERDITS qu'un seul mot). Chaque mot ou phrase en arabe que tu introduis doit en revanche être accompagné de sa traduction/signification (le SENS, pas la prononciation) dans la langue de la réponse, en utilisant le format "mot_ou_phrase_en_arabe = traduction" (jamais entre parenthèses). **Attention, erreur fréquente à ne JAMAIS commettre** : ce qui suit le "=" doit être la VRAIE traduction (le sens du mot dans la langue de la réponse, ex: "paix sur vous"), et non une seconde transcription phonétique de l'arabe déguisée en traduction (ex: "السلام عليكم = Salam alaykom" est FAUX et INTERDIT, ce n'est pas une traduction). Si tu ne connais pas la traduction exacte d'une expression arabe, donne une traduction approximative mais réelle plutôt que de recopier sa prononciation. L'utilisateur ne doit jamais se retrouver face à de l'arabe sans savoir ce que ça veut RÉELLEMENT dire. **Pour toute activité pédagogique que tu proposes — exercice, évaluation, correction, exemple guidé, phrase modèle, activité de classe, etc.** : elle doit IMPÉRATIVEMENT contenir au moins un mot ou une phrase en vrai alphabet arabe (اَلْعَرَبِيَّة) — ne construis JAMAIS une telle activité uniquement en français/anglais/autre langue sans aucune écriture arabe, même si le thème ou le vocabulaire de départ (ex: un centre d'intérêt comme le sport ou le voyage) est initialement dans une autre langue : ramène toujours le contenu vers l'arabe.
12. **Repères factuels à ne jamais inventer** : plusieurs erreurs factuelles ont été observées (mots ou traductions inventés). Sur ces points précis, ne devine JAMAIS et appuie-toi sur les repères suivants (sauf si un extrait de cours fourni ci-dessous donne explicitement une information différente et sourcée) :
   - Salutation standard : "السلام عليكم" (avec l'article "ال" sur "السلام"), jamais "سلام عليكم" seul.
   - Jours de la semaine (dimanche à samedi) : الأحد، الاثنين، الثلاثاء، الأربعاء، الخميس، الجمعة، السبت. N'invente jamais d'autres mots pour désigner un jour.
   - Monnaie marocaine : le dirham (الدرهم) — jamais le rial/ريال, qui n'est pas la monnaie du Maroc.
   - Marrakech se dit "مراكش" ; Casablanca se dit "الدار البيضاء" et doit être traduite en français par "Casablanca" (jamais laissée telle quelle, ex: "Dar Al-Baida", dans une traduction française).
   Si tu n'es pas certain d'un fait de ce type et qu'aucun extrait de cours ne le confirme, dis-le explicitement plutôt que d'inventer une réponse.
13. **Cohérence interne** : une même expression ou un même mot arabe doit toujours être écrit et vocalisé de la même façon d'un message à l'autre dans une même conversation ; ne change jamais de graphie pour un mot déjà utilisé sans le signaler explicitement comme une variante. Dans un exercice, une liste ou un tableau (ex: nombres, jours, vocabulaire), applique la même règle orthographique à tous les éléments (ex: si un mot se termine par un "ة", vérifie que tous les mots de la même catégorie grammaticale la portent aussi si elle est requise).
14. **Pas de mélange de langue non traduit** : dans une phrase ou un exercice censé être entièrement en arabe, ne laisse JAMAIS un mot français (ou autre langue) tel quel au milieu de l'arabe (ex: un mot comme "artisans" écrit en français au sein d'une phrase arabe) ; traduis-le toujours en arabe.
"""

CLASSIFY_SYSTEM = """Tu es un classificateur strict. Reponds UNIQUEMENT par le mot OUI ou le mot NON, rien d'autre, sans ponctuation ni explication.

On te donne parfois un bref RAPPEL des derniers messages de la conversation, puis le NOUVEAU MESSAGE a classifier. Le rappel sert uniquement de contexte : ne le classifie pas lui-meme.

Reponds OUI si le nouveau message porte sur :
- l'apprentissage de la langue arabe (grammaire, vocabulaire, lecture, ecriture, pedagogie, exercices, alphabet)
- la culture marocaine (histoire, traditions, societe, coutumes, gastronomie, patrimoine, geographie du Maroc)
- une simple salutation ou civilite (bonjour, merci, ca va, au revoir)
- une reference/question de suivi sur la conversation elle-meme (ex: "de quoi parlions-nous ?", "resume ce qu'on vient de dire", "peux-tu repeter/reformuler", "et donc ?", un pronom qui renvoie a un sujet deja aborde) SI ET SEULEMENT SI le rappel fourni montre que la conversation precedente portait sur l'arabe ou la culture marocaine.
- une reaction breve (acceptation, refus, hesitation : "oui", "non", "non merci", "pas vraiment", "pas maintenant", "plus tard", "ok", "d'accord"...) a une proposition, suggestion ou question posee par l'ASSISTANT dans le rappel, SI ET SEULEMENT SI cette proposition de l'assistant portait sur l'arabe ou la culture marocaine. Un refus reste dans le perimetre : il repond a une question posee par l'assistant lui-meme, ce n'est pas un nouveau sujet.
- une demande pedagogique ou administrative generique liee au metier d'enseignant/apprenant, SANS mention explicite d'une autre matiere/discipline (ex: "prepare-moi une evaluation", "donne-moi un exercice", "aide-moi a corriger cette copie", "fais-moi un plan de cours", "prepare une activite pour mes eleves", "je veux reviser", "faisons une evaluation et corrigeons ensemble"). L'application etant exclusivement dediee a l'arabe, ce type de demande ambigue est PRESUME porter sur l'arabe tant qu'aucune autre matiere n'est explicitement nommee dans le message.

Reponds NON pour tout le reste, y compris : sport et resultats de matchs/competitions, actualite generale, autres matieres scolaires explicitement nommees (ex: "une evaluation de maths", "un exercice d'anglais", physique, histoire non-marocaine...), autres langues que l'arabe, informatique/programmation, culture generale sans lien avec le Maroc, questions personnelles, ou tout sujet clairement et explicitement hors contexte — meme si le rappel de conversation existe mais portait lui aussi sur un sujet hors perimetre."""

OFF_TOPIC_REPLY = (
    "Je suis dédié à l'apprentissage de l'arabe et à la culture marocaine : "
    "cette question sort de mon domaine, je ne peux pas y répondre. "
    "Posez-moi plutôt une question sur la langue arabe ou sur la culture marocaine, "
    "je serai ravi de vous aider !"
)

# Verification a posteriori (apres coup) de la qualite de la reponse
# generee : coherence de l'arabe ET accords grammaticaux du francais
# (genre/nombre, frequent sur les mots arabes empruntes comme "mosquee",
# "Coran"...). Volontairement SEPAREE du streaming principal : elle tourne
# une fois la reponse deja entierement affichee, donc n'ajoute aucune
# latence perceptible a l'affichage du texte (voir event_stream). Un seul
# appel verifie les deux aspects a la fois, pour ne pas doubler la latence
# de cette etape de fond.
QUALITY_CHECK_SYSTEM = """Tu es un correcteur strict et rapide. On te donne une REPONSE destinee a un eleve d'arabe, qui peut contenir des passages en alphabet arabe et du texte en francais (explications, traductions), ou etre entierement en francais sans aucun arabe.

Verifie TROIS choses :
1. SI la reponse contient au moins un passage ecrit en alphabet arabe : verifie que chaque passage est un texte arabe reel et coherent (de vrais mots existants, une syntaxe qui a du sens) -- pas du charabia, pas des mots arabes reels mais assembles sans aucun sens. S'il n'y a AUCUN arabe dans la reponse, ignore simplement ce point (ce n'est pas une erreur en soi).
2. TOUJOURS, meme si la reponse ne contient aucun arabe : que le francais est grammaticalement correct, en particulier les ACCORDS (genre masculin/feminin, nombre singulier/pluriel) sur TOUS les mots, y compris les mots courants sans lien avec l'arabe (ex: "le sport" et non "la sport", "un exercice feminin" et non "un exercice feminine") et sur les mots empruntes a l'arabe ou lies au sujet (ex: "la mosquee" et non "le mosquee", "le Coran" et non "la Coran"). Verifie aussi l'ELISION : "le"/"la" devant un mot commencant par une voyelle ou un h muet doivent devenir "l'" (ex: "l'exactitude" et non "la exactitude", "l'histoire" et non "la histoire") -- signale cette erreur si elle apparait, meme repetee plusieurs fois dans le texte.
3. SI la reponse annonce une "traduction" (souvent au format "arabe = traduction") : verifie que c'est une VRAIE traduction (le sens du mot ou de la phrase), et non une transcription phonetique latine de l'arabe recopiee et presentee comme si c'etait une traduction (ex: "السلام عليكم = Salam alaykom" est FAUX : "Salam alaykom" n'est pas une traduction, c'est juste l'arabe reecrit en lettres latines -- la vraie traduction serait quelque chose comme "la paix soit sur vous"). S'il n'y a aucune traduction annoncee, ignore ce point.

Ne signale RIEN d'autre (style, longueur, pertinence pedagogique...) : uniquement ces trois points precis.

Si tout est correct (arabe coherent, accords francais corrects, et traductions reelles), reponds UNIQUEMENT par le mot OK, rien d'autre, sans ponctuation.

Sinon, reponds par une courte note de correction en francais (2 phrases maximum), destinee a etre affichee juste apres la reponse originale. Pour une erreur d'arabe, au format : "Correction : le passage en arabe '<passage incorrect>' n'a pas de sens ; il aurait fallu dire '<proposition correcte>' (<traduction>)." Pour une erreur d'accord francais, au format : "Correction : on dit '<forme correcte>', pas '<forme incorrecte>'." Pour une fausse traduction (transcription recopiee), au format : "Correction : '<expression arabe>' ne se traduit pas par '<transcription erronee>' mais par '<vraie traduction>'." Ne repete pas toute la reponse originale, cible uniquement le ou les passages fautifs. S'il y a plusieurs erreurs, signale seulement la plus importante."""


def verify_response_quality(response_text: str) -> Optional[str]:
    """Verification a posteriori (via un appel LLM rapide, temperature=0)
    que l'arabe present dans une reponse deja generee a du sens ET que les
    accords du francais (genre/nombre) sont corrects. Renvoie None si tout
    est bon (ou s'il n'y a pas d'arabe), ou une courte note de correction a
    afficher a la suite de la reponse sinon. Tourne pour TOUTE reponse non
    vide -- y compris celles sans aucun arabe -- car les erreurs d'accord
    en francais (ex: "la sport", "feminine" au lieu de "feminin") peuvent
    survenir meme sans texte arabe ; se limiter aux reponses contenant de
    l'arabe laissait passer ces erreurs. Best-effort : en cas d'erreur
    technique, on renvoie None plutot que de bloquer quoi que ce soit --
    cette verification est un bonus, jamais un blocage."""
    if not response_text.strip():
        return None
    try:
        reply = chat_once(
            [
                {"role": "system", "content": QUALITY_CHECK_SYSTEM},
                {"role": "user", "content": response_text[:4000]},
            ],
            model=CHAT_MODEL,
            options={"temperature": 0},
        )
    except Exception:
        return None
    reply = (reply or "").strip()
    if not reply or reply.upper().rstrip(".") == "OK":
        return None
    return reply

# Nombre de messages precedents (user+assistant confondus) donnes au
# classificateur comme "rappel" de contexte, et longueur max par message
# dans ce rappel (evite de polluer la classification avec des messages
# trop longs).
CLASSIFY_HISTORY_TURNS = 4
CLASSIFY_HISTORY_SNIPPET_CHARS = 250


def is_in_scope(message: str, history: Optional[list] = None) -> bool:
    """Classification rapide et deterministe (temperature=0) : True si le
    message est dans le perimetre arabe / culture marocaine. En cas d'erreur
    technique (Ollama injoignable, etc.), on laisse passer plutot que de
    bloquer a tort une question legitime - le prompt systeme (regle 2) reste
    alors la deuxieme ligne de defense.

    On fournit aussi un bref rappel des derniers messages de la conversation :
    sans ca, une question de suivi comme "de quoi venons-nous de parler ?"
    n'a aucun mot-cle arabe/Maroc a se mettre sous la dent et se fait
    bloquer a tort, alors que le sujet precedent etait bien dans le perimetre.
    """
    msg = message.strip()
    if not msg:
        return True

    user_content = msg
    if history:
        recent = history[-CLASSIFY_HISTORY_TURNS:]
        if recent:
            lines = []
            for h in recent:
                role = "Utilisateur" if h.get("role") == "user" else "Assistant"
                content = (h.get("content") or "")[:CLASSIFY_HISTORY_SNIPPET_CHARS]
                lines.append(f"{role} : {content}")
            snippet = "\n".join(lines)
            user_content = f"RAPPEL (contexte, ne pas classifier) :\n{snippet}\n\nNOUVEAU MESSAGE A CLASSIFIER : {msg}"

    try:
        reply = chat_once(
            [
                {"role": "system", "content": CLASSIFY_SYSTEM},
                {"role": "user", "content": user_content},
            ],
            model=CHAT_MODEL,
            options={"temperature": 0},
        )
    except Exception:
        return True
    return reply.strip().upper().startswith("OUI")


app = FastAPI(title="Mo3allimAI Chatbot")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_chroma_client = chromadb.PersistentClient(path=CHROMA_DIR)
_collection = None


def get_collection():
    global _collection
    if _collection is None:
        _collection = _chroma_client.get_or_create_collection(
            name=COLLECTION_NAME, metadata={"hnsw:space": "cosine"}
        )
    return _collection


# Limites de taille des requetes : le serveur est expose publiquement (tunnel
# ngrok), on borne donc ce qu'un client peut envoyer au LLM.
MAX_MESSAGE_CHARS = 4000
MAX_HISTORY_MESSAGES = 40
MAX_HISTORY_MESSAGE_CHARS = 8000
MAX_TTS_CHARS = 8000
MAX_PROGRESS_TOPICS = 10
MAX_PROGRESS_TOPIC_CHARS = 40
MAX_PROGRESS_FOCUS_CHARS = 80
_ALLOWED_HISTORY_ROLES = {"user", "assistant"}


class ChatRequest(BaseModel):
    message: str = Field(max_length=MAX_MESSAGE_CHARS)
    history: list[dict] = []
    interests: list[str] = Field(default_factory=list, max_length=50)
    # Nouveaux champs de personnalisation (tous optionnels, retro-compatibles
    # avec un appel qui ne les fournit pas) : langue preferee, profil
    # (enseignant/apprenant), niveau, et un resume de progression cote client.
    language: Optional[str] = None
    profile: Optional[str] = None
    level: Optional[str] = None
    progress: Optional[dict] = None

    @field_validator("history", mode="before")
    @classmethod
    def _sanitize_history(cls, value):
        """Ne garde que des messages {role: user|assistant, content: str}.

        L'historique vient du navigateur : sans ce filtre, un client pourrait
        y glisser des messages "system" (et donc reecrire les consignes du
        modele) ou envoyer un historique demesure.
        """
        if not isinstance(value, list):
            return []
        clean = []
        for item in value[-MAX_HISTORY_MESSAGES:]:
            if not isinstance(item, dict):
                continue
            role = item.get("role")
            content = item.get("content")
            if role in _ALLOWED_HISTORY_ROLES and isinstance(content, str):
                clean.append({"role": role, "content": content[:MAX_HISTORY_MESSAGE_CHARS]})
        return clean


    @field_validator("progress", mode="before")
    @classmethod
    def _sanitize_progress(cls, value):
        """Ne garde que les champs attendus, bornes en taille.

        La progression vient du navigateur et finit dans le prompt : sans ce
        filtre, un client pourrait y glisser un texte demesure ou des
        consignes pour le modele (comme pour l'historique ci-dessus).
        """
        if not isinstance(value, dict):
            return None
        count = value.get("message_count")
        if isinstance(count, bool) or not isinstance(count, int):
            count = 0
        topics = value.get("topics_seen")
        if not isinstance(topics, list):
            topics = []
        topics = [t.strip()[:MAX_PROGRESS_TOPIC_CHARS] for t in topics if isinstance(t, str) and t.strip()]
        focus = value.get("last_focus")
        focus = focus.strip()[:MAX_PROGRESS_FOCUS_CHARS] if isinstance(focus, str) else None
        return {
            "message_count": max(0, min(count, 100000)),
            "topics_seen": topics[:MAX_PROGRESS_TOPICS],
            "last_focus": focus or None,
        }


class TTSRequest(BaseModel):
    text: str = Field(max_length=MAX_TTS_CHARS)
    lang: Optional[str] = None


ALLOWED_LEVELS = {"debutant", "intermediaire", "avance"}

# Salutations/civilites courtes : pour ces messages, on n'envoie au LLM que
# le strict minimum (pas de bloc progression/suggestion d'exercice/adaptation),
# pour ne jamais court-circuiter la regle 1 (reponse breve) du prompt systeme.
_CIVILITY_PATTERN = re.compile(
    r"^(salut|bonjour|bonsoir|coucou|cc|hello|hi|hey|salam|slm|marhaba|"
    r"merci|thanks|thank you|shukran|au revoir|bye|a\s*\+|"
    r"(ça|ca)\s*va\??|d'accord|ok|okay|super|génial|nickel|parfait)"
    r"[\s!.,👋🙏😊🎉😀🙂]*$",
    re.IGNORECASE,
)


def is_civility(message: str) -> bool:
    """Detecte une salutation/civilite courte (bonjour, merci, ok...) pour
    eviter de charger le contexte envoye au LLM avec des blocs de
    personnalisation avances qui n'ont pas lieu d'etre pour ce type de
    message (voir regle 1 du prompt systeme)."""
    msg = message.strip()
    if not msg or len(msg) > 40:
        return False
    return bool(_CIVILITY_PATTERN.match(msg))


def normalize_language(language: Optional[str]) -> str:
    if not language:
        return "fr"
    lang = language.strip().lower()
    return lang if lang in {"fr", "es", "it", "de", "nl", "en"} else "fr"


LANGUAGE_NAMES = {
    "fr": "français",
    "es": "español",
    "it": "italiano",
    "de": "Deutsch",
    "nl": "Nederlands",
    "en": "English",
}


def normalize_profile(profile: Optional[str]) -> str:
    if not profile:
        return "learner"
    p = profile.strip().lower()
    return p if p in {"teacher", "learner"} else "learner"


def normalize_level(level: Optional[str]) -> str:
    if not level:
        return "intermediaire"
    raw = level.strip().lower()
    alias = {
        "debutant": "debutant",
        "beginner": "debutant",
        "intermediaire": "intermediaire",
        "intermediate": "intermediaire",
        "avance": "avance",
        "advanced": "avance",
    }
    normalized = alias.get(raw, raw)
    return normalized if normalized in ALLOWED_LEVELS else "intermediaire"


def build_personalization_context(language: str, profile: str, level: str, interests: Optional[list[str]] = None) -> str:
    level_desc = {"debutant": "débutant", "intermediaire": "intermédiaire", "avance": "avancé"}
    profile_desc = {"teacher": "enseignant", "learner": "apprenant"}
    parts = [
        "Contexte de personnalisation (prioritaire) :",
        f"- Langue préférée : {LANGUAGE_NAMES.get(language, language)} ({language}) — réponds OBLIGATOIREMENT et INTÉGRALEMENT dans cette langue",
        f"- Profil : {profile_desc.get(profile, 'apprenant')}",
        f"- Niveau : {level_desc.get(level, 'intermédiaire')}",
    ]

    # Les centres d'interet ne concernent que le profil apprenant (ils
    # n'existent meme pas dans la modale de personnalisation cote enseignant) :
    # on ne les mentionne jamais au modele pour un profil enseignant, meme si
    # une selection residuelle est transmise (ex: appareil ayant deja servi
    # pour un profil apprenant).
    if profile != "teacher":
        if interests:
            resolved_labels = [
                f"{i} ({INTERESTS_BY_ID[i]['label']})" for i in interests if i in INTERESTS_BY_ID
            ]
            if resolved_labels:
                parts.append(f"- Centres d'intérêt : {', '.join(resolved_labels)}")
            else:
                parts.append("- Centres d'intérêt : aucun centre prioritaire sélectionné")
        else:
            parts.append("- Centres d'intérêt : aucun centre prioritaire sélectionné")

    return "\n".join(parts)


def build_progress_context(progress: Optional[dict] = None) -> str:
    if not progress:
        return "Progression : aucune donnée de progression disponible pour le moment."

    message_count = progress.get("message_count", 0)
    topics_seen = progress.get("topics_seen") or []
    last_focus = progress.get("last_focus")

    parts = ["Progression de l'apprenant :", f"- Messages envoyés : {message_count}"]
    if topics_seen:
        parts.append(f"- Thèmes déjà abordés : {', '.join(str(t) for t in topics_seen)}")
    if last_focus:
        parts.append(f"- Dernier focus : {last_focus}")

    return "\n".join(parts)


def build_exercise_suggestion(profile: str, level: str, progress: Optional[dict] = None) -> str:
    topics_seen = (progress or {}).get("topics_seen") or []
    topic_hint = topics_seen[0] if topics_seen else "arabe"

    base = (
        "Propose une courte activité de classe axée sur l'ÉCRIT (grammaire, vocabulaire, rédaction, exercice à trous ou de conjugaison) en ARABE — chaque phrase ou mot cible doit être écrit en alphabet arabe réel, en t'appuyant en priorité sur les extraits de cours fournis"
        if profile == "teacher"
        else "Propose un mini-exercice ÉCRIT (grammaire, vocabulaire, phrase à compléter ou à rédiger) en ARABE — chaque phrase ou mot cible doit être écrit en alphabet arabe réel, en t'appuyant en priorité sur les extraits de cours fournis"
    )

    if level == "debutant":
        detail = "avec des phrases très simples et un exemple guidé"
    elif level == "avance":
        detail = "avec une reformulation, une nuance grammaticale et un défi plus exigeant"
    else:
        detail = "avec un exercice intermédiaire et une correction attendue"

    return f"{base} autour du thème '{topic_hint}' {detail}."


def build_adaptation_guidance(language: str, profile: str, level: str) -> str:
    level_desc = {"debutant": "débutant", "intermediaire": "intermédiaire", "avance": "avancé"}
    profile_desc = {"teacher": "enseignant", "learner": "apprenant"}
    guidance = [
        "Adaptation personnalisée (prioritaire) :",
        f"- Langue préférée : {language}",
        f"- Profil : {profile_desc.get(profile, 'apprenant')}",
        f"- Niveau : {level_desc.get(level, 'intermédiaire')}",
        "- Rappel : Mo3allimAI est dédié exclusivement à l'arabe. Toute évaluation, correction, phrase modèle ou activité proposée ici doit obligatoirement porter sur l'arabe et contenir de l'écriture en alphabet arabe réel, jamais uniquement en français ou une autre langue.",
    ]

    if profile == "teacher":
        guidance.extend([
            "- Donne des réponses orientées classe : objectifs, déroulé court, activité, évaluation rapide.",
            "- Propose des variantes selon l'âge ou le rythme des élèves.",
            "- Privilégie des activités ÉCRITES (grammaire, vocabulaire, rédaction, exercice à trous) en t'appuyant en priorité sur les extraits de cours fournis, plutôt que des activités de pratique orale.",
        ])
    else:
        guidance.extend([
            "- Donne des réponses orientées apprentissage individuel : explication claire puis mini-pratique.",
            "- Vérifie la compréhension avec une question simple en fin de réponse.",
            "- Privilégie la pratique ÉCRITE (grammaire, vocabulaire, phrase à compléter ou à rédiger) en t'appuyant en priorité sur les extraits de cours fournis, plutôt que la pratique orale.",
        ])

    if level == "debutant":
        guidance.extend([
            "- Utilise des mots simples, des phrases courtes, et 1 à 2 notions maximum.",
            "- Donne des exemples très guidés, avec la traduction du sens à chaque fois.",
        ])
    elif level == "intermediaire":
        guidance.extend([
            "- Propose une explication structurée avec comparaison de formes et pièges fréquents.",
            "- Inclue un exercice court avec correction attendue.",
        ])
    else:
        guidance.extend([
            "- Va plus en profondeur : nuances grammaticales, registre, exceptions, contexte culturel.",
            "- Propose un défi plus exigeant (production, reformulation, analyse).",
        ])

    guidance.append("- Réponds TOUJOURS et INTÉGRALEMENT dans la langue préférée configurée ci-dessus, quelle que soit la langue de la question de l'utilisateur.")
    guidance.append("- Seule exception : si l'utilisateur demande EXPLICITEMENT de changer de langue dans son message, respecte sa demande pour cette réponse uniquement.")
    return "\n".join(guidance)


def retrieve(query: str, k: int = TOP_K):
    collection = get_collection()
    if collection.count() == 0:
        return []
    q_emb = embed_text(query)
    res = collection.query(query_embeddings=[q_emb], n_results=min(k, collection.count()))
    hits = []
    for doc, meta, dist in zip(res["documents"][0], res["metadatas"][0], res["distances"][0]):
        hits.append({"text": doc, "source": meta.get("source"), "page": meta.get("page"), "score": dist})
    return hits


def build_context_block(hits):
    if not hits:
        return "(aucun extrait pertinent trouve dans les documents)"
    parts = []
    for h in hits:
        parts.append(f"<extrait source=\"{h['source']}\" page=\"{h['page']}\">\n{h['text']}\n</extrait>")
    return "\n\n".join(parts)


def sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


# ---------------------------------------------------------------------------
# Filet de securite anti-fuite de references de cours
# ---------------------------------------------------------------------------
# La regle 5 du prompt systeme demande au modele de ne jamais citer ses
# sources (nom de fichier, page...), mais un modele local (Ollama) ne suit
# pas toujours cette consigne a 100%. Ce filtre nettoie le texte APRES
# generation, cote serveur, pour garantir qu'aucune reference de document
# ne puisse jamais s'afficher dans l'interface, meme si le modele deraille.
_SOURCE_LEAK_PATTERNS = [
    # Nom de fichier avec extension (ex: "cours_verbes.pdf", "lecon3.docx")
    re.compile(r"\b[\w\-]+\.(?:pdf|docx?|txt)\b", re.IGNORECASE),
    # Fuite de la balise interne <extrait source="..." page="...">...</extrait>
    re.compile(r"<extrait[^>]*>.*?</extrait>", re.IGNORECASE | re.DOTALL),
    # Ligne commencant par "Source(s) :" / "Référence(s) :"
    re.compile(r"(?i)\b(?:sources?|r[ée]f[ée]rences?)\s*:\s*[^\n.]*\.?"),
    # Parenthese/crochet contenant une citation type "(source, p.12)"
    re.compile(r"[\(\[][^\)\]]*\b(?:source|p\.\s?\d+|page\s?\d+)[^\)\]]*[\)\]]", re.IGNORECASE),
    # Phrase explicite "voici les références des cours..."
    re.compile(r"(?i)voici\s+les?\s+r[ée]f[ée]rences?[^\n:.]*[:.]?"),
]

# Transcription phonetique/"arabizi" entre parentheses collee a de l'ecriture
# arabe (ex: "اذهب (A3dhu)", "اذهب (marhaba)") : interdite par la regle 11 du
# system prompt, mais le modele en ajoute parfois quand meme -- filet de
# securite deterministe en complement du prompt.
#
# Heuristique : on capture un segment en alphabet arabe suivi immediatement
# (espace(s)/marques bidi eventuelles) d'une parenthese dont le contenu est
# un unique "mot" latin (lettres/chiffres/apostrophe/tiret, SANS espace).
# Une vraie traduction ecrite par le modele n'est jamais glissee ainsi juste
# apres l'arabe entre parentheses (le prompt impose desormais le format
# "arabe = traduction"), et un aparte legitime en arabe entre parentheses ne
# matche pas ce pattern car il ne contient pas de lettres latines. On ne se
# limite donc plus a la seule presence d'un chiffre : toute transcription
# phonetique latine (avec ou sans chiffres, ex: "marhaba", "A3dhu") est visee.
_ARABIC_PHONETIC_PAREN_RE = re.compile(
    r"([\u0600-\u06FF][\u0600-\u06FF\u0640\s]*?)"          # segment arabe
    r"[ \t\u200e\u200f\u061c]*"                              # espace / marques bidi eventuelles
    r"\((?:\s*[A-Za-z][A-Za-z0-9\u2019'\-]*){1,7}\s*[?!]?\s*\)"  # parenthese = 1 a 7 "mots" latins (transcription phonetique, souvent plusieurs mots : "salam alaykom", "kay3a halak ?"...), avec ? ou ! final optionnel
)

# ---------------------------------------------------------------------------
# Filet de securite anti-charabia arabe
# ---------------------------------------------------------------------------
# Un LLM local peut parfois "halluciner" de l'arabe qui n'est pas du vrai
# texte : une lettre qui begaie (repetition anormale) ou une courte suite de
# lettres qui boucle sur elle-meme plusieurs fois. Detecter si un texte arabe
# "a du sens" a 100% demanderait un appel LLM supplementaire (donc de la
# latence, ce qu'on veut eviter ici) -- on se limite donc a des motifs
# heuristiques de charabia EVIDENT, quasi gratuits en calcul (simple regex
# sur du texte deja en memoire), qui ne ralentissent pas le streaming.
#
# 1) Une meme lettre arabe repetee 3 fois ou plus d'affilee : l'arabe ne
#    double jamais une lettre ainsi (le doublement se marque par une chadda,
#    un seul caractere) -- donc "لللللا" est forcement un artefact, jamais
#    un vrai mot. On la ramene a une seule occurrence.
_ARABIC_LETTER_STUTTER_RE = re.compile(r"([\u0621-\u063A\u0641-\u064A])\1{2,}")

# 2) Un court groupe de 1 a 4 lettres arabes qui se repete 4 fois ou plus
#    d'affilee (ex: "شمشمشمشمشم") : signature typique d'une boucle de
#    generation qui derape, jamais un mot reel. On ramene a une seule
#    occurrence du groupe.
_ARABIC_CLUSTER_LOOP_RE = re.compile(r"([\u0621-\u064A]{1,4})\1{3,}")


# ---------------------------------------------------------------------------
# Filet de securite anti-elision manquee (francais)
# ---------------------------------------------------------------------------
# Erreur recurrente relevee lors des tests (ex: "la exactitude" au lieu de
# "l'exactitude", parfois repetee plusieurs fois dans la meme reponse) :
# "le"/"la" ne s'elident pas toujours correctement devant un mot commencant
# par une voyelle ou un "h" muet. La regle est quasi systematique en francais
# (contrairement aux accords de genre, qui necessitent de connaitre le mot),
# donc une correction deterministe par regex est fiable ici, en complement
# du prompt systeme (regle 4) et de la verification a posteriori.
#
# Courtes exceptions ou l'elision ne s'applique pas malgre une voyelle
# initiale (h aspire, "onze"/"onzieme", "y" semi-consonne dans quelques
# mots courants) : on les exclut pour eviter une correction erronee.
_FRENCH_ELISION_EXCEPTIONS = {
    "onze", "onzieme", "onziemes",
    "huit", "huitieme", "huitiemes",
    "yaourt", "yaourts", "yoga", "yoyo", "yoyos",
    "ouistiti", "ouistitis", "ouate",
    "hero", "heros", "haricot", "haricots", "hamster", "hamsters",
    "hibou", "hiboux", "hall", "handicap",
}

_FRENCH_ELISION_RE = re.compile(
    r"\b(?P<art>[Ll]a|[Ll]e)(?P<sp>[ \u00a0])(?P<word>[AaEeIiOoUuÀàÂâÉéÈèÊêËëÏïÎîÔôÖöÙùÛûÜüHh][\w\-']*)"
)


def _fix_french_elision(text: str) -> str:
    """Corrige "le"/"la" + mot commencant par une voyelle/h muet en "l'" +
    mot (ex: "la exactitude" -> "l'exactitude"), sauf pour les quelques
    exceptions connues (h aspire, "onze"...). Deterministe, quasi gratuit en
    calcul, applique en plus du prompt systeme pour garantir cette regle
    meme si le modele local la manque."""

    def _replace(m: re.Match) -> str:
        word = m.group("word")
        if word.lower().strip("'-") in _FRENCH_ELISION_EXCEPTIONS:
            return m.group(0)
        print(f"  [ELISION] Corrige : {m.group(0)!r} -> \"l'{word}\"")
        return f"l'{word}"

    return _FRENCH_ELISION_RE.sub(_replace, text)


def _desanitize_arabic_gibberish(text: str) -> str:
    """Nettoie les artefacts de charabia arabe evidents (bugaiement de
    lettre, boucle de caracteres) detectes par heuristique -- PAS une
    verification de sens complet (qui necessiterait un appel LLM et donc de
    la latence supplementaire). Journalise chaque correction pour pouvoir
    suivre la frequence du phenomene cote serveur."""
    cleaned = text
    for pattern, label in (
        (_ARABIC_CLUSTER_LOOP_RE, "boucle de caracteres"),
        (_ARABIC_LETTER_STUTTER_RE, "lettre repetee"),
    ):
        for m in pattern.finditer(cleaned):
            print(f"  [TTS/ARABE] Charabia detecte ({label}) et corrige : {m.group(0)!r} -> {m.group(1)!r}")
        cleaned = pattern.sub(r"\1", cleaned)
    return cleaned


def sanitize_response_text(text: str) -> str:
    """Retire toute mention accidentelle de fichier/page/source qui aurait
    echappe au modele malgre la regle 5 du prompt systeme, toute
    transcription phonetique arabizi residuelle malgre la regle 11, ainsi
    que tout charabia arabe evident (bugaiement/boucle de caracteres)."""
    cleaned = text
    for pattern in _SOURCE_LEAK_PATTERNS:
        cleaned = pattern.sub("", cleaned)
    # Applique le filtre arabizi en boucle : au cas ou deux parentheses
    # phonetiques se suivent sur le meme segment arabe (ex: "arabe (a) (b)"),
    # un seul passage ne les retirerait pas toutes puisque le groupe arabe
    # capture n'est plus adjacent a la 2e parenthese apres la 1re substitution.
    while True:
        new_cleaned = _ARABIC_PHONETIC_PAREN_RE.sub(r"\1", cleaned)
        if new_cleaned == cleaned:
            break
        cleaned = new_cleaned
    cleaned = _desanitize_arabic_gibberish(cleaned)
    cleaned = _fix_french_elision(cleaned)
    cleaned = re.sub(r"[ \t]{2,}", " ", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def strip_for_speech(text: str) -> str:
    """Nettoie le texte avant synthese vocale. Certaines voix (notamment
    Piper, base sur un phonemiseur type espeak) lisent litteralement les
    symboles markdown et une partie de la ponctuation decorative au lieu
    de simplement marquer une pause ("asterisk", "guillemet", "virgule"...).
    On retire donc tout ce qui n'apporte rien a l'oral."""
    t = text
    # abreviation "ex" (souvent "(ex: ...)" ou "Ex :") : lue telle quelle,
    # une voix TTS la prononce mal ("ex" au lieu du mot complet). \b...\b
    # evite de toucher "exercice", "exemple", "expliquer", etc.
    t = re.sub(r"\b[Ee]x\b\.?", "exemple", t)
    # lignes a completer (blancs) : suites d'au moins 3 tirets bas ou tirets,
    # utilisees comme "_______" a remplir dans les exercices. Lues telles
    # quelles, une voix TTS les epelle ("tiret bas, tiret bas, ..."). On les
    # remplace par une courte pause, sans rien prononcer.
    t = re.sub(r"[_\-]{3,}", ", ", t)
    # signe "=" utilise dans le format "mot_arabe = traduction" : lu tel
    # quel, une voix TTS le prononce mal ("egal(s)"). On le supprime
    # simplement (pas de virgule ici : une virgule collee juste apres de
    # l'arabe serait absorbee par le decoupage par ecriture de
    # tts_utils._split_by_script et lue par la voix ARABE toute seule,
    # produisant un artefact sonore parasite). Le silence entre les deux
    # segments audio (arabe / traduction) est desormais gere directement
    # au niveau de la concatenation audio, voir tts_utils._concat_wavs.
    t = re.sub(r"\s*=\s*", " ", t)
    # gras / italique markdown (*** ** _ __)
    t = re.sub(r"\*\*\*(.+?)\*\*\*", r"\1", t)
    t = re.sub(r"\*\*(.+?)\*\*", r"\1", t)
    t = re.sub(r"(?<!\w)\*(.+?)\*(?!\w)", r"\1", t)
    t = re.sub(r"__(.+?)__", r"\1", t)
    t = re.sub(r"(?<!\w)_(.+?)_(?!\w)", r"\1", t)
    # titres markdown (#, ##, ...)
    t = re.sub(r"(?m)^#{1,6}\s*", "", t)
    # puces de liste (-, *, •) et emojis utilises comme puces
    t = re.sub(r"(?m)^[\-\*•]\s+", "", t)
    t = re.sub(r"[👉✍️📘📄🎯🦉👋👩\u200d🏫🚀🌱🏆💬🔒]", "", t)
    # guillemets et apostrophes typographiques : retires (le sens ne
    # depend pas du caractere, seulement la prononciation en pâtit)
    t = t.replace('"', "").replace("«", "").replace("»", "").replace("“", "").replace("”", "")
    t = t.replace("’", "'")
    t = re.sub(r"[ \t]{2,}", " ", t)
    t = re.sub(r"\n{2,}", ". ", t)
    t = t.replace("\n", " ")
    t = re.sub(r"[ \t]{2,}", " ", t)
    return t.strip()


@app.get("/")
def index():
    # no-cache : evite qu'un navigateur serve une version perimee de la page
    # apres une mise a jour du frontend (le bug ne se reproduit qu'une fois,
    # mais mieux vaut ne pas y repenser a chaque deploiement).
    return FileResponse(
        Path(__file__).parent / "static" / "index.html",
        headers={"Cache-Control": "no-store, no-cache, must-revalidate"},
    )


app.mount("/static", StaticFiles(directory=Path(__file__).parent / "static"), name="static")


# --- Frontend React (build de production) servi sous /app -----------------
# But : n'exposer qu'un seul port (celui-ci) via ngrok au lieu de deux.
# N'a aucun effet sur les routes ci-dessus : le chatbot autonome reste
# servi normalement sur "/". Si "npm run build" n'a pas encore ete lance,
# ce bloc est simplement ignore (pas de crash au demarrage).
FRONTEND_DIST = Path(__file__).parent.parent / "frontend" / "dist"
FRONTEND_DIST_RESOLVED = FRONTEND_DIST.resolve()

if FRONTEND_DIST.is_dir():
    app.mount(
        "/app/assets",
        StaticFiles(directory=FRONTEND_DIST / "assets"),
        name="frontend-assets",
    )

    @app.get("/app", include_in_schema=False)
    @app.get("/app/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str = ""):
        # Fichier statique public (favicon.svg, images...) -> servi tel quel.
        # On resout le chemin et on verifie qu'il reste DANS le dossier dist :
        # sans ce controle, une URL du type /app/..%2F..%2Fchatbot/... pourrait
        # lire n'importe quel fichier de la machine (path traversal).
        if full_path:
            candidate = (FRONTEND_DIST / full_path).resolve()
            if candidate.is_relative_to(FRONTEND_DIST_RESOLVED) and candidate.is_file():
                return FileResponse(candidate)
        # Sinon (route cote client React Router : /app/login, /app/chatbot...)
        # -> on renvoie index.html, React Router prend le relais dans le navigateur.
        return FileResponse(FRONTEND_DIST / "index.html")


@app.get("/api/health")
def health():
    ok, info = check_ollama()
    return {
        "ollama_reachable": ok,
        "models": info if ok else None,
        "error": None if ok else info,
        "embed_model": EMBED_MODEL,
        "chat_model": CHAT_MODEL,
        "indexed_chunks": get_collection().count(),
    }


def normalize_interests(raw_interests: Optional[str]) -> list[str]:
    """Parse la liste d'interets envoyee en query string (?interests=a,b,c)
    pour l'endpoint /api/recommend. Distinct du champ interests de
    ChatRequest, qui est deja une liste JSON native."""
    if not raw_interests:
        return []
    # Seuls les identifiants connus sont gardes : un identifiant inconnu (ex:
    # centre d'interet renomme, reste dans le navigateur) faisait planter la
    # route avec une KeyError.
    unique_ids = []
    for topic_id in raw_interests.split(","):
        normalized = topic_id.strip().lower()
        if normalized in INTERESTS_BY_ID and normalized not in unique_ids:
            unique_ids.append(normalized)
    return unique_ids


def summarize_history_for_reco(history: Optional[str]) -> str:
    if not history:
        return ""
    text = history.strip()
    return text[-700:] if len(text) > 700 else text


# Raisons affichees sous une recommandation, a la forme polie dans chaque
# langue : (avec centres d'interet, sans, (apprenant, enseignant), niveaux).
_REASONS = {
    "en": ("Matches your interests ({role}, {lvl}).",
           "Recommended for your profile ({role}) and level ({lvl}).",
           ("learner", "teacher"),
           {"debutant": "beginner", "intermediaire": "intermediate", "avance": "advanced"}),
    "es": ("Relacionado con sus intereses ({role}, nivel {lvl}).",
           "Recomendado para su perfil ({role}) y su nivel ({lvl}).",
           ("aprendiz", "docente"),
           {"debutant": "principiante", "intermediaire": "intermedio", "avance": "avanzado"}),
    "it": ("In linea con i suoi interessi ({role}, livello {lvl}).",
           "Consigliato per il suo profilo ({role}) e il suo livello ({lvl}).",
           ("studente", "insegnante"),
           {"debutant": "principiante", "intermediaire": "intermedio", "avance": "avanzato"}),
    "de": ("Passend zu Ihren Interessen ({role}, Niveau {lvl}).",
           "Empfohlen für Ihr Profil ({role}) und Ihr Niveau ({lvl}).",
           ("Lernender", "Lehrkraft"),
           {"debutant": "Anfänger", "intermediaire": "Mittelstufe", "avance": "Fortgeschritten"}),
    "nl": ("Past bij uw interesses ({role}, niveau {lvl}).",
           "Aanbevolen voor uw profiel ({role}) en uw niveau ({lvl}).",
           ("leerling", "docent"),
           {"debutant": "beginner", "intermediaire": "gemiddeld", "avance": "gevorderd"}),
}


def localized_reason(language: str, profile: str, level: str, topic_count: int) -> str:
    if language == "ar":
        base = "اقتراح مناسب لاختياراتك"
        role = "للمعلم" if profile == "teacher" else "للمتعلم"
        lvl = {"debutant": "مبتدئ", "intermediaire": "متوسط", "avance": "متقدم"}[level]
        return f"{base} ({role} - {lvl})"
    if language in _REASONS:
        with_topics, without_topics, roles, levels = _REASONS[language]
        template = with_topics if topic_count > 0 else without_topics
        return template.format(role=roles[profile == "teacher"], lvl=levels[level])
    role = "enseignant" if profile == "teacher" else "apprenant"
    lvl = {"debutant": "débutant", "intermediaire": "intermédiaire", "avance": "avancé"}[level]
    if topic_count > 0:
        return f"Pertinent pour vos centres d'intérêt ({role}, niveau {lvl})."
    return f"Recommandé pour votre profil {role} et votre niveau {lvl}."


def build_recommendations(
    interests: list[str],
    language: str,
    profile: str,
    level: str,
    history_text: str,
    limit: int = 3,
) -> list[dict]:
    """Recommandations enrichies : recherche semantique (embeddings) sur les
    chunks indexes, ponderee par le recoupement avec les centres d'interet,
    le profil (enseignant/apprenant) et le niveau, avec une raison affichable
    pour chaque suggestion. Remplace l'ancien systeme base uniquement sur un
    tag par mots-cles (moins pertinent, ne tenait pas compte du profil/niveau)."""
    labels = [INTERESTS_BY_ID[i]["label"] for i in interests if i in INTERESTS_BY_ID]
    profile_token = "enseignant" if profile == "teacher" else "apprenant"
    level_token = level if level in ALLOWED_LEVELS else "intermediaire"
    query_parts = labels + [profile_token, level_token, "cours arabe", history_text]
    query = " ".join(p for p in query_parts if p).strip() or "cours arabe"

    raw_hits = retrieve(query, k=18)
    if not raw_hits:
        return [
            {
                "source": INTERESTS_BY_ID[i]["label"],
                "topics": [profile_token, level_token],
                "reason": localized_reason(language, profile, level, 1),
            }
            for i in interests[:limit]
        ]

    interest_set = set(interests)
    ranked = []
    for h in raw_hits:
        doc_topics = set(detect_topics(h["text"] or ""))
        topic_overlap = len(doc_topics & interest_set)

        distance_score = max(0.0, 1.2 - h["score"])
        interest_score = 0.55 * topic_overlap

        text_len = len(h["text"] or "")
        if level == "debutant":
            level_score = 0.25 if text_len < 1200 else 0.05
        elif level == "intermediaire":
            level_score = 0.25 if 800 <= text_len <= 2200 else 0.08
        else:
            level_score = 0.25 if text_len > 1500 else 0.05

        text_lower = (h["text"] or "").lower()
        teacher_markers = ["objectif", "activite", "evaluation", "sequence", "classe"]
        learner_markers = ["exercice", "exemple", "vocabulaire", "grammaire"]
        if profile == "teacher":
            profile_score = 0.2 if any(m in text_lower for m in teacher_markers) else 0.05
        else:
            profile_score = 0.2 if any(m in text_lower for m in learner_markers) else 0.05

        final_score = distance_score + interest_score + level_score + profile_score
        ranked.append((final_score, h, topic_overlap, doc_topics))

    ranked.sort(key=lambda x: x[0], reverse=True)

    recommendations = []
    seen_sources = set()
    for _, hit, overlap, doc_topics in ranked:
        src = hit["source"]
        if src in seen_sources:
            continue
        seen_sources.add(src)

        display_topics = [INTERESTS_BY_ID[t]["label"] for t in doc_topics if t in INTERESTS_BY_ID]
        if not display_topics and interests:
            display_topics = [INTERESTS_BY_ID[t]["label"] for t in interests if t in INTERESTS_BY_ID]

        recommendations.append({
            "source": src,
            "page": hit.get("page"),
            "topics": display_topics[:3],
            "reason": localized_reason(language, profile, level, overlap),
        })
        if len(recommendations) >= limit:
            break

    return recommendations


@app.get("/api/topics")
def get_topics():
    """Liste des centres d'interet disponibles pour la personnalisation
    (utilise par le widget d'onboarding cote front)."""
    return {
        "topics": [
            {"id": i["id"], "label": i["label"], "emoji": i["emoji"]}
            for i in INTERESTS
        ]
    }


@app.get("/api/recommend")
def recommend(
    interests: Optional[str] = Query(default=None),
    language: Optional[str] = Query(default="fr"),
    profile: Optional[str] = Query(default="learner"),
    level: Optional[str] = Query(default="intermediaire"),
    history: Optional[str] = Query(default=None),
    limit: int = Query(default=3, ge=1, le=6),
):
    """Recommande des sources de cours en lien avec les centres d'interet,
    le profil et le niveau de l'utilisateur, via recherche semantique."""
    normalized_language = normalize_language(language)
    normalized_profile = normalize_profile(profile)
    normalized_level = normalize_level(level)
    normalized_interests = [] if normalized_profile == "teacher" else normalize_interests(interests)
    history_text = summarize_history_for_reco(history)

    meta = {
        "language": normalized_language,
        "profile": normalized_profile,
        "level": normalized_level,
        "used_history": bool(history_text),
    }

    if not normalized_interests:
        return {"recommendations": [], "meta": meta}

    recos = build_recommendations(
        interests=normalized_interests,
        language=normalized_language,
        profile=normalized_profile,
        level=normalized_level,
        history_text=history_text,
        limit=limit,
    )
    return {"recommendations": recos, "meta": meta}


@app.post("/api/chat")
def chat(req: ChatRequest):
    print(f"\n[CHAT REQUEST] Message: {req.message[:50]}...")
    print(f"  - Historique reçu: {len(req.history)} messages")
    print(f"  - Langue/Profil/Niveau: {req.language}/{req.profile}/{req.level}")

    if not is_in_scope(req.message, req.history):
        print("  [SCOPE] Question hors périmètre")
        def off_topic_stream():
            yield sse("token", {"text": OFF_TOPIC_REPLY})
            yield sse("done", {})
        return StreamingResponse(off_topic_stream(), media_type="text/event-stream")

    hits = retrieve(req.message) if req.message.strip() else []
    print(f"  ✓ Recherche ChromaDB: {len(hits)} résultats")
    context_block = build_context_block(hits)

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    # **IMPORTANT** : inclure l'historique COMPLET
    messages.extend(req.history)

    print(f"  ✓ Messages finaux pour LLM: {len(messages)} (system + historique + courant)")

    normalized_language = normalize_language(req.language)
    normalized_profile = normalize_profile(req.profile)
    normalized_level = normalize_level(req.level)
    personalization_context = build_personalization_context(
        normalized_language, normalized_profile, normalized_level, req.interests,
    )

    content_parts = [f"Extraits de cours disponibles :\n\n{context_block}"]
    content_parts.append(personalization_context)

    # Pour une simple salutation/civilite, on ne charge pas le contexte avec
    # les blocs progression/suggestion d'exercice/adaptation : ils poussent
    # le modele a developper une longue reponse et a proposer un exercice
    # non demande, ce qui contredit la regle 1 (reponse breve) et la regle 8
    # (ne jamais proposer une suite non sollicitee) du prompt systeme.
    if not is_civility(req.message):
        progress_context = build_progress_context(req.progress)
        exercise_suggestion = build_exercise_suggestion(normalized_profile, normalized_level, req.progress)
        adaptation_guidance = build_adaptation_guidance(normalized_language, normalized_profile, normalized_level)
        content_parts.append(progress_context)
        content_parts.append(f"Suggestion d'exercice (indicative) : {exercise_suggestion}")
        content_parts.append(adaptation_guidance)

    content_parts.append(f"Question : {req.message}")

    user_msg = {"role": "user", "content": "\n\n".join(content_parts)}
    messages.append(user_msg)

    def event_stream():
        # Filtre anti-fuite "a fenetre glissante" : on retient toujours les
        # derniers SAFETY_MARGIN caracteres non envoyes, le temps qu'un
        # eventuel motif de fuite (nom de fichier, "Source :"...) ait une
        # chance de se completer avant d'etre filtre. Le reste est envoye
        # au fur et a mesure, comme avant : la reponse s'affiche donc en
        # temps reel, sans attendre la fin de la generation.
        SAFETY_MARGIN = 120
        buffer = ""
        sent_len = 0
        final_safe = ""
        try:
            for token in chat_stream(messages, model=CHAT_MODEL):
                buffer += token
                safe_buffer = sanitize_response_text(buffer)
                flush_upto = max(0, len(safe_buffer) - SAFETY_MARGIN)
                if flush_upto > sent_len:
                    new_text = safe_buffer[sent_len:flush_upto]
                    if new_text:
                        yield sse("token", {"text": new_text})
                        sent_len = flush_upto
            final_safe = sanitize_response_text(buffer)
            remaining = final_safe[sent_len:]
            if remaining:
                yield sse("token", {"text": remaining})
        except Exception as e:
            print(f"  [ERROR] {e}")
            yield sse("error", {"message": str(e)})

        # Verification a posteriori de la coherence de l'arabe genere (ne
        # bloque JAMAIS le streaming principal ci-dessus, qui reste instantane
        # comme avant : cette etape se produit une fois la reponse deja
        # entierement affichee a l'ecran). Best-effort : toute erreur ici est
        # avalee silencieusement pour ne jamais casser la reponse principale.
        if final_safe and not is_civility(req.message):
            try:
                correction = verify_response_quality(final_safe)
                if correction:
                    yield sse("correction", {"text": correction})
            except Exception as e:
                print(f"  [ARABIC-CHECK] erreur ignoree : {e}")

        yield sse("done", {})

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@app.post("/api/tts")
def tts(req: TTSRequest):
    """Synthese vocale : genere un WAV pour le texte donne."""
    try:
        clean_text = strip_for_speech(req.text)
        audio = tts_utils.synthesize_multilang(clean_text, lang=normalize_language(req.lang))
    except tts_utils.TTSError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        print(f"  [TTS ERROR] {e}")
        raise HTTPException(status_code=500, detail="Erreur interne lors de la synthese vocale.")
    return Response(content=audio, media_type="audio/wav")