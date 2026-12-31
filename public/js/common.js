(function () {
  'use strict';

  const FAVORITES_KEY = 'rawq_favorites';
  const CART_KEY = 'rawq_cart';
  const DEFAULT_WHATSAPP = '218910000000';

  const RawqCommon = {
    prefersReduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    config: { whatsappNumber: DEFAULT_WHATSAPP, currency: 'د.ل' },

    getFavorites() {
      try {
        const parsed = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        return [];
      }
    },

    saveFavorites(ids) {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids.map(String)));
      this.updateBadges();
    },

    toggleFavorite(id) {
      const strId = String(id);
      const current = this.getFavorites();
      const exists = current.includes(strId);
      const next = exists ? current.filter((x) => x !== strId) : [...current, strId];
      this.saveFavorites(next);
      return !exists;
    },

    getCart() {
      try {
        const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    },

    saveCart(items) {
      localStorage.setItem(CART_KEY, JSON.stringify(Array.isArray(items) ? items : []));
      this.updateBadges();
    },

    updateBadges() {
      const favBadge = document.getElementById('favCountBadge');
      const cartBadge = document.getElementById('cartCountBadge');
      if (favBadge) favBadge.textContent = String(this.getFavorites().length);
      if (cartBadge) {
        const totalQty = this.getCart().reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
        cartBadge.textContent = String(totalQty);
      }
    },

    formatPrice(val) {
      const num = Number(val) || 0;
      return `${num.toFixed(2)} ${this.config.currency}`;
    },

    escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    },

    async fetchConfig() {
      try {
        const res = await fetch('/api/config');
        if (res.ok) {
          const data = await res.json();
          this.config = { ...this.config, ...data };
        }
      } catch {
        // الإبقاء على القيم الافتراضية عند العمل محلياً
      }
      return this.config;
    },

    initHeaderAndMenu() {
      const header = document.getElementById('siteHeader');
      const toggle = document.getElementById('menuToggle');
      const nav = document.getElementById('siteNav');

      function syncScrollHeader() {
        if (!header) return;
        header.classList.toggle('is-scrolled', window.scrollY > 24);
      }

      window.addEventListener('scroll', syncScrollHeader, { passive: true });
      syncScrollHeader();

      if (toggle && nav) {
        toggle.addEventListener('click', () => {
          const isOpen = nav.classList.toggle('is-open');
          toggle.setAttribute('aria-expanded', String(isOpen));
        });

        nav.querySelectorAll('a').forEach((link) => {
          link.addEventListener('click', () => {
            nav.classList.remove('is-open');
            toggle.setAttribute('aria-expanded', 'false');
          });
        });
      }
    },

    initCursorGlow() {
      const glow = document.getElementById('cursorGlow');
      if (!glow || this.prefersReduced || window.matchMedia('(hover: none)').matches) return;

      let targetX = window.innerWidth / 2;
      let targetY = window.innerHeight / 2;
      let currentX = targetX;
      let currentY = targetY;

      document.addEventListener('mousemove', (e) => {
        targetX = e.clientX;
        targetY = e.clientY;
      }, { passive: true });

      function step() {
        currentX += (targetX - currentX) * 0.08;
        currentY += (targetY - currentY) * 0.08;
        glow.style.left = `${currentX}px`;
        glow.style.top = `${currentY}px`;
        requestAnimationFrame(step);
      }

      requestAnimationFrame(step);
    },

    initFooterYear() {
      const yearEl = document.getElementById('year');
      if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    }
  };

  window.RawqCommon = RawqCommon;

  document.addEventListener('DOMContentLoaded', () => {
    RawqCommon.initHeaderAndMenu();
    RawqCommon.initCursorGlow();
    RawqCommon.initFooterYear();
    RawqCommon.updateBadges();
  });
})();