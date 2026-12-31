(function () {
  'use strict';

  const C = window.RawqCommon;
  if (!C) return;

  let whatsappPhone = '218910000000';

  function getSelectedModel() {
    const checked = document.querySelector('input[name="mugModel"]:checked');
    return {
      value: checked ? checked.value : 'classic',
      label: checked ? checked.dataset.label : 'كوب سيراميك كلاسيكي',
      price: checked ? Number(checked.dataset.price || 35) : 35
    };
  }

  function getSelectedColor() {
    const checked = document.querySelector('input[name="mugColor"]:checked');
    if (!checked) {
      return {
        value: 'cream',
        name: 'أبيض كريمي',
        left: '#EDE7DC',
        center: '#FAF7F2',
        right: '#DDD4C3',
        handle: '#E3DAC8',
        rim: '#D3C9B6',
        ink: '#5A4E3F'
      };
    }
    return {
      value: checked.value,
      name: checked.dataset.name,
      left: checked.dataset.left,
      center: checked.dataset.center,
      right: checked.dataset.right,
      handle: checked.dataset.handle,
      rim: checked.dataset.rim,
      ink: checked.dataset.ink
    };
  }

  function getSelectedAddons() {
    const boxes = Array.from(document.querySelectorAll('.addons-list input[type="checkbox"]:checked'));
    return boxes.map((box) => ({
      value: box.value,
      label: box.dataset.label,
      price: Number(box.dataset.price || 0)
    }));
  }

  function getQuantity() {
    const input = document.getElementById('mugQtyInput');
    const val = parseInt(input ? input.value : '1', 10);
    if (Number.isNaN(val) || val < 1) return 1;
    if (val > 50) return 50;
    return val;
  }

  function updateMugVisualAndSummary() {
    const model = getSelectedModel();
    const color = getSelectedColor();
    const addons = getSelectedAddons();
    const qty = getQuantity();

    // تحديث بطاقات الاختيار النشطة
    document.querySelectorAll('.choice-card').forEach((card) => {
      const radio = card.querySelector('input[type="radio"]');
      card.classList.toggle('is-selected', Boolean(radio && radio.checked));
    });

    document.querySelectorAll('.color-swatch-item').forEach((item) => {
      const radio = item.querySelector('input[type="radio"]');
      item.classList.toggle('is-selected', Boolean(radio && radio.checked));
    });

    document.querySelectorAll('.addon-check-item').forEach((item) => {
      const cb = item.querySelector('input[type="checkbox"]');
      item.classList.toggle('is-checked', Boolean(cb && cb.checked));
    });

    // تحديث شكل الكوب في المعاينة
    const modelBadge = document.getElementById('previewModelBadge');
    if (modelBadge) modelBadge.textContent = model.label;

    const saucerGroup = document.getElementById('saucerGroup');
    const mugBodyPath = document.getElementById('mugBodyPath');
    const mugHandlePath = document.getElementById('mugHandlePath');
    const mugHandleInner = document.getElementById('mugHandleInner');

    if (saucerGroup) {
      saucerGroup.style.display = model.value === 'set' ? 'block' : 'none';
    }

    if (mugBodyPath && mugHandlePath && mugHandleInner) {
      if (model.value === 'tall') {
        mugBodyPath.setAttribute('d', 'M84 44 L212 44 L206 196 C204 212, 190 220, 148 220 C106 220, 92 212, 90 196 Z');
        mugHandlePath.setAttribute('d', 'M209 74 C252 74, 256 176, 208 176');
        mugHandleInner.setAttribute('d', 'M209 74 C252 74, 256 176, 208 176');
      } else {
        mugBodyPath.setAttribute('d', 'M78 58 L218 58 L212 186 C210 204, 194 214, 148 214 C102 214, 86 204, 84 186 Z');
        mugHandlePath.setAttribute('d', 'M214 82 C258 82, 262 172, 214 172');
        mugHandleInner.setAttribute('d', 'M214 82 C258 82, 262 172, 214 172');
      }
    }

    // تحديث ألوان SVG الكوب
    const stopL = document.getElementById('mugStopLeft');
    const stopC = document.getElementById('mugStopCenter');
    const stopR = document.getElementById('mugStopRight');
    const innerRim = document.getElementById('mugInnerRim');

    if (stopL) stopL.setAttribute('stop-color', color.left);
    if (stopC) stopC.setAttribute('stop-color', color.center);
    if (stopR) stopR.setAttribute('stop-color', color.right);
    if (mugHandlePath) mugHandlePath.setAttribute('stroke', color.handle);
    if (innerRim) innerRim.setAttribute('fill', color.rim);

    // تحديث النص المنقوش والخط
    const textInput = document.getElementById('engravingText');
    const fontSelect = document.getElementById('engravingFont');
    const previewText = document.getElementById('engravingPreviewText');
    const charCounter = document.getElementById('charCounter');

    const rawText = textInput ? textInput.value.trim() : '';
    if (charCounter && textInput) {
      charCounter.textContent = `${textInput.value.length} / ${textInput.maxLength || 35}`;
    }

    if (previewText) {
      previewText.textContent = rawText || 'نقشك هنا';
      previewText.style.color = color.ink;
      previewText.style.fontSize = rawText.length > 20 ? '0.95rem' : rawText.length > 12 ? '1.08rem' : '1.28rem';

      previewText.classList.remove('font-messiri', 'font-amiri', 'font-cairo');
      if (fontSelect) {
        previewText.classList.add(fontSelect.value);
      }
    }

    // إظهار تلميح النقش الداخلي في المعاينة
    const innerHint = document.getElementById('innerEngravingHint');
    const hasInner = addons.some((a) => a.value === 'inner');
    if (innerHint) {
      innerHint.setAttribute('opacity', hasInner ? '1' : '0');
    }

    // تحديث الشارات أسفل الكوب
    const pillColor = document.getElementById('pillColor');
    const pillFont = document.getElementById('pillFont');
    if (pillColor) pillColor.textContent = `اللون: ${color.name}`;
    if (pillFont && fontSelect) {
      const selectedOpt = fontSelect.options[fontSelect.selectedIndex];
      const fontShort = selectedOpt ? selectedOpt.textContent.split('(')[0].trim() : 'المسيري';
      pillFont.textContent = `الخط: ${fontShort}`;
    }

    // حساب الأسعار
    const extrasSum = addons.reduce((acc, item) => acc + item.price, 0);
    const unitPrice = model.price + extrasSum;
    const totalPrice = unitPrice * qty;
    const depositPrice = totalPrice * 0.5;

    const baseEl = document.getElementById('summaryBasePrice');
    const extrasEl = document.getElementById('summaryExtrasPrice');
    const qtyEl = document.getElementById('summaryQty');
    const totalEl = document.getElementById('summaryTotalPrice');
    const depositEl = document.getElementById('summaryDepositPrice');

    if (baseEl) baseEl.textContent = C.formatPrice(model.price);
    if (extrasEl) extrasEl.textContent = C.formatPrice(extrasSum);
    if (qtyEl) qtyEl.textContent = `${qty} ${qty === 1 ? 'قطعة' : 'قطع'}`;
    if (totalEl) totalEl.textContent = C.formatPrice(totalPrice);
    if (depositEl) depositEl.textContent = C.formatPrice(depositPrice);
  }

  function buildOrderPayload() {
    const model = getSelectedModel();
    const color = getSelectedColor();
    const addons = getSelectedAddons();
    const qty = getQuantity();

    const textInput = document.getElementById('engravingText');
    const fontSelect = document.getElementById('engravingFont');
    const logoInput = document.getElementById('engravingLogo');
    const notesInput = document.getElementById('orderNotes');

    const engravingText = textInput ? textInput.value.trim() : '';
    const fontLabel = fontSelect && fontSelect.options[fontSelect.selectedIndex]
      ? fontSelect.options[fontSelect.selectedIndex].textContent
      : 'المسيري';
    const logoFileName = logoInput && logoInput.files && logoInput.files[0]
      ? logoInput.files[0].name
      : '';
    const notes = notesInput ? notesInput.value.trim() : '';

    const extrasSum = addons.reduce((acc, item) => acc + item.price, 0);
    const unitPrice = model.price + extrasSum;
    const totalPrice = unitPrice * qty;

    return {
      isCustom: true,
      serviceId: `custom_${model.value}`,
      title: `تصميم مخصص: ${model.label}`,
      model: model.label,
      color: color.name,
      engravingText: engravingText || 'بدون نص',
      font: fontLabel,
      logoFileName,
      addons: addons.map((a) => a.label),
      notes,
      quantity: qty,
      unitPrice,
      totalPrice
    };
  }

  function handleAddToCart() {
    const payload = buildOrderPayload();
    C.addToCart(payload);

    const banner = document.getElementById('cartFeedbackBanner');
    if (banner) {
      banner.hidden = false;
      banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function handleDirectWhatsappBooking() {
    const payload = buildOrderPayload();
    const deposit = payload.totalPrice * 0.5;
    const addonsText = payload.addons.length ? payload.addons.join('، ') : 'بدون إضافات';

    const lines = [
      'مرحباً رَوْق، أرغب بحجز تصميم كوب مخصص:',
      `• القطعة: ${payload.model}`,
      `• اللون: ${payload.color}`,
      `• النص المنقوش: ${payload.engravingText}`,
      `• نوع الخط: ${payload.font}`,
      payload.logoFileName ? `• شعار مرفق: ${payload.logoFileName}` : null,
      `• الإضافات: ${addonsText}`,
      `• الكمية: ${payload.quantity}`,
      payload.notes ? `• ملاحظات: ${payload.notes}` : null,
      `• الإجمالي: ${C.formatPrice(payload.totalPrice)}`,
      `• العربون المطلوب (50%): ${C.formatPrice(deposit)}`
    ].filter(Boolean);

    const cleanPhone = String(whatsappPhone || '218910000000').replace(/\D/g, '');
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function initConfigLinks() {
    const cfg = await C.fetchConfig();
    whatsappPhone = String(cfg.whatsappNumber || '218910000000').replace(/\D/g, '');
    const defaultWaUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent('مرحباً رَوْق، أود الاستفسار عن تصميم كوب مخصص.')}`;

    const topWa = document.getElementById('topWhatsappLink');
    const topDisplay = document.getElementById('topWhatsappDisplay');
    const footerWa = document.getElementById('footerWhatsappLink');

    if (topWa) topWa.href = defaultWaUrl;
    if (footerWa) footerWa.href = defaultWaUrl;
    if (topDisplay && whatsappPhone) topDisplay.textContent = `+${whatsappPhone}`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    initConfigLinks();

    const form = document.getElementById('customMugForm');
    if (form) {
      form.addEventListener('input', updateMugVisualAndSummary);
      form.addEventListener('change', updateMugVisualAndSummary);
    }

    const logoInput = document.getElementById('engravingLogo');
    const logoFileLabel = document.getElementById('logoFileLabel');
    const logoChip = document.getElementById('engravingLogoChip');
    const logoChipName = document.getElementById('engravingLogoName');

    if (logoInput) {
      logoInput.addEventListener('change', () => {
        const file = logoInput.files && logoInput.files[0];
        if (file) {
          if (logoFileLabel) logoFileLabel.textContent = file.name;
          if (logoChip) logoChip.hidden = false;
          if (logoChipName) logoChipName.textContent = file.name.slice(0, 14);
        } else {
          if (logoFileLabel) logoFileLabel.textContent = 'اختر صورة PNG أو JPG';
          if (logoChip) logoChip.hidden = true;
        }
      });
    }

    const qtyInput = document.getElementById('mugQtyInput');
    const minusBtn = document.getElementById('qtyMinusBtn');
    const plusBtn = document.getElementById('qtyPlusBtn');

    if (minusBtn && qtyInput) {
      minusBtn.addEventListener('click', () => {
        qtyInput.value = String(Math.max(1, getQuantity() - 1));
        updateMugVisualAndSummary();
      });
    }

    if (plusBtn && qtyInput) {
      plusBtn.addEventListener('click', () => {
        qtyInput.value = String(Math.min(50, getQuantity() + 1));
        updateMugVisualAndSummary();
      });
    }

    const addToCartBtn = document.getElementById('addToCartBtn');
    if (addToCartBtn) addToCartBtn.addEventListener('click', handleAddToCart);

    const bookBtn = document.getElementById('bookNowWhatsappBtn');
    if (bookBtn) bookBtn.addEventListener('click', handleDirectWhatsappBooking);

    updateMugVisualAndSummary();
  });
})();