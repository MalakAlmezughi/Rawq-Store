(function () {
  'use strict';

  const C = window.RawqCommon;
  if (!C) return;

  const PRODUCT_KEYS_BY_ID = {
    '1': 'graduation_mug',
    '2': 'wedding_mugs',
    '3': 'wedding_set',
    '4': 'engraved_plate',
    '5': 'name_mug',
    '6': 'logo_mug',
  };

  const CORE_SERVICES = [
    {
      id: 'graduation_mug',
      title: 'كوب التخرج',
      subtitle: 'اختر لون الكوب وتصميم قبعة التخرج مع نقش الاسم والعبارة وإضافات اختيارية.',
      base_price: 100,
      image: 'images/graduation-mug.jpg',
    },
    {
      id: 'wedding_mugs',
      title: 'طقم أكواب العرسان',
      subtitle: 'كوبان بنفس اللون المختار مع تخصيص ونقش مستقل لكل كوب على حدة.',
      base_price: 200,
      image: 'images/wedding-mugs.jpg',
    },
    {
      id: 'wedding_set',
      title: 'طقم العرسان (كوبان + صحن)',
      subtitle: 'كوبان بتخصيص مستقل مع صحن منقوش بلون موحد ثابت للطقم.',
      base_price: 345,
      image: 'images/wedding-set.jpg',
    },
    {
      id: 'engraved_plate',
      title: 'صحن منقوش',
      subtitle: 'نقش عبارة أو اسم أو وصف تصميم مخصص على الصحن مع ملاحظات التنفيذ.',
      base_price: 145,
      image: 'images/engraved-plate.jpg',
    },
    {
      id: 'name_mug',
      title: 'كوب باسم أو عبارة',
      subtitle: 'اختر اللون واكتب الاسم أو العبارة الأساسية مع إمكانية إضافة نقش داخلي أو جانبي.',
      base_price: 100,
      image: 'images/name-mug.jpg',
    },
    {
      id: 'logo_mug',
      title: 'كوب بشعار',
      subtitle: 'اختر الشعار المناسب من الخيارات المرئية مع اللون وإضافات النقش الاختيارية.',
      base_price: 100,
      image: 'images/logo-mug.jpg',
    },
  ];

  function resolveProductKey(service) {
    if (service.product_key && CORE_SERVICES.some((p) => p.id === service.product_key)) {
      return service.product_key;
    }
    const rawId = String(service.id ?? '').trim();
    if (CORE_SERVICES.some((p) => p.id === rawId)) return rawId;
    return PRODUCT_KEYS_BY_ID[rawId] || 'graduation_mug';
  }

  function initHeroSlider() {
    const slider = document.getElementById('heroSlider');
    if (!slider) return;

    const slides = Array.from(slider.querySelectorAll('.slide'));
    const dots = Array.from(slider.querySelectorAll('.hero-dot'));
    if (slides.length <= 1) return;

    let current = 0;
    let timer = null;
    const INTERVAL_MS = 5000;

    function goTo(index) {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === current);
        slide.classList.toggle('active', i === current);
      });
      dots.forEach((dot, i) => {
        const active = i === current;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });
    }

    function startAuto() {
      stopAuto();
      if (C.prefersReduced) return;
      timer = setInterval(() => {
        goTo(current + 1);
      }, INTERVAL_MS);
    }

    function stopAuto() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.getAttribute('data-slide-to'));
        if (!Number.isNaN(idx)) {
          goTo(idx);
          startAuto();
        }
      });
    });

    slider.addEventListener('mouseenter', stopAuto);
    slider.addEventListener('mouseleave', startAuto);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAuto();
      else startAuto();
    });

    goTo(0);
    startAuto();
  }

  function renderServiceCard(service) {
    const productKey = resolveProductKey(service);
    const favId = String(service.id ?? productKey);
    const isFav = C.getFavorites().includes(favId) || C.getFavorites().includes(productKey);
    const fallback = CORE_SERVICES.find((p) => p.id === productKey);
    const imgSrc = C.escapeHtml(
      service.image || service.image_url || (fallback && fallback.image) || 'images/placeholder.jpg'
    );
    const title = C.escapeHtml(service.title || service.name || (fallback && fallback.title) || 'خدمة نقش');
    const subtitle = C.escapeHtml(
      service.subtitle || service.category || (fallback && fallback.subtitle) || 'نقش ليزر على السيراميك'
    );
    const rawPrice = service.base_price ?? service.price ?? (fallback && fallback.base_price) ?? 0;
    const price = C.formatPrice(rawPrice);
    const href = `customize.html?product=${encodeURIComponent(productKey)}`;

    return `
      <article class="service-card" data-product="${C.escapeHtml(productKey)}" data-service-id="${C.escapeHtml(favId)}">
        <div class="service-card-media">
          <button
            type="button"
            class="fav-toggle-btn ${isFav ? 'is-favorited' : ''}"
            data-fav-id="${C.escapeHtml(productKey)}"
            aria-label="${isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}"
            aria-pressed="${String(isFav)}"
          >${isFav ? '❤️' : '🤍'}</button>
          <a href="${href}">
            <img src="${imgSrc}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='images/placeholder.jpg';">
          </a>
        </div>
        <div class="service-card-body">
          <h3 class="service-card-title">
            <a href="${href}">${title}</a>
          </h3>
          <p class="service-card-sub">${subtitle}</p>
          <p class="service-card-price">${price}</p>
          <div class="service-card-actions">
            <a href="${href}" class="btn btn-primary">تخصيص واختيار</a>
          </div>
        </div>
      </article>
    `;
  }

  function applyWhatsappLinks(phoneNumber) {
    const cleanPhone = String(phoneNumber || '218946826977').replace(/\D/g, '');
    const text = encodeURIComponent('مرحباً رَوْق، أود الاستفسار عن خدمات النقش بالليزر.');
    const waUrl = `https://wa.me/${cleanPhone}?text=${text}`;

    const waCta = document.getElementById('whatsappCta');
    if (waCta) waCta.href = waUrl;

    const topWaLink = document.getElementById('topWhatsappLink');
    if (topWaLink) topWaLink.href = waUrl;

    const topWaDisplay = document.getElementById('topWhatsappDisplay');
    if (topWaDisplay && cleanPhone) {
      topWaDisplay.textContent = `+${cleanPhone}`;
    }
  }

  async function loadHomeData() {
    const cfg = await C.fetchConfig();
    applyWhatsappLinks(cfg.whatsappNumber);

    const grid = document.getElementById('servicesGrid');
    if (!grid) return;

    grid.classList.add('design-grid', 'design-grid--scroll');

    try {
      const res = await fetch('/api/services');
      if (!res.ok) throw new Error('Failed to load services');
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.services || []);

      const items = list.length >= 6 ? list : CORE_SERVICES;
      grid.innerHTML = items.map(renderServiceCard).join('');
    } catch {
      grid.innerHTML = CORE_SERVICES.map(renderServiceCard).join('');
    }
  }

  function initFavoriteDelegation() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.fav-toggle-btn');
      if (!btn) return;
      const id = btn.getAttribute('data-fav-id');
      if (!id) return;

      const added = C.toggleFavorite(id);
      btn.textContent = added ? '❤️' : '🤍';
      btn.classList.toggle('is-favorited', added);
      btn.setAttribute('aria-pressed', String(added));
      btn.setAttribute('aria-label', added ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة');
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeroSlider();
    initFavoriteDelegation();
    loadHomeData();
  });
})();
