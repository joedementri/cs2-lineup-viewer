"use strict";

/**
 * CS2 Lineups — local file viewer.
 *
 * Folder layout expected:
 *   cs2_lineups/
 *     de_inferno/
 *       T_SMOKE_A_LONG.png
 *       CT_FLASH_B_CT-SPAWN.png
 *     de_mirage/
 *       ...
 *
 * Filename format: SIDE_UTIL_SITE_NAMEOFLINEUP.png
 *   - SIDE / UTIL / SITE are the first three underscore-separated tokens.
 *   - Everything after the third underscore is the lineup name (may contain underscores).
 */

const IMG_EXT = /\.(png|jpe?g|webp|gif|bmp)$/i;

const state = {
  maps: {},          // mapName -> [ lineup, ... ]
  activeMap: null,
  filters: { side: null, util: null, site: null },
  search: "",
  objectUrls: [],    // track for revoke
};

// ---------- DOM refs ----------
const el = {
  folderInput: document.getElementById("folderInput"),
  folderBtnText: document.getElementById("folderBtnText"),
  folderStatus: document.getElementById("folderStatus"),
  mapList: document.getElementById("mapList"),
  filters: document.getElementById("filters"),
  sideChips: document.getElementById("sideChips"),
  utilChips: document.getElementById("utilChips"),
  siteChips: document.getElementById("siteChips"),
  searchInput: document.getElementById("searchInput"),
  lineupList: document.getElementById("lineupList"),
  lightbox: document.getElementById("lightbox"),
  lightboxImg: document.getElementById("lightboxImg"),
  lightboxTitle: document.getElementById("lightboxTitle"),
  lightboxClose: document.getElementById("lightboxClose"),
};

// ---------- Parsing ----------
function prettify(token) {
  // "CT-SPAWN" / "a_long" -> "CT Spawn" / "A Long"
  return token
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function parseLineup(file) {
  // file.webkitRelativePath looks like "cs2_lineups/de_inferno/T_SMOKE_A_LONG.png"
  const rel = file.webkitRelativePath || file.name;
  const parts = rel.split("/");
  const filename = parts[parts.length - 1];
  const map = parts.length >= 2 ? parts[parts.length - 2] : "(root)";

  const base = filename.replace(IMG_EXT, "");
  const tokens = base.split("_");

  const side = (tokens[0] || "").toUpperCase();
  const util = (tokens[1] || "").toUpperCase();
  const site = (tokens[2] || "").toUpperCase();
  const nameRaw = tokens.slice(3).join("_") || base;

  return {
    map,
    filename,
    file,
    side,
    util,
    site,
    name: prettify(nameRaw),
    searchBlob: `${side} ${util} ${site} ${nameRaw}`.toLowerCase(),
    url: null, // lazily created object URL
  };
}

// ---------- Loading ----------
function loadFiles(fileList) {
  // Clean up any previous object URLs.
  state.objectUrls.forEach((u) => URL.revokeObjectURL(u));
  state.objectUrls = [];

  state.maps = {};
  state.activeMap = null;
  state.filters = { side: null, util: null, site: null };
  state.search = "";
  el.searchInput.value = "";

  let rootName = "";
  for (const file of fileList) {
    if (!IMG_EXT.test(file.name)) continue;
    const lineup = parseLineup(file);
    if (!rootName && file.webkitRelativePath) {
      rootName = file.webkitRelativePath.split("/")[0];
    }
    (state.maps[lineup.map] ||= []).push(lineup);
  }

  const mapNames = Object.keys(state.maps).sort();
  const total = mapNames.reduce((n, m) => n + state.maps[m].length, 0);

  if (mapNames.length === 0) {
    el.folderStatus.textContent = "No images found in that folder.";
    el.folderBtnText.textContent = "Choose lineups folder";
    el.mapList.innerHTML =
      '<p class="empty-hint">No <code>.png</code> lineups found. Check the folder structure.</p>';
    el.filters.classList.add("hidden");
    return;
  }

  // Sort lineups within each map for stable display.
  mapNames.forEach((m) =>
    state.maps[m].sort(
      (a, b) =>
        a.side.localeCompare(b.side) ||
        a.util.localeCompare(b.util) ||
        a.site.localeCompare(b.site) ||
        a.name.localeCompare(b.name)
    )
  );

  el.folderBtnText.textContent = "Change folder";
  el.folderStatus.textContent = `${rootName || "folder"} — ${mapNames.length} maps, ${total} lineups`;

  renderMapList(mapNames);
  selectMap(mapNames[0]);
}

// ---------- Rendering: maps ----------
function renderMapList(mapNames) {
  el.mapList.innerHTML = "";
  for (const name of mapNames) {
    const item = document.createElement("div");
    item.className = "map-item";
    item.dataset.map = name;
    item.innerHTML = `
      <span class="map-name">${prettify(stripMapPrefix(name))}</span>
      <span class="map-count">${state.maps[name].length}</span>`;
    item.addEventListener("click", () => selectMap(name));
    el.mapList.appendChild(item);
  }
}

function stripMapPrefix(name) {
  // "de_inferno" -> "inferno", "cs_office" -> "office"; leave others alone.
  return name.replace(/^(de|cs|ar|dz|gd)[_-]/i, "");
}

function selectMap(name) {
  state.activeMap = name;
  state.filters = { side: null, util: null, site: null };

  document
    .querySelectorAll(".map-item")
    .forEach((m) => m.classList.toggle("active", m.dataset.map === name));

  renderFilters();
  renderLineups();
}

// ---------- Rendering: filters ----------
function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort();
}

