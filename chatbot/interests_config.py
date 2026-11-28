"""
Configuration des centres d'interet pour la personnalisation Mo3allimAI.
 
Chaque categorie est definie par :
  - un id stable (utilise cote front/back, ne JAMAIS renommer une fois en prod)
  - un label affichable (FR)
  - un emoji (pour la selection visuelle cote front)
  - une liste de mots-cles (FR + AR) utilises pour taguer automatiquement
    les chunks de cours qui en parlent.
 
Le tagging est volontairement simple (recherche de sous-chaine, insensible
a la casse pour le FR). C'est suffisant pour une V1 : pas besoin de NLP
complexe pour detecter "ce chunk parle de cuisine".
"""
 
INTERESTS = [
    {
        "id": "sport",
        "label": "Sport",
        "emoji": "⚽",
        "keywords": [
            "football", "match", "equipe", "joueur", "ballon", "sport", "champion",
            "كرة القدم", "رياضة", "مباراة", "لاعب", "فريق",
        ],
    },
    {
        "id": "cuisine",
        "label": "Cuisine",
        "emoji": "🍲",
        "keywords": [
            "cuisine", "recette", "plat", "manger", "nourriture", "the", "tajine",
            "couscous", "cuisiner",
            "طبخ", "أكل", "طعام", "وصفة", "طبق", "الشاي", "طاجين", "كسكس",
        ],
    },
    {
        "id": "voyage",
        "label": "Voyage & Tourisme",
        "emoji": "✈️",
        "keywords": [
            "voyage", "voyager", "tourisme", "hotel", "aeroport", "billet", "visite",
            "vacances",
            "سفر", "سياحة", "فندق", "مطار", "تذكرة", "زيارة", "عطلة",
        ],
    },
    {
        "id": "culture_religion",
        "label": "Culture & Religion",
        "emoji": "🕌",
        "keywords": [
            "religion", "culture", "tradition", "fete", "ramadan", "mosquee",
            "coran", "priere", "patrimoine", "histoire",
            "دين", "ثقافة", "تقليد", "عيد", "رمضان", "مسجد", "قرآن", "صلاة", "تراث", "تاريخ",
        ],
    },
    {
        "id": "business",
        "label": "Travail & Business",
        "emoji": "💼",
        "keywords": [
            "travail", "entreprise", "business", "argent", "salaire", "reunion",
            "collegue", "marche", "commerce",
            "عمل", "شركة", "مال", "راتب", "اجتماع", "زميل", "سوق", "تجارة",
        ],
    },
    {
        "id": "tech",
        "label": "Technologie",
        "emoji": "💻",
        "keywords": [
            "technologie", "ordinateur", "internet", "telephone", "application",
            "reseaux sociaux", "numerique",
            "تكنولوجيا", "حاسوب", "إنترنت", "هاتف", "تطبيق", "رقمي",
        ],
    },
    {
        "id": "famille",
        "label": "Famille & Vie quotidienne",
        "emoji": "👨‍👩‍👧",
        "keywords": [
            "famille", "maison", "enfant", "parent", "mariage", "quotidien",
            "maison",
            "عائلة", "بيت", "طفل", "والد", "زواج", "يومي",
        ],
    },
    {
        "id": "actualite",
        "label": "Actualités",
        "emoji": "📰",
        "keywords": [
            "actualite", "nouvelles", "journal", "information", "politique",
            "اخبار", "أخبار", "جريدة", "معلومات", "سياسة",
        ],
    },
]
 
# Acces rapide id -> config
INTERESTS_BY_ID = {i["id"]: i for i in INTERESTS}
 
 
def detect_topics(text: str) -> list[str]:
    """Retourne la liste des ids de categories dont au moins un mot-cle
    apparait dans `text` (recherche simple, pas de stemming)."""
    text_lower = text.lower()
    found = []
    for interest in INTERESTS:
        for kw in interest["keywords"]:
            # les mots arabes sont deja "insensibles a la casse"
            if kw.lower() in text_lower or kw in text:
                found.append(interest["id"])
                break
    return found
 