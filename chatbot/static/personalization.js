/**
 * personalization.js
 * ------------------------------------------------------------------
 * Widget de personnalisation Mo3allimAI : petite fenetre d'accueil
 * (modale) pour choisir sa langue, son profil (enseignant/apprenant),
 * son niveau et ses centres d'interet ; stockage local (pas besoin de
 * compte), et integration avec le backend (/api/topics, /api/chat,
 * /api/recommend).
 *
 * INTEGRATION DANS index.html :
 *
 *   <script src="/static/personalization.js"></script>
 *   <script>
 *     Mo3allimPersonalization.init({
 *       apiBase: "",                          // "" si meme origine, sinon "http://host:8000"
 *       recommendContainer: "#recommendations" // optionnel : div ou afficher "recommande pour toi"
 *     });
 *   </script>
 *
 * La fenetre d'accueil (modale) s'affiche automatiquement au 1er
 * lancement, par-dessus le reste de la page, sans avoir besoin d'un
 * conteneur dedie dans le HTML.
 *
 * Pour permettre a l'utilisateur de changer d'avis plus tard, on peut
 * rouvrir la modale a tout moment avec :
 *   Mo3allimPersonalization.openSettings();
 *
 * Puis, quand tu envoies une question au chatbot, ajoute les champs
 * suivants au body de ta requete /api/chat :
 *
 *   fetch(`${apiBase}/api/chat`, {
 *     method: "POST",
 *     headers: { "Content-Type": "application/json" },
 *     body: JSON.stringify({
 *       message: userMessage,
 *       history: history,
 *       interests: Mo3allimPersonalization.getInterests(),
 *       language: Mo3allimPersonalization.getLanguage(),
 *       profile: Mo3allimPersonalization.getProfile(),
 *       level: Mo3allimPersonalization.getLevel(),
 *     }),
 *   });
 * ------------------------------------------------------------------
 */