function renderFilters() {
  const lineups = state.maps[state.activeMap] || [];
  el.filters.classList.remove("hidden");

  buildChips(el.sideChips, "side", uniqueSorted(lineups.map((l) => l.side)));
  buildChips(el.utilChips, "util", uniqueSorted(lineups.map((l) => l.util)));
  buildChips(el.siteChips, "site", uniqueSorted(lineups.map((l) => l.site)));
}

function buildChips(container, type, values) {
  container.innerHTML = "";
  for (const val of values) {
    const chip = document.createElement("button");
    chip.className = "chip";
    chip.textContent = type === "side" ? val : prettify(val);
    chip.addEventListener("click", () => {
      state.filters[type] = state.filters[type] === val ? null : val;
      container
        .querySelectorAll(".chip")
        .forEach((c) => c.classList.toggle("active", c.textContent === chip.textContent && state.filters[type] === val));
      renderLineups();
    });
    container.appendChild(chip);
  }
}

// ---------- Rendering: lineups ----------
function utilClass(util) {
  const known = ["SMOKE", "FLASH", "MOLLY", "MOLOTOV", "FIRE", "INC", "HE", "NADE", "GRENADE"];
  return known.includes(util) ? util : "DEFAULT";
}

function matchesFilters(l) {
  const f = state.filters;
  if (f.side && l.side !== f.side) return false;
  if (f.util && l.util !== f.util) return false;
  if (f.site && l.site !== f.site) return false;
  if (state.search && !l.searchBlob.includes(state.search)) return false;
  return true;
}

function renderLineups() {
  const lineups = (state.maps[state.activeMap] || []).filter(matchesFilters);
  el.lineupList.innerHTML = "";

  if (lineups.length === 0) {
    el.lineupList.innerHTML = '<div class="no-results">No lineups match the current filters.</div>';
    return;
  }

  for (const l of lineups) {
    const row = document.createElement("div");
    row.className = "lineup";

    const head = document.createElement("div");
    head.className = "lineup-head";
    head.innerHTML = `
      <span class="tag tag-side-${l.side || "DEFAULT"}">${l.side || "?"}</span>
      <span class="tag tag-util-${utilClass(l.util)}">${l.util || "?"}</span>
      <span class="tag tag-site">${l.site ? prettify(l.site) : "—"}</span>
      <span class="lineup-name">${l.name}</span>
      <span class="lineup-caret">▶</span>`;

    const body = document.createElement("div");
    body.className = "lineup-body";

    head.addEventListener("click", () => toggleLineup(row, body, l));
    row.appendChild(head);
    row.appendChild(body);
    el.lineupList.appendChild(row);
  }
}

function ensureUrl(l) {
  if (!l.url) {
    l.url = URL.createObjectURL(l.file);
    state.objectUrls.push(l.url);
  }
  return l.url;
}

function toggleLineup(row, body, l) {
  const willOpen = !row.classList.contains("open");
  row.classList.toggle("open", willOpen);

  if (willOpen && !body.dataset.loaded) {
    const url = ensureUrl(l);
    const img = document.createElement("img");
    img.className = "lineup-img";
    img.src = url;
    img.alt = l.name;
    img.loading = "lazy";
    img.addEventListener("click", () => openLightbox(url, l));

    const fname = document.createElement("div");
    fname.className = "lineup-filename";
    fname.textContent = l.filename;

    body.appendChild(img);
    body.appendChild(fname);
    body.dataset.loaded = "1";
  }
}

// ---------- Lightbox ----------
function openLightbox(url, l) {
  el.lightboxImg.src = url;
  el.lightboxTitle.textContent = `${l.side} · ${l.util} · ${prettify(l.site)} — ${l.name}`;
  el.lightbox.classList.remove("hidden");
}
function closeLightbox() {
  el.lightbox.classList.add("hidden");
  el.lightboxImg.src = "";
}

// ---------- Events ----------
el.folderInput.addEventListener("change", (e) => loadFiles(e.target.files));

el.searchInput.addEventListener("input", (e) => {
  state.search = e.target.value.trim().toLowerCase();
  renderLineups();
});

el.lightboxClose.addEventListener("click", closeLightbox);
el.lightbox.addEventListener("click", (e) => {
  if (e.target === el.lightbox) closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !el.lightbox.classList.contains("hidden")) closeLightbox();
});
