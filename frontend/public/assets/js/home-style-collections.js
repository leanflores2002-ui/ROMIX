(function () {
  "use strict";

  var section = document.querySelector("[data-style-collections]");
  if (!section) return;

  function safeUrl(value, sameOriginOnly) {
    var raw = String(value || "").trim();
    if (!raw) return "";

    try {
      var url = new URL(raw, window.location.href);
      if (url.protocol !== "https:" && url.protocol !== "http:") return "";
      if (sameOriginOnly && url.origin !== window.location.origin) return "";
      return url.href;
    } catch (_error) {
      return "";
    }
  }

  function applyCollection(collection) {
    if (!collection || !collection.id) return;
    var card = Array.prototype.slice.call(section.querySelectorAll("[data-style-card]"))
      .find(function (candidate) { return candidate.dataset.styleCard === String(collection.id); });
    if (!card) return;

    var title = card.querySelector("[data-style-title]");
    var description = card.querySelector("[data-style-description]");
    var image = card.querySelector("[data-style-image]");
    var link = card.querySelector("[data-style-link]");
    var linkLabel = card.querySelector("[data-style-link-label]");

    if (title && typeof collection.title === "string" && collection.title.trim()) {
      title.textContent = collection.title.trim();
    }
    if (description && typeof collection.description === "string" && collection.description.trim()) {
      description.textContent = collection.description.trim();
    }

    var destination = safeUrl(collection.href, true);
    if (link && destination) {
      link.href = destination;
      link.setAttribute("aria-label", "Ver " + [
        title ? title.textContent : collection.title,
        description ? description.textContent : collection.description
      ].filter(Boolean).join(": "));
      if (linkLabel) linkLabel.textContent = link.getAttribute("aria-label");
      link.hidden = false;
      card.classList.add("is-linked");
    }

    var imageUrl = safeUrl(collection.image, false);
    if (!image || !imageUrl) return;

    image.alt = String(collection.alt || (collection.title + ": " + collection.description)).trim();
    // The image starts hidden in the markup. Unhide it before assigning src so
    // loading="lazy" can observe it and dispatch load when it enters the viewport.
    image.hidden = false;
    image.addEventListener("load", function () {
      card.classList.add("has-image");
    }, { once: true });
    image.addEventListener("error", function () {
      image.removeAttribute("src");
      image.hidden = true;
      card.classList.remove("has-image");
    }, { once: true });
    image.src = imageUrl;
  }

  fetch("/assets/data/home-style-collections.json", { cache: "no-cache" })
    .then(function (response) {
      if (!response.ok) throw new Error("Configuration unavailable");
      return response.json();
    })
    .then(function (config) {
      if (!config || !Array.isArray(config.collections)) return;
      config.collections.forEach(applyCollection);
    })
    .catch(function () {
      // The built-in copy and image placeholders remain visible if config cannot load.
    });
})();
