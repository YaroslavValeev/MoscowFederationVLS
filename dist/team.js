(() => {
  const DATA_URL = "data/team-2026.json";

  const ICONS = {
    world: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 12h17M12 3c2.6 2.8 2.6 14.2 0 18M12 3c-2.6 2.8-2.6 14.2 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>`,
    russia: `<svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="#fff"/><rect y="5.3" width="24" height="5.4" fill="#1a4a9c"/><rect y="10.7" width="24" height="5.3" fill="#c62828"/><rect x=".4" y=".4" width="23.2" height="15.2" rx="1.6" fill="none" stroke="#ffffff55" stroke-width=".8"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/></svg>`,
    telegram: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.8 4.4 3.9 10.6c-1.1.4-1.1 1.1-.2 1.4l4.1 1.3 1.6 4.8c.2.6.1.8.7.8.4 0 .6-.2.9-.4l2.3-2.2 4.4 3.2c.8.4 1.4.2 1.6-.8L21.5 5.7c.3-1.1-.4-1.6-1.7-1.3Zm-2.5 2.7-7.7 6.9-.3 3.1-1.5-4.5 9.5-5.5Z"/></svg>`,
    vk: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.8 17.5h-1.5c-3.5 0-5.7-2.4-5.8-6.4h1.6c.1 2.9 1.3 4.1 2.3 4.3V8h1.6v2.9c1-.1 2-1.3 2.4-2.9h1.5c-.3 1.8-1.5 3.1-2.1 3.6.7.4 2 1.6 2.5 3.9H14c-.4-1.5-1.4-2.5-2.4-2.7v2.7Z"/></svg>`,
    ems: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" d="M4 7.5h16v11H4z"/><path fill="none" stroke="currentColor" stroke-width="1.7" d="M4 7.5 12 13l8-5.5"/><circle cx="12" cy="5" r="2" fill="currentColor"/></svg>`,
    wakebase: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" d="M4 16c2.5-3 5-4.5 8-4.5S17.5 13 20 16"/><path fill="none" stroke="currentColor" stroke-width="1.7" d="M7 10.5c1.2-2 2.8-3 5-3s3.8 1 5 3"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor"/></svg>`,
    website: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4.5 12h15M12 3.8c2.2 2.4 2.2 13.9 0 16.4M12 3.8c-2.2 2.4-2.2 13.9 0 16.4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`,
  };

  const SOCIAL_ORDER = [
    ["instagram", "Instagram"],
    ["telegram", "Telegram"],
    ["vk", "VK"],
    ["ems", "IWWF EMS"],
    ["wakebase", "Wakebase"],
    ["website", "Сайт"],
  ];

  const grid = document.querySelector("[data-team-grid]");
  const filtersEl = document.querySelector("[data-team-filters]");
  const countEl = document.querySelector("[data-team-count]");
  if (!grid || !filtersEl) return;

  let members = [];
  let filters = [];
  let active = "all";

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function splitName(full) {
    const parts = String(full || "").trim().split(/\s+/);
    if (!parts.length) return { surname: "—", given: "" };
    return { surname: parts[0], given: parts.slice(1).join(" ") };
  }

  function rankValue(v, season, source) {
    if (v === null || v === undefined || v === "") {
      return `<span class="pcard__rank-value is-empty">—</span>`;
    }
    const bits = [];
    if (season) bits.push(String(season));
    if (source && String(source).toLowerCase() === "wakebase") bits.push("WakeBase");
    const seasonHtml = bits.length
      ? `<span class="pcard__rank-season">${escapeHtml(bits.join(" · "))}</span>`
      : "";
    return `<span class="pcard__rank-value">#${escapeHtml(v)}</span>${seasonHtml}`;
  }

  function socialSlot(network, label, url) {
    const icon = ICONS[network] || "";
    if (url) {
      return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(label)}">${icon}</a>`;
    }
    return `<span title="${escapeHtml(label)} — скоро" aria-hidden="true">${icon}</span>`;
  }

  function cardHtml(m) {
    const { surname, given } = splitName(m.name);
    const isStaff = m.kind !== "athlete" || m.composition === "staff";
    const badge = isStaff
      ? `<span class="pcard__badge pcard__badge--staff">${escapeHtml(m.discipline || "Штаб")}</span>`
      : `<span class="pcard__badge">${escapeHtml(m.composition_title || "")}</span>`;

    const chips = [];
    if (m.rank) chips.push(`<span class="pcard__chip pcard__chip--rank">${escapeHtml(m.rank)}</span>`);
    if (!isStaff && m.discipline) chips.push(`<span class="pcard__chip">${escapeHtml(m.discipline)}</span>`);
    if (!isStaff && m.group) chips.push(`<span class="pcard__chip">${escapeHtml(m.group)}</span>`);

    const resultBlock = isStaff
      ? m.group
        ? `<p class="pcard__tenure">${escapeHtml(m.group)}</p>`
        : `<p class="pcard__tenure"></p>`
      : m.best_result
        ? `<p class="pcard__result">${escapeHtml(m.best_result)}</p>`
        : `<p class="pcard__result"></p>`;

    const ranking = m.ranking || {};
    const ranks = isStaff
      ? ""
      : `<div class="pcard__ranks" aria-label="Рейтинги">
          <div class="pcard__rank">
            <span class="pcard__rank-icon" style="color:#9eebf8">${ICONS.world}</span>
            <span class="pcard__rank-copy">
              <span class="pcard__rank-label">Мир</span>
              ${rankValue(ranking.world)}
            </span>
          </div>
          <div class="pcard__rank">
            <span class="pcard__rank-icon">${ICONS.russia}</span>
            <span class="pcard__rank-copy">
              <span class="pcard__rank-label">Россия</span>
              ${rankValue(ranking.russia, ranking.russia_season, ranking.russia_source)}
            </span>
          </div>
        </div>`;

    const social = m.social || {};
    const socialHtml = SOCIAL_ORDER.map(([key, label]) =>
      socialSlot(key, label, social[key])
    ).join("");

    const watermark = (m.initials || surname.slice(0, 2)).toUpperCase();
    // A minor's picture requires an explicit recorded consent flag.
    const photoSrc = m.minor && m.photo_consent !== true ? "" : (m.photo || "");

    return `<article class="pcard${isStaff ? " pcard--staff" : ""}" data-id="${escapeHtml(m.id)}" data-filter="${escapeHtml(isStaff ? "staff" : m.composition)}">
      <div class="pcard__media">
        ${badge}
        <span class="pcard__monogram" aria-hidden="true">${escapeHtml(m.initials || "?")}</span>
        ${photoSrc ? `<img class="pcard__photo" src="${escapeHtml(photoSrc)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" hidden data-photo>` : ""}
        <span class="pcard__watermark" aria-hidden="true">${escapeHtml(watermark)}</span>
      </div>
      <div class="pcard__body">
        <header>
          <h3 class="pcard__surname">${escapeHtml(surname)}</h3>
          <p class="pcard__given">${escapeHtml(given)}</p>
        </header>
        <div class="pcard__meta">${chips.join("")}</div>
        ${resultBlock}
        ${ranks}
        <div class="pcard__social" aria-label="Соцсети и профили">
          ${socialHtml}
        </div>
      </div>
    </article>`;
  }

  function bindPhotos(root) {
    root.querySelectorAll(".pcard").forEach((card) => {
      const img = card.querySelector("[data-photo]");
      if (!img || !img.getAttribute("src")) return;
      const src = img.getAttribute("src");
      // Skip local placeholder paths that are not absolute and likely missing
      const activate = () => {
        img.hidden = false;
        card.classList.add("has-photo");
      };
      const deactivate = () => {
        img.hidden = true;
        card.classList.remove("has-photo");
      };
      img.addEventListener("load", activate);
      img.addEventListener("error", deactivate);
      if (img.complete && img.naturalWidth > 0) activate();
      else if (img.complete) deactivate();
      // Force re-check for cached remote
      if (src.startsWith("http")) {
        img.src = src;
      }
    });
  }

  function renderFilters() {
    filtersEl.innerHTML = filters
      .map(
        (f) =>
          `<button type="button" class="team-filter${f.id === active ? " is-active" : ""}" role="tab" aria-selected="${f.id === active}" data-filter-id="${escapeHtml(f.id)}">${escapeHtml(f.label)}</button>`
      )
      .join("");
  }

  function visibleMembers() {
    if (active === "all") return members;
    if (active === "staff") return members.filter((m) => m.kind !== "athlete" || m.composition === "staff");
    return members.filter((m) => m.kind === "athlete" && m.composition === active);
  }

  function renderGrid() {
    const list = visibleMembers();
    if (!list.length) {
      grid.innerHTML = `<p class="team-empty">В этом фильтре пока никого нет.</p>`;
      if (countEl) {
        countEl.hidden = false;
        countEl.textContent = "0 профилей";
      }
      return;
    }
    grid.innerHTML = list.map(cardHtml).join("");
    bindPhotos(grid);
    if (countEl) {
      countEl.hidden = false;
      const n = list.length;
      const word = n === 1 ? "профиль" : n < 5 ? "профиля" : "профилей";
      countEl.textContent = `${n} ${word}`;
    }
  }

  filtersEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter-id]");
    if (!btn) return;
    active = btn.getAttribute("data-filter-id") || "all";
    renderFilters();
    renderGrid();
  });

  fetch(DATA_URL)
    .then((r) => {
      if (!r.ok) throw new Error("team data " + r.status);
      return r.json();
    })
    .then((data) => {
      members = Array.isArray(data.members) ? data.members : [];
      filters =
        Array.isArray(data.filters) && data.filters.length
          ? data.filters
          : [
              { id: "all", label: "Все" },
              { id: "main", label: "Основной" },
              { id: "junior", label: "Юниоры" },
              { id: "youth", label: "Юноши" },
              { id: "staff", label: "Тренеры" },
            ];

      const athletes = members.filter((m) => m.kind === "athlete").length;
      const coaches = members.filter((m) => m.kind !== "athlete").length;
      const aEl = document.querySelector('[data-stat="athletes"]');
      const cEl = document.querySelector('[data-stat="coaches"]');
      if (aEl) aEl.textContent = String(athletes);
      if (cEl) cEl.textContent = String(coaches);

      renderFilters();
      renderGrid();
    })
    .catch(() => {
      grid.innerHTML = `<p class="team-empty">Не удалось загрузить состав. Обновите страницу позже.</p>`;
    });
})();
