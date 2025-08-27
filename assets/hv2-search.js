(function () {
  var header = document.getElementById('hv2-root');
  if (!header) return;
  var overlay = document.getElementById('hv2-overlay');
  var searchTrigger = header.querySelector('.hv2-search-trigger');
  var searchPanel = document.getElementById('hv2-search-panel');
  var searchInput = document.getElementById('hv2-search-input');
  var searchClose = document.getElementById('hv2-search-close');
  var resultsBox = document.getElementById('hv2-search-results');
  var hint = document.getElementById('hv2-search-hint');
  var goBox = document.getElementById('hv2-search-go');

  var sfToken = header.getAttribute('data-sf-token') || '';
  var sfVersion = header.getAttribute('data-sf-version') || '2024-07';
  var currencySymbol = header.getAttribute('data-currency-symbol') || '';

  var openItem = null;
  var items = header.querySelectorAll('.hv2-item.has-children');
  var searchOpen = false;
  var inFlight = null;
  var debounceTimer = null;

  function open(it) {
    var panel = it.querySelector('.hv2-panel');
    var btn = it.querySelector('.hv2-chevron');
    it.setAttribute('aria-expanded', 'true');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    if (panel) {
      panel.hidden = false;
      requestAnimationFrame(function () {
        panel.classList.add('is-open');
      });
    }
    if (overlay) overlay.classList.add('show');
    openItem = it;
  }
  function closeOpen() {
    if (!openItem) return;
    var panel = openItem.querySelector('.hv2-panel');
    var btn = openItem.querySelector('.hv2-chevron');
    openItem.setAttribute('aria-expanded', 'false');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (panel) {
      panel.classList.remove('is-open');
      var onEnd = function (e) {
        if (e.propertyName === 'opacity') {
          panel.hidden = true;
          panel.removeEventListener('transitionend', onEnd);
        }
      };
      panel.addEventListener('transitionend', onEnd);
    }
    if (!searchOpen && overlay) overlay.classList.remove('show');
    openItem = null;
  }
  function openSearch() {
    if (openItem) closeOpen();
    if (!searchPanel) return;
    searchPanel.hidden = false;
    requestAnimationFrame(function () {
      searchPanel.classList.add('is-open');
    });
    if (overlay) overlay.classList.add('show');
    searchOpen = true;
    if (searchInput) searchInput.focus();
  }
  function closeSearch() {
    if (!searchOpen || !searchPanel) return;
    searchPanel.classList.remove('is-open');
    var onEnd = function (e) {
      if (e.propertyName === 'opacity') {
        searchPanel.hidden = true;
        searchPanel.removeEventListener('transitionend', onEnd);
      }
    };
    searchPanel.addEventListener('transitionend', onEnd);
    searchOpen = false;
    if (!openItem && overlay) overlay.classList.remove('show');
    clearResults();
    clearGo();
    if (inFlight) inFlight.abort();
    inFlight = null;
    if (searchInput) searchInput.value = '';
    if (hint) hint.textContent = 'Type at least 3 characters.';
  }
  function clearResults() {
    if (resultsBox) resultsBox.innerHTML = '';
  }
  function clearGo() {
    if (goBox) goBox.innerHTML = '';
  }

  items.forEach(function (it) {
    var panel = it.querySelector('.hv2-panel');
    var link = it.querySelector('.hv2-menu-link');
    if (!panel) return;
    var handleToggle = function (e) {
      if (e.target.closest('.hv2-panel')) return;
      if (link && e.target.closest('a') === link) e.preventDefault();
      var isOpen = it.getAttribute('aria-expanded') === 'true';
      if (openItem && openItem !== it) closeOpen();
      if (searchOpen) closeSearch();
      if (isOpen) closeOpen();
      else open(it);
    };
    it.addEventListener('click', handleToggle);
  });

  document.addEventListener('click', function (e) {
    if (openItem && !header.contains(e.target)) closeOpen();
    if (searchOpen && searchPanel && !searchPanel.contains(e.target) && !e.target.closest('.hv2-search-trigger'))
      closeSearch();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeOpen();
      closeSearch();
    }
  });
  if (overlay)
    overlay.addEventListener('click', function () {
      closeOpen();
      closeSearch();
    });
  if (searchTrigger) searchTrigger.addEventListener('click', openSearch);
  if (searchClose) searchClose.addEventListener('click', closeSearch);

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim();
      if (debounceTimer) clearTimeout(debounceTimer);
      if (q.length < 3) {
        if (hint) hint.textContent = 'Type at least 3 characters.';
        clearResults();
        clearGo();
        if (inFlight) inFlight.abort();
        inFlight = null;
        return;
      }
      if (hint) hint.textContent = '';
      debounceTimer = setTimeout(function () {
        runSuggest(q);
      }, 250);
    });
  }

  function money(amountStr) {
    var n = parseFloat(amountStr || '0');
    if (!isFinite(n) || n <= 0) return '';
    return currencySymbol + n.toFixed(2);
  }
  function toCents(amountStr) {
    var n = parseFloat(amountStr || '0');
    return isFinite(n) ? Math.round(n * 100) : 0;
  }

  async function runSuggest(term) {
    if (inFlight) inFlight.abort();
    inFlight = new AbortController();
    clearResults();
    clearGo();
    try {
      var url =
        '/search/suggest.json?q=' +
        encodeURIComponent(term) +
        '&resources[type]=product,page,article,collection&resources[limit]=5&section_id=predictive-search';
      var res = await fetch(url, { signal: inFlight.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('suggest failed');
      var data = await res.json();
      var results = extractGroups(data);
      var hasAny =
        results.products.length > 0 ||
        results.pages.length > 0 ||
        results.suggestions.length > 0 ||
        results.collections.length > 0 ||
        results.articles.length > 0;
      if (!hasAny) {
        renderGo(term);
        if (hint) hint.textContent = 'No results.';
        return;
      }
      if (results.products.length > 0) {
        var needEnrich = results.products.some(function (p) {
          return !(p.price && p.image);
        });
        if (needEnrich && sfToken) {
          try {
            var enriched = await enrichProducts(
              results.products
                .map(function (p) {
                  return p.handle;
                })
                .filter(Boolean)
                .slice(0, 5)
            );
            results.products = mergeProductData(results.products, enriched);
          } catch (e) {}
        }
      }
      renderGroups(term, results);
    } catch (err) {
      if (err.name === 'AbortError') return;
      renderGo(term);
      if (hint) hint.textContent = 'Error searching.';
    }
  }

  function extractGroups(payload) {
    var out = { suggestions: [], products: [], pages: [], articles: [], collections: [] };
    try {
      var rs = payload.resources || payload.results || payload;
      var queries = (rs.queries && rs.queries) || payload.queries || {};
      var sugg = queries.suggestions || [];
      out.suggestions = sugg.map(function (s) {
        return { title: s.text || s.term || s, url: '/search?q=' + encodeURIComponent(s.text || s.term || s) };
      });
      var r = rs.results || rs;
      var prods = r.products || [];
      out.products = prods.map(function (p) {
        var img = (p.image && p.image) || (p.featured_image && p.featured_image) || (p.images && p.images[0]) || null;
        return {
          title: p.title,
          handle: p.handle,
          url: p.url || '/products/' + (p.handle || ''),
          image: img ? img.url || img.src || img : null,
          price: p.price_min || p.price,
          compare_at_price: p.compare_at_price_max || p.compare_at_price,
          description: p.body_html ? stripHtml(p.body_html) : p.description || '',
          vendor: p.vendor || '',
        };
      });
      var pages = r.pages || [];
      out.pages = pages.map(function (pg) {
        return { title: pg.title, url: pg.url || '/pages/' + (pg.handle || '') };
      });
      var arts = r.articles || [];
      out.articles = arts.map(function (a) {
        return { title: a.title, url: a.url || '/blogs/' + (a.blog_handle || '') + '/' + (a.handle || '') };
      });
      var cols = r.collections || [];
      out.collections = cols.map(function (c) {
        return { title: c.title, url: c.url || '/collections/' + (c.handle || '') };
      });
    } catch (e) {}
    return out;
  }

  function stripHtml(html) {
    var div = document.createElement('div');
    div.innerHTML = html || '';
    return (div.textContent || div.innerText || '').replace(/\s+/g, ' ').trim();
  }

  async function enrichProducts(handles) {
    var unique = Array.from(new Set(handles)).filter(Boolean);
    if (unique.length === 0) return {};
    var q =
      'query GetP($handles:[String!]){products(first:' +
      unique.length +
      ',query:' +
      JSON.stringify(
        unique
          .map(function (h) {
            return 'handle:' + h;
          })
          .join(' OR ')
      ) +
      '){edges{node{handle title description featuredImage{url altText} priceRange{minVariantPrice{amount currencyCode}} variants(first:1){edges{node{price{amount} compareAtPrice{amount}}}}}}}}';
    var res = await fetch('/api/' + sfVersion + '/graphql.json', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': sfToken,
        Accept: 'application/json',
      },
      body: JSON.stringify({ query: q }),
    });
    if (!res.ok) throw new Error('enrich failed');
    var data = await res.json();
    var edges = (data && data.data && data.data.products && data.data.products.edges) || [];
    var map = {};
    edges.forEach(function (e) {
      var n = e.node || {};
      map[n.handle] = {
        image: (n.featuredImage && n.featuredImage.url) || null,
        price:
          (n.variants &&
            n.variants.edges &&
            n.variants.edges[0] &&
            n.variants.edges[0].node &&
            n.variants.edges[0].node.price &&
            n.variants.edges[0].node.price.amount) ||
          (n.priceRange && n.priceRange.minVariantPrice && n.priceRange.minVariantPrice.amount) ||
          null,
        compare:
          (n.variants &&
            n.variants.edges &&
            n.variants.edges[0] &&
            n.variants.edges[0].node &&
            n.variants.edges[0].node.compareAtPrice &&
            n.variants.edges[0].node.compareAtPrice.amount) ||
          null,
        description: n.description || '',
      };
    });
    return map;
  }

  function mergeProductData(list, map) {
    return list.map(function (p) {
      var m = map[p.handle] || {};
      var price = p.price || m.price || null;
      var compare = p.compare_at_price || m.compare || null;
      var image = p.image || m.image || null;
      var desc = p.description || m.description || '';
      return {
        title: p.title,
        handle: p.handle,
        url: p.url,
        image: image,
        price: price,
        compare_at_price: compare,
        description: desc,
        vendor: p.vendor || '',
      };
    });
  }

  function renderGo(term) {
    if (!goBox) return;
    var arrow =
      '<span class="arrow"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M11.293 4.293a1 1 0 011.414 0l4.999 5a1 1 0 010 1.414l-5 5a1 1 0 11-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-3.293-3.293a1 1 0 010-1.414z" fill="currentColor"/></svg></span>';
    var href = '/search?q=' + encodeURIComponent(term) + '&options%5Bprefix%5D=last';
    goBox.innerHTML =
      '<a class="hv2-link-row" href="' + href + '"><span>Search for “' + escapeHtml(term) + '”</span>' + arrow + '</a>';
  }
  function hideGo() {
    if (goBox) goBox.innerHTML = '';
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderGroups(term, groups) {
    hideGo();
    clearResults();
    var parts = [];
    if (groups.suggestions.length > 0) {
      var sugItems = groups.suggestions
        .map(function (s) {
          return '<li><a class="hv2-search-title" href="' + s.url + '">' + escapeHtml(s.title) + '</a></li>';
        })
        .join('');
      parts.push(
        '<div class="hv2-group"><div class="hv2-group-head">Suggestions</div><ul class="hv2-group-list">' +
          sugItems +
          '</ul></div>'
      );
    }
    if (groups.products.length > 0) {
      var prodItems = groups.products
        .map(function (p) {
          var href = p.url || '/products/' + (p.handle || '');
          var img = p.image || '';
          var title = p.title || '';
          var desc = (p.description || '').slice(0, 120);
          var price = p.price || '';
          var compare = p.compare_at_price || null;
          var priceC = toCents(price);
          var compareC = compare ? toCents(compare) : 0;
          var hasDiscount = compareC > priceC && priceC > 0;
          var savePct = hasDiscount ? Math.round(((compareC - priceC) / compareC) * 100) : 0;
          return (
            '<div class="hv2-group-item">' +
            (img
              ? '<a href="' +
                href +
                '"><img class="hv2-search-thumb" src="' +
                img +
                '" alt="' +
                escapeHtml(title) +
                '"></a>'
              : '<span></span>') +
            '<div class="hv2-search-meta"><a class="hv2-search-title" href="' +
            href +
            '">' +
            escapeHtml(title) +
            '</a>' +
            (desc ? '<div class="hv2-search-desc">' + escapeHtml(desc) + '</div>' : '') +
            (hasDiscount ? '<span class="hv2-save">save ' + savePct + '%</span>' : '') +
            '</div>' +
            '<div class="hv2-price">' +
            (hasDiscount ? '<span class="hv2-compare">' + money(compare) + '</span>' : '') +
            (price ? '<span>' + money(price) + '</span>' : '') +
            '</div></div>'
          );
        })
        .join('');
      parts.push(
        '<div class="hv2-group"><div class="hv2-group-head">Products</div><div class="hv2-group-list">' +
          prodItems +
          '</div></div>'
      );
    }
    if (groups.pages.length > 0) {
      var pageItems = groups.pages
        .map(function (pg) {
          return '<li><a class="hv2-search-title" href="' + pg.url + '">' + escapeHtml(pg.title) + '</a></li>';
        })
        .join('');
      parts.push(
        '<div class="hv2-group"><div class="hv2-group-head">Pages</div><ul class="hv2-group-list">' +
          pageItems +
          '</ul></div>'
      );
    }
    if (groups.collections.length > 0) {
      var colItems = groups.collections
        .map(function (c) {
          return '<li><a class="hv2-search-title" href="' + c.url + '">' + escapeHtml(c.title) + '</a></li>';
        })
        .join('');
      parts.push(
        '<div class="hv2-group"><div class="hv2-group-head">Collections</div><ul class="hv2-group-list">' +
          colItems +
          '</ul></div>'
      );
    }
    if (groups.articles.length > 0) {
      var artItems = groups.articles
        .map(function (a) {
          return '<li><a class="hv2-search-title" href="' + a.url + '">' + escapeHtml(a.title) + '</a></li>';
        })
        .join('');
      parts.push(
        '<div class="hv2-group"><div class="hv2-group-head">Articles</div><ul class="hv2-group-list">' +
          artItems +
          '</ul></div>'
      );
    }
    resultsBox.innerHTML = parts.join('');
  }
})();
