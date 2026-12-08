(function(){
  const DIACRITICS_RE = /[\u0300-\u036f]/g;

  const WOMAN_RULES = [
    { includes: ['calza', 'algodon', 'lycra', 'chupin'], excludes: ['termic'] },
    { includes: ['calza', 'algodon', 'lycra', 'recta'], excludes: ['termic'] },
    { includes: ['calza', 'lycra', 'chupin'], excludes: ['algodon', 'jaspead', 'termic'] },
    { includes: ['calza', 'jaspead', 'chupin'], excludes: ['termic'] },
    { includes: ['calza', 'lycra', 'morley'], excludes: ['oxford', 'termic'] },
    { includes: ['calza', 'lycra', 'combinad'], excludes: ['termic'] },
    { includes: ['calza', 'doble cintura'], excludes: ['jaspead', 'termic'] },
    { includes: ['calza', 'doble cintura', 'jaspead'], excludes: ['termic'] },
    { includes: ['calza', 'lycra', 'estampad'], excludes: ['termic'] },
    { includes: ['calza', 'gofrad', 'lycra'], excludes: ['termic'] },
    { includes: ['calza', 'lycra', 'recta'], excludes: ['algodon', 'jaspead', 'termic'] },
    { includes: ['calza', 'jaspead', 'recta'], excludes: ['termic'] },
    { includes: ['calza', 'oxford'], excludes: ['jaspead', 'termic'] },
    { includes: ['calza', 'oxford', 'jaspead'], excludes: ['termic'] },
    { includes: ['calza', 'arrugado', 'lycra'], excludes: ['termic'] },
    { includes: ['calza', 'frunce', 'lycra'], excludes: ['termic'] },
    { includes: ['pantalon', 'rustic'], excludes: ['jogger', 'frisad'] },
    { includes: ['pantalon', 'jogger', 'rustic', 'lycra'] },
    { includes: ['pantalon', 'jogger', 'lycra'], excludes: ['jaspead', 'rustic', 'termic'] },
    { includes: ['pantalon', 'jogger', 'lycra', 'jaspead'] },
    { includes: ['pantalon', 'morley'] },
    { includes: ['pantalon', 'modal'] },
    { includes: ['babucha', 'modal'] },
    { includes: ['palazo', 'morley'] },
    { includes: ['babucha', 'cargo', 'rustic'] },
    { includes: ['campera', 'morley'] },
    { includes: ['campera', 'lycra'], excludes: ['morley', 'estampad', 'jaspead', 'rustic'] },
    { includes: ['campera', 'jaspead'] },
    { includes: ['campera', 'estampad'] },
    { includes: ['campera', 'modal'] },
    { includes: ['campera', 'rustic'] },
    { includes: ['buzo', 'frisad'] },
    { includes: ['buzo', 'rustic'] },
    { includes: ['remera', 'manga larga', 'morley'] },
    { includes: ['top', 'liso'] },
    { includes: ['top', 'jaspead'] },
    { includes: ['top', 'estampad'] },
    { includes: ['top', 'morley'] },
    { includes: ['top', 'gofrad'] }
  ];

  const MEN_RULES = [
    { includes: ['pantalon', 'rustic'], excludes: ['frisad'] },
    { includes: ['babucha', 'jogger', 'rustic'] },
    { includes: ['babucha', 'rustic', 'lycra'] },
    { includes: ['babucha', 'jogger', 'lycra'], excludes: ['jaspead'] },
    { includes: ['babucha', 'jogger', 'jaspead'] },
    { includes: ['bermuda', 'rustic'] },
    { includes: ['campera', 'lycra'], excludes: ['jaspead'] },
    { includes: ['campera', 'jaspead'] },
    { includes: ['campera', 'rustic'] },
    { includes: ['buzo', 'rustic'] },
    { includes: ['remera', 'algodon'] }
  ];

  const KIDS_RULES = [
    { includes: ['calza', 'lycra'], excludes: ['algodon', 'jaspead', 'termic'] },
    { includes: ['calza', 'jaspead'], excludes: ['termic'] },
    { includes: ['calza', 'algodon', 'lycra'], excludes: ['termic'] },
    { includes: ['pantalon', 'rustic'] },
    { includes: ['bermuda', 'rustic'] },
    { includes: ['remera'] },
    { includes: ['camiseta'] }
  ];

  const SECTION_RULES = {
    mujer: WOMAN_RULES,
    hombre: MEN_RULES,
    ninos: KIDS_RULES
  };
  const SECTION_PRIORITY = {
    mujer: 0,
    mujeres: 0,
    hombre: 1,
    ninos: 2,
    nino: 2
  };

  const RECOMMENDED_ORDER = Object.freeze({
    'media-estacion': Object.freeze(['calzas', 'pantalones', 'camperas']),
    verano: Object.freeze(['capris', 'ciclistas', 'shorts', 'tops', 'pantalones'])
  });
  const RECOMMENDED_SEASON_ORDER = Object.freeze(['media-estacion', 'verano']);
  const RECOMMENDED_CATEGORY_ALIASES = Object.freeze({
    capris: Object.freeze(['capri', 'capris']),
    ciclistas: Object.freeze(['ciclista', 'ciclistas', 'biker', 'bikers']),
    shorts: Object.freeze(['short', 'shorts']),
    tops: Object.freeze(['top', 'tops']),
    pantalones: Object.freeze([
      'pantalon', 'pantalones', 'jogger', 'joggers', 'babucha', 'babuchas',
      'recto', 'rectos', 'palazo', 'palazos'
    ]),
    calzas: Object.freeze(['calza', 'calzas']),
    camperas: Object.freeze(['campera', 'camperas'])
  });

  const CATALOG_SECTION_ORDER = Object.freeze({ mujer: 0, hombre: 1, ninos: 2 });
  const CATALOG_CATEGORY_ORDER = Object.freeze({
    mujer: Object.freeze(['calzas', 'pantalones', 'remeras', 'camperas', 'tops']),
    hombre: Object.freeze(['pantalones', 'remeras', 'camperas']),
    ninos: Object.freeze(['pantalones', 'remeras', 'camperas'])
  });

  function normalizeText(value){
    const raw = value === null || value === undefined ? '' : String(value);
    return raw.normalize('NFD').replace(DIACRITICS_RE, '').toLowerCase().trim();
  }

  function normalizeRecommendedSeason(value){
    const key = normalizeText(value).replace(/[\s_]+/g, '-');
    if (key.includes('media-estacion') || key === 'media') return 'media-estacion';
    if (key.includes('verano')) return 'verano';
    return key;
  }

  function containsAlias(text, alias){
    const normalized = normalizeText(text).replace(/[^a-z0-9]+/g, ' ').trim();
    const target = normalizeText(alias).replace(/[^a-z0-9]+/g, ' ').trim();
    if (!normalized || !target) return false;
    return (' ' + normalized + ' ').includes(' ' + target + ' ');
  }

  function categoryFromValue(value){
    const keys = Object.keys(RECOMMENDED_CATEGORY_ALIASES);
    for (let i = 0; i < keys.length; i += 1){
      const category = keys[i];
      const aliases = RECOMMENDED_CATEGORY_ALIASES[category];
      for (let j = 0; j < aliases.length; j += 1){
        if (containsAlias(value, aliases[j])) return category;
      }
    }
    return '';
  }

  function normalizeRecommendedCategory(product){
    if (!product || typeof product !== 'object') return '';

    const structuredValues = [
      product.type,
      product.category,
      product.typeKey,
      product.categoryKey
    ];
    for (let i = 0; i < structuredValues.length; i += 1){
      const category = categoryFromValue(structuredValues[i]);
      if (category) return category;
    }

    return categoryFromValue(product.name);
  }

  function recommendedSeasonForProduct(product){
    return normalizeRecommendedSeason(product && (product.seasonKey || product.season));
  }

  function recommendedSort(list){
    const source = Array.isArray(list) ? list : [];
    return source
      .map(function(item, index){
        const season = recommendedSeasonForProduct(item);
        const seasonRank = RECOMMENDED_SEASON_ORDER.indexOf(season);
        const category = normalizeRecommendedCategory(item);
        const categoryOrder = RECOMMENDED_ORDER[season] || [];
        const categoryRank = categoryOrder.indexOf(category);
        return {
          item: item,
          index: index,
          seasonRank: seasonRank < 0 ? RECOMMENDED_SEASON_ORDER.length : seasonRank,
          categoryRank: categoryRank < 0 ? categoryOrder.length : categoryRank
        };
      })
      .sort(function(a, b){
        if (a.seasonRank !== b.seasonRank) return a.seasonRank - b.seasonRank;
        if (a.categoryRank !== b.categoryRank) return a.categoryRank - b.categoryRank;
        return a.index - b.index;
      })
      .map(function(entry){ return entry.item; });
  }

  function normalizedCatalogSection(product){
    const section = normalizeText(product && product.section).replace(/[^a-z0-9]+/g, '');
    if (section === 'mujeres') return 'mujer';
    if (section === 'hombre' || section === 'varon' || section === 'varones') return 'hombre';
    if (section === 'nino' || section === 'ninos' || section === 'nina' || section === 'ninas') return 'ninos';
    return section;
  }

  function catalogCategoryKey(product){
    const raw = product && (product.categoryKey || product.category || product.typeKey || product.type);
    const key = normalizeText(raw).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!key) return '';
    if (key.includes('buzo')) return 'buzos';
    if (key.includes('calza')) return 'calzas';
    if (key.includes('campera')) return 'camperas';
    if (key.includes('pantalon') || key.includes('babucha') || key.includes('jogger')) return 'pantalones';
    if (key.includes('remera') || key.includes('camiseta') || key.includes('musculosa') || key.includes('sudadera')) return 'remeras';
    if (key.includes('top')) return 'tops';
    return key;
  }

  function catalogDefaultSort(list){
    const source = Array.isArray(list) ? list : [];
    return source.map(function(item, index){
      const section = normalizedCatalogSection(item);
      const category = catalogCategoryKey(item);
      const categoryOrder = CATALOG_CATEGORY_ORDER[section] || [];
      const knownCategoryRank = categoryOrder.indexOf(category);
      return {
        item: item,
        index: index,
        sectionRank: Object.prototype.hasOwnProperty.call(CATALOG_SECTION_ORDER, section)
          ? CATALOG_SECTION_ORDER[section]
          : Object.keys(CATALOG_SECTION_ORDER).length,
        categoryRank: knownCategoryRank >= 0 ? knownCategoryRank : categoryOrder.length,
        categoryFallback: knownCategoryRank >= 0 ? '' : category
      };
    }).sort(function(a, b){
      if (a.sectionRank !== b.sectionRank) return a.sectionRank - b.sectionRank;
      if (a.categoryRank !== b.categoryRank) return a.categoryRank - b.categoryRank;
      if (a.categoryFallback !== b.categoryFallback) return a.categoryFallback.localeCompare(b.categoryFallback, 'es');
      return a.index - b.index;
    }).map(function(entry){ return entry.item; });
  }

  function normalizedSeason(value){
    const season = normalizeText(value).replace(/[\s_]+/g, '-');
    if (season.includes('media-estacion') || season === 'media') return 'media-estacion';
    if (season.includes('verano')) return 'verano';
    if (season.includes('invierno')) return 'invierno';
    return season;
  }

  function productSeason(product){
    return normalizedSeason(product && (product.seasonKey || product.season));
  }

  function productHasLycra(product){
    if (!product) return false;
    const values = [product.name, product.material, product.composition, product.description, product.descriptionShort];
    const text = normalizeText(values.filter(Boolean).join(' '));
    return /(^|[^a-z0-9])lycra([^a-z0-9]|$)/.test(text);
  }

  function isNewProduct(product){
    return [product && product.badge, product && product.featuredBadge]
      .some(function(value){ return normalizeText(value) === 'nuevo'; });
  }

  function isValidEditorialRemera(product){
    const type = normalizeText(product && (product.type || product.typeKey || product.category || product.categoryKey));
    const name = normalizeText(product && product.name);
    const category = catalogCategoryKey(product);
    const remeraType = /(^|\s)(remera|remeras|camiseta|camisetas)(\s|$)/.test(type);
    return category === 'remeras' && remeraType && !type.includes('musculosa') && !name.includes('musculosa');
  }

  function isEditorialCampera(product){
    const type = normalizeText(product && (product.type || product.typeKey || product.category || product.categoryKey));
    return catalogCategoryKey(product) === 'camperas' && type.includes('campera');
  }

  function matchesEditorialCollection(product, collectionId){
    if (!product || product.visible === false) return false;
    const collection = normalizeText(collectionId);
    const season = productSeason(product);
    if (collection === 'active') return season === 'verano' && productHasLycra(product);
    if (collection === 'everyday') return season === 'media-estacion';
    if (collection === 'elegance') {
      if (season === 'media-estacion' && catalogCategoryKey(product) === 'pantalones') return true;
      return isNewProduct(product)
        && (isValidEditorialRemera(product) || isEditorialCampera(product));
    }
    return true;
  }

  function ruleMatches(text, rule){
    const includes = Array.isArray(rule.includes) ? rule.includes : [];
    const excludes = Array.isArray(rule.excludes) ? rule.excludes : [];

    for (let i = 0; i < includes.length; i += 1){
      if (!text.includes(includes[i])) return false;
    }
    for (let i = 0; i < excludes.length; i += 1){
      if (text.includes(excludes[i])) return false;
    }
    return true;
  }

  function rankProduct(product, pageSection){
    const section = normalizeText(pageSection || (product && product.section) || '');
    const rules = SECTION_RULES[section];
    if (!Array.isArray(rules) || !rules.length) return Number.MAX_SAFE_INTEGER;

    const name = normalizeText(product && product.name);
    for (let i = 0; i < rules.length; i += 1){
      if (ruleMatches(name, rules[i])) return i;
    }
    return Number.MAX_SAFE_INTEGER;
  }

  function productSectionKey(product){
    const raw = normalizeText(product && product.section);
    if (raw === 'ninos' || raw === 'nino' || raw === 'nina' || raw === 'ninas') return 'ninos';
    if (raw === 'mujeres') return 'mujer';
    return raw;
  }

  function sectionRankForProduct(product){
    const key = productSectionKey(product);
    return Object.prototype.hasOwnProperty.call(SECTION_PRIORITY, key)
      ? SECTION_PRIORITY[key]
      : Number.MAX_SAFE_INTEGER;
  }

  function applyCatalogRelevanceOrder(list, pageSection){
    const source = Array.isArray(list) ? list : [];
    const sectionKey = normalizeText(pageSection || '');
    const explicitSection = Array.isArray(SECTION_RULES[sectionKey]) ? sectionKey : '';
    const useGlobalSectionOrder = !explicitSection;

    return source
      .map((item, index) => ({
        item,
        index,
        sectionRank: useGlobalSectionOrder ? sectionRankForProduct(item) : 0,
        rank: rankProduct(item, explicitSection || productSectionKey(item))
      }))
      .sort((a, b) => {
        if (a.sectionRank !== b.sectionRank) return a.sectionRank - b.sectionRank;
        if (a.rank !== b.rank) return a.rank - b.rank;
        return a.index - b.index;
      })
      .map(entry => entry.item);
  }

  const target = typeof module === 'object' && module.exports ? module.exports : window;
  target.applyCatalogRelevanceOrder = applyCatalogRelevanceOrder;
  target.RECOMMENDED_ORDER = RECOMMENDED_ORDER;
  target.normalizeRecommendedCategory = normalizeRecommendedCategory;
  target.recommendedSort = recommendedSort;
  target.catalogDefaultSort = catalogDefaultSort;
  target.matchesEditorialCollection = matchesEditorialCollection;
  target.productHasLycra = productHasLycra;
})();
