/**
 * personalization.js
 * ------------------------------------------------------------------
 * Widget de personnalisation Mo3allimAI : petite fenetre d'accueil
 * (modale) avec des chips cliquables pour choisir ses centres
 * d'interet, stockage local (pas besoin de compte), et integration
 * avec le backend (/api/topics, /api/chat, /api/recommend).
 *
 * INTEGRATION DANS index.html :
 *
 *   <script src="personalization.js"></script>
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
 * Puis, quand tu envoies une question au chatbot, ajoute juste le
 * champ interests au body de ta requete /api/chat :
 *
 *   fetch(`${apiBase}/api/chat`, {
 *     method: "POST",
 *     headers: { "Content-Type": "application/json" },
 *     body: JSON.stringify({
 *       message: userMessage,
 *       history: history,
 *       interests: Mo3allimPersonalization.getInterests(),   // <-- ici
 *     }),
 *   });
 * ------------------------------------------------------------------
 */
(function (global) {
  const STORAGE_KEY = "mo3allimai_interests";

  let _apiBase = "";
  let _topicsCache = null;
  let _recommendContainerSelector = null;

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

  function injectStyles() {
    if (document.getElementById("mo3allim-personalization-styles")) return;
    const style = document.createElement("style");
    style.id = "mo3allim-personalization-styles";
    style.textContent = `
      .m3a-overlay {
        position: fixed; inset: 0; z-index: 9999;
        background: rgba(26, 26, 46, 0.55);
        backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        padding: 20px;
        opacity: 0; transition: opacity 0.2s ease;
      }
      .m3a-overlay.m3a-visible { opacity: 1; }
      .m3a-modal {
        background: var(--bg-white, #fff);
        border-radius: var(--radius-lg, 20px);
        box-shadow: var(--shadow-lg, 0 16px 48px rgba(0,0,0,0.2));
        max-width: 460px; width: 100%;
        padding: 28px 26px 24px;
        font-family: 'Nunito', inherit;
        color: var(--text-dark, #1A1A2E);
        transform: scale(0.95) translateY(8px);
        transition: transform 0.2s ease;
      }
      .m3a-overlay.m3a-visible .m3a-modal { transform: scale(1) translateY(0); }
      .m3a-modal-icon { font-size: 30px; margin-bottom: 6px; }
      .m3a-modal h3 {
        font-family: 'Outfit', inherit; font-weight: 800;
        margin: 0 0 4px; font-size: 1.25em;
        color: var(--text-dark, #1A1A2E);
      }
      .m3a-modal p.m3a-sub {
        margin: 0 0 16px; opacity: 0.75; font-size: 0.92em; line-height: 1.4;
      }
      .m3a-chip-grid { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
      .m3a-chip {
        border: 1.5px solid var(--border, rgba(0,0,0,0.12));
        border-radius: 999px;
        padding: 8px 14px;
        cursor: pointer;
        background: transparent;
        font-size: 0.9em;
        font-weight: 600;
        transition: all 0.15s ease;
        user-select: none;
        color: var(--text-medium, #4A4A68);
      }
      .m3a-chip:hover { border-color: var(--primary, #0F6657); color: var(--primary, #0F6657); }
      .m3a-chip.m3a-selected {
        background: linear-gradient(135deg, var(--primary, #0F6657), var(--primary-light, #14A089));
        color: white;
        border-color: transparent;
      }
      .m3a-modal-actions { display: flex; align-items: center; gap: 14px; }
      .m3a-modal button.m3a-save {
        border: none;
        border-radius: 100px;
        padding: 11px 22px;
        background: linear-gradient(135deg, var(--primary, #0F6657), var(--primary-light, #14A089));
        color: white;
        cursor: pointer;
        font-size: 0.95em;
        font-weight: 700;
        transition: opacity 0.15s ease;
      }
      .m3a-modal button.m3a-save:disabled { opacity: 0.45; cursor: default; }
      .m3a-skip {
        background: none; border: none; opacity: 0.65; cursor: pointer;
        font-size: 0.88em; text-decoration: underline; color: var(--text-medium, #4A4A68);
      }
      .m3a-recommend-list { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
      .m3a-recommend-title { font-size: 0.85em; font-weight: 700; opacity: 0.7; margin-bottom: 2px; }
      .m3a-recommend-item {
        border: 1px solid var(--border, rgba(0,0,0,0.1));
        border-radius: 10px;
        padding: 8px 12px;
        font-size: 0.88em;
        display: flex; justify-content: space-between; gap: 10px;
      }
      .m3a-recommend-item b { font-weight: 700; }
      .m3a-recommend-item span { opacity: 0.65; white-space: nowrap; }
      @media (max-width: 480px) {
        .m3a-modal { padding: 22px 18px 18px; }
      }
    `;
    document.head.appendChild(style);
  }

  function closeModal(overlay) {
    overlay.classList.remove("m3a-visible");
    setTimeout(() => overlay.remove(), 200);
  }

  async function showOnboardingModal() {
    injectStyles();
    const topics = await fetchTopics();
    const selected = new Set(getInterests());

    // Evite d'empiler plusieurs modales si on l'ouvre deux fois vite.
    const existing = document.querySelector(".m3a-overlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.className = "m3a-overlay";
    overlay.innerHTML = `
      <div class="m3a-modal" role="dialog" aria-modal="true" aria-label="Personnalisation de l'apprentissage">
        <div class="m3a-modal-icon">🦉</div>
        <h3>Personnalise ton apprentissage 🎯</h3>
        <p class="m3a-sub">Choisis quelques centres d'intérêt : le chatbot adaptera ses exemples pour apprendre l'arabe et la culture marocaine de façon plus ludique, et te recommandera du contenu pertinent.</p>
        <div class="m3a-chip-grid"></div>
        <div class="m3a-modal-actions">
          <button class="m3a-save" disabled>Enregistrer</button>
          <button class="m3a-skip">Passer pour l'instant</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("m3a-visible"));

    const grid = overlay.querySelector(".m3a-chip-grid");
    const saveBtn = overlay.querySelector(".m3a-save");

    topics.forEach((t) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "m3a-chip" + (selected.has(t.id) ? " m3a-selected" : "");
      chip.textContent = `${t.emoji} ${t.label}`;
      chip.dataset.id = t.id;
      chip.addEventListener("click", () => {
        chip.classList.toggle("m3a-selected");
        saveBtn.disabled = grid.querySelectorAll(".m3a-selected").length === 0;
      });
      grid.appendChild(chip);
    });
    saveBtn.disabled = selected.size === 0;

    saveBtn.addEventListener("click", () => {
      const ids = Array.from(grid.querySelectorAll(".m3a-selected")).map((el) => el.dataset.id);
      setInterests(ids);
      closeModal(overlay);
      document.dispatchEvent(new CustomEvent("m3a:interests-saved", { detail: ids }));
      if (_recommendContainerSelector) {
        renderRecommendations(document.querySelector(_recommendContainerSelector));
      }
    });

    overlay.querySelector(".m3a-skip").addEventListener("click", () => {
      setInterests(getInterests()); // marque "deja repondu" sans changer la selection existante
      closeModal(overlay);
    });

    // Clic sur le fond = "passer pour l'instant" (on ne force pas l'utilisateur).
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        setInterests(getInterests());
        closeModal(overlay);
      }
    });
  }

  async function renderRecommendations(container) {
    if (!container) return;
    const interests = getInterests();
    if (interests.length === 0) {
      container.innerHTML = "";
      return;
    }
    injectStyles();
    const res = await fetch(`${_apiBase}/api/recommend?interests=${interests.join(",")}`);
    const data = await res.json();
    if (!data.recommendations || data.recommendations.length === 0) {
      container.innerHTML = "";
      return;
    }
    container.innerHTML = `
      <div class="m3a-recommend-list">
        <div class="m3a-recommend-title">Recommandé pour toi ✨</div>
        ${data.recommendations
          .map(
            (r) => `<div class="m3a-recommend-item"><b>${r.source}</b><span>${r.topics.join(", ")}</span></div>`
          )
          .join("")}
      </div>
    `;
  }

  function openSettings() {
    showOnboardingModal();
  }

  function init(options) {
    options = options || {};
    _apiBase = options.apiBase || "";
    _recommendContainerSelector = options.recommendContainer || null;

    if (!hasChosenInterests()) {
      showOnboardingModal();
    }

    if (_recommendContainerSelector) {
      renderRecommendations(document.querySelector(_recommendContainerSelector));
    }
  }

  global.Mo3allimPersonalization = {
    init,
    getInterests,
    setInterests,
    hasChosenInterests,
    openSettings,
    renderRecommendations,
  };
})(window);
