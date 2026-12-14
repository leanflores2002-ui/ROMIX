(function () {
  const DATA_URL = "assets/data/products.json";
  const PLACEHOLDER = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="540" height="700"><rect width="100%" height="100%" fill="#fff7fb"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#b7a6af" font-family="Segoe UI, Arial" font-size="24">ROMIX</text></svg>');
  const COLOR_LIMIT = 8;
  const SIZE_BASE = ["1", "2", "3", "4", "5", "6"];
  const imageUtils = window.romixImageUtils || {};
  const srcsetUrl = imageUtils.srcsetUrl || (value => String(value || '').replace(/[\t\n\f\r ,]/g, character => encodeURIComponent(character)));
  const pricing = window.romixPricing || {};
  const iconMarkup = (name, options) => typeof window.romixIcon === "function"
    ? window.romixIcon(name, options)
    : "";
  const cardImageSize = imageUtils.dimensions && imageUtils.dimensions.productCard
    ? imageUtils.dimensions.productCard
    : { width: 720, height: 960 };
  const CARD_IMAGE_SIZES = "(max-width: 640px) calc(50vw - 22px), (max-width: 960px) calc(50vw - 28px), (max-width: 1200px) calc(33vw - 26px), 280px";

  const PAGE_CONFIG = {
    mujer: { title: "Mujer", label: "Mujer" },
    hombre: { title: "Hombre", label: "Hombre" },
    ninos: { title: "Niños", label: "Niños" },
    novedades: { title: "Novedades", label: null },
    catalogo: { title: "Catálogo", label: null }
  };

  const SECTION_OPTIONS = [
    { key: "mujer", label: "Mujer" },
    { key: "hombre", label: "Hombre" },
    { key: "ninos", label: "Niños" }
  ];

  const CATEGORY_OPTIONS = [
    { key: "buzos", label: "Buzos" },
    { key: "calzas", label: "Calzas" },
    { key: "camperas", label: "Camperas" },
    { key: "palazos", label: "Palazos" },
    { key: "pantalones", label: "Pantalones" },
    { key: "remeras", label: "Remeras" },
    { key: "tops", label: "Tops" }
  ];

  const SEASON_OPTIONS = [
    { key: "media-estacion", label: "Media estación" },
    { key: "invierno", label: "Invierno" },
    { key: "verano", label: "Verano" }
  ];

  const SORT_OPTIONS = [
    { key: "recommended", label: "Recomendados" },
    { key: "price-asc", label: "Menor a mayor precio" },
    { key: "price-desc", label: "Mayor a menor precio" }
  ];

  const FILTERS_SIDEBAR_STORAGE_KEY = "romix.catalog.filters.sidebarHidden";

  const NINO_AUDIENCE_PRODUCT_SLUGS = new Set([
    "campera-frizada-algodon-nino",
    "pantalon-frizado-algodon-premium-nino-recto",
    "pantalon-algodon-rustico-chico",
    "camiseta-termica-de-nino"
  ]);

  const STOCK_META = {
    unknown: { label: "Consultar disponibilidad", css: "status-unknown" },
    available: { label: "Disponible", css: "status-available" },
    low: { label: "Por agotarse", css: "status-low" },
    out: { label: "Sin stock", css: "status-out" }
  };

  const MULTICOLOR_PATTERN = /(estampad[oa]|print|floread[oa]|multicolor)/i;
  const MULTICOLOR_SWATCH = "conic-gradient(from 20deg, #ef476f, #ffd166, #06d6a0, #118ab2, #8338ec, #ef476f)";
  const COLOR_FILTER_ORDER = [
    "negro", "blanco", "gris-oscuro", "gris", "gris-melange", "azul-marino", "azul", "celeste",
    "verde", "rojo", "bordo", "rosa", "fucsia", "lila", "violeta", "beige", "arena", "camel",
    "tostado", "naranja", "mostaza", "multicolor"
  ];

  const RAW_COLOR_FALLBACK_HEX = {
    negro: "#000000",
    blanco: "#ffffff",
    gris: "#9aa0a6",
    "gris oscuro": "#4b4b4b",
    "gris melange": "#a9a9a9",
    "azul marino": "#0b1f5b",
    azul: "#1f4f9f",
    "azul francia": "#2f4ee8",
    rojo: "#c0392b",
    bordo: "#7a1b2a",
    verde: "#2e7d32",
    "verde oscuro": "#2f5f3f",
    fucsia: "#d91a78",
    rosa: "#ff8ab9",
    salmon: "#f28f82",
    lila: "#9f86c0",
    violeta: "#7b5ba1",
    camel: "#ba8a4f",
    beige: "#c9b79f",
    marron: "#6f4f37"
  };

  const state = {
    scope: "catalogo",
    catalogView: { mode: "catalogo", sectionKeys: [] },
    products: [],
    view: [],
    compactVariantViewport: window.innerWidth <= 768,
    sortBy: "recommended",
    searchQueryRaw: "",
    searchQueryNorm: "",
    searchTokens: [],
    searchAnyTokens: [],
    searchExcludeTokens: [],
    selected: {
      audiences: new Set(),
      sections: new Set(),
      colors: new Set(),
      categories: new Set(),
      types: new Set(),
      seasons: new Set(),
      sizes: new Set(),
      sale: new Set(),
      materials: new Set()
    },
    editorialCollection: "",
    optionLabels: {
      audiences: new Map(),
      sections: new Map(),
      colors: new Map(),
      categories: new Map(),
      types: new Map(),
      seasons: new Map(),
      sizes: new Map()
    },
    showAllColors: false,
    showAllSizes: false,
    showAllCategories: false,
    priceMin: "",
    priceMax: "",
    sizeValues: [],
    visibleCount: window.innerWidth <= 768 ? 8 : 12,
    desktopFiltersHidden: false
  };
  let filterLastFocus = null;

  function isCompactVariantViewport() {
    return window.innerWidth <= 768;
  }

  function readDesktopFiltersHidden() {
    try {
      window.sessionStorage.removeItem(FILTERS_SIDEBAR_STORAGE_KEY);
    } catch (_error) {
      // Continue with the sidebar visible when storage is unavailable.
    }
    return false;
  }

  function persistDesktopFiltersHidden(hidden) {
    try {
      if (hidden) window.sessionStorage.setItem(FILTERS_SIDEBAR_STORAGE_KEY, "1");
      else window.sessionStorage.removeItem(FILTERS_SIDEBAR_STORAGE_KEY);
    } catch (_error) {
      // The toggle remains usable when sessionStorage is unavailable or blocked.
    }
  }

  function updateDesktopFiltersToggle(hidden) {
    const toggle = document.getElementById("toggle-filters");
    if (!toggle) return;
    const label = toggle.querySelector(".filters-toggle-label");
    const text = hidden ? "Mostrar filtros" : "Ocultar filtros";
    toggle.setAttribute("aria-controls", "filters-sidebar");
    toggle.setAttribute("aria-expanded", String(!hidden));
    toggle.setAttribute("aria-label", text);
    if (label) label.textContent = text;
  }

  function applyDesktopFiltersState(hidden, options) {
    const settings = options || {};
    const nextHidden = Boolean(hidden);
    const sidebar = document.getElementById("filters-sidebar");
    const toggle = document.getElementById("toggle-filters");
    const focusInsideSidebar = sidebar && sidebar.contains(document.activeElement);

    state.desktopFiltersHidden = nextHidden;
    if (window.innerWidth > 960) {
      document.body.classList.toggle("filters-sidebar-collapsed", nextHidden);
      if (sidebar) {
        sidebar.setAttribute("aria-hidden", String(nextHidden));
        sidebar.inert = nextHidden;
      }
    } else {
      document.body.classList.remove("filters-sidebar-collapsed");
    }
    updateDesktopFiltersToggle(nextHidden);
    if (settings.persist !== false) persistDesktopFiltersHidden(nextHidden);

    if (nextHidden && focusInsideSidebar && toggle) {
      requestAnimationFrame(() => toggle.focus());
    }
  }

  function getInitialVisibleProducts() {
    return window.innerWidth <= 768 ? 8 : 12;
  }

  function getLoadMoreStep() {
    return window.innerWidth <= 768 ? 8 : 12;
  }

  function getCardImagePriority(index) {
    if (window.innerWidth <= 768) {
      return index < 2
        ? { loading: "eager", fetchpriority: "high" }
        : { loading: "lazy", fetchpriority: "low" };
    }

    return index < 4
      ? { loading: "eager", fetchpriority: "high" }
      : { loading: "lazy", fetchpriority: "low" };
  }

  function stripAccents(value) {
    const raw = value == null ? "" : String(value);
    try {
      return raw.normalize("NFD").replace(/\p{Diacritic}+/gu, "");
    } catch (_error) {
      return raw;
    }
  }

  function normalizeText(value) {
    return stripAccents(value).toLowerCase().trim();
  }

  function compareFilterValues(a, b) {
    return String(a).localeCompare(String(b), "es", { numeric: true, sensitivity: "base" });
  }

  function normalizeColorToFilterKey(value) {
    const key = normalizeText(value).replace(/\s+/g, " ");
    if (!key) return "";
    if (MULTICOLOR_PATTERN.test(key)) return "multicolor";
    return key.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function setOptionLabel(group, value, label) {
    const target = state.optionLabels[group];
    if (!target) return;
    target.set(String(value || ""), String(label || value || ""));
  }

  function getOptionLabel(group, value) {
    const target = state.optionLabels[group];
    const key = String(value || "");
    if (target && target.has(key)) return target.get(key);
    if (group === "audiences") {
      if (key === "nina") return "Niña";
      if (key === "nino") return "Niño";
    }
    if (group === "sizes") return key;
    if (group === "materials") return "Material: " + titleCase(key);
    return titleCase(key);
  }

  function getActiveFilters() {
    const result = [];
    Object.keys(state.selected).forEach((group) => {
      if (group === "sale") return;
      state.selected[group].forEach((value) => {
        result.push({
          group,
          value,
          label: getOptionLabel(group, value)
        });
      });
    });
    if (state.priceMin !== "") {
      result.push({ group: "price_min", value: state.priceMin, label: "Precio desde " + formatPrice(state.priceMin) });
    }
    if (state.priceMax !== "") {
      result.push({ group: "price_max", value: state.priceMax, label: "Precio hasta " + formatPrice(state.priceMax) });
    }
    if (state.selected.sale.has("1")) {
      result.push({ group: "sale", value: "1", label: "Ofertas" });
    }
    if (state.editorialCollection === "elegance") {
      result.push({
        group: "collection",
        value: "elegance",
        label: "ROMIX Elegance: Nuevo, media estación, remeras válidas o camperas"
      });
    }
    return result;
  }

  function slugify(value) {
    return normalizeText(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "producto";
  }

  function titleCase(value) {
    const text = String(value || "").trim();
    if (!text) return "";
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function toStartCase(value) {
    const text = String(value || "").trim();
    if (!text) return "";
    return text
      .split(/[\s\-_]+/)
      .filter(Boolean)
      .map((chunk) => chunk.charAt(0).toUpperCase() + chunk.slice(1))
      .join(" ");
  }

  function formatPrice(value) {
    const amount = Number(value || 0);
    return "$" + amount.toLocaleString("es-AR");
  }

  function parseJsonText(text) {
    const cleaned = String(text || "").replace(/^\uFEFF/, "");
    return JSON.parse(cleaned);
  }

  function normalizeSection(value) {
    return window.romixCatalogSections.normalizeSection(value);
  }

  function sectionLabel(sectionKey) {
    if (sectionKey === "mujer") return "Mujer";
    if (sectionKey === "hombre") return "Hombre";
    if (sectionKey === "ninos") return "Ninos";
    return "Catalogo";
  }

  function normalizeSeason(value, fallbackName) {
    const key = normalizeText(value);
    if (key.includes("media")) return "media-estacion";
    if (key.includes("invierno")) return "invierno";
    if (key.includes("verano")) return "verano";

    const nameKey = normalizeText(fallbackName);
    if (nameKey.includes("termic") || nameKey.includes("frizado") || nameKey.includes("corder")) {
      return "invierno";
    }
    return "media-estacion";
  }

  function categoryKeyFromType(typeValue) {
    const key = normalizeText(typeValue);
    if (!key) return "";
    if (key.includes("buzo")) return "buzos";
    if (key.includes("calza")) return "calzas";
    if (key.includes("campera")) return "camperas";
    if (key.includes("palazo")) return "palazos";
    if (key.includes("pantalon") || key.includes("babucha") || key.includes("jogger")) return "pantalones";
    if (key.includes("remera") || key.includes("camiseta") || key.includes("musculosa") || key.includes("sudadera")) return "remeras";
    if (key.includes("top")) return "tops";
    return key;
  }

  function normalizeCategoryFilterValue(value) {
    const key = normalizeText(value);
    if (!key) return "";
    if (key.includes("buzo")) return "buzos";
    if (key.includes("calza")) return "calzas";
    if (key.includes("campera")) return "camperas";
    if (key.includes("palazo")) return "palazos";
    if (key.includes("pantalon") || key.includes("babucha") || key.includes("jogger") || key.includes("short")) return "pantalones";
    if (key.includes("remera") || key.includes("camiseta") || key.includes("musculosa") || key.includes("sudadera") || key.includes("conjunto") || key.includes("deporte")) return "remeras";
    if (key.includes("top")) return "tops";
    return categoryKeyFromType(key);
  }

  function normalizeTypeFilterValue(value) {
    return normalizeText(value).replace(/\s+/g, " ").trim();
  }

  function normalizeSeasonFilterValue(value) {
    const key = normalizeText(value);
    if (!key) return "";
    if (key.includes("verano")) return "verano";
    if (key.includes("invierno")) return "invierno";
    if (key.includes("media")) return "media-estacion";
    if (key.includes("estacion")) return "media-estacion";
    if (key.includes("entretiempo")) return "media-estacion";
    return "";
  }

  function normalizeSectionFilterValue(value) {
    const key = normalizeSection(value);
    if (key === "mujer" || key === "hombre" || key === "ninos") return key;
    return "";
  }

  function resolveCatalogView() {
    const category = document.body?.dataset.categoryPage;
    if (["mujer", "hombre", "ninos"].includes(category)) {
      return { mode: "section", scope: category, sectionKeys: [category] };
    }
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      params = new URLSearchParams();
    }

    const requestedView = normalizeText(params.get("view") || "");
    if (requestedView === "novedades") {
      return { mode: "novedades", scope: "novedades", sectionKeys: [] };
    }

    const requestedSections = readInitialSectionFilterKeys();
    const hasSearchQuery = Boolean(readInitialSearchQuery());
    if (!hasSearchQuery && requestedSections.length === 1) {
      return { mode: "section", scope: requestedSections[0], sectionKeys: requestedSections };
    }
    if (requestedSections.length > 1) {
      return { mode: "catalogo", scope: "catalogo", sectionKeys: requestedSections };
    }

    const legacyScope = document.body && document.body.dataset
      ? normalizeText(document.body.dataset.catalogScope || "")
      : "";
    const scope = PAGE_CONFIG[legacyScope] ? legacyScope : "catalogo";
    return {
      mode: scope === "novedades" ? "novedades" : (scope === "catalogo" ? "catalogo" : "section"),
      scope,
      sectionKeys: scope === "catalogo" || scope === "novedades" ? [] : [scope]
    };
  }

  function normalizeAudienceFilterValue(value) {
    const key = normalizeText(value);
    if (key === "nino" || key === "nina") return key;
    return "";
  }

  function normalizeSizeFilterValue(value) {
    const raw = normalizeText(value)
      .replace(/\banos?\b/g, "")
      .replace(/\baños?\b/g, "")
      .trim();
    if (!raw) return "";
    const match = raw.match(/\d+/);
    if (match && match[0]) return match[0];
    return raw.replace(/\s+/g, " ");
  }

  function tokenizeSearch(value) {
    return normalizeText(value).split(/[^a-z0-9]+/).filter(Boolean);
  }

  function compactSearch(value) {
    return normalizeText(value).replace(/[^a-z0-9]+/g, "");
  }

  function readInitialSearchQuery() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return "";
    }

    const raw = params.get("q") || params.get("query") || params.get("search") || "";
    return String(raw || "").trim();
  }

  function readInitialSortKey() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return "recommended";
    }

    const requested = normalizeText(params.get("sort") || params.get("order") || "recommended");
    const aliases = {
      recomendados: "recommended",
      recomendado: "recommended",
      recommended: "recommended",
      "price-asc": "price-asc",
      "price-desc": "price-desc"
    };
    const normalized = aliases[requested] || requested;
    return SORT_OPTIONS.some((entry) => entry.key === normalized) ? normalized : "recommended";
  }

  function readInitialPriceValue(key) {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return "";
    }
    const raw = params.get(key);
    if (raw == null || String(raw).trim() === "") return "";
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? String(value) : "";
  }

  function hasInitialQueryFlag(key, expected) {
    try {
      const value = normalizeText(new URLSearchParams(window.location.search || "").get(key) || "");
      return value === normalizeText(expected);
    } catch (_error) {
      return false;
    }
  }

  function readInitialSearchAnyTokens() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return [];
    }

    const tokens = [];
    ["q_any", "any", "keywords", "tags"].forEach((param) => {
      params.getAll(param).forEach((value) => {
        String(value || "")
          .split(/[,\|;]+/)
          .map((token) => normalizeText(token))
          .filter(Boolean)
          .forEach((token) => tokens.push(token));
      });
    });

    return Array.from(new Set(tokens));
  }

  function readInitialSearchExcludeTokens() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return [];
    }

    const tokens = [];
    ["q_not", "exclude", "exclude_keywords", "exclude_tags"].forEach((param) => {
      params.getAll(param).forEach((value) => {
        String(value || "")
          .split(/[,\|;]+/)
          .map((token) => normalizeText(token))
          .filter(Boolean)
          .forEach((token) => tokens.push(token));
      });
    });

    return Array.from(new Set(tokens));
  }

  function readInitialCategoryFilterKeys() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return [];
    }

    const keys = [];
    ["categories", "categoria", "categorias", "category", "cat"].forEach((param) => {
      params.getAll(param).forEach((value) => {
        String(value || "")
          .split(",")
          .map((token) => token.trim())
          .filter(Boolean)
          .forEach((token) => {
            const normalized = normalizeCategoryFilterValue(token);
            if (normalized) keys.push(normalized);
          });
      });
    });

    return Array.from(new Set(keys));
  }

  function readInitialTypeFilterKeys() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return [];
    }

    const keys = [];
    ["types", "type", "tipos", "tipo"].forEach((param) => {
      params.getAll(param).forEach((value) => {
        String(value || "")
          .split(",")
          .map((token) => token.trim())
          .filter(Boolean)
          .forEach((token) => {
            const normalized = normalizeTypeFilterValue(token);
            if (normalized) keys.push(normalized);
          });
      });
    });

    return Array.from(new Set(keys));
  }

  function readInitialSeasonFilterKeys() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return [];
    }

    const keys = [];
    ["seasons", "season", "temporada", "temp"].forEach((param) => {
      params.getAll(param).forEach((value) => {
        String(value || "")
          .split(",")
          .map((token) => token.trim())
          .filter(Boolean)
          .forEach((token) => {
            const normalized = normalizeSeasonFilterValue(token);
            if (normalized) keys.push(normalized);
          });
      });
    });

    return Array.from(new Set(keys));
  }

  function readInitialMaterialFilterKeys() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return [];
    }
    return Array.from(new Set(params.getAll("material")
      .flatMap((value) => String(value || "").split(","))
      .map((value) => normalizeText(value))
      .filter((value) => value === "lycra")));
  }

  function readInitialEditorialCollection() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return "";
    }
    const key = normalizeText(params.get("collection") || "");
    return key === "elegance" ? key : "";
  }

  function readInitialSectionFilterKeys() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return [];
    }

    const keys = [];
    ["sections", "section", "secciones", "seccion"].forEach((param) => {
      params.getAll(param).forEach((value) => {
        String(value || "")
          .split(",")
          .map((token) => token.trim())
          .filter(Boolean)
          .forEach((token) => {
            const normalized = normalizeSectionFilterValue(token);
            if (normalized) keys.push(normalized);
          });
      });
    });

    return Array.from(new Set(keys));
  }

  function readInitialSizeFilterKeys() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return [];
    }

    const keys = [];
    ["sizes", "size", "talles", "talle", "edad", "edades"].forEach((param) => {
      params.getAll(param).forEach((value) => {
        String(value || "")
          .split(",")
          .map((token) => token.trim())
          .filter(Boolean)
          .forEach((token) => {
            const normalized = normalizeSizeFilterValue(token);
            if (normalized) keys.push(normalized);
          });
      });
    });

    return Array.from(new Set(keys));
  }

  function readInitialAudienceFilterKeys() {
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch (_error) {
      return [];
    }

    const keys = [];
    ["audiencia", "audience"].forEach((param) => {
      params.getAll(param).forEach((value) => {
        String(value || "")
          .split(",")
          .map((token) => token.trim())
          .filter(Boolean)
          .forEach((token) => {
            const normalized = normalizeAudienceFilterValue(token);
            if (normalized) keys.push(normalized);
          });
      });
    });

    return Array.from(new Set(keys));
  }

  function applyAudienceFilter(keys) {
    if (!keys.length) return;
    const audienceKey = keys[0];
    state.selected.audiences.add(audienceKey);
    setOptionLabel("audiences", audienceKey, audienceKey === "nina" ? "Niña" : "Niño");
  }

  function applySectionFilter(keys) {
    if (!keys.length || (state.scope !== "catalogo" && state.scope !== "novedades")) return;
    const availableSections = new Set(SECTION_OPTIONS.map((option) => option.key));
    const sectionKeys = state.catalogView.sectionKeys.length ? state.catalogView.sectionKeys : keys;
    sectionKeys.forEach((key) => {
      if (availableSections.has(key)) state.selected.sections.add(key);
    });
  }

  function applyCategoryFilter(keys) {
    if (!keys.length) return;
    const availableCategories = new Set(collectCategoryOptions(state.products).map((option) => option.key));
    keys.forEach((key) => {
      if (availableCategories.has(key)) state.selected.categories.add(key);
    });
  }

  function applyTypeFilter(keys) {
    if (!keys.length) return;
    const availableTypes = new Map();
    state.products.forEach((product) => {
      const key = normalizeTypeFilterValue(product?.typeKey ? product.typeKey : product?.type);
      if (key && !availableTypes.has(key)) availableTypes.set(key, product.typeLabel || toStartCase(product.type || key));
    });
    keys.forEach((key) => {
      if (!availableTypes.has(key)) return;
      state.selected.types.add(key);
      setOptionLabel("types", key, availableTypes.get(key));
    });
  }

  function applySeasonFilter(keys) {
    if (!keys.length) return;
    const availableSeasons = new Set(SEASON_OPTIONS.map((option) => option.key));
    keys.forEach((key) => {
      if (availableSeasons.has(key)) state.selected.seasons.add(key);
    });
  }

  function applySizeFilter(keys) {
    if (!keys.length) return;
    let sizeSource = state.products.slice();
    if (state.scope === "catalogo" || state.scope === "novedades") {
      const selectedSection = Array.from(state.selected.sections)[0] || "";
      if (!selectedSection) return;
      sizeSource = state.products.filter((product) => product.section === selectedSection);
    }
    const availableSizes = new Set(collectSizes(sizeSource, { includeBase: false }).map((value) => String(value)));
    keys.forEach((key) => {
      const normalized = String(key);
      if (!availableSizes.has(normalized)) return;
      state.selected.sizes.add(normalized);
      setOptionLabel("sizes", normalized, normalized);
    });
  }

  function applyInitialFiltersFromQuery() {
    const requestedAudiences = readInitialAudienceFilterKeys();
    const requestedSections = readInitialSectionFilterKeys();
    const requestedCategories = readInitialCategoryFilterKeys();
    const requestedTypes = readInitialTypeFilterKeys();
    const requestedSeasons = readInitialSeasonFilterKeys();
    const requestedMaterials = readInitialMaterialFilterKeys();
    const requestedSizes = readInitialSizeFilterKeys();
    const requestedSale = hasInitialQueryFlag("sale", "1") || normalizeText(readInitialSearchQuery()) === "oferta";
    state.priceMin = readInitialPriceValue("price_min");
    state.priceMax = readInitialPriceValue("price_max");
    if (requestedSale) state.selected.sale.add("1");
    applyAudienceFilter(requestedAudiences);
    applySectionFilter(requestedSections);
    applyCategoryFilter(requestedCategories);
    applyTypeFilter(requestedTypes);
    applySeasonFilter(requestedSeasons);
    requestedMaterials.forEach((value) => state.selected.materials.add(value));
    applySizeFilter(requestedSizes);
  }

  function applyInitialSearchFromQuery() {
    const searchQuery = readInitialSearchQuery();
    const isOfferQuery = normalizeText(searchQuery) === "oferta";
    state.searchQueryRaw = isOfferQuery ? "" : searchQuery;
    state.searchQueryNorm = isOfferQuery ? "" : normalizeText(searchQuery);
    state.searchTokens = isOfferQuery ? [] : tokenizeSearch(searchQuery);
    state.searchAnyTokens = readInitialSearchAnyTokens();
    state.searchExcludeTokens = readInitialSearchExcludeTokens();
  }

  function searchTokenMatches(token, haystack, words) {
    return haystack.includes(token) || words.some((word) => word.startsWith(token));
  }

  function matchesSearchQuery(product) {
    if (!state.searchQueryNorm && !state.searchAnyTokens.length && !state.searchExcludeTokens.length) return true;
    if (!product) return false;
    const fields = [
      product.name, product.type, product.typeLabel, product.badge,
      product.featuredBadge, product.section, product.sectionLabel, product.categoryKey,
      product.searchText,
      ...(Array.isArray(product.colors) ? product.colors.map((entry) => entry?.name).filter(Boolean) : [])
    ];
    const haystack = normalizeText(fields.join(" "));
    const compactHaystack = compactSearch(haystack);
    const compactQuery = compactSearch(state.searchQueryNorm);
    const words = haystack.split(/[^a-z0-9]+/).filter(Boolean);
    const matchesMainQuery = !state.searchQueryNorm
      || (compactQuery && compactHaystack.includes(compactQuery))
      || state.searchTokens.every((token) => searchTokenMatches(token, haystack, words));
    const matchesAny = !state.searchAnyTokens.length
      || state.searchAnyTokens.some((token) => searchTokenMatches(token, haystack, words));
    const hasExcluded = state.searchExcludeTokens.some((token) => searchTokenMatches(token, haystack, words));
    return Boolean(matchesMainQuery && matchesAny && !hasExcluded);
  }

  function normalizeStatus(rawStatus) {
    const key = normalizeText(rawStatus);
    if (!key || key.includes("unknown") || key.includes("consult")) return "unknown";
    if (key.includes("sin") || key.includes("agot") || key.includes("out") || key.includes("unavail")) return "out";
    if (key.includes("low") || key.includes("poco") || key.includes("por")) return "low";
    if (key.includes("available") || key.includes("disponible") || key.includes("stock")) return "available";
    return "unknown";
  }

  function getRawImageMap(product) {
    return typeof imageUtils.getProductLegacyImageMap === "function"
      ? imageUtils.getProductLegacyImageMap(product)
      : null;
  }

  function getRawImageList(product) {
    return typeof imageUtils.getProductImageList === "function"
      ? imageUtils.getProductImageList(product)
      : [];
  }

  function thumbSetFromSources(src, fallbackSrc, avifSrc) {
    const primary = String(src || "").trim();
    const ext = typeof imageUtils.extension === "function" ? imageUtils.extension(primary) : "";
    const avif = String(avifSrc || "").trim();
    const fallback = String(fallbackSrc || "").trim()
      || (typeof imageUtils.fallbackRasterPath === "function" ? imageUtils.fallbackRasterPath(primary) : primary);
    const derivedWebp = typeof imageUtils.replaceExtension === "function" ? imageUtils.replaceExtension(primary, "webp") : primary;
    const derivedAvif = "";
    const webp = /\.webp$/i.test(primary) ? primary : (ext && ext !== "avif" ? derivedWebp : "");
    const modernAvif = /\.avif$/i.test(primary) ? primary : (avif || derivedAvif);
    const resolvedFallback = ext === "webp" || ext === "avif"
      ? ((typeof imageUtils.fallbackRasterPath === "function" ? imageUtils.fallbackRasterPath(primary) : fallback) || fallback)
      : (primary || fallback || PLACEHOLDER);

    return {
      src: resolvedFallback,
      fallbackSrc: resolvedFallback,
      webpSrc: webp,
      avifSrc: modernAvif
    };
  }

  function resolveThumbSet(product, color) {
    if (typeof imageUtils.getProductThumbSet === "function") {
      const resolved = imageUtils.getProductThumbSet(product, color);
      if (resolved && (resolved.src || resolved.webpSrc || resolved.avifSrc)) {
        return {
          src: resolved.src || resolved.originalSrc || PLACEHOLDER,
          fallbackSrc: resolved.fallbackSrc || resolved.src || resolved.originalSrc || PLACEHOLDER,
          webpSrc: resolved.webpSrc || "",
          avifSrc: resolved.avifSrc || "",
          originalSrc: resolved.originalSrc || resolved.src || PLACEHOLDER
        };
      }
    }
    const primaryImage = String(product?.image || "").trim() || PLACEHOLDER;
    return thumbSetFromSources(primaryImage, primaryImage, "");
  }

  function statusFromSizes(sizes) {
    if (!Array.isArray(sizes) || !sizes.length) return "unknown";
    let available = 0;
    let low = 0;
    let unknown = 0;

    sizes.forEach((entry) => {
      const status = normalizeStatus(entry?.status);
      if (status === "available") available += 1;
      if (status === "low") {
        available += 1;
        low += 1;
      }
      if (status === "unknown") unknown += 1;
    });

    if (unknown > 0) return "unknown";
    if (available === 0) return "out";
    if (low > 0) return "low";
    return "available";
  }

  function buildColors(product) {
    const entries = typeof imageUtils.resolveProductColorEntries === "function"
      ? imageUtils.resolveProductColorEntries(product)
      : [];
    const fallbackImage = (typeof imageUtils.getProductMainImage === "function"
      ? imageUtils.getProductMainImage(product)
      : String(product?.image || "").trim()) || PLACEHOLDER;

    if (!entries.length) {
      return [{
        key: "unico",
        name: "Unico",
        hex: "#dddddd",
        image: fallbackImage,
        thumb: typeof imageUtils.getThumbPath === "function" ? imageUtils.getThumbPath(fallbackImage) : fallbackImage,
        swatch: typeof imageUtils.getSwatchPath === "function" ? imageUtils.getSwatchPath(fallbackImage) : fallbackImage,
        thumbFallback: fallbackImage,
        thumbAvif: ""
      }];
    }

    return entries.map((entry) => {
      const name = String(entry && (entry.name || entry.value) || "Unico").trim() || "Unico";
      const key = normalizeText(name) || "unico";
      const resolvedImage = (typeof imageUtils.getColorImage === "function"
        ? imageUtils.getColorImage(entry, product)
        : String(entry?.image || "").trim()) || fallbackImage;
      const thumb = String(entry?.thumb || "").trim()
        || (typeof imageUtils.getThumbPath === "function" ? imageUtils.getThumbPath(resolvedImage) : "");
      const explicitSwatch = String(entry && (entry.swatch || entry.swatchImage) || "").trim();
      const swatch = explicitSwatch
        ? (typeof imageUtils.getSwatchPath === "function" ? imageUtils.getSwatchPath(explicitSwatch) : explicitSwatch)
        : (typeof imageUtils.getSwatchPath === "function" ? imageUtils.getSwatchPath(resolvedImage) : thumb);
      const thumbFallback = String(entry?.thumbFallback || "").trim()
        || resolvedImage;
      const thumbAvif = String(entry?.thumbAvif || "").trim();
      return {
        ...entry,
        key,
        name,
        hex: entry?.hex ? entry.hex : (RAW_COLOR_FALLBACK_HEX[key] || "#d9d4da"),
        image: resolvedImage,
        thumb,
        swatch,
        thumbFallback,
        thumbAvif
      };
    });
  }

  function buildSizes(product) {
    const list = [];
    const seen = new Set();
    const source = Array.isArray(product?.sizes) ? product.sizes : [];

    source.forEach((entry) => {
      const value = String((entry?.size) || entry || "").trim();
      if (!value || seen.has(value)) return;
      seen.add(value);
      list.push({
        value,
        status: normalizeStatus(entry?.status)
      });
    });

    return list;
  }

  function normalizeProductColors(raw) {
    const rawColors = buildColors(raw);
    const colorNormalizer = window.romixProductCard && typeof window.romixProductCard.uniqueColorEntries === "function"
      ? window.romixProductCard.uniqueColorEntries
      : null;
    return colorNormalizer ? colorNormalizer(rawColors) : rawColors;
  }

  function getProductSaleInfo(raw) {
    if (typeof pricing.getSaleInfo === "function") return pricing.getSaleInfo(raw);
    return {
      currentPrice: Number((raw && (raw.price || raw.base_price || raw.basePrice)) || 0),
      originalPrice: Number((raw && (raw.originalPrice || raw.compare_at_price || raw.compareAtPrice)) || 0)
    };
  }

  function resolveProductMedia(raw, colors) {
    const galleryImages = getRawImageList(raw);
    const rawImageMap = getRawImageMap(raw);
    const coverImage = (typeof imageUtils.getProductMainImage === "function" ? imageUtils.getProductMainImage(raw) : "")
      || (colors[0] && colors[0].image)
      || galleryImages[0]
      || raw?.image
      || PLACEHOLDER;
    const rawThumbnail = String(raw?.thumbnail || "").trim();
    const rawThumbnailFallback = String(raw?.thumbnailFallback || "").trim();
    const rawThumbnailAvif = String(raw?.thumbnailAvif || "").trim();
    const generatedThumb = typeof imageUtils.getThumbPath === "function" && coverImage !== PLACEHOLDER
      ? imageUtils.getThumbPath(coverImage)
      : "";
    return {
      galleryImages,
      rawImageMap,
      coverImage,
      coverThumb: rawThumbnail || (colors[0] && colors[0].thumb) || generatedThumb || coverImage,
      coverThumbFallback: rawThumbnailFallback || (colors[0] && colors[0].thumbFallback) || coverImage,
      rawThumbnailAvif
    };
  }

  function collectSearchText(value) {
    if (value == null) return [];
    if (Array.isArray(value)) return value.flatMap(collectSearchText);
    if (typeof value === "string" || typeof value === "number") return [String(value)];
    if (typeof value === "object") return Object.values(value).flatMap(collectSearchText);
    return [];
  }

  function normalizeProduct(raw) {
    const section = normalizeSection(raw?.section);
    const name = String((raw?.name) || "Producto ROMIX").trim();
    const typeRaw = String((raw?.type) || (raw?.category) || "Indumentaria").trim();
    const typeLabel = titleCase(typeRaw);
    const typeKey = normalizeTypeFilterValue(typeRaw);
    const categoryKey = categoryKeyFromType(typeRaw);
    const sizes = buildSizes(raw);
    const colors = normalizeProductColors(raw);
    const registeredColorCount = colors.length;
    const filterColorKeys = Array.from(new Set(colors.map((entry) => normalizeColorToFilterKey(entry.name)).filter(Boolean)));
    const seasonKey = normalizeSeason(raw?.season, name);
    const baseStock = raw?.stockStatus ? normalizeStatus(raw.stockStatus) : "";
    const media = resolveProductMedia(raw, colors);
    const { galleryImages, rawImageMap, coverImage, coverThumb, coverThumbFallback, rawThumbnailAvif } = media;
    const saleInfo = getProductSaleInfo(raw);

    return {
      id: String((raw?.id) || (section + "-" + slugify(name))),
      slug: slugify(name),
      name,
      section,
      sectionLabel: sectionLabel(section),
      type: typeRaw,
      typeKey,
      typeLabel,
      categoryKey,
      image: coverImage,
      thumb: coverThumb || coverImage,
      thumbFallback: coverThumbFallback || coverThumb || coverImage,
      thumbnail: coverThumb || coverImage,
      thumbnailFallback: coverThumbFallback || coverThumb || coverImage,
      thumbnailAvif: rawThumbnailAvif || (colors[0] && colors[0].thumbAvif) || "",
      imageMap: rawImageMap,
      images: galleryImages,
      hoverImage: String((raw?.hoverImage) || "").trim(),
      backImage: String((raw?.backImage) || "").trim(),
      secondaryImage: String((raw?.secondaryImage) || "").trim(),
      imageBack: String((raw?.imageBack) || "").trim(),
      price: saleInfo.currentPrice,
      originalPrice: saleInfo.originalPrice,
      priceByGroup: raw?.priceByGroup && typeof raw.priceByGroup === "object" ? raw.priceByGroup : null,
      specialSizes: Array.isArray(raw?.specialSizes) ? raw.specialSizes : [],
      specialSizes2: Array.isArray(raw?.specialSizes2) ? raw.specialSizes2 : [],
      superSpecialSizes: Array.isArray(raw?.superSpecialSizes) ? raw.superSpecialSizes : [],
      badge: String((raw?.badge) || "").trim(),
      featuredBadge: String((raw?.featuredBadge) || "").trim(),
      seasonKey,
      featured: raw?.featured === true,
      searchText: [
        raw?.description, raw?.shortDescription, raw?.longDescription,
        raw?.material, raw?.materials, raw?.fabric, raw?.composition
      ].flatMap(collectSearchText).join(" "),
      colors,
      registeredColorCount,
      filterColorKeys,
      sizes,
      stockByColor: raw?.stockByColor && typeof raw.stockByColor === "object" ? raw.stockByColor : null,
      inventory: raw?.inventory && typeof raw.inventory === "object" ? raw.inventory : null,
      stockStatus: baseStock || statusFromSizes(sizes)
    };
  }

  function getProductCardSaleInfo(product) {
    if (!product || typeof pricing.getSaleInfo !== "function") return null;
    const entries = typeof pricing.getCardPriceEntries === "function"
      ? pricing.getCardPriceEntries(product)
      : [];
    const prices = entries.map((entry) => Number(entry.value)).filter((value) => Number.isFinite(value) && value > 0);
    const cardPrice = prices.length ? Math.min(...prices) : Number(product.price);
    return pricing.getSaleInfo(product, cardPrice);
  }

  function isProductOffer(product) {
    const saleInfo = getProductCardSaleInfo(product);
    return Boolean(saleInfo && saleInfo.isOnSale);
  }

  function badgePresentation(value) {
    const label = String(value || "").trim();
    const normalized = normalizeText(label);
    if (!label) return { label: "", icon: "" };
    if (normalized.includes("vendido")) return { label: "Lo más vendido", icon: "Star" };
    if (normalized.includes("nuevo") || normalized.includes("novedad")) return { label: "Nuevo", icon: "Sparkles" };
    if (normalized.includes("oferta")) return { label: "Oferta", icon: "Tag" };
    return { label, icon: "" };
  }

  async function loadProducts() {
    if (window.romixProductsStore && typeof window.romixProductsStore.load === "function") {
      const data = await window.romixProductsStore.load();
      return Array.isArray(data) ? data.filter((product) => product && product.visible !== false) : [];
    }

    const response = await fetch(new URL(DATA_URL, document.baseURI));
    const text = await response.text();
    const parsed = parseJsonText(text);
    return (Array.isArray(parsed) ? parsed : []).filter((product) => product && product.visible !== false);
  }

  function productsByScope(list, scope) {
    if (scope === "mujer") {
      return list.filter((item) => item.section === "mujer");
    }
    if (scope === "hombre") {
      return list.filter((item) => item.section === "hombre");
    }
    if (scope === "ninos") {
      return list.filter((item) => item.section === "ninos");
    }
    if (scope === "novedades") {
      const featured = list.filter((item) => item.featured === true);
      return featured.length ? featured : list.slice(0, 20);
    }
    return list;
  }

  function collectColorOptions(list) {
    const map = new Map();
    list.forEach((product) => {
      const colors = Array.isArray(product?.colors) ? product.colors : [];
      colors.forEach((color) => {
        const name = String(color && (color.name || color.value) || "").trim();
        const key = normalizeColorToFilterKey(name);
        if (!key) return;

        if (!map.has(key)) {
          map.set(key, {
            key,
            count: 0,
            names: new Map(),
            hexes: new Map()
          });
        }

        const option = map.get(key);
        option.count += 1;
        option.names.set(name, (option.names.get(name) || 0) + 1);
        const hex = String(color && color.hex || "").trim();
        if (hex) option.hexes.set(hex, (option.hexes.get(hex) || 0) + 1);
      });
    });

    return Array.from(map.values()).map((option) => {
      const displayName = option.key === "multicolor"
        ? "Multicolor"
        : Array.from(option.names.entries()).sort((a, b) => {
            if (b[1] !== a[1]) return b[1] - a[1];
            return a[0].localeCompare(b[0], "es", { sensitivity: "base" });
          })[0][0];
      const hex = Array.from(option.hexes.entries()).sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        return a[0].localeCompare(b[0]);
      })[0];
      const swatch = option.key === "multicolor"
        ? MULTICOLOR_SWATCH
        : (hex ? hex[0] : (RAW_COLOR_FALLBACK_HEX[normalizeText(displayName)] || "#d9d4da"));
      return {
        key: option.key,
        name: displayName,
        hex: hex ? hex[0] : "",
        swatch,
        count: option.count
      };
    }).sort((a, b) => {
      const aOrder = COLOR_FILTER_ORDER.indexOf(a.key);
      const bOrder = COLOR_FILTER_ORDER.indexOf(b.key);
      if (aOrder !== bOrder) {
        if (aOrder === -1) return 1;
        if (bOrder === -1) return -1;
        return aOrder - bOrder;
      }
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name, "es", { sensitivity: "base" }) || a.key.localeCompare(b.key);
    });
  }

  function collectSizes(list, options) {
    const opts = options || {};
    const includeBase = opts.includeBase !== false;
    const values = new Set(includeBase ? SIZE_BASE : []);
    list.forEach((product) => {
      product.sizes.forEach((entry) => {
        if (entry?.value) values.add(String(entry.value));
      });
    });

    return Array.from(values).sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
  }

  function appendFilterCount(label, count) {
    if (!label || !Number.isFinite(Number(count))) return;
    const countNode = document.createElement("span");
    countNode.className = "filter-option-count";
    countNode.textContent = "(" + Number(count) + ")";
    countNode.setAttribute("aria-label", Number(count) + " productos");
    label.appendChild(countNode);
  }

  function collectCategoryOptions(list) {
    const predefinedOrder = new Map(CATEGORY_OPTIONS.map((entry, index) => [entry.key, index]));
    const predefinedLabels = new Map(CATEGORY_OPTIONS.map((entry) => [entry.key, entry.label]));
    const map = new Map();

    list.forEach((product) => {
      const key = String(product?.categoryKey ? product.categoryKey : "").trim();
      if (!key) return;

      if (!map.has(key)) {
        const knownLabel = predefinedLabels.get(key);
        const derivedLabel = toStartCase(product?.typeLabel ? product.typeLabel : key);
        map.set(key, {
          key,
          label: knownLabel || derivedLabel || toStartCase(key),
          count: 0,
          order: predefinedOrder.has(key) ? predefinedOrder.get(key) : Number.MAX_SAFE_INTEGER
        });
      }

      map.get(key).count += 1;
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      if (b.count !== a.count) return b.count - a.count;
      return a.label.localeCompare(b.label, "es", { sensitivity: "base" });
    });
  }

  function detailUrl(product) {
    if (window.romixProductUrl) return window.romixProductUrl.detailHref(product);
    const id = encodeURIComponent(product.id || product.slug);
    const slug = encodeURIComponent(product.slug || slugify(product.name));
    const name = encodeURIComponent(product.name || "");
    return "product.html?id=" + id + "&slug=" + slug + "&name=" + name;
  }

  function getFirstColor(product) {
    return (product.colors && product.colors[0]) || { key: "unico", name: "Unico", image: product.image || PLACEHOLDER };
  }

  function showToast(message) {
    const toast = document.getElementById("catalog-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (showToast.timer) clearTimeout(showToast.timer);
    showToast.timer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2100);
  }

  function renderSummary() {
    const target = document.getElementById("products-summary");
    if (!target) return;
    const searchSummary = document.getElementById("search-results-summary");
    if (state.scope === "catalogo" && state.searchQueryRaw) {
      const count = state.view.length;
      target.hidden = true;
      if (searchSummary) {
        searchSummary.textContent = count === 1 ? "1 producto encontrado" : count + " productos encontrados";
        searchSummary.hidden = false;
      }
      return;
    }
    target.hidden = false;
    if (searchSummary) searchSummary.hidden = true;
    target.innerHTML = "<strong>" + state.view.length + "</strong> resultados";
  }

  function ensureLoadMoreControls() {
    const grid = document.getElementById("product-grid");
    if (!grid || !grid.parentElement) return null;

    let wrap = document.getElementById("catalog-load-more-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "catalog-load-more-wrap";
      wrap.className = "catalog-load-more";
      const button = document.createElement("button");
      button.id = "catalog-load-more-btn";
      button.type = "button";
      button.className = "catalog-load-more-btn romix-btn romix-btn--secondary romix-btn--lg";
      button.addEventListener("click", function () {
        state.visibleCount = Math.min(state.visibleCount + getLoadMoreStep(), state.view.length);
        renderGrid();
      });
      wrap.appendChild(button);
      grid.parentElement.appendChild(wrap);
    }

    return {
      wrap,
      button: wrap.querySelector("button")
    };
  }

  function updateLoadMoreControls() {
    const controls = ensureLoadMoreControls();
    if (!controls || !controls.wrap || !controls.button) return;

    const visible = Math.min(state.visibleCount, state.view.length);
    const remaining = Math.max(0, state.view.length - visible);
    controls.wrap.hidden = remaining <= 0;
    controls.button.hidden = remaining <= 0;
    const step = getLoadMoreStep();
    controls.button.textContent = remaining > step ? "Ver " + step + " más" : "Ver más";
  }

  function buildSortSelect(id, extraClassName) {
    const select = document.createElement("select");
    select.id = id;
    select.className = "products-sort-select" + (extraClassName ? " " + extraClassName : "");
    select.setAttribute("aria-label", "Ordenar productos");
    select.dataset.sortControl = "true";

    SORT_OPTIONS.forEach((option) => {
      const item = document.createElement("option");
      item.value = option.key;
      item.textContent = option.label;
      select.appendChild(item);
    });

    select.value = state.sortBy;
    return select;
  }

  function syncSortControlValues(source) {
    document.querySelectorAll("[data-sort-control='true']").forEach((control) => {
      if (control === source) return;
      control.value = state.sortBy;
    });
  }

  function ensureMobileFilterTrigger() {
    const openBtn = document.getElementById("open-filters");
    const heading = document.getElementById("page-title");
    if (!openBtn && !heading) return;

    const triggerMarkup =
      '<span class="filters-open-btn-icon" aria-hidden="true">' + iconMarkup("SlidersHorizontal", { size: "sm" }) + '</span>' +
      '<span class="filters-open-btn-text">Filtrar y ordenar</span>' +
      '<span class="filters-open-btn-chevron" aria-hidden="true">' +
        iconMarkup("ChevronDown", { size: "sm" }) +
      '</span>';

    if (openBtn && openBtn.dataset.mobileReady !== "1") {
      openBtn.dataset.mobileReady = "1";
      openBtn.setAttribute("aria-label", "Filtrar y ordenar");
      openBtn.setAttribute("aria-controls", "filters-sidebar");
      openBtn.setAttribute("aria-expanded", "false");
      openBtn.innerHTML = triggerMarkup;
    }

    if (!heading) return;

    let mobileTrigger = document.getElementById("catalog-mobile-filter-trigger");
    if (!mobileTrigger) {
      mobileTrigger = document.createElement("button");
      mobileTrigger.type = "button";
      mobileTrigger.id = "catalog-mobile-filter-trigger";
      mobileTrigger.className = "catalog-mobile-filter-trigger romix-btn romix-btn--outline";
      mobileTrigger.setAttribute("aria-label", "Filtrar y ordenar");
      mobileTrigger.setAttribute("aria-controls", "filters-sidebar");
      mobileTrigger.setAttribute("aria-expanded", "false");
      mobileTrigger.innerHTML = triggerMarkup;
    }

    const headingRow = heading.closest(".catalog-title-row");
    const header = heading.closest(".catalog-header");
    if (headingRow && header && headingRow.nextSibling !== mobileTrigger) {
      header.insertBefore(mobileTrigger, headingRow.nextSibling);
    } else if (!headingRow && heading.nextSibling !== mobileTrigger) {
      heading.parentNode.insertBefore(mobileTrigger, heading.nextSibling);
    }
  }

  function getSingleSelectedValue(group) {
    const selectedSet = state.selected[group];
    if (!(selectedSet instanceof Set) || selectedSet.size !== 1) return "";
    return Array.from(selectedSet)[0] || "";
  }

  function getBreadcrumbSectionLabel() {
    if (state.scope === "catalogo") {
      if (hasInitialQueryFlag("sale", "1") || normalizeText(readInitialSearchQuery()) === "oferta") return "Ofertas";
      const sectionValue = getSingleSelectedValue("sections");
      if (sectionValue) return getOptionLabel("sections", sectionValue);
      return "Catálogo";
    }

    const pageConfig = PAGE_CONFIG[state.scope] || PAGE_CONFIG.catalogo;
    return pageConfig.title || "Catálogo";
  }

  function renderBreadcrumb() {
    const main = document.getElementById("main-content");
    const heading = document.getElementById("page-title");
    if (!main || !heading) return;

    let breadcrumb = document.getElementById("catalog-breadcrumb");
    if (!breadcrumb) {
      breadcrumb = document.createElement("nav");
      breadcrumb.id = "catalog-breadcrumb";
      breadcrumb.className = "catalog-breadcrumb";
      breadcrumb.setAttribute("aria-label", "Breadcrumb");
      const slot = main.querySelector(".catalog-breadcrumb-slot");
      if (slot) slot.appendChild(breadcrumb);
      else main.insertBefore(breadcrumb, heading);
    }

    const backHref = state.scope === "catalogo" ? "index.html" : "catalogo.html";
    const backLabel = state.scope === "catalogo" ? "Volver al inicio" : "Volver al catálogo";
    const back = document.createElement("a");
    back.className = "catalog-breadcrumb-back";
    back.href = backHref;
    back.setAttribute("aria-label", backLabel);
    back.innerHTML = '<span class="catalog-breadcrumb-back-arrow" aria-hidden="true">&#8592;</span><span>Atrás</span>';

    const parts = [{ label: "Inicio", href: "index.html" }];
    const sectionLabel = getBreadcrumbSectionLabel();
    if (sectionLabel) parts.push({ label: sectionLabel });

    const categoryValue = getSingleSelectedValue("categories");
    if (categoryValue) {
      parts.push({ label: getOptionLabel("categories", categoryValue) });
    }

    const audienceValue = getSingleSelectedValue("audiences");
    if (audienceValue) {
      parts.push({ label: getOptionLabel("audiences", audienceValue) });
    }

    const currentLabel = heading.textContent.trim();
    if (currentLabel) parts.push({ label: currentLabel, current: true });

    breadcrumb.innerHTML = "";
    breadcrumb.appendChild(back);

    const trail = document.createElement("span");
    trail.className = "catalog-breadcrumb-trail";
    parts.forEach((part, index) => {
      if (index > 0) {
        const sep = document.createElement("span");
        sep.className = "catalog-breadcrumb-sep";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "/";
        trail.appendChild(sep);
      }
      const node = part.href ? document.createElement("a") : document.createElement("span");
      if (part.href) node.href = part.href;
      node.textContent = part.label;
      if (part.current) node.className = "catalog-breadcrumb-current";
      trail.appendChild(node);
    });
    breadcrumb.appendChild(trail);

    ensureMobileFilterTrigger();
  }

  function compareOriginalOrder(a, b) {
    const aRank = Number.isFinite(a && a.sortRank) ? a.sortRank : 0;
    const bRank = Number.isFinite(b && b.sortRank) ? b.sortRank : 0;
    return aRank - bRank;
  }

  function sortProductsView() {
    if (state.sortBy === "recommended" && state.scope === "catalogo" && typeof window.catalogDefaultSort === "function") {
      state.view = window.catalogDefaultSort(state.view);
      return;
    }

    if (state.sortBy === "recommended" && typeof window.recommendedSort === "function") {
      state.view = window.recommendedSort(state.view);
      return;
    }

    state.view.sort(function (a, b) {
      if (state.sortBy === "price-asc") {
        if (a.price !== b.price) return a.price - b.price;
        return compareOriginalOrder(a, b);
      }
      if (state.sortBy === "price-desc") {
        if (a.price !== b.price) return b.price - a.price;
        return compareOriginalOrder(a, b);
      }
      return compareOriginalOrder(a, b);
    });
  }

  function ensureSortControl() {
    const topBar = document.querySelector(".products-top");
    const sidebarScroll = document.querySelector(".filters-scroll");
    let controls = [];

    if (topBar) {
      let select = document.getElementById("products-sort");
      if (!select) {
        const wrapper = document.createElement("label");
        wrapper.className = "products-sort";
        wrapper.setAttribute("for", "products-sort");

        const text = document.createElement("span");
        text.className = "products-sort-label";
        text.textContent = "Ordenar por";

        select = buildSortSelect("products-sort");
        wrapper.appendChild(text);
        wrapper.appendChild(select);

        const openBtn = document.getElementById("open-filters");
        if (openBtn && Array.from(topBar.children).includes(openBtn)) topBar.insertBefore(wrapper, openBtn);
        else topBar.appendChild(wrapper);
      }

      select.value = state.sortBy;
      controls.push(select);
    }

    if (sidebarScroll) {
      let mobileSelect = document.getElementById("products-sort-mobile");
      if (!mobileSelect) {
        const mobileGroup = document.createElement("section");
        mobileGroup.className = "filters-group mobile-sort-group";
        mobileGroup.setAttribute("aria-labelledby", "mobile-sort-title");

        const title = document.createElement("h3");
        title.id = "mobile-sort-title";
        title.className = "mobile-sort-title";
        title.textContent = "ORDENAR";

        mobileSelect = buildSortSelect("products-sort-mobile", "mobile-sort-select");

        mobileGroup.appendChild(title);
        mobileGroup.appendChild(mobileSelect);
        sidebarScroll.insertBefore(mobileGroup, sidebarScroll.firstChild);
      }

      mobileSelect.value = state.sortBy;
      controls.push(mobileSelect);
    }

    ensureMobileFilterTrigger();
    return controls;
  }

  function renderGrid() {
    const grid = document.getElementById("product-grid");
    if (!grid) return;
    const allowVariantPreview = state.scope === "catalogo" || state.scope === "mujer" || state.scope === "hombre" || state.scope === "ninos" || state.scope === "novedades";
    grid.innerHTML = "";

    if (!state.view.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      if (state.searchQueryRaw) {
        const heading = document.createElement("h2");
        heading.textContent = "No encontramos productos para \"" + state.searchQueryRaw + "\"";
        const message = document.createElement("p");
        message.textContent = "Probá con otra palabra o explorá nuestro catálogo completo.";
        const link = document.createElement("a");
        link.className = "romix-btn romix-btn--outline";
        link.href = "catalogo.html";
        link.textContent = "Ver catálogo completo";
        empty.append(heading, message, link);
      } else {
        empty.textContent = "No hay productos para los filtros seleccionados.";
      }
      grid.appendChild(empty);
      renderSummary();
      updateLoadMoreControls();
      return;
    }

    const visibleProducts = state.view.slice(0, state.visibleCount);

    visibleProducts.forEach((product, index) => {
      const card = document.createElement("article");
      card.className = "product-card romix-product-card";
      const saleInfo = getProductCardSaleInfo(product);
      const isOnSale = Boolean(saleInfo && saleInfo.isOnSale);
      if (isOnSale) card.classList.add("product-card--sale");
      const productDetailUrl = detailUrl(product);
      card.setAttribute("role", "link");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-label", "Ver detalles de " + product.name);

      function isInteractiveTarget(target) {
        return !!(target && target.closest("a, button, input, select, textarea, label"));
      }

      card.addEventListener("click", function (event) {
        if (isInteractiveTarget(event.target)) return;
        window.location.href = new URL(productDetailUrl, document.baseURI).href;
      });

      card.addEventListener("keydown", function (event) {
        if (isInteractiveTarget(event.target)) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        window.location.href = new URL(productDetailUrl, document.baseURI).href;
      });

      const thumb = document.createElement("div");
      thumb.className = "product-thumb";
      if (isOnSale) {
        const saleBadge = document.createElement("span");
        saleBadge.className = "product-sale-badge";
        saleBadge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="m3.5 11.5 8-8H19a2 2 0 0 1 2 2V12l-8 8-9.5-8.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16.5" cy="7.5" r="1.2" fill="currentColor"/></svg><span>Oferta</span>';
        thumb.appendChild(saleBadge);
      }
      let selectedColor = getFirstColor(product);
      thumb.dataset.hoverSrc = typeof imageUtils.getProductHoverImage === "function"
        ? imageUtils.getProductHoverImage(product, selectedColor)
        : "";
      const imagePriority = getCardImagePriority(index);
      const defaultThumbSet = resolveThumbSet(product, null);
      const initialThumbSet = resolveThumbSet(product, selectedColor);
      const media = typeof imageUtils.createPicture === "function"
        ? imageUtils.createPicture({
            src: initialThumbSet.src,
            fallbackSrc: initialThumbSet.fallbackSrc,
            webpSrc: initialThumbSet.webpSrc,
            avifSrc: initialThumbSet.avifSrc,
            alt: selectedColor && selectedColor.name ? (product.name + " - " + selectedColor.name) : product.name,
            width: cardImageSize.width,
            height: cardImageSize.height,
            loading: imagePriority.loading,
            decoding: "async",
            fetchpriority: imagePriority.fetchpriority,
            sizes: CARD_IMAGE_SIZES
          })
        : null;
      const image = media ? media.img : document.createElement("img");
      const picture = media ? media.picture : null;

      function syncPictureSource(type, src) {
        if (!picture) return;
        const selector = 'source[type="' + type + '"]';
        const current = picture.querySelector(selector);
        if (!src) {
          if (current) current.remove();
          return;
        }
        if (current) {
          current.srcset = srcsetUrl(src);
          return;
        }
        const source = document.createElement("source");
        source.type = type;
        source.srcset = srcsetUrl(src);
        if (type === "image/avif") {
          picture.insertBefore(source, picture.firstChild);
          return;
        }
        const imgTag = picture.querySelector("img");
        picture.insertBefore(source, imgTag || null);
      }

      let variantRequestId = 0;

      function preloadCardImage(src) {
        if (typeof imageUtils.loadImageResource === "function") {
          return imageUtils.loadImageResource(src);
        }
        return Promise.resolve(!!String(src || "").trim());
      }

      function cardImageCandidates(colorOption, nextSet, previousVisibleSrc, allowPlaceholder) {
        const values = [
          colorOption && (colorOption.thumb || colorOption.thumbnail),
          nextSet && nextSet.src,
          nextSet && nextSet.fallbackSrc,
          colorOption && colorOption.image,
          product?.image,
          previousVisibleSrc,
          defaultThumbSet && defaultThumbSet.fallbackSrc
        ];
        if (allowPlaceholder) values.push(PLACEHOLDER);
        const seen = new Set();
        return values.map((value) => String(value || "").trim()).filter((value) => {
          if (!value || seen.has(value)) return false;
          seen.add(value);
          return true;
        });
      }

      async function setMainImage(colorOption, colorName) {
        const requestId = ++variantRequestId;
        const nextSet = resolveThumbSet(product, colorOption);
        const hasVisibleImage = thumb.classList.contains("is-loaded");
        const previousVisibleSrc = hasVisibleImage ? String(image.currentSrc || image.src || "").trim() : "";
        const candidates = cardImageCandidates(colorOption, nextSet, previousVisibleSrc, !hasVisibleImage);

        for (const candidate of candidates) {
          const loaded = await preloadCardImage(candidate);
          if (requestId !== variantRequestId) return;
          if (!loaded) continue;

          const appliedSet = candidate === nextSet.src
            ? nextSet
            : thumbSetFromSources(candidate, candidate, "");
          syncPictureSource("image/avif", appliedSet.avifSrc);
          syncPictureSource("image/webp", appliedSet.webpSrc);
          image.src = appliedSet.src || candidate;
          image.alt = colorName ? (product.name + " - " + colorName) : product.name;
          thumb.classList.add("is-loaded");
          return;
        }
        // A failed variant must leave the already visible image untouched.
      }

      image.addEventListener("load", function () {
        thumb.classList.add("is-loaded");
      });

      image.addEventListener("error", function () {
        thumb.classList.add("is-loaded");
      });

      if (!media) {
        image.loading = imagePriority.loading;
        image.decoding = "async";
        image.width = cardImageSize.width;
        image.height = cardImageSize.height;
        image.sizes = CARD_IMAGE_SIZES;
        image.setAttribute("fetchpriority", imagePriority.fetchpriority);
        thumb.appendChild(image);
      } else {
        thumb.appendChild(picture);
      }

      setMainImage(selectedColor, selectedColor && selectedColor.name).catch(function (error) {
        console.warn("No se pudo cargar la imagen del producto", product.id, error);
      });

      const body = document.createElement("div");
      body.className = "product-body";

      let thumbs = null;
      let activateVariantPreview = null;
      let restoreVariantPreview = null;
      if (allowVariantPreview && Array.isArray(product.colors) && product.colors.length > 0) {
        const variantControls = [];

        function activateVariant(index, color) {
          selectedColor = color;
          variantControls.forEach((control) => {
            const active = Number(control.dataset.variantIndex) === index;
            control.classList.toggle("is-active", active);
            control.setAttribute("aria-pressed", active ? "true" : "false");
            control.setAttribute("aria-current", active ? "true" : "false");
          });
          setMainImage(color, color.name).catch(function (error) {
            console.warn("No se pudo cargar la imagen de la variante", product.id, color.name, error);
          });
        }

        activateVariantPreview = function (index) {
          const color = product.colors[index];
          if (color) activateVariant(index, color);
        };
        restoreVariantPreview = function () {
          const color = product.colors[0];
          if (color) activateVariant(0, color);
        };

        thumbs = document.createElement("div");
        thumbs.className = "product-variant-thumbs";
        thumbs.setAttribute("aria-label", "Miniaturas de variantes");

        product.colors.forEach((color, index) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "product-variant-thumb" + (index === 0 ? " is-active" : "");
          button.setAttribute("aria-label", "Ver variante " + color.name);
          button.setAttribute("aria-pressed", index === 0 ? "true" : "false");
            button.setAttribute("aria-current", index === 0 ? "true" : "false");
          button.title = "Ver variante " + color.name;
          button.dataset.variantIndex = String(index);
          button.dataset.variantSrc = String(color.thumb || color.thumbnail || color.image || "").trim();
          button.dataset.variantMainSrc = String(color.image || "").trim();
          button.dataset.variantHoverSrc = typeof imageUtils.getProductHoverImage === "function"
            ? imageUtils.getProductHoverImage(product, color)
            : "";
          const previewSrc = String(color.thumb || color.thumbnail || color.image || "").trim();
          if (index < 4) {
            const preview = document.createElement("img");
            preview.src = previewSrc;
            preview.alt = "Variante " + color.name;
            preview.loading = "lazy";
            preview.decoding = "async";
            preview.addEventListener("error", function () {
              const fallback = String(color.image || "").trim();
              if (fallback && preview.src !== fallback) preview.src = fallback;
            });
            button.appendChild(preview);
          } else {
            button.hidden = true;
            button.setAttribute("aria-hidden", "true");
            button.tabIndex = -1;
          }
          button.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
            activateVariant(index, color);
          });
          thumbs.appendChild(button);
          variantControls.push(button);
        });

        if (product.colors.length > 4) {
          const more = document.createElement("button");
          more.type = "button";
          more.className = "product-variant-more variant-more";
          more.textContent = "+" + Math.max(0, product.colors.length - 4);
          more.setAttribute("aria-label", "Hay " + Math.max(0, product.colors.length - 4) + " variantes adicionales");
          more.setAttribute("aria-expanded", "false");
          thumbs.appendChild(more);
        }
      }

      if (thumbs) body.appendChild(thumbs);

      const badgeInfo = isOnSale ? { label: "", icon: "" } : badgePresentation(product.badge || product.featuredBadge);
      if (badgeInfo.label) {
        const badge = document.createElement("span");
        badge.className = "product-badge product-badge--" + normalizeText(badgeInfo.label).replace(/[^a-z0-9]+/g, "-");
        badge.innerHTML = (badgeInfo.icon && typeof window.romixIcon === "function"
          ? window.romixIcon(badgeInfo.icon, { size: "sm" })
          : "") + "<span>" + badgeInfo.label + "</span>";
        body.appendChild(badge);
      }

      const name = document.createElement("a");
      name.className = "product-name";
      name.href = productDetailUrl;
      name.textContent = product.name;

      const priceRow = document.createElement("div");
      priceRow.className = "price-row";
      const priceDisplay = typeof pricing.createCardPriceDisplay === "function"
        ? pricing.createCardPriceDisplay(product, {
            currentClass: "product-price",
            currentTag: "span"
          })
        : null;

      const price = priceDisplay || document.createElement("p");
      if (!priceDisplay) {
        price.className = "product-price";
        price.textContent = formatPrice(product.price);
      }

      priceRow.appendChild(price);

      body.appendChild(name);
      body.appendChild(priceRow);

      if (product.registeredColorCount > 0) {
        const colorCount = document.createElement("p");
        colorCount.className = "product-color-count";
        colorCount.innerHTML = iconMarkup("Palette", { size: "sm" }) +
          "<span>" + product.registeredColorCount +
          (product.registeredColorCount === 1 ? " color disponible" : " colores disponibles") +
          "</span>";
        body.appendChild(colorCount);
      }

      const stockInfo = STOCK_META[product.stockStatus] || STOCK_META.unknown;
      if (stockInfo.label !== "Consultar disponibilidad") {
        const stock = document.createElement("p");
        stock.className = "stock-note " + stockInfo.css;
        stock.textContent = stockInfo.label;
        body.appendChild(stock);
      }

      card.appendChild(thumb);
      card.appendChild(body);
      if (window.romixProductCard && typeof window.romixProductCard.bind === "function") {
        window.romixProductCard.bind(card, {
          image,
          activateVariant: activateVariantPreview,
          restoreInitial: restoreVariantPreview
        });
      }
      grid.appendChild(card);
    });

    renderSummary();
    updateLoadMoreControls();
  }

  function bindStaticVariantCards(root) {
    const scope = root || document;
    scope.querySelectorAll('.product-card:not([data-romix-static-bound])').forEach((card) => {
      const image = card.querySelector('.product-thumb img');
      const controls = Array.from(card.querySelectorAll('.product-variant-thumb[data-variant-src]'));
      if (!image || !controls.length) return;
      card.dataset.romixStaticBound = 'true';
      controls.forEach((control) => {
        control.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          const nextSrc = control.getAttribute('data-variant-src');
          if (nextSrc) image.src = nextSrc;
          controls.forEach((item) => {
            const active = item === control;
            item.classList.toggle('is-active', active);
            item.setAttribute('aria-pressed', active ? 'true' : 'false');
            item.setAttribute('aria-current', active ? 'true' : 'false');
          });
        });
      });
    });
  }

  function matchFilters(product) {
    if (state.editorialCollection && typeof window.matchesEditorialCollection === "function"
      && !window.matchesEditorialCollection(product, state.editorialCollection)) return false;

    if (state.selected.audiences.size) {
      const selectedAudience = getSingleSelectedValue("audiences");
      const isNinosProduct = product.section === "ninos";
      const isNinoProduct = NINO_AUDIENCE_PRODUCT_SLUGS.has(product.slug);

      if (selectedAudience === "nino" && (!isNinosProduct || !isNinoProduct)) return false;
      if (selectedAudience === "nina" && (!isNinosProduct || isNinoProduct)) return false;
    }

    if ((state.scope === "catalogo" || state.scope === "novedades") && state.selected.sections.size) {
      if (!state.selected.sections.has(product.section)) return false;
    }

    if (state.selected.colors.size) {
      const colorKeys = Array.isArray(product.filterColorKeys) ? product.filterColorKeys : [];
      const hasColor = colorKeys.some((key) => state.selected.colors.has(key));
      if (!hasColor) return false;
    }

    if (state.selected.categories.size) {
      if (!state.selected.categories.has(product.categoryKey)) return false;
    }

    if (state.selected.types.size) {
      if (!state.selected.types.has(product.typeKey)) return false;
    }

    if (state.selected.seasons.size) {
      if (!state.selected.seasons.has(product.seasonKey)) return false;
    }

    if (state.selected.materials.has("lycra") && typeof window.productHasLycra === "function"
      && !window.productHasLycra(product)) return false;

    if (state.selected.sizes.size) {
      const sizeValues = product.sizes.map((entry) => String(entry.value));
      const hasSize = sizeValues.some((value) => state.selected.sizes.has(value));
      if (!hasSize) return false;
    }

    const price = Number(product.price);
    if (state.priceMin !== "" && (!Number.isFinite(price) || price < Number(state.priceMin))) return false;
    if (state.priceMax !== "" && (!Number.isFinite(price) || price > Number(state.priceMax))) return false;
    if (state.selected.sale.has("1") && !isProductOffer(product)) return false;
    if (!matchesSearchQuery(product)) return false;

    return true;
  }

  function syncCheckboxState(group, value, checked) {
    const selector = ".filters-sidebar input[data-group='" + group + "']";
    const inputs = Array.from(document.querySelectorAll(selector));
    const target = inputs.find((input) => String(input.value || "") === String(value || ""));
    if (target) target.checked = checked;
  }

  const exclusiveFilterGroups = new Set(["categories", "seasons"]);

  function syncExclusiveFilterGroup(group) {
    if (!exclusiveFilterGroups.has(group)) return;
    const selected = state.selected[group];
    const selectedValue = selected && selected.size ? Array.from(selected)[0] : "";
    document.querySelectorAll(".filters-sidebar input[data-group='" + group + "']").forEach((input) => {
      const isSelected = selectedValue !== "" && String(input.value || "") === String(selectedValue);
      const hasSelection = selectedValue !== "";
      input.checked = isSelected;
      input.disabled = hasSelection && !isSelected;
      const option = input.closest(".filter-option");
      if (option) {
        option.classList.toggle("is-disabled", input.disabled);
        option.setAttribute("aria-disabled", String(input.disabled));
      }
    });
  }

  function renderActiveFilters() {
    const bar = document.getElementById("active-filters-bar");
    const title = document.getElementById("active-filters-title");
    const list = document.getElementById("active-filters-list");
    const clear = document.getElementById("active-filters-clear");
    const filtersTitle = document.querySelector(".filters-title");
    if (!bar || !title || !list || !clear) return;

    const activeFilters = getActiveFilters().sort((a, b) => {
      return a.label.localeCompare(b.label, "es", { sensitivity: "base" });
    });

    const hasActiveFilters = activeFilters.length > 0;
    exclusiveFilterGroups.forEach(syncExclusiveFilterGroup);
    if (filtersTitle) filtersTitle.textContent = "Filtros";
    title.textContent = "Filtros activos (" + activeFilters.length + ")";
    clear.disabled = !hasActiveFilters;
    bar.hidden = !hasActiveFilters;
    bar.classList.toggle("is-empty", !hasActiveFilters);

    list.innerHTML = "";

    if (!hasActiveFilters) return;

    activeFilters.forEach((item) => {
      const chip = document.createElement("span");
      chip.className = "active-filter-chip";

      const text = document.createElement("span");
      text.className = "active-filter-chip-text";
      text.textContent = item.label;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "active-filter-chip-remove romix-icon-btn";
      remove.dataset.group = item.group;
      remove.dataset.value = item.value;
      remove.setAttribute("aria-label", "Quitar filtro " + item.label);
      remove.innerHTML = iconMarkup("X", { size: "sm" });

      chip.appendChild(text);
      chip.appendChild(remove);
      list.appendChild(chip);
    });
  }

  function applyFilters() {
    state.view = state.products.filter(matchFilters);
    sortProductsView();
    state.visibleCount = getInitialVisibleProducts();
    renderGrid();
    renderActiveFilters();
    renderBreadcrumb();
    syncFilterUrl();
  }

  function syncFilterUrl() {
    if (!window.history || typeof window.history.replaceState !== "function") return;
    const params = new URLSearchParams(window.location.search || "");
    const filterKeys = [
      "categories", "categoria", "categorias", "category", "cat",
      "types", "type", "tipos", "tipo", "seasons", "season", "temporada", "temp",
      "sections", "section", "secciones", "seccion", "sizes", "size", "talles", "talle",
      "edad", "edades", "audiencia", "audience", "colors", "color", "colores", "sort", "order",
      "price_min", "price_max", "sale", "stock", "material", "collection"
    ];
    filterKeys.forEach((key) => params.delete(key));
    const mapping = {
      categories: state.selected.categories,
      types: state.selected.types,
      seasons: state.selected.seasons,
      sections: state.selected.sections,
      sizes: state.selected.sizes,
      audience: state.selected.audiences,
      colors: state.selected.colors,
      materials: state.selected.materials
    };
    Object.entries(mapping).forEach(([key, values]) => {
      const list = Array.from(values || []).sort(compareFilterValues);
      const paramName = key === "materials" ? "material" : key;
      if (list.length) params.set(paramName, list.join(","));
    });

    if (state.catalogView.mode === "novedades") {
      params.set("view", "novedades");
    } else if (state.catalogView.mode === "section") {
      ["sections", "section", "secciones", "seccion"].forEach((key) => params.delete(key));
      if (!document.body.dataset.categoryPage) params.set("sections", state.scope);
    } else if (state.selected.sections.size) {
      params.set("sections", Array.from(state.selected.sections).sort(compareFilterValues).join(","));
    }

    if (state.sortBy !== "recommended") params.set("sort", state.sortBy);
    if (state.priceMin !== "") params.set("price_min", state.priceMin);
    if (state.priceMax !== "") params.set("price_max", state.priceMax);
    if (state.selected.sale.has("1")) params.set("sale", "1");
    if (state.editorialCollection) params.set("collection", state.editorialCollection);
    if (!state.selected.sale.has("1") && normalizeText(params.get("q") || "") === "oferta") params.delete("q");
    const query = params.toString();
    const nextUrl = window.location.pathname + (query ? "?" + query : "") + window.location.hash;
    window.history.replaceState(window.history.state, "", nextUrl);
  }

  function onFilterChange(event) {
    const input = event.target;
    if (!input || (input.type !== "checkbox" && input.type !== "radio")) return;

    const group = input.dataset.group;
    const value = String(input.value || "");
    if (!group || !state.selected[group]) return;

    if (group === "sections") {
      state.selected.sections.clear();
      if (input.checked) state.selected.sections.add(value);
      state.selected.sizes.clear();
      state.showAllSizes = false;
      renderSizeFilters();
      applyFilters();
      return;
    }

    if (exclusiveFilterGroups.has(group)) {
      state.selected[group].clear();
      if (input.checked) state.selected[group].add(value);
      syncExclusiveFilterGroup(group);
      applyFilters();
      return;
    }

    if (input.checked) state.selected[group].add(value);
    else state.selected[group].delete(value);

    applyFilters();
  }

  function resetFilters() {
    Object.keys(state.selected).forEach((key) => state.selected[key].clear());
    state.editorialCollection = "";
    state.showAllSizes = false;
    state.priceMin = "";
    state.priceMax = "";
    document.querySelectorAll(".filters-sidebar input[data-group]").forEach((input) => {
      input.checked = false;
    });
    renderPriceFilters();
    renderSizeFilters();
    applyFilters();
  }

  function removeActiveFilter(group, value) {
    if (group === "collection" && String(value || "") === state.editorialCollection) {
      state.editorialCollection = "";
      applyFilters();
      return;
    }
    if (group === "price_min") {
      state.priceMin = "";
      renderPriceFilters();
      applyFilters();
      return;
    }
    if (group === "price_max") {
      state.priceMax = "";
      renderPriceFilters();
      applyFilters();
      return;
    }
    if (!group || !state.selected[group]) return;
    const safeValue = String(value || "");
    state.selected[group].delete(safeValue);
    syncCheckboxState(group, safeValue, false);
    if (group === "sections") {
      state.selected.sizes.clear();
      state.showAllSizes = false;
      renderSizeFilters();
    }
    applyFilters();
  }

  function toggleExtraOptions(group, showAll) {
    const selector = group === "colors"
      ? "#color-options .filter-option"
      : group === "categories"
        ? "#category-options .filter-option"
        : "#size-options .size-chip";
    const limit = group === "colors" ? COLOR_LIMIT : group === "categories" ? 8 : SIZE_BASE.length;
    const rows = Array.from(document.querySelectorAll(selector));

    rows.forEach((row, index) => {
      if (index < limit || row.querySelector("input:checked")) {
        row.classList.remove("is-hidden");
        return;
      }
      row.classList.toggle("is-hidden", !showAll);
    });

    const buttonId = group === "colors" ? "color-more-btn" : group === "categories" ? "category-more-btn" : "size-more-btn";
    const button = document.getElementById(buttonId);
    if (!button) return;

    const hasMore = rows.length > limit;
    button.classList.toggle("is-hidden", !hasMore);
    if (!hasMore) return;

    button.textContent = showAll ? "Ver menos" : "Ver más";
  }

  function wireFilterSectionToggles() {
    document.querySelectorAll(".filters-sidebar .filters-group:not(.mobile-sort-group) > h3").forEach((heading) => {
      if (heading.dataset.filterToggleReady === "true") return;
      const group = heading.parentElement;
      if (!group) return;

      heading.dataset.filterToggleReady = "true";
      heading.setAttribute("role", "button");
      heading.setAttribute("tabindex", "0");

      const setExpanded = (expanded) => {
        if (group.classList.contains("is-disabled")) expanded = false;
        group.classList.toggle("is-collapsed", !expanded);
        group.dataset.filterCollapsed = expanded ? "false" : "true";
        heading.setAttribute("aria-expanded", String(expanded));
      };

      const toggle = () => {
        if (group.classList.contains("is-disabled")) return;
        setExpanded(group.classList.contains("is-collapsed"));
      };

      heading.addEventListener("click", toggle);
      heading.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        toggle();
      });
      setExpanded(!group.classList.contains("is-collapsed"));
    });
  }

  function renderColorFilters() {
    const container = document.getElementById("color-options");
    if (!container) return;

    container.innerHTML = "";
    const options = collectColorOptions(state.products);
    state.optionLabels.colors.clear();

    options.forEach((option, index) => {
      const label = document.createElement("label");
      label.className = "filter-option" + (index >= COLOR_LIMIT && !state.showAllColors ? " is-hidden" : "");

      const input = document.createElement("input");
      input.type = "checkbox";
      input.dataset.group = "colors";
      input.value = option.key;
      input.checked = state.selected.colors.has(option.key);
      input.setAttribute("aria-label", "Filtrar por " + option.name);

      const dot = document.createElement("span");
      dot.className = "color-dot";
      dot.style.background = option.swatch;
      dot.setAttribute("aria-hidden", "true");

      const text = document.createElement("span");
      text.textContent = option.name;
      label.title = option.name;
      label.setAttribute("aria-label", option.name);
      setOptionLabel("colors", option.key, option.name);

      label.appendChild(input);
      label.appendChild(dot);
      label.appendChild(text);
      container.appendChild(label);
    });

    toggleExtraOptions("colors", state.showAllColors);
  }

  function renderPriceFilters() {
    const minInput = document.getElementById("price-min");
    const maxInput = document.getElementById("price-max");
    const rangeMin = document.getElementById("price-range-min");
    const rangeMax = document.getElementById("price-range-max");
    const error = document.getElementById("price-filter-error");
    if (minInput) minInput.value = state.priceMin;
    if (maxInput) maxInput.value = state.priceMax;

    const prices = state.products.map((product) => Number(product.price)).filter((price) => Number.isFinite(price) && price >= 0);
    const lowerBound = prices.length ? Math.floor(Math.min(...prices) / 100) * 100 : 0;
    const upperBound = prices.length ? Math.ceil(Math.max(...prices) / 100) * 100 : 100000;
    const safeUpperBound = upperBound > lowerBound ? upperBound : lowerBound + 100;
    const selectedMin = state.priceMin === "" ? lowerBound : Math.max(lowerBound, Number(state.priceMin));
    const selectedMax = state.priceMax === "" ? safeUpperBound : Math.min(safeUpperBound, Number(state.priceMax));
    if (rangeMin) {
      rangeMin.min = String(lowerBound);
      rangeMin.max = String(safeUpperBound);
      rangeMin.step = "100";
      rangeMin.value = String(Math.min(selectedMin, selectedMax));
    }
    if (rangeMax) {
      rangeMax.min = String(lowerBound);
      rangeMax.max = String(safeUpperBound);
      rangeMax.step = "100";
      rangeMax.value = String(Math.max(selectedMax, selectedMin));
    }
    const saleInput = document.querySelector('.filters-sidebar input[data-group="sale"]');
    if (saleInput) {
      saleInput.checked = state.selected.sale.has("1");
      const saleLabel = saleInput.closest(".filter-option");
      if (saleLabel && !saleLabel.querySelector(".filter-option-count")) {
        appendFilterCount(saleLabel, state.products.filter(isProductOffer).length);
      }
    }
    if (error) error.hidden = true;
  }

  function renderCategoryFilters() {
    const container = document.getElementById("category-options");
    if (!container) return;

    container.innerHTML = "";
    state.optionLabels.categories.clear();
    const options = collectCategoryOptions(state.products);

    options.forEach((option, index) => {
      const label = document.createElement("label");
      label.className = "filter-option" + (index >= 8 && !state.showAllCategories ? " is-hidden" : "");

      const input = document.createElement("input");
      input.type = "checkbox";
      input.dataset.group = "categories";
      input.value = option.key;
      input.checked = state.selected.categories.has(option.key);

      const text = document.createElement("span");
      text.textContent = option.label;
      setOptionLabel("categories", option.key, option.label);

      label.appendChild(input);
      label.appendChild(text);
      appendFilterCount(label, option.count);
      container.appendChild(label);
    });
    toggleExtraOptions("categories", state.showAllCategories);
  }

  function renderSeasonFilters() {
    const container = document.getElementById("season-options");
    if (!container) return;

    container.innerHTML = "";
    state.optionLabels.seasons.clear();

    SEASON_OPTIONS.forEach((option) => {
      const count = state.products.filter((product) => product.seasonKey === option.key).length;
      const label = document.createElement("label");
      label.className = "filter-option";

      const input = document.createElement("input");
      input.type = "checkbox";
      input.dataset.group = "seasons";
      input.value = option.key;
      input.checked = state.selected.seasons.has(option.key);

      const text = document.createElement("span");
      text.textContent = option.label;
      setOptionLabel("seasons", option.key, option.label);

      label.appendChild(input);
      label.appendChild(text);
      appendFilterCount(label, count);
      container.appendChild(label);
    });
  }

  function renderSectionFilters() {
    const container = document.getElementById("section-options");
    const group = document.getElementById("section-filter-group");
    if (!container || !group) return;

    const showSectionFilter = state.scope === "catalogo" || state.scope === "novedades";
    group.hidden = !showSectionFilter;
    if (!showSectionFilter) {
      container.innerHTML = "";
      return;
    }

    const heading = group.querySelector("h3");
    if (heading) heading.textContent = state.scope === "novedades" ? "PÚBLICO" : "SECCIÓN";

    container.innerHTML = "";
    state.optionLabels.sections.clear();

    const counts = { mujer: 0, hombre: 0, ninos: 0 };
    state.products.forEach((product) => {
      if (counts[product.section] != null) counts[product.section] += 1;
    });

    SECTION_OPTIONS.forEach((option) => {
      const count = counts[option.key] || 0;
      if (!count) return;

      const label = document.createElement("label");
      label.className = "filter-option";

      const input = document.createElement("input");
      input.type = "radio";
      input.name = "catalog-section";
      input.dataset.group = "sections";
      input.value = option.key;
      input.checked = state.selected.sections.has(option.key);

      const text = document.createElement("span");
      text.textContent = option.label;
      setOptionLabel("sections", option.key, option.label);

      label.appendChild(input);
      label.appendChild(text);
      appendFilterCount(label, count);
      container.appendChild(label);
    });
  }

  function renderSizeFilters() {
    const container = document.getElementById("size-options");
    if (!container) return;
    const group = document.getElementById("size-filter-group");
    const helper = document.getElementById("size-helper");
    const sizeMoreButton = document.getElementById("size-more-btn");
    const heading = group ? group.querySelector(":scope > h3") : null;

    if (state.scope === "catalogo" || state.scope === "novedades") {
      const selectedSection = Array.from(state.selected.sections)[0] || "";
      if (!selectedSection) {
        state.sizeValues = [];
        state.selected.sizes.clear();
        container.innerHTML = "";
        if (sizeMoreButton) {
          sizeMoreButton.classList.add("is-hidden");
          sizeMoreButton.disabled = true;
          sizeMoreButton.setAttribute("aria-disabled", "true");
        }
        if (group) {
          group.classList.add("is-disabled", "is-collapsed");
          group.setAttribute("aria-disabled", "true");
        }
        if (heading) heading.setAttribute("aria-expanded", "false");
        if (helper) {
          helper.hidden = false;
          helper.textContent = state.scope === "novedades"
            ? "Seleccioná Mujer, Hombre o Niños para ver los talles disponibles"
            : "Seleccioná una sección para ver los talles disponibles";
        }
        return;
      }

      if (group) {
        group.classList.remove("is-disabled", "is-collapsed");
        group.removeAttribute("aria-disabled");
      }
      if (heading) heading.setAttribute("aria-expanded", "true");
      if (helper) helper.hidden = true;
      if (sizeMoreButton) {
        sizeMoreButton.disabled = false;
        sizeMoreButton.removeAttribute("aria-disabled");
      }

      const sectionProducts = state.products.filter((product) => product.section === selectedSection);
      state.sizeValues = collectSizes(sectionProducts, { includeBase: false });
      const allowedSizes = new Set(state.sizeValues);
      state.selected.sizes.forEach((value) => {
        if (!allowedSizes.has(value)) state.selected.sizes.delete(value);
      });
    } else {
      if (group) {
        group.classList.remove("is-disabled", "is-collapsed");
        group.removeAttribute("aria-disabled");
      }
      if (heading) heading.setAttribute("aria-expanded", "true");
      if (helper) helper.hidden = true;
      if (sizeMoreButton) {
        sizeMoreButton.disabled = false;
        sizeMoreButton.removeAttribute("aria-disabled");
      }
      state.sizeValues = collectSizes(state.products);
    }

    container.innerHTML = "";
    state.optionLabels.sizes.clear();

    if (!state.sizeValues.length) {
      if (helper && (state.scope === "catalogo" || state.scope === "novedades")) {
        helper.hidden = false;
        helper.textContent = state.scope === "novedades"
          ? "No hay talles disponibles para el público seleccionado"
          : "No hay talles disponibles para la sección seleccionada";
      }
      if (sizeMoreButton) sizeMoreButton.classList.add("is-hidden");
      return;
    }

    const sizeSource = (state.scope === "catalogo" || state.scope === "novedades")
      ? state.products.filter((product) => product.section === (Array.from(state.selected.sections)[0] || ""))
      : state.products;
    const sizeCounts = new Map();
    sizeSource.forEach((product) => {
      const seen = new Set();
      (Array.isArray(product.sizes) ? product.sizes : []).forEach((entry) => {
        const size = String(entry?.value || "").trim();
        if (!size || seen.has(size)) return;
        seen.add(size);
        sizeCounts.set(size, (sizeCounts.get(size) || 0) + 1);
      });
    });

    state.sizeValues.forEach((value, index) => {
      const holder = document.createElement("div");
      holder.className = "size-chip" + (index >= SIZE_BASE.length && !state.showAllSizes ? " is-hidden" : "");

      const input = document.createElement("input");
      input.type = "checkbox";
      input.id = "size-filter-" + value;
      input.dataset.group = "sizes";
      input.value = value;
      input.checked = state.selected.sizes.has(value);

      const label = document.createElement("label");
      label.setAttribute("for", input.id);
      const text = document.createElement("span");
      text.textContent = value;
      const count = document.createElement("span");
      count.className = "filter-option-count";
      count.textContent = "(" + (sizeCounts.get(value) || 0) + ")";
      count.setAttribute("aria-label", (sizeCounts.get(value) || 0) + " productos");
      label.appendChild(text);
      label.appendChild(count);
      setOptionLabel("sizes", value, value);

      holder.appendChild(input);
      holder.appendChild(label);
      container.appendChild(holder);
    });

    toggleExtraOptions("sizes", state.showAllSizes);
  }

  function initPageHeader() {
    document.documentElement.classList.add("romix-catalog-js");
    const config = PAGE_CONFIG[state.scope] || PAGE_CONFIG.catalogo;
    const title = document.getElementById("page-title");
    const isOfferView = hasInitialQueryFlag("sale", "1") || normalizeText(readInitialSearchQuery()) === "oferta";
    const searchQuery = readInitialSearchQuery();
    const isSearchResults = Boolean(state.scope === "catalogo" && searchQuery && normalizeText(searchQuery) !== "oferta");
    title?.closest(".catalog-title-row")?.closest(".catalog-header")?.classList.toggle("has-search-results", isSearchResults);
    const cleanTitle = function (value) {
      return String(value || "")
        .replace(/\s+ROMIX\s*$/i, "")
        .replace(/\s+(?:\(\s*\d+\s*\)|\d+)\s*$/i, "")
        .trim();
    };
    const pageTitle = isSearchResults
      ? 'Resultados para "' + searchQuery + '"'
      : document.body.dataset.categoryPage
        ? cleanTitle(title?.textContent || config.title)
        : (state.scope === "novedades"
          ? "Novedades"
          : (isOfferView
            ? "Ofertas"
            : (state.scope === "catalogo" ? "Catálogo" : "Ropa para " + config.title.toLowerCase())));
    if (title) title.textContent = pageTitle;
    if (!document.body.dataset.categoryPage) document.title = "ROMIX - " + pageTitle.replace(/ ROMIX$/, "");

    let intro = document.querySelector(".catalog-intro");
    if (!intro && title) {
      intro = document.createElement("p");
      intro.className = "catalog-intro";
      const header = title.closest(".catalog-header");
      if (header) header.insertAdjacentElement("afterend", intro);
      else title.insertAdjacentElement("afterend", intro);
    }
    if (intro && !document.body.dataset.categoryPage) {
      intro.hidden = isSearchResults;
      intro.textContent = state.scope === "novedades"
        ? "Descubrí las últimas prendas incorporadas al catálogo ROMIX y consultá talles, colores y disponibilidad."
        : isOfferView
          ? "Aprovechá las ofertas ROMIX y compará precios, talles y colores antes de coordinar tu pedido."
          : "Explorá el catálogo ROMIX, compará talles, colores y precios, y abrí cada producto para consultar disponibilidad.";
    }

    document.querySelectorAll(".catalog-nav a[data-scope]").forEach((link) => {
      const active = link.dataset.scope === state.scope;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    ensureMobileFilterTrigger();
    renderBreadcrumb();
  }

  function closeSidebar() {
    const sidebar = document.getElementById("filters-sidebar");
    const overlay = document.getElementById("filters-overlay");
    const wasOpen = document.body.classList.contains("filters-open");
    document.body.classList.remove("filters-open");
    document.querySelectorAll("#open-filters, #catalog-mobile-filter-trigger").forEach((trigger) => {
      trigger.setAttribute("aria-expanded", "false");
    });
    if (sidebar) {
      const mobile = window.innerWidth <= 960;
      sidebar.setAttribute("aria-hidden", String(mobile));
      sidebar.inert = mobile;
      sidebar.removeAttribute("aria-modal");
      sidebar.removeAttribute("role");
    }
    if (overlay) overlay.setAttribute("aria-hidden", "true");
    if (wasOpen && filterLastFocus && typeof filterLastFocus.focus === "function") {
      requestAnimationFrame(() => filterLastFocus.focus());
    }
  }

  function openSidebar() {
    const sidebar = document.getElementById("filters-sidebar");
    const overlay = document.getElementById("filters-overlay");
    filterLastFocus = document.activeElement;
    document.body.classList.add("filters-open");
    document.querySelectorAll("#open-filters, #catalog-mobile-filter-trigger").forEach((trigger) => {
      trigger.setAttribute("aria-expanded", "true");
    });
    if (sidebar) {
      sidebar.inert = false;
      sidebar.setAttribute("role", "dialog");
      sidebar.setAttribute("aria-modal", "true");
      sidebar.setAttribute("aria-hidden", "false");
    }
    if (overlay) overlay.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => {
      const close = document.getElementById("close-filters");
      if (close) close.focus();
    });
  }

  function wireUiEvents() {
    wireFilterSectionToggles();
    const sortControls = ensureSortControl();
    sortControls.forEach((sortSelect) => {
      if (!sortSelect || sortSelect.dataset.sortBound === "1") return;
      sortSelect.dataset.sortBound = "1";

      sortSelect.addEventListener("change", function () {
        const nextValue = String(sortSelect.value || "recommended");
        const allowed = SORT_OPTIONS.some((entry) => entry.key === nextValue);
        state.sortBy = allowed ? nextValue : "recommended";
        sortSelect.value = state.sortBy;
        syncSortControlValues(sortSelect);
        applyFilters();
      });
    });

    const sidebar = document.getElementById("filters-sidebar");
    if (sidebar) sidebar.addEventListener("change", onFilterChange);

    const clearBtn = document.getElementById("clear-filters");
    if (clearBtn) clearBtn.addEventListener("click", resetFilters);

    const applyPrice = document.getElementById("apply-price-filter");
    const minPriceInput = document.getElementById("price-min");
    const maxPriceInput = document.getElementById("price-max");
    const minPriceRange = document.getElementById("price-range-min");
    const maxPriceRange = document.getElementById("price-range-max");
    const commitPriceFilter = function () {
      const minRaw = String(minPriceInput && minPriceInput.value || "").trim();
      const maxRaw = String(maxPriceInput && maxPriceInput.value || "").trim();
      const min = minRaw === "" ? "" : Number(minRaw);
      const max = maxRaw === "" ? "" : Number(maxRaw);
      const error = document.getElementById("price-filter-error");
      if ((min !== "" && (!Number.isFinite(min) || min < 0)) || (max !== "" && (!Number.isFinite(max) || max < 0)) || (min !== "" && max !== "" && min > max)) {
        if (error) error.hidden = false;
        return;
      }
      state.priceMin = min === "" ? "" : String(min);
      state.priceMax = max === "" ? "" : String(max);
      if (error) error.hidden = true;
      applyFilters();
    };
    if (applyPrice) applyPrice.addEventListener("click", commitPriceFilter);
    const syncPriceInputsFromRange = function () {
      if (!minPriceRange || !maxPriceRange) return;
      let min = Number(minPriceRange.value);
      let max = Number(maxPriceRange.value);
      if (min > max) {
        if (this === minPriceRange) min = max;
        else max = min;
      }
      if (minPriceRange) minPriceRange.value = String(min);
      if (maxPriceRange) maxPriceRange.value = String(max);
      if (minPriceInput) minPriceInput.value = String(min);
      if (maxPriceInput) maxPriceInput.value = String(max);
    };
    [minPriceRange, maxPriceRange].forEach((range) => {
      if (!range) return;
      range.addEventListener("input", syncPriceInputsFromRange);
      range.addEventListener("change", function () {
        syncPriceInputsFromRange.call(range);
        commitPriceFilter();
      });
    });
    [minPriceInput, maxPriceInput].forEach((input) => {
      if (!input) return;
      input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          commitPriceFilter();
        }
      });
    });

    const activeFiltersClearBtn = document.getElementById("active-filters-clear");
    if (activeFiltersClearBtn) activeFiltersClearBtn.addEventListener("click", resetFilters);

    const activeFiltersList = document.getElementById("active-filters-list");
    if (activeFiltersList) {
      activeFiltersList.addEventListener("click", function (event) {
        const target = event.target;
        if (!target || typeof target.closest !== "function") return;
        const removeButton = target.closest(".active-filter-chip-remove");
        if (!removeButton) return;
        removeActiveFilter(removeButton.dataset.group, removeButton.dataset.value);
      });
    }

    const categoryMore = document.getElementById("category-more-btn");
    if (categoryMore) {
      categoryMore.addEventListener("click", function () {
        state.showAllCategories = !state.showAllCategories;
        toggleExtraOptions("categories", state.showAllCategories);
      });
    }

    const colorMore = document.getElementById("color-more-btn");
    if (colorMore) {
      colorMore.addEventListener("click", function () {
        state.showAllColors = !state.showAllColors;
        toggleExtraOptions("colors", state.showAllColors);
      });
    }

    const sizeMore = document.getElementById("size-more-btn");
    if (sizeMore) {
      sizeMore.addEventListener("click", function () {
        state.showAllSizes = !state.showAllSizes;
        toggleExtraOptions("sizes", state.showAllSizes);
      });
    }

    const openBtn = document.getElementById("open-filters");
    if (openBtn) {
      openBtn.addEventListener("click", openSidebar);
    }

    const desktopToggle = document.getElementById("toggle-filters");
    if (desktopToggle) {
      desktopToggle.addEventListener("click", function () {
        applyDesktopFiltersState(!state.desktopFiltersHidden);
      });
      updateDesktopFiltersToggle(state.desktopFiltersHidden);
    }

    const mobileTrigger = document.getElementById("catalog-mobile-filter-trigger");
    if (mobileTrigger) {
      mobileTrigger.addEventListener("click", openSidebar);
    }

    const closeBtn = document.getElementById("close-filters");
    if (closeBtn) {
      closeBtn.addEventListener("click", closeSidebar);
    }

    const overlay = document.getElementById("filters-overlay");
    if (overlay) {
      overlay.addEventListener("click", closeSidebar);
    }

    document.addEventListener("keydown", function (event) {
      if (!document.body.classList.contains("filters-open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeSidebar();
        return;
      }
      if (event.key !== "Tab") return;
      const sidebar = document.getElementById("filters-sidebar");
      if (!sidebar) return;
      const focusable = Array.from(sidebar.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
        .filter((element) => !element.hidden && element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable.at(-1) || first;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 || !document.body.classList.contains("filters-open")) closeSidebar();
      applyDesktopFiltersState(state.desktopFiltersHidden, { persist: false });
      const nextCompactVariantViewport = isCompactVariantViewport();
      if (state.compactVariantViewport !== nextCompactVariantViewport) {
        state.compactVariantViewport = nextCompactVariantViewport;
        renderGrid();
      }
    });
  }

  async function init() {
    state.catalogView = resolveCatalogView();
    state.scope = state.catalogView.scope;
    state.sortBy = readInitialSortKey();
    state.editorialCollection = readInitialEditorialCollection();
    state.desktopFiltersHidden = readDesktopFiltersHidden();

    initPageHeader();
    wireUiEvents();
    closeSidebar();
    applyDesktopFiltersState(state.desktopFiltersHidden, { persist: false });
    bindStaticVariantCards();

    try {
      const raw = await loadProducts();
      const normalized = raw
        .map(normalizeProduct)
        .filter(Boolean);
      state.products = productsByScope(normalized, state.scope);
      state.products.forEach((item, index) => {
        item.sortRank = index;
      });
      state.view = state.products.slice();
      applyInitialSearchFromQuery();
      applyInitialFiltersFromQuery();

    renderColorFilters();
    renderSectionFilters();
    renderCategoryFilters();
    renderSeasonFilters();
    renderSizeFilters();
    renderPriceFilters();
    applyFilters();
    document.documentElement.classList.remove("romix-catalog-hydrating");
    } catch (error) {
      const grid = document.getElementById("product-grid");
      if (grid?.querySelector('.product-card')) {
        const summary = document.getElementById('products-summary');
        if (summary) summary.textContent = 'Los filtros no están disponibles por ahora. Podés abrir los productos del listado.';
        bindStaticVariantCards(grid);
        document.documentElement.classList.remove("romix-catalog-hydrating");
        console.warn('[romix-catalog] Se conserva el listado generado.', error);
        return;
      }
      if (grid) {
        grid.innerHTML = "";
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No se pudieron cargar los productos.";
        grid.appendChild(empty);
      }
      renderSummary();
      document.documentElement.classList.remove("romix-catalog-hydrating");
      console.error("[romix-catalog]", error);
    }

    if (window.romixCart && typeof window.romixCart.updateBadge === "function") {
      window.romixCart.updateBadge("#cart-count");
    }
  }

  window.addEventListener("DOMContentLoaded", init);
})();
