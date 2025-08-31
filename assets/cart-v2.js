(function () {
  var panel = document.getElementById('cart-v2-panel') || document.getElementById('CartPanel');
  var overlay = document.getElementById('hv2-overlay');
  var triggers = document.querySelectorAll('.cart-v2-trigger, .hv2-cart-trigger, #CartIconBubble');
  var closeBtn = panel ? panel.querySelector('[data-cart-close]') : null;

  function lockScroll() {
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }

  function unlockScroll() {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  }

  function setExpanded(expanded) {
    triggers.forEach(function (t) {
      if (t && t.hasAttribute('aria-expanded')) {
        t.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
    });
  }

  function openCart() {
    if (!panel) return;

    if (window.HV2 && typeof window.HV2.closeMenu === 'function') window.HV2.closeMenu();
    if (window.HV2 && typeof window.HV2.closeSearch === 'function') window.HV2.closeSearch();

    panel.classList.add('is-open');
    overlay.classList.add('is-active');
    setExpanded(true);
    lockScroll();
  }

  function closeCart() {
    if (!panel) return;
    if (!panel.classList.contains('is-open')) return;

    panel.classList.remove('is-open');
    overlay.classList.remove('is-active');
    setExpanded(false);
    unlockScroll();
  }

  triggers.forEach(function (t) {
    t.addEventListener('click', function (e) {
      e.preventDefault();
      panel.classList.contains('is-open') ? closeCart() : openCart();
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeCart);
  overlay.addEventListener('click', closeCart);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeCart();
  });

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
})();
