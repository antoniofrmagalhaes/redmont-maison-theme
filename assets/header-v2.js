(function () {
  function init() {
    const header = document.querySelector('.header-v2');
    if (!header) return;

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

    const items = header.querySelectorAll('.hv2-item.has-children');
    let openItem = null;

    function open(it) {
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

    function closeOpen() {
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
        if (openItem && openItem !== it) closeOpen();
        if (isOpen) closeOpen();
        else open(it);
      };

      it.addEventListener('click', handleToggle);
    });

    document.addEventListener('click', (e) => {
      if (openItem && !header.contains(e.target)) closeOpen();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeOpen();
    });

    const searchPanel = document.getElementById('hv2-search-panel');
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