(function (global) {
  const STORAGE_KEY = "mo3allimai_interests";
  const LANGUAGE_STORAGE_KEY = "mo3allimai_language";
  const PROFILE_STORAGE_KEY = "mo3allimai_profile";
  const LEVEL_STORAGE_KEY = "mo3allimai_level";
  const NAME_STORAGE_KEY = "mo3allimai_user_name";
  const CIVILITY_STORAGE_KEY = "mo3allimai_user_civility";

  const LANGUAGE_OPTIONS = [
    { code: "fr", label: "Français", flag: "FR" },
    { code: "es", label: "Español", flag: "ES" },
    { code: "it", label: "Italiano", flag: "IT" },
    { code: "de", label: "Deutsch", flag: "DE" },
    { code: "nl", label: "Nederlands", flag: "NL" },
    { code: "en", label: "English", flag: "EN" },
  ];

  const LEVEL_OPTIONS = [
    { code: "debutant", rank: 1 },
    { code: "intermediaire", rank: 2 },
    { code: "avance", rank: 3 },
  ];

  const LEVEL_LABELS = {
    fr: { debutant: "Débutant", intermediaire: "Intermédiaire", avance: "Avancé", title: "Niveau" },
    es: { debutant: "Principiante", intermediaire: "Intermedio", avance: "Avanzado", title: "Nivel" },
    it: { debutant: "Principiante", intermediaire: "Intermedio", avance: "Avanzato", title: "Livello" },
    de: { debutant: "Anfänger", intermediaire: "Mittelstufe", avance: "Fortgeschritten", title: "Niveau" },
    nl: { debutant: "Beginner", intermediaire: "Gemiddeld", avance: "Gevorderd", title: "Niveau" },
    en: { debutant: "Beginner", intermediaire: "Intermediate", avance: "Advanced", title: "Level" },
    ar: { debutant: "مبتدئ", intermediaire: "متوسط", avance: "متقدم", title: "المستوى" },
  };

  const PROFILE_LABELS = {
    fr: { teacher: "Enseignant", learner: "Apprenant", title: "Profil" },
    es: { teacher: "Docente", learner: "Aprendiz", title: "Perfil" },
    it: { teacher: "Insegnante", learner: "Studente", title: "Profilo" },
    de: { teacher: "Lehrkraft", learner: "Lernender", title: "Profil" },
    nl: { teacher: "Docent", learner: "Leerling", title: "Profiel" },
    en: { teacher: "Teacher", learner: "Learner", title: "Profile" },
    ar: { teacher: "معلّم", learner: "متعلّم", title: "الملف الشخصي" },
  };

  const RECOMMEND_TITLES = {
    fr: "Recommandé pour vous :",
    es: "Recomendado para usted:",
    it: "Consigliato per Lei:",
    de: "Für Sie empfohlen:",
    nl: "Aanbevolen voor u:",
    en: "Recommended for you:",
    ar: "مقترح لك:",
  };

  // Utilises pour construire l'accueil personnalise "Bonjour Monsieur/
  // Madame [Nom]" (apprenant) ou "Bonjour Professeur [Nom]" (enseignant)
  // quand le nom est transmis par le site (voir readNameFromUrl).
  const GREETING_WORDS = { fr: "Bonjour", es: "Hola", it: "Salve", de: "Guten Tag", nl: "Goedendag", en: "Hello" };
  const CIVILITY_LABELS = {
    fr: { M: "Monsieur", Mme: "Madame" },
    es: { M: "Señor", Mme: "Señora" },
    it: { M: "Signor", Mme: "Signora" },
    de: { M: "Herr", Mme: "Frau" },
    nl: { M: "Meneer", Mme: "Mevrouw" },
    en: { M: "Mr.", Mme: "Mrs." },
  };
  const TEACHER_TITLE = { fr: "Professeur", es: "Profesor/a", it: "Professore/essa", de: "Professor", nl: "Professor", en: "Professor" };

  const LANGUAGE_TRANSLATIONS = {
    fr: {
      brandTagline: "Assistant des cours d'arabe",
      placeholder: "Écrivez votre question ici...",
      sendTitle: "Envoyer",
      profiles: {
        teacher: {
          welcomeTitle: "Bienvenue, enseignant",
          welcomeText: "Préparez vos cours, trouvez des idées d'activités et faites découvrir l'arabe à vos élèves avec un accompagnement plus structuré.",
          chips: ["Préparer un cours", "Proposer une activité", "Consulter un support"],
          chipQuestions: [
            "Pouvez-vous m'aider à préparer un cours d'arabe pour mes élèves ?",
            "Proposez-moi une activité simple pour apprendre les lettres arabes.",
            "Quel support pédagogique pourrais-je utiliser aujourd'hui ?",
          ],
        },
        learner: {
          welcomeTitle: "Bonjour, apprenant",
          welcomeText: "Je vous aide à apprendre l'arabe pas à pas avec des explications simples, des exemples pratiques et des activités adaptées à votre niveau.",
          chips: ["Réviser une leçon", "Faire un exercice", "Comprendre un support"],
          chipQuestions: [
            "Pouvez-vous m'expliquer cette leçon d'arabe simplement ?",
            "Faites-moi un exercice pour pratiquer l'arabe.",
            "Aidez-moi à comprendre ce support de cours.",
          ],
        },
      },
    },
    es: {
      brandTagline: "Asistente de clases de árabe",
      placeholder: "Escriba su pregunta aquí...",
      sendTitle: "Enviar",
      profiles: {
        teacher: {
          welcomeTitle: "Bienvenido, docente",
          welcomeText: "Prepare sus clases, encuentre ideas de actividades y acompañe a sus alumnos con un enfoque más estructurado.",
          chips: ["Preparar una clase", "Proponer una actividad", "Revisar un material"],
          chipQuestions: [
            "¿Puede ayudarme a preparar una clase de árabe para mis alumnos?",
            "Propóngame una actividad sencilla para aprender las letras árabes.",
            "¿Qué material pedagógico podría usar hoy?",
          ],
        },
        learner: {
          welcomeTitle: "Bienvenido, aprendiz",
          welcomeText: "Le ayudo a aprender árabe paso a paso con explicaciones sencillas, ejemplos prácticos y actividades adaptadas a su nivel.",
          chips: ["Repasar una lección", "Hacer un ejercicio", "Entender un material"],
          chipQuestions: [
            "¿Puede explicarme esta lección de árabe de forma sencilla?",
            "Propóngame un ejercicio para practicar árabe.",
            "Ayúdeme a entender este material de clase.",
          ],
        },
      },
    },
    it: {
      brandTagline: "Assistente per le lezioni di arabo",
      placeholder: "Scriva la sua domanda qui...",
      sendTitle: "Invia",
      profiles: {
        teacher: {
          welcomeTitle: "Benvenuto, insegnante",
          welcomeText: "Prepari le sue lezioni, trovi idee per le attività e accompagni i suoi studenti con un approccio più strutturato.",
          chips: ["Preparare una lezione", "Proporre un'attività", "Consultare un supporto"],
          chipQuestions: [
            "Può aiutarmi a preparare una lezione di arabo per i miei studenti?",
            "Mi proponga un'attività semplice per imparare le lettere arabe.",
            "Quale supporto pedagogico potrei usare oggi?",
          ],
        },
        learner: {
          welcomeTitle: "Benvenuto, studente",
          welcomeText: "La aiuto a imparare l'arabo passo dopo passo con spiegazioni semplici, esempi pratici e attività adatte al suo livello.",
          chips: ["Ripassare una lezione", "Fare un esercizio", "Capire un supporto"],
          chipQuestions: [
            "Può spiegarmi questa lezione di arabo in modo semplice?",
            "Mi proponga un esercizio per praticare l'arabo.",
            "Mi aiuti a capire questo supporto di lezione.",
          ],
        },
      },
    },
    de: {
      brandTagline: "Assistent für Arabischkurse",
      placeholder: "Schreiben Sie Ihre Frage hier...",
      sendTitle: "Senden",
      profiles: {
        teacher: {
          welcomeTitle: "Willkommen, Lehrkraft",
          welcomeText: "Bereiten Sie Ihre Unterrichtsstunden vor, finden Sie Ideen für Aktivitäten und begleiten Sie Ihre Schüler mit einem strukturierten Ansatz.",
          chips: ["Stunde vorbereiten", "Aktivität vorschlagen", "Material prüfen"],
          chipQuestions: [
            "Können Sie mir helfen, eine Arabischstunde für meine Schüler vorzubereiten?",
            "Schlagen Sie eine einfache Aktivität vor, um die arabischen Buchstaben zu lernen.",
            "Welches pädagogische Material könnte ich heute nutzen?",
          ],
        },
        learner: {
          welcomeTitle: "Willkommen, Lernender",
          welcomeText: "Ich helfe Ihnen, Schritt für Schritt Arabisch zu lernen, mit einfachen Erklärungen, praktischen Beispielen und passenden Übungen.",
          chips: ["Lektion wiederholen", "Übung machen", "Material verstehen"],
          chipQuestions: [
            "Können Sie mir diese Arabischlektion einfach erklären?",
            "Geben Sie mir bitte eine Übung, um Arabisch zu üben.",
            "Helfen Sie mir, dieses Unterrichtsmaterial zu verstehen.",
          ],
        },
      },
    },
    nl: {
      brandTagline: "Assistent voor Arabische lessen",
      placeholder: "Typ uw vraag hier...",
      sendTitle: "Verzenden",
      profiles: {
        teacher: {
          welcomeTitle: "Welkom, docent",
          welcomeText: "Bereid uw lessen voor, vind ideeën voor activiteiten en begeleid uw leerlingen met een meer gestructureerde aanpak.",
          chips: ["Een les voorbereiden", "Een activiteit voorstellen", "Een document bekijken"],
          chipQuestions: [
            "Kunt u mij helpen een Arabische les voor mijn leerlingen voor te bereiden?",
            "Kunt u een eenvoudige activiteit voorstellen om Arabische letters te leren?",
            "Welk pedagogisch materiaal zou ik vandaag kunnen gebruiken?",
          ],
        },
        learner: {
          welcomeTitle: "Welkom, leerling",
          welcomeText: "Ik help u stap voor stap Arabisch te leren, met eenvoudige uitleg, praktische voorbeelden en oefeningen die passen bij uw niveau.",
          chips: ["Een les herhalen", "Een oefening maken", "Een document begrijpen"],
          chipQuestions: [
            "Kunt u deze Arabische les eenvoudig uitleggen?",
            "Kunt u mij een oefening geven om Arabisch te oefenen?",
            "Kunt u mij helpen dit lesmateriaal te begrijpen?",
          ],
        },
      },
    },
    en: {
      brandTagline: "Arabic language learning assistant",
      placeholder: "Type your question here...",
      sendTitle: "Send",
      profiles: {
        teacher: {
          welcomeTitle: "Welcome, teacher",
          welcomeText: "Prepare your lessons, find activity ideas and support your students with a more structured approach.",
          chips: ["Prepare a lesson", "Suggest an activity", "Review a resource"],
          chipQuestions: [
            "Can you help me prepare an Arabic lesson for my students?",
            "Suggest a simple activity to learn Arabic letters.",
            "What teaching resource could I use today?",
          ],
        },
        learner: {
          welcomeTitle: "Hello, learner",
          welcomeText: "I help you learn Arabic step by step with simple explanations, practical examples and activities suited to your level.",
          chips: ["Review a lesson", "Do an exercise", "Understand a resource"],
          chipQuestions: [
            "Can you explain this Arabic lesson in a simple way?",
            "Give me an exercise to practice Arabic.",
            "Help me understand this lesson resource.",
          ],
        },
      },
    },
    ar: {
      brandTagline: "مساعد دروس اللغة العربية",
      placeholder: "اكتب سؤالك هنا...",
      sendTitle: "إرسال",
      profiles: {
        teacher: {
          welcomeTitle: "أهلاً بك، معلم",
          welcomeText: "جهّز دروسك، وابحث عن أفكار الأنشطة، وادعم طلابك بمنهجية أكثر تنظيمًا.",
          chips: ["جهّز درسًا", "اقترح نشاطًا", "راجع مصدرًا"],
          chipQuestions: [
            "هل تستطيع مساعدتي في إعداد درس عربي لطلابي؟",
            "اقترح نشاطًا بسيطًا لتعلم الحروف العربية.",
            "ما المصدر التعليمي الذي يمكنني استخدامه اليوم؟",
          ],
        },
        learner: {
          welcomeTitle: "أهلاً بك، متعلم",
          welcomeText: "سأساعدك على تعلم العربية خطوة بخطوة مع شروحات بسيطة وأمثلة عملية وأنشطة مناسبة لمستواك.",
          chips: ["راجع درسًا", "حل تمرينًا", "افهم مصدرًا"],
          chipQuestions: [
            "هل يمكنك شرح هذا الدرس العربي بطريقة بسيطة؟",
            "اعطني تمرينًا لممارسة العربية.",
            "ساعدني على فهم هذا المصدر الدراسي.",
          ],
        },
      },
    },
  };

  let _apiBase = "";
  let _topicsCache = null;
  let _recommendContainerSelector = null;

  // ---------- Centres d'interet ----------

  function getInterests() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function setInterests(ids) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  }

  function hasChosenInterests() {
    return localStorage.getItem(STORAGE_KEY) !== null;
  }

  async function fetchTopics() {
    if (_topicsCache) return _topicsCache;
    const res = await fetch(`${_apiBase}/api/topics`);
    const data = await res.json();
    _topicsCache = data.topics; // [{id, label, emoji}, ...]
    return _topicsCache;
  }

  // ---------- Langue / Profil / Niveau ----------

  function getLanguageOptions() {
    return LANGUAGE_OPTIONS;
  }

  function getLanguage() {
    try {
      const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      return stored && LANGUAGE_TRANSLATIONS[stored] ? stored : "fr";
    } catch (e) {
      return "fr";
    }
  }

  function setLanguage(code) {
    const normalized = LANGUAGE_OPTIONS.some((o) => o.code === code) ? code : "fr";
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch (e) {
      /* stockage indisponible : on garde la valeur en memoire seulement */
    }
    return normalized;
  }

  function getProfile() {
    try {
      const stored = localStorage.getItem(PROFILE_STORAGE_KEY);
      return stored === "teacher" || stored === "learner" ? stored : "learner";
    } catch (e) {
      return "learner";
    }
  }

  function hasChosenProfile() {
    try {
      return localStorage.getItem(PROFILE_STORAGE_KEY) !== null;
    } catch (e) {
      return false;
    }
  }

  function getUserName() {
    try {
      return localStorage.getItem(NAME_STORAGE_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function getUserCivility() {
    try {
      const stored = localStorage.getItem(CIVILITY_STORAGE_KEY);
      return stored === "Mme" ? "Mme" : "M";
    } catch (e) {
      return "M";
    }
  }

  function setUserIdentity(name, civility) {
    try {
      if (name) localStorage.setItem(NAME_STORAGE_KEY, name);
      if (civility === "Mme" || civility === "M") localStorage.setItem(CIVILITY_STORAGE_KEY, civility);
    } catch (e) {
      /* ignore */
    }
  }

  function setProfile(profile) {
    const normalized = profile === "teacher" ? "teacher" : "learner";
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, normalized);
    } catch (e) {
      /* stockage indisponible */
    }
    return normalized;
  }

  function getLevel() {
    try {
      const stored = localStorage.getItem(LEVEL_STORAGE_KEY);
      return LEVEL_OPTIONS.some((o) => o.code === stored) ? stored : "intermediaire";
    } catch (e) {
      return "intermediaire";
    }
  }

  function setLevel(level) {
    const normalized = LEVEL_OPTIONS.some((o) => o.code === level) ? level : "intermediaire";
    try {
      localStorage.setItem(LEVEL_STORAGE_KEY, normalized);
    } catch (e) {
      /* stockage indisponible */
    }
    return normalized;
  }

  // Applique la langue/le profil/le niveau courants aux elements de la page
  // qui existent deja dans index.html (tagline, placeholder, bouton envoyer,
  // titre + texte de bienvenue, chips de suggestion).
  function applyLanguageToPage(code) {
    const normalized = setLanguage(code || getLanguage());
    const translation = LANGUAGE_TRANSLATIONS[normalized] || LANGUAGE_TRANSLATIONS.fr;

    if (typeof document !== "undefined") {
      document.documentElement.lang = normalized;

      const tagline = document.querySelector(".brand-text .tagline");
      if (tagline) tagline.textContent = translation.brandTagline;

      const input = document.getElementById("input");
      if (input) input.placeholder = translation.placeholder;

      const sendBtn = document.getElementById("sendBtn");
      if (sendBtn) sendBtn.title = translation.sendTitle;
    }

    applyProfileToPage(getProfile());
    applyLevelToPage(getLevel());
    return { code: normalized, translation };
  }

  function buildGreetingTitle(normalizedProfile, fallbackTitle) {
    const name = getUserName();
    if (!name) return fallbackTitle;
    const lang = getLanguage();
    const greetingWord = GREETING_WORDS[lang] || GREETING_WORDS.fr;
    if (normalizedProfile === "teacher") {
      const title = TEACHER_TITLE[lang] || TEACHER_TITLE.fr;
      return `${greetingWord} ${title} ${name}`;
    }
    const civilityLabels = CIVILITY_LABELS[lang] || CIVILITY_LABELS.fr;
    const civilityLabel = civilityLabels[getUserCivility()];
    return `${greetingWord} ${civilityLabel} ${name}`;
  }

  function applyProfileToPage(profile) {
    const normalizedProfile = setProfile(profile || getProfile());
    const currentLevel = getLevel();
    const translation = LANGUAGE_TRANSLATIONS[getLanguage()] || LANGUAGE_TRANSLATIONS.fr;
    const levelLabels = LEVEL_LABELS[getLanguage()] || LEVEL_LABELS.fr;
    const profileContent = translation.profiles[normalizedProfile] || translation.profiles.learner;

    if (typeof document !== "undefined") {
      const welcomeTitle = document.getElementById("welcomeTitle");
      if (welcomeTitle) welcomeTitle.textContent = buildGreetingTitle(normalizedProfile, profileContent.welcomeTitle);

      const welcomeText = document.getElementById("welcomeText");
      if (welcomeText) {
        // Le niveau ne concerne que les apprenants (voir masquage de la
        // section "Niveau" dans la modale pour le profil enseignant).
        welcomeText.textContent = normalizedProfile === "teacher"
          ? profileContent.welcomeText
          : `${profileContent.welcomeText} ${levelLabels.title}${getLanguage() === "fr" ? " :" : ":"} ${levelLabels[currentLevel]}.`;
      }

      const chips = Array.from(document.querySelectorAll(".chip"));
      chips.forEach((chip, index) => {
        if (profileContent.chips[index]) chip.textContent = profileContent.chips[index];
        if (profileContent.chipQuestions[index]) chip.dataset.q = profileContent.chipQuestions[index];
      });
    }

    return { profile: normalizedProfile, content: profileContent };
  }

  function applyLevelToPage(level) {
    const normalizedLevel = setLevel(level || getLevel());
    // Le niveau s'affiche dans le texte de bienvenue, donc on redessine
    // via applyProfileToPage (qui lit deja getLevel() a jour).
    applyProfileToPage(getProfile());
    return { level: normalizedLevel };
  }

  // Selecteurs autonomes (optionnels), pour un usage hors de la modale
  // d'accueil si besoin plus tard.
  function initLanguageSelector(options) {
    const container = options && options.container ? document.querySelector(options.container) : null;
    if (!container) return;
    container.innerHTML = "";
    const current = getLanguage();
    LANGUAGE_OPTIONS.forEach((option) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "m3a-lang-btn" + (option.code === current ? " active" : "");
      btn.dataset.lang = option.code;
      btn.innerHTML = `<span class="m3a-code">${option.flag}</span><span>${option.label}</span>`;
      btn.addEventListener("click", () => {
        applyLanguageToPage(option.code);
        container.querySelectorAll(".m3a-lang-btn").forEach((el) => {
          el.classList.toggle("active", el.dataset.lang === option.code);
        });
        document.dispatchEvent(new CustomEvent("m3a:personalization-changed"));
      });
      container.appendChild(btn);
    });
  }

  function initProfileSelector(options) {
    const container = options && options.container ? document.querySelector(options.container) : null;
    if (!container) return;
    container.innerHTML = "";
    const current = getProfile();
    const labels = PROFILE_LABELS[getLanguage()] || PROFILE_LABELS.fr;
    [
      { code: "teacher", label: labels.teacher, icon: "fa-chalkboard-user" },
      { code: "learner", label: labels.learner, icon: "fa-graduation-cap" },
    ].forEach((option) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "m3a-profile-btn" + (option.code === current ? " active" : "");
      btn.dataset.profile = option.code;
      btn.innerHTML = `<i class="fa-solid ${option.icon}"></i><span>${option.label}</span>`;
      btn.addEventListener("click", () => {
        applyProfileToPage(option.code);
        container.querySelectorAll(".m3a-profile-btn").forEach((el) => {
          el.classList.toggle("active", el.dataset.profile === option.code);
        });
        document.dispatchEvent(new CustomEvent("m3a:personalization-changed"));
      });
      container.appendChild(btn);
    });
  }

  function initLevelSelector(options) {
    const container = options && options.container ? document.querySelector(options.container) : null;
    if (!container) return;
    container.innerHTML = "";
    const current = getLevel();
    const labels = LEVEL_LABELS[getLanguage()] || LEVEL_LABELS.fr;
    LEVEL_OPTIONS.forEach((option) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "m3a-profile-btn" + (option.code === current ? " active" : "");
      btn.dataset.level = option.code;
      btn.innerHTML = `${levelDots(option.rank)}<span>${labels[option.code]}</span>`;
      btn.addEventListener("click", () => {
        applyLevelToPage(option.code);
        container.querySelectorAll(".m3a-profile-btn").forEach((el) => {
          el.classList.toggle("active", el.dataset.level === option.code);
        });
        document.dispatchEvent(new CustomEvent("m3a:personalization-changed"));
      });
      container.appendChild(btn);
    });
  }

  // ---------- Modale d'accueil (langue + profil + niveau + centres d'interet) ----------

  // Petit indicateur de niveau (1 à 3 barres) à la place d'un emoji
  function levelDots(rank) {
    let html = '<span class="m3a-level-bars" aria-hidden="true">';
    for (let i = 1; i <= 3; i++) html += `<i class="${i <= rank ? "on" : ""}"></i>`;
    return html + "</span>";
  }

  function injectStyles() {
    if (document.getElementById("mo3allim-personalization-styles")) return;
    const style = document.createElement("style");
    style.id = "mo3allim-personalization-styles";
    style.textContent = `
      .m3a-overlay {
        position: fixed; inset: 0; z-index: 9999;
        background: rgba(17, 24, 39, 0.45);
        backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        padding: 20px;
        opacity: 0; transition: opacity 0.2s ease;
      }
      .m3a-overlay.m3a-visible { opacity: 1; }
      .m3a-modal {
        position: relative;
        background: var(--bg-white, #fff);
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 22px;
        box-shadow: var(--shadow-lg, 0 24px 48px -16px rgba(17,24,39,0.25));
        max-width: 480px; width: 100%;
        max-height: 88vh; overflow-y: auto;
        padding: 30px 28px 24px;
        font-family: var(--font, 'Inter', sans-serif);
        color: var(--text-dark, #111827);
        transform: scale(0.96) translateY(8px);
        transition: transform 0.2s ease;
      }
      .m3a-modal::before {
        content: ''; position: absolute; top: 0; left: 24px; right: 24px; height: 3px; border-radius: 0 0 3px 3px;
        background: linear-gradient(90deg, var(--primary, #1a5f4a), var(--gold, #c9a227), var(--accent, #c41e3a));
      }
      .m3a-overlay.m3a-visible .m3a-modal { transform: none; }
      .m3a-modal-icon {
        width: 52px; height: 52px; margin-bottom: 14px; border-radius: 16px;
        display: flex; align-items: center; justify-content: center; font-size: 20px;
        background: var(--primary-lighter, #e8f5f0); color: var(--primary, #1a5f4a);
      }
      .m3a-modal-icon--mascot { padding: 3px; border-radius: 50%; background: linear-gradient(135deg, var(--primary, #1a5f4a), var(--gold, #c9a227)); }
      .m3a-mascot-icon-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; background: #fff; border: 3px solid #fff; }
      .m3a-modal h3 {
        font-weight: 800; letter-spacing: -0.01em;
        margin: 0 0 6px; font-size: 1.3em;
        color: var(--text-dark, #111827);
      }
      .m3a-modal p.m3a-sub {
        margin: 0 0 20px; color: var(--text-medium, #4b5563); font-size: 0.93em; line-height: 1.55;
      }
      .m3a-section-label {
        font-size: 0.72em; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;
        color: var(--text-light, #6b7280); margin: 18px 0 10px;
      }
      .m3a-sub + .m3a-section-label { margin-top: 0; }
      .m3a-lang-grid, .m3a-profile-grid, .m3a-level-grid, .m3a-chip-grid {
        display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 4px;
      }
      .m3a-chip-grid { margin-bottom: 22px; }
      .m3a-lang-btn, .m3a-profile-btn, .m3a-chip {
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 999px;
        padding: 8px 14px;
        cursor: pointer;
        background: var(--bg-white, #fff);
        font-family: inherit;
        font-size: 0.87em;
        font-weight: 600;
        display: flex; align-items: center; gap: 8px;
        transition: all 0.15s ease;
        color: var(--text-medium, #4b5563);
        user-select: none;
      }
      .m3a-lang-btn:hover, .m3a-profile-btn:hover, .m3a-chip:hover {
        border-color: var(--primary-light, #2d8b6f); color: var(--primary, #1a5f4a); background: var(--primary-lighter, #e8f5f0);
      }
      .m3a-lang-btn.active, .m3a-profile-btn.active, .m3a-chip.m3a-selected {
        background: var(--primary, #1a5f4a);
        border-color: var(--primary, #1a5f4a);
        color: #fff;
      }
      .m3a-code {
        font-size: 0.78em; font-weight: 700; letter-spacing: 0.04em;
        padding: 2px 6px; border-radius: 6px;
        background: var(--primary-lighter, #e8f5f0); color: var(--primary, #1a5f4a);
      }
      .m3a-lang-btn.active .m3a-code { background: rgba(255,255,255,0.2); color: #fff; }
      .m3a-level-bars { display: inline-flex; align-items: flex-end; gap: 2px; height: 12px; }
      .m3a-level-bars i { width: 3px; border-radius: 2px; background: currentColor; opacity: 0.25; }
      .m3a-level-bars i:nth-child(1) { height: 5px; }
      .m3a-level-bars i:nth-child(2) { height: 8px; }
      .m3a-level-bars i:nth-child(3) { height: 12px; }
      .m3a-level-bars i.on { opacity: 1; }
      .m3a-modal-actions { display: flex; align-items: center; gap: 14px; margin-top: 4px; }
      .m3a-modal button.m3a-save {
        border: none;
        border-radius: 12px;
        padding: 12px 24px;
        background: linear-gradient(135deg, var(--primary, #1a5f4a), var(--primary-light, #2d8b6f));
        color: #fff;
        cursor: pointer;
        font-family: inherit;
        font-size: 0.95em;
        font-weight: 700;
        box-shadow: 0 8px 18px -8px rgba(26, 95, 74, 0.6);
        transition: opacity 0.15s ease, transform 0.15s ease;
      }
      .m3a-modal button.m3a-save:hover { transform: translateY(-1px); }
      .m3a-modal button.m3a-save:disabled { opacity: 0.45; cursor: default; transform: none; box-shadow: none; }
      .m3a-modal button.m3a-save--full { width: 100%; }
      .m3a-skip {
        background: none; border: none; cursor: pointer; font-family: inherit;
        font-size: 0.88em; font-weight: 600; color: var(--text-light, #6b7280);
      }
      .m3a-skip:hover { color: var(--primary, #1a5f4a); text-decoration: underline; }
      .m3a-recommend-list { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
      .m3a-recommend-title { font-size: 0.85em; font-weight: 700; opacity: 0.7; margin-bottom: 2px; }
      .m3a-recommend-item {
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 10px;
        padding: 8px 12px;
        font-size: 0.88em;
        display: flex; flex-direction: column; gap: 2px;
      }
      .m3a-recommend-item b { font-weight: 700; }
      .m3a-recommend-item .m3a-recommend-topics { opacity: 0.65; }
      .m3a-recommend-item .m3a-recommend-reason { opacity: 0.55; font-size: 0.92em; font-style: italic; }
      @media (max-width: 480px) {
        .m3a-modal { padding: 26px 18px 18px; }
      }
    `;
    document.head.appendChild(style);
  }

  function closeModal(overlay) {
    overlay.classList.remove("m3a-visible");
    setTimeout(() => overlay.remove(), 200);
  }

  function renderPickerButtons(container, options, currentCode, getBtnLabel, dataAttr, onPick) {
    container.innerHTML = "";
    options.forEach((option) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isActive = option.code === currentCode;
      btn.className = "m3a-lang-btn" + (isActive ? " active" : "");
      btn.dataset[dataAttr] = option.code;
      btn.innerHTML = getBtnLabel(option);
      btn.addEventListener("click", () => {
        onPick(option.code);
        container.querySelectorAll("button").forEach((el) => {
          el.classList.toggle("active", el.dataset[dataAttr] === option.code);
        });
      });
      container.appendChild(btn);
    });
  }

  async function showOnboardingModal() {
    injectStyles();
    const topics = await fetchTopics();
    const selected = new Set(getInterests());

    // Evite d'empiler plusieurs modales si on l'ouvre deux fois vite.
    const existing = document.querySelector(".m3a-overlay");
    if (existing) existing.remove();

    const isTeacher = getProfile() === "teacher";
    const subtitle = isTeacher
      ? "Choisissez votre langue : Mo3allimAI adaptera ses réponses pour vous aider à préparer vos cours d'arabe et de culture marocaine."
      : "Choisissez votre langue, votre niveau et quelques centres d'intérêt : le chatbot adaptera ses réponses et ses exemples pour apprendre l'arabe et la culture marocaine de façon plus ludique.";

    const overlay = document.createElement("div");
    overlay.className = "m3a-overlay";
    overlay.innerHTML = `
      <div class="m3a-modal" role="dialog" aria-modal="true" aria-label="Personnalisation de l'apprentissage">
        <div class="m3a-modal-icon m3a-modal-icon--mascot"><img src="/static/assets/mascot-mo3allimai.webp" alt="" class="m3a-mascot-icon-img"></div>
        <h3>Personnalisez votre apprentissage</h3>
        <p class="m3a-sub">${subtitle}</p>

        <div class="m3a-section-label">Langue</div>
        <div class="m3a-lang-grid" data-role="lang"></div>

        <div data-role="level-section">
          <div class="m3a-section-label">Niveau</div>
          <div class="m3a-level-grid" data-role="level"></div>
        </div>

        <div data-role="interests-section">
          <div class="m3a-section-label">Centres d'intérêt</div>
          <div class="m3a-chip-grid" data-role="chips"></div>
        </div>

        <div class="m3a-modal-actions">
          <button class="m3a-save" disabled>Enregistrer</button>
          <button class="m3a-skip">Passer pour l'instant</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("m3a-visible"));

    // Langue
    const langGrid = overlay.querySelector('[data-role="lang"]');
    renderPickerButtons(
      langGrid, LANGUAGE_OPTIONS, getLanguage(),
      (o) => `<span class="m3a-code">${o.flag}</span><span>${o.label}</span>`,
      "lang",
      (code) => applyLanguageToPage(code)
    );

    // Le profil (enseignant/apprenant) est fixe des l'inscription sur le
    // site : on ne le redemande plus jamais dans le chatbot. Le niveau et
    // les centres d'interet ne concernent que les apprenants, donc on les
    // masque entierement pour un profil enseignant.
    const levelSection = overlay.querySelector('[data-role="level-section"]');
    const interestsSection = overlay.querySelector('[data-role="interests-section"]');
    if (isTeacher) {
      if (levelSection) levelSection.style.display = "none";
      if (interestsSection) interestsSection.style.display = "none";
    }

    // Niveau
    const levelGrid = overlay.querySelector('[data-role="level"]');
    const levelLabels = LEVEL_LABELS[getLanguage()] || LEVEL_LABELS.fr;
    renderPickerButtons(
      levelGrid, LEVEL_OPTIONS, getLevel(),
      (o) => `${levelDots(o.rank)}<span>${levelLabels[o.code]}</span>`,
      "level",
      (code) => applyLevelToPage(code)
    );

    // Centres d'interet
    const grid = overlay.querySelector('[data-role="chips"]');
    const saveBtn = overlay.querySelector(".m3a-save");
    topics.forEach((t) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "m3a-chip" + (selected.has(t.id) ? " m3a-selected" : "");
      chip.textContent = t.label;
      chip.dataset.id = t.id;
      chip.addEventListener("click", () => {
        chip.classList.toggle("m3a-selected");
        saveBtn.disabled = grid.querySelectorAll(".m3a-selected").length === 0;
      });
      grid.appendChild(chip);
    });
    saveBtn.disabled = isTeacher ? false : selected.size === 0;

    saveBtn.addEventListener("click", () => {
      const ids = Array.from(grid.querySelectorAll(".m3a-selected")).map((el) => el.dataset.id);
      setInterests(ids);
      closeModal(overlay);
      document.dispatchEvent(new CustomEvent("m3a:interests-saved", { detail: ids }));
      document.dispatchEvent(new CustomEvent("m3a:personalization-changed"));

      showConfirmationPopup();
    });

    overlay.querySelector(".m3a-skip").addEventListener("click", () => {
      setInterests(getInterests()); // marque "deja repondu" sans changer la selection existante
      closeModal(overlay);
      document.dispatchEvent(new CustomEvent("m3a:personalization-changed"));
    });

    // Clic sur le fond = "passer pour l'instant" (on ne force pas l'utilisateur).
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        setInterests(getInterests());
        closeModal(overlay);
        document.dispatchEvent(new CustomEvent("m3a:personalization-changed"));
      }
    });
  }

  async function renderRecommendations(container) {
    if (!container) return;
    // On ne rend rien — la recommandation (et l'affichage des references
    // de documents qu'elle impliquait) est supprimee, comme dans la
    // version de reference.
    container.innerHTML = "";
  }

  function readProfileFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const p = params.get("profile");
      return p === "teacher" || p === "learner" ? p : null;
    } catch (e) {
      return null;
    }
  }

  function readIdentityFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      return { name: params.get("name") || "", civility: params.get("civility") || "" };
    } catch (e) {
      return { name: "", civility: "" };
    }
  }

  function showRegistrationRequiredGate() {
    injectStyles();
    const overlay = document.createElement("div");
    overlay.className = "m3a-overlay m3a-visible";
    overlay.innerHTML = `
      <div class="m3a-modal" role="dialog" aria-modal="true" aria-label="Inscription requise">
        <div class="m3a-modal-icon"><i class="fa-solid fa-lock"></i></div>
        <h3>Inscription requise</h3>
        <p class="m3a-sub">Pour discuter avec Mo3allimAI, inscrivez-vous d'abord et choisissez votre profil (apprenant ou enseignant) depuis le site.</p>
      </div>
    `;
    document.body.appendChild(overlay);
  }

  function openSettings() {
    showOnboardingModal();
  }

  function init(options) {
    options = options || {};
    _apiBase = options.apiBase || "";
    _recommendContainerSelector = options.recommendContainer || null;

    // Le profil (enseignant/apprenant) est choisi une seule fois, lors de
    // l'inscription sur le site, et transmis ici via ?profile=... dans
    // l'URL. On ne le redemande plus jamais dans le chatbot.
    const urlProfile = readProfileFromUrl();
    if (urlProfile) setProfile(urlProfile);

    // Nom/civilite transmis par le site (pour l'accueil personnalise
    // "Bonjour Monsieur/Madame [Nom]" / "Bonjour Professeur [Nom]").
    const { name: urlName, civility: urlCivility } = readIdentityFromUrl();
    if (urlName) setUserIdentity(urlName, urlCivility);

    if (!hasChosenProfile()) {
      // Ouverture directe du chatbot sans etre passe par l'inscription :
      // on bloque l'acces au chat plutot que de redemander le profil ici.
      showRegistrationRequiredGate();
      return;
    }

    // Applique langue/profil/niveau (et le nom si connu) a la page de
    // bienvenue, meme si la modale ne s'affiche pas.
    applyProfileToPage(getProfile());
    applyLanguageToPage(getLanguage());

    if (!hasChosenInterests()) {
      showOnboardingModal();
    }

    if (_recommendContainerSelector) {
      renderRecommendations(document.querySelector(_recommendContainerSelector));
    }
  }

  function showConfirmationPopup() {
    injectStyles();

    const overlay = document.createElement("div");
    overlay.className = "m3a-overlay";
    overlay.innerHTML = `
      <div class="m3a-modal" role="dialog" aria-modal="true" aria-label="Préférences enregistrées">
        <div class="m3a-modal-icon"><i class="fa-solid fa-check"></i></div>
        <h3>Parfait !</h3>
        <p class="m3a-sub">Vos préférences sont enregistrées. Mo3allimAI adaptera désormais ses réponses et ses exemples pour rendre l'apprentissage encore plus ludique et personnalisé. Bonne chance !</p>
        <div class="m3a-modal-actions">
          <button class="m3a-save m3a-save--full">Commencer</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("m3a-visible"));

    const closeBtn = overlay.querySelector(".m3a-save");
    closeBtn.addEventListener("click", () => closeModal(overlay));

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal(overlay);
    });
  }

  global.Mo3allimPersonalization = {
    init,
    getInterests,
    setInterests,
    hasChosenInterests,
    openSettings,
    renderRecommendations,
    getLanguageOptions,
    getLanguage,
    setLanguage,
    applyLanguageToPage,
    initLanguageSelector,
    getProfile,
    setProfile,
    hasChosenProfile,
    applyProfileToPage,
    initProfileSelector,
    getLevel,
    setLevel,
    applyLevelToPage,
    initLevelSelector,
    getUserName,
    getUserCivility,
  };
})(window);
