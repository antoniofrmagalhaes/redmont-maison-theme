(function () {
  function init() {
    const header = document.querySelector('.header-v2');
    if (!header) return;

    // Lógica compartilhada do Overlay
    const overlayEl = document.getElementById('hv2-overlay');
    window.HV2Overlay = window.HV2Overlay || {
      el: overlayEl,
      users: new Set(),
      show(id) {
        this.users.add(id);
        if (this.el) this.el.classList.add('show');
      },
      hide(id) {
        this.users.delete(id);
        if (this.el && this.users.size === 0) this.el.classList.remove('show');
      },
    };

    // Lógica do Menu
    const items = header.querySelectorAll('.hv2-item.has-children');
    let openItem = null;

    function openMenu(it) {
      const panel = it.querySelector('.hv2-panel');
      const btn = it.querySelector('.hv2-chevron');
      it.setAttribute('aria-expanded', 'true');
      if (btn) btn.setAttribute('aria-expanded', 'true');
      if (panel) {
        panel.hidden = false;
        requestAnimationFrame(() => panel.classList.add('is-open'));
      }
      window.HV2Overlay.show('menu');
      openItem = it;
    }

    function closeOpenMenu() {
      if (!openItem) return;
      const panel = openItem.querySelector('.hv2-panel');
      const btn = openItem.querySelector('.hv2-chevron');
      openItem.setAttribute('aria-expanded', 'false');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (panel) {
        panel.classList.remove('is-open');
        const onEnd = (e) => {
          if (e.propertyName === 'opacity') {
            panel.hidden = true;
            panel.removeEventListener('transitionend', onEnd);
          }
        };
        panel.addEventListener('transitionend', onEnd);
      }
      window.HV2Overlay.hide('menu');
      openItem = null;
    }

    items.forEach((it) => {
      const panel = it.querySelector('.hv2-panel');
      const link = it.querySelector('.hv2-menu-link');
      if (!panel) return;

      const handleToggle = (e) => {
        if (e.target.closest('.hv2-panel')) return;
        if (link && e.target.closest('a') === link) e.preventDefault();
        const isOpen = it.getAttribute('aria-expanded') === 'true';
        if (openItem && openItem !== it) closeOpenMenu();
        if (isOpen) closeOpenMenu();
        else openMenu(it);
      };

      it.addEventListener('click', handleToggle);
    });

    // Lógica da Busca
    const searchPanel = document.getElementById('hv2-search-panel');

    function closeSearchPanel() {
      if (!searchPanel) return;
      if (searchPanel.hidden || !searchPanel.classList.contains('is-open')) return;
      searchPanel.classList.remove('is-open');
      const onEnd = (e) => {
        if (e.propertyName === 'opacity') {
          searchPanel.hidden = true;
          searchPanel.removeEventListener('transitionend', onEnd);
        }
      };
      searchPanel.addEventListener('transitionend', onEnd);
      window.HV2Overlay.hide('search');
    }

    if (searchPanel) {
      const sync = () => {
        const active = !searchPanel.hidden && searchPanel.classList.contains('is-open');
        if (active) window.HV2Overlay.show('search');
        else window.HV2Overlay.hide('search');
      };
      const mo = new MutationObserver(sync);
      mo.observe(searchPanel, { attributes: true, attributeFilter: ['class', 'hidden'] });
      sync();
    }

    function blockEnter(e) {
      const el = document.activeElement;
      if (e.key === 'Enter' && el && el.id === 'hv2-search-input') {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    }
    document.addEventListener('keydown', blockEnter, true);

    // Lógica do Carrinho
    var cartPanel = document.getElementById('cart-v2-panel') || document.getElementById('CartPanel');
    var cartTriggers = document.querySelectorAll('.cart-v2-trigger, .hv2-cart-trigger, #CartIconBubble');
    var cartCloseBtn = cartPanel ? cartPanel.querySelector('[data-cart-close]') : null;

    function lockScroll() {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    }

    function unlockScroll() {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    }

    function setCartExpanded(expanded) {
      cartTriggers.forEach(function (t) {
        if (t && t.hasAttribute('aria-expanded')) {
          t.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        }
      });
    }

    function openCart() {
      if (!cartPanel) return;

      closeOpenMenu();
      closeSearchPanel();

      cartPanel.classList.add('is-open');
      window.HV2Overlay.show('cart');
      setCartExpanded(true);
      lockScroll();
    }

    function closeCart() {
      if (!cartPanel) return;
      if (!cartPanel.classList.contains('is-open')) return;

      cartPanel.classList.remove('is-open');
      window.HV2Overlay.hide('cart');
      setCartExpanded(false);
      unlockScroll();
    }

    cartTriggers.forEach(function (t) {
      t.addEventListener('click', function (e) {
        e.preventDefault();
        cartPanel.classList.contains('is-open') ? closeCart() : openCart();
      });
    });

    if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
    if (overlayEl) overlayEl.addEventListener('click', closeCart);

    // Lógica de atualização do carrinho (permanece a mesma)
    function updateQty(key, qty) {
      fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key, quantity: qty }),
      }).then(function () {
        location.reload();
      });
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.qty-btn');
      if (btn) {
        var wrap = btn.closest('.cart-v2-qty, .cartv2-qty');
        if (!wrap) return;
        var input = wrap.querySelector('.qty-input');
        var key = wrap.getAttribute('data-key');
        var val = parseInt((input && input.value) || '0', 10);
        if (btn.dataset.action === 'increment') val += 1;
        if (btn.dataset.action === 'decrement') val = Math.max(0, val - 1);
        updateQty(key, val);
        return;
      }

      var rm = e.target.closest('.cart-v2-remove, .cartv2-remove');
      if (rm) {
        var k = rm.getAttribute('data-key');
        updateQty(k, 0);
      }
    });

    // Fechar todos os painéis com Esc e click no overlay
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeOpenMenu();
        closeSearchPanel();
        closeCart();
      }
    });

    document.addEventListener('click', (e) => {
      if (openItem && !header.contains(e.target)) closeOpenMenu();
      if (!e.target.closest('.hv2-search-panel') && !e.target.closest('.hv2-search-trigger')) {
        closeSearchPanel();
      }
      if (!e.target.closest('.cart-v2-panel') && !e.target.closest('.cart-v2-trigger, .hv2-cart-trigger')) {
        closeCart();
      }
    });

    // Exponha as funções para outros scripts, se necessário
    window.HV2 = window.HV2 || {};
    window.HV2.closeMenu = closeOpenMenu;
    window.HV2.closeSearch = closeSearchPanel;
    window.HV2.closeCart = closeCart;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
