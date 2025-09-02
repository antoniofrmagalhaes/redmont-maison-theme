(function () {
  function initMenu() {
    const header = document.querySelector('.header-v2');
    if (!header) return;

    const menuContainer = header.querySelector('.hv2-menu');
    const overlay = header.querySelector('#hv2-menu-overlay');
    if (!menuContainer || !overlay) return;

    const items = menuContainer.querySelectorAll('.hv2-item.has-children');
    let openItem = null;

    function showOverlay() {
      overlay.setAttribute('aria-hidden', 'false');
      requestAnimationFrame(() => overlay.classList.add('is-active'));
    }

    function hideOverlay() {
      overlay.classList.remove('is-active');
      overlay.setAttribute('aria-hidden', 'true');
    }

    function openMenu(it) {
      const panel = it.querySelector('.hv2-panel');
      const btn = it.querySelector('.hv2-chevron');
      it.setAttribute('aria-expanded', 'true');
      if (btn) btn.setAttribute('aria-expanded', 'true');
      if (panel) {
        panel.hidden = false;
        requestAnimationFrame(() => panel.classList.add('is-open'));
      }
      showOverlay();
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
      hideOverlay();
      openItem = null;
    }

    // Fechar o menu ao clicar no overlay
    overlay.addEventListener('click', closeOpenMenu);

    items.forEach((it) => {
      const panel = it.querySelector('.hv2-panel');
      const link = it.querySelector('.hv2-menu-link');
      if (!panel) return;

      const handleToggle = (e) => {
        // Impede que o clique dentro do painel aberto feche o menu
        if (e.target.closest('.hv2-panel')) return;

        // Impede a navegação do link principal se ele tiver um submenu
        if (link && e.target.closest('a') === link) e.preventDefault();

        const isOpen = it.getAttribute('aria-expanded') === 'true';

        // Se outro item de menu já estiver aberto, feche-o primeiro
        if (openItem && openItem !== it) closeOpenMenu();

        // Alterna o estado do item clicado
        if (isOpen) {
          closeOpenMenu();
        } else {
          openMenu(it);
        }
      };

      it.addEventListener('click', handleToggle);
    });

    // Fechar o menu ao clicar fora dele
    document.addEventListener('click', (e) => {
      if (openItem && !header.contains(e.target)) {
        closeOpenMenu();
      }
    });

    // Fechar com a tecla 'Escape'
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openItem) {
        closeOpenMenu();
      }
    });

    // Exponha a função de fechar para que outros scripts possam usá-la
    window.HV2 = window.HV2 || {};
    window.HV2.closeMenu = closeOpenMenu;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMenu);
  } else {
    initMenu();
  }
})();
