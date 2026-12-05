(function (global) {
  "use strict";

  const CURRENT_PRICE_FIELDS = ["price", "base_price", "basePrice"];
  const ORIGINAL_PRICE_FIELDS = [
    "originalPrice",
    "compare_at_price",
    "compareAtPrice",
    "original_price",
    "priceOriginal"
  ];
  const currencyFormatter = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0
  });

  function toAmount(value) {
    if (value == null || value === "") return 0;
    const amount = Number(value);
    return Number.isFinite(amount) && amount > 0 ? amount : 0;
  }

  function firstAmount(product, fields) {
    if (!product || typeof product !== "object") return 0;
    for (const field of fields) {
      const amount = toAmount(product[field]);
      if (amount > 0) return amount;
    }
    return 0;
  }

  function getCurrentPrice(product, override) {
    return arguments.length > 1 ? toAmount(override) : firstAmount(product, CURRENT_PRICE_FIELDS);
  }

  function normalizeSizeValue(value) {
    if (value && typeof value === "object") {
      return String(value.size ?? value.value ?? value.label ?? "").trim();
    }
    return String(value ?? "").trim();
  }

  function sizeListIncludes(sizeList, sizeValue) {
    if (!Array.isArray(sizeList) || !sizeList.length) return false;
    const rawTarget = normalizeSizeValue(sizeValue);
    const numericTarget = Number(rawTarget);
    const isNumericTarget = rawTarget !== "" && !Number.isNaN(numericTarget);

    return sizeList.some((entry) => {
      const current = normalizeSizeValue(entry);
      if (!current) return false;
      if (isNumericTarget) {
        const currentNumber = Number(current);
        if (!Number.isNaN(currentNumber)) return currentNumber === numericTarget;
      }
      return current.toUpperCase() === rawTarget.toUpperCase();
    });
  }

  function fallbackPriceGroup(sizeValue, productSection) {
    const sizeNum = Number(sizeValue);
    const section = String(productSection || "")
      .normalize("NFD")
      .replace(/\p{Diacritic}+/gu, "")
      .toLowerCase();
    if (section === "mujer" || section === "hombre") {
      if (sizeNum >= 1 && sizeNum <= 5) return "common";
      if (sizeNum >= 6 && sizeNum <= 8) return "special";
      if (sizeNum === 9 || sizeNum === 10) return "special2";
    }
    if (section === "ninos" || section === "nino") {
      if ([2, 4, 6, 8, 10].includes(sizeNum)) return "common";
      if ([12, 14, 16].includes(sizeNum)) return "special";
    }
    return null;
  }

  function getDeclaredPriceGroup(product, sizeValue) {
    const priceByGroup = product?.priceByGroup;
    if (!priceByGroup || typeof priceByGroup !== "object") return null;
    const specialSizes2 = Array.isArray(product.specialSizes2) && product.specialSizes2.length
      ? product.specialSizes2
      : product.superSpecialSizes;
    if (sizeListIncludes(specialSizes2, sizeValue) && priceByGroup.special2 != null) return "special2";
    if (sizeListIncludes(product.specialSizes, sizeValue) && priceByGroup.special != null) return "special";
    const hasDeclaredSpecialGroups = Array.isArray(product.specialSizes) || Array.isArray(specialSizes2);
    if (hasDeclaredSpecialGroups && priceByGroup.common != null) return "common";
    const groupKeys = Object.keys(priceByGroup);
    return groupKeys.length === 1 && groupKeys[0] === "common" ? "common" : null;
  }

  function getPriceGroupForSize(product, sizeValue) {
    return getDeclaredPriceGroup(product, sizeValue) || fallbackPriceGroup(sizeValue, product?.section);
  }

  function getPriceForSize(product, sizeValue) {
    const base = getCurrentPrice(product);
    const group = getPriceGroupForSize(product, sizeValue);
    const groupPrice = group && product?.priceByGroup && typeof product.priceByGroup === "object"
      ? product.priceByGroup[group]
      : null;
    return groupPrice != null && toAmount(groupPrice) > 0 ? toAmount(groupPrice) : base;
  }

  function getOriginalPrice(product) {
    return firstAmount(product, ORIGINAL_PRICE_FIELDS);
  }

  function getSaleInfo(product, currentPriceOverride) {
    const hasOverride = arguments.length > 1;
    const currentPrice = hasOverride
      ? getCurrentPrice(product, currentPriceOverride)
      : getCurrentPrice(product);
    const originalPrice = getOriginalPrice(product);
    const isOnSale = currentPrice > 0 && originalPrice > currentPrice;

    if (!isOnSale) {
      return {
        isOnSale: false,
        currentPrice,
        originalPrice,
        discountPercent: 0,
        savings: 0
      };
    }

    return {
      isOnSale: true,
      currentPrice,
      originalPrice,
      discountPercent: Math.round(((originalPrice - currentPrice) / originalPrice) * 100),
      savings: originalPrice - currentPrice
    };
  }

  function isProductOnSale(product, currentPriceOverride) {
    return arguments.length > 1
      ? getSaleInfo(product, currentPriceOverride).isOnSale
      : getSaleInfo(product).isOnSale;
  }

  function getDiscountPercent(product, currentPriceOverride) {
    return arguments.length > 1
      ? getSaleInfo(product, currentPriceOverride).discountPercent
      : getSaleInfo(product).discountPercent;
  }

  function getProductSavings(product, currentPriceOverride) {
    return arguments.length > 1
      ? getSaleInfo(product, currentPriceOverride).savings
      : getSaleInfo(product).savings;
  }

  function formatPrice(value) {
    const amount = toAmount(value);
    if (!amount) return "";
    return currencyFormatter.format(amount).replace(/\$\s+/u, "$");
  }

  function formatSizeLabel(values, useConjunction) {
    const sizes = Array.isArray(values)
      ? values.map((value) => value && typeof value === "object" ? value.size || value.label : value)
        .map((value) => String(value == null ? "" : value).trim())
        .filter(Boolean)
      : [];
    if (useConjunction && sizes.length > 1) return sizes.slice(0, -1).join(", ") + " y " + sizes.at(-1);
    return sizes.length ? sizes.join(", ") : "";
  }

  function getCardPriceGroups(product) {
    if (!product?.priceByGroup || typeof product.priceByGroup !== "object") return [];
    return Object.entries(product.priceByGroup)
      .map(([key, value]) => ({ key, value: toAmount(value) }))
      .filter((entry) => entry.value > 0)
      .sort((a, b) => a.value - b.value);
  }

  function getCardPriceLabel(product, entry) {
    const secondSizes = Array.isArray(product.specialSizes2) && product.specialSizes2.length
      ? product.specialSizes2
      : product.superSpecialSizes;
    const sizes = entry.key === "special"
      ? formatSizeLabel(product.specialSizes)
      : entry.key === "special2"
        ? formatSizeLabel(secondSizes, true)
        : "";
    if (sizes) return (entry.key === "special2" && !sizes.includes(" y ") ? "Talle " : "Talles ") + sizes;
    if (entry.key === "common") return "Talles comunes";
    if (entry.key === "special2") return "Otros talles";
    if (entry.key === "special") return "Talles especiales";
    return entry.key;
  }

  function getCardPriceEntries(product) {
    const groups = getCardPriceGroups(product);
    if (!groups.length) {
      const currentPrice = getCurrentPrice(product);
      return currentPrice > 0 ? [{ key: "base", value: currentPrice, label: "" }] : [];
    }
    return groups.map((entry) => ({ ...entry, label: getCardPriceLabel(product, entry) }));
  }

  function createCardPriceDisplay(product, options) {
    const opts = options || {};
    const entries = getCardPriceEntries(product);
    const values = Array.from(new Set(entries.map((entry) => entry.value))).sort((a, b) => a - b);
    const root = document.createElement(opts.rootTag || "div");
    if (opts.rootClass) appendClasses(root, opts.rootClass);
    if (!entries.length) {
      root.className += " romix-price-display";
      return root;
    }

    // Cards show the crossed-out reference price, current offer and badge,
    // but keep the savings sentence for the detail view where there is more
    // room to explain the promotion.
    renderInto(root, product, { ...opts, currentPrice: values[0], variant: "card", showSavings: false });
    const current = root.querySelector(".romix-price-current");
    if (current && values.length > 1) {
      current.textContent = formatPrice(values[0]);
      current.classList.add("romix-price-current--range");
      const prefix = document.createElement("span");
      prefix.className = "romix-price-prefix";
      prefix.textContent = "Desde";
      current.parentElement?.insertBefore(prefix, current);
    }
    if (values.length > 1) {
      const groups = document.createElement("div");
      groups.className = "romix-price-size-groups";
      groups.setAttribute("aria-label", "Precios por talle");

      const icon = document.createElement("span");
      icon.className = "romix-price-size-groups__icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = "<svg viewBox=\"0 0 24 24\" fill=\"none\" focusable=\"false\"><path d=\"m3.5 11.5 8-8H19a2 2 0 0 1 2 2V12l-8 8-9.5-8.5Z\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"/><circle cx=\"16.5\" cy=\"7.5\" r=\"1.2\" fill=\"currentColor\"/></svg>";
      groups.appendChild(icon);

      const divider = document.createElement("span");
      divider.className = "romix-price-size-groups__divider";
      divider.setAttribute("aria-hidden", "true");
      groups.appendChild(divider);

      const note = document.createElement("span");
      note.className = "romix-price-size-groups__text";
      note.textContent = entries.map((entry) => `${entry.label}: ${formatPrice(entry.value)}`).join(" · ");
      groups.appendChild(note);

      root.appendChild(groups);
    }
    return root;
  }

  function appendClasses(element, value) {
    String(value || "")
      .split(/\s+/)
      .filter(Boolean)
      .forEach((className) => element.classList.add(className));
  }

  function renderInto(container, product, options) {
    if (!container) return null;
    const opts = options || {};
    const hasOverride = Object.prototype.hasOwnProperty.call(opts, "currentPrice");
    const sale = hasOverride
      ? getSaleInfo(product, opts.currentPrice)
      : getSaleInfo(product);
    const currentLabel = formatPrice(sale.currentPrice) || "$0";

    container.replaceChildren();
    container.classList.add("romix-price-display");
    container.classList.toggle("romix-price-display--sale", sale.isOnSale);
    container.classList.toggle("romix-price-display--detail", opts.variant === "detail");
    container.classList.toggle("romix-price-display--mini", opts.variant === "mini");
    container.dataset.onSale = sale.isOnSale ? "true" : "false";

    const primary = document.createElement("span");
    primary.className = "romix-price-primary";

    const current = document.createElement(opts.currentTag || "span");
    current.className = "romix-price-current";
    appendClasses(current, opts.currentClass);
    if (opts.currentId) current.id = opts.currentId;
    current.textContent = currentLabel;
    primary.appendChild(current);

    if (sale.isOnSale) {
      const discount = document.createElement("span");
      discount.className = "discount-pill romix-discount-pill";
      discount.textContent = sale.discountPercent + "% OFF";
      discount.setAttribute("aria-label", sale.discountPercent + " por ciento de descuento");
      primary.appendChild(discount);
    }

    container.appendChild(primary);

    if (sale.isOnSale) {
      const original = document.createElement("span");
      original.className = "romix-price-original";
      original.setAttribute("aria-label", "Precio anterior: " + formatPrice(sale.originalPrice));
      if (opts.showBeforeLabel) {
        const before = document.createElement("span");
        before.className = "romix-price-before";
        before.textContent = "Antes: ";
        original.appendChild(before);
      }
      original.appendChild(document.createTextNode(formatPrice(sale.originalPrice)));

      container.appendChild(original);
      if (opts.showSavings !== false) {
        const savings = document.createElement("span");
        savings.className = "savings-label romix-savings-label";
        savings.textContent = "Ahorrás " + formatPrice(sale.savings);
        container.appendChild(savings);
      }
    }

    return sale;
  }

  function createPriceDisplay(product, options) {
    const container = document.createElement((options?.rootTag) || "div");
    if (options?.rootClass) appendClasses(container, options.rootClass);
    if (options?.rootId) container.id = options.rootId;
    renderInto(container, product, options);
    return container;
  }

  global.romixPricing = Object.freeze({
    getCurrentPrice,
    getPriceForSize,
    getOriginalPrice,
    getSaleInfo,
    isProductOnSale,
    getDiscountPercent,
    getProductSavings,
    formatPrice,
    getCardPriceEntries,
    createCardPriceDisplay,
    renderInto,
    createPriceDisplay
  });
})(window);
