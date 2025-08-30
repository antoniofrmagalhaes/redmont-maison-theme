(function () {
  const header = document.querySelector('.header-v2');
  if (!header) return;

  const panel = document.getElementById('hv2-cart-panel');
  const trigger = header.querySelector('.hv2-cart-trigger');
  const closeBtn = document.getElementById('hv2-cart-close');

  function isOpen() {
    return panel && !panel.hidden && panel.classList.contains('is-open');
  }

  function openCart() {
    if (!panel) return;
    if (window.HV2 && typeof window.HV2.closeMenu === 'function') window.HV2.closeMenu();
    if (window.HV2 && typeof window.HV2.closeSearch === 'function') window.HV2.closeSearch();

    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('is-open'));
    if (window.HV2Overlay) window.HV2Overlay.show('cart');
  }

  function closeCart() {
    if (!panel || !isOpen()) return;
    panel.classList.remove('is-open');
    const onEnd = (e) => {
      if (e.propertyName === 'transform') {
        panel.hidden = true;
        panel.removeEventListener('transitionend', onEnd);
      }
    };
    panel.addEventListener('transitionend', onEnd);
    if (window.HV2Overlay) window.HV2Overlay.hide('cart');
  }

  if (trigger) {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      isOpen() ? closeCart() : openCart();
    });
  }
  if (closeBtn) closeBtn.addEventListener('click', closeCart);

  document.addEventListener('click', (e) => {
    if (!panel || panel.hidden) return;
    const inside = panel.contains(e.target) || (trigger && trigger.contains(e.target));
    if (!inside) closeCart();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCart();
  });

  if (panel && window.MutationObserver) {
    const sync = () => {
      const active = !panel.hidden && panel.classList.contains('is-open');
      if (window.HV2Overlay) active ? window.HV2Overlay.show('cart') : window.HV2Overlay.hide('cart');
    };
    new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['class', 'hidden'] });
    sync();
  }

  header.addEventListener('click', (e) => {
    const btn = e.target.closest('.qty-btn');
    if (!btn || !panel || panel.hidden) return;
    const delta = Number(btn.dataset.delta || 0);
    const input = btn.parentElement.querySelector('.qty-input');
    if (!input) return;
    const min = Number(input.min || 1);
    const val = Math.max(min, Number(input.value || 1) + delta);
    input.value = val;
  });
})();
