(function () {
  function ready(fn) {
    if (document.readyState !== 'loading') {
      fn();
    } else {
      document.addEventListener('DOMContentLoaded', fn);
    }
  }
  ready(function () {
    var panel = document.getElementById('CartPanel');
    var trigger = document.getElementById('CartIconBubble');
    var overlay = document.getElementById('hv2-overlay');
    if (!panel || !overlay) return;

    function openCart() {
      panel.classList.add('is-open');
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
      if (window.HV2Overlay && window.HV2Overlay.show) window.HV2Overlay.show('cart');
      else overlay.classList.add('show');
    }

    function closeCart() {
      if (!panel.classList.contains('is-open')) return;
      panel.classList.remove('is-open');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      if (window.HV2Overlay && window.HV2Overlay.hide) window.HV2Overlay.hide('cart');
      else overlay.classList.remove('show');
    }

    var closeBtn = panel.querySelector('[data-cartv2-close]');
    if (closeBtn)
      closeBtn.addEventListener('click', function (e) {
        e.preventDefault();
        closeCart();
      });

    if (overlay) {
      overlay.addEventListener('click', function () {
        closeCart();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeCart();
      }
    });

    window.HV2 = window.HV2 || {};
    if (!window.HV2.openCart) window.HV2.openCart = openCart;
    if (!window.HV2.closeCart) window.HV2.closeCart = closeCart;
  });
})();
