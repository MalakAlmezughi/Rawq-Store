(function () {
'use strict';

const CART_KEY = 'rawq_cart_v1';
const ADDON_PRICE = 10;

const COLORS = [
{ id: 'cream', name: 'أبيض كريمي', hex: '#FAF7F2', images: ['images/mug-cream-1.jpg', 'images/mug-cream-2.jpg'] },
{ id: 'olive', name: 'أخضر زيتوني', hex: '#7A8F6A', images: ['images/mug-olive-1.jpg', 'images/mug-olive-2.jpg'] },
{ id: 'sand',  name: 'بيج رملي',    hex: '#DFCBB2', images: ['images/mug-sand-1.jpg',  'images/mug-sand-2.jpg'] }
];

const GRAD_DESIGNS = [
{ id: 'cap_classic', label: 'قبعة كلاسيكية' },
{ id: 'cap_wreath',  label: 'قبعة مع إكليل' },
{ id: 'cap_minimal', label: 'قبعة خطية ناعمة' }
];

const LOGO_OPTIONS = [
{ id: 'coffee_bean', label: 'شعار حبوب القهوة', preview: 'images/logo-coffee.png' },
{ id: 'minimal_arc', label: 'قوس خطي بسيط',   preview: 'images/logo-arc.png' },
{ id: 'botanical',   label: 'غصن زيتون',        preview: 'images/logo-olive.png' }
];

const PRODUCTS = {
graduation_mug: {
    name: 'كوب التخرج',
    desc: 'اختر اللون وتصميم التخرج والنص الأساسي مع إضافات نقش اختيارية.',
    basePrice: 100,
    hasColor: true,
    sharedColor: true,
    hasGradDesign: true,
    mugs: [{ key: 'mug1', label: 'نقش الكوب', requiredMain: true, hasAddons: true }],
    defaultImages: ['images/graduation-mug.jpg']
},
wedding_mugs: {
    name: 'طقم أكواب العرسان',
    desc: 'كوبان بنفس اللون المختار مع تخصيص وإضافات مستقلة لكل كوب.',
    basePrice: 200,
    hasColor: true,
    sharedColor: true,
    mugs: [
    { key: 'mug1', label: 'الكوب الأول', requiredMain: true, hasAddons: true },
    { key: 'mug2', label: 'الكوب الثاني', requiredMain: true, hasAddons: true }
    ],
    defaultImages: ['images/wedding-mugs.jpg']
},
wedding_set: {
    name: 'طقم العرسان (كوبان + صحن)',
    desc: 'لون موحد ثابت للطقم مع تخصيص مستقل للكوبين ونقش الصحن.',
    basePrice: 345, // 200 كوبين + 145 صحن
    hasColor: false,
    fixedColorName: 'اللون المعتمد للطقم',
    mugs: [
    { key: 'mug1', label: 'الكوب الأول', requiredMain: true, hasAddons: true },
    { key: 'mug2', label: 'الكوب الثاني', requiredMain: true, hasAddons: true }
    ],
    hasPlate: true,
    defaultImages: ['images/wedding-set.jpg']
},
engraved_plate: {
    name: 'صحن منقوش',
    desc: 'أدخل العبارة أو الاسم أو وصف التصميم المطلوب نقشه على الصحن.',
    basePrice: 145,
    hasColor: false,
    fixedColorName: 'سيراميك الصحن المعتمد',
    hasPlate: true,
    defaultImages: ['images/engraved-plate.jpg']
},
name_mug: {
    name: 'كوب باسم أو عبارة',
    desc: 'نقش اسم أو عبارة أساسية مع إضافات نقش شرطية.',
    basePrice: 100,
    hasColor: true,
    sharedColor: true,
    mugs: [{ key: 'mug1', label: 'نقش الكوب', requiredMain: true, hasAddons: true }],
    defaultImages: ['images/name-mug.jpg']
},
logo_mug: {
    name: 'كوب بشعار',
    desc: 'اختر الشعار المرئي واللون مع إضافات النقش الاختيارية.',
    basePrice: 100,
    hasColor: true,
    sharedColor: true,
    hasLogoPicker: true,
    mugs: [{ key: 'mug1', label: 'نص إضافي مع الشعار (اختياري)', requiredMain: false, hasAddons: true }],
    defaultImages: ['images/logo-mug.jpg']
}
};

const params = new URLSearchParams(window.location.search);
const productId = PRODUCTS[params.get('product')] ? params.get('product') : 'graduation_mug';
const editItemId = params.get('edit') || null;
const cfg = PRODUCTS[productId];

function loadCart() {
try {
    const data = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(data) ? data : [];
} catch {
    return [];
}
}

function saveCart(items) {
localStorage.setItem(CART_KEY, JSON.stringify(items));
}

function buildMugBlock(mug) {
const addonsHtml = mug.hasAddons ? `
    <div class="addons-list">
    ${['inner', 'side', 'opposite'].map((type, idx) => {
        const labels = {
        inner: 'نقش داخلي (+10 د.ل)',
        side: 'نقش جانبي (+10 د.ل)',
        opposite: 'نقش على الجهة المقابلة (+10 د.ل)'
        };
        return `
        <div class="addon-block">
            <label class="addon-check-item">
            <input type="checkbox" data-mug="${mug.key}" data-addon="${type}">
            <span>${labels[type]}</span>
            </label>
            <input type="text" class="addon-text-input" data-mug-addon-text="${mug.key}_${type}" placeholder="تفاصيل النقش (${idx + 1})" hidden>
        </div>
        `;
    }).join('')}
    </div>
` : '';

return `
    <div class="builder-card" data-mug-block="${mug.key}">
    <h2>${mug.label}</h2>
    <div class="form-field">
        <label for="main_${mug.key}">النص الأساسي ${mug.requiredMain ? '*' : '(اختياري)'}</label>
        <input type="text" id="main_${mug.key}" data-main-text="${mug.key}" ${mug.requiredMain ? 'required' : ''} placeholder="اكتب الاسم أو العبارة">
    </div>
    ${addonsHtml}
    </div>
`;
}

function buildPlateBlock() {
return `
    <div class="builder-card" data-plate-block>
    <h2>نقش الصحن</h2>
    <div class="form-field">
        <label for="plateEngraving">العبارة أو الاسم أو وصف التصميم على الصحن *</label>
        <textarea id="plateEngraving" rows="2" required placeholder="مثال: مبارك الزواج — الاسم والتاريخ"></textarea>
    </div>
    </div>
`;
}

function renderGallery(images) {
const mainImg = document.getElementById('mainProductImg');
const thumbs = document.getElementById('galleryThumbs');
const list = images && images.length ? images : cfg.defaultImages;

mainImg.src = list[0];
thumbs.innerHTML = list.map((src, i) => `
    <button type="button" class="thumb-btn ${i === 0 ? 'is-active' : ''}" data-src="${src}">
    <img src="${src}" alt="صورة ${i + 1}">
    </button>
`).join('');

thumbs.querySelectorAll('.thumb-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
    mainImg.src = btn.dataset.src;
    thumbs.querySelectorAll('.thumb-btn').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    });
});
}

function collectState() {
const colorRadio = document.querySelector('input[name="color"]:checked');
const color = cfg.hasColor && colorRadio
    ? COLORS.find((c) => c.id === colorRadio.value) || COLORS[0]
    : null;

const gradRadio = document.querySelector('input[name="gradDesign"]:checked');
const logoRadio = document.querySelector('input[name="logoOption"]:checked');

const mugs = {};
(cfg.mugs || []).forEach((m) => {
    const mainText = (document.querySelector(`[data-main-text="${m.key}"]`)?.value || '').trim();
    const addons = {};
    ['inner', 'side', 'opposite'].forEach((type) => {
    const cb = document.querySelector(`input[data-mug="${m.key}"][data-addon="${type}"]`);
    const txt = document.querySelector(`[data-mug-addon-text="${m.key}_${type}"]`);
    const enabled = Boolean(cb && cb.checked);
    if (txt) txt.hidden = !enabled;
    addons[type] = { enabled, text: enabled ? (txt?.value || '').trim() : '' };
    });
    mugs[m.key] = { mainText, addons };
});

const plateText = cfg.hasPlate
    ? (document.getElementById('plateEngraving')?.value || '').trim()
    : '';

let addonsCount = 0;
Object.values(mugs).forEach((m) => {
    ['inner', 'side', 'opposite'].forEach((k) => {
    if (m.addons?.[k]?.enabled) addonsCount += 1;
    });
});

const addonsPrice = addonsCount * ADDON_PRICE;
const unitPrice = cfg.basePrice + addonsPrice;
const quantity = Math.max(1, parseInt(document.getElementById('itemQty')?.value || '1', 10) || 1);
const totalPrice = unitPrice * quantity;

return {
    productId,
    productName: cfg.name,
    color: color ? color.name : cfg.fixedColorName,
    colorId: color ? color.id : 'fixed',
    images: color ? color.images : cfg.defaultImages,
    gradDesign: gradRadio ? gradRadio.value : null,
    logoOption: logoRadio ? logoRadio.value : null,
    mugs,
    plateText,
    notes: (document.getElementById('globalNotes')?.value || '').trim(),
    basePrice: cfg.basePrice,
    addonsCount,
    addonsPrice,
    unitPrice,
    quantity,
    totalPrice
};
}

function updateSummary() {
const s = collectState();
document.getElementById('summaryName').textContent = s.productName;
document.getElementById('summaryColor').textContent = s.color;
document.getElementById('summaryBase').textContent = `${s.basePrice} د.ل`;
document.getElementById('summaryAddons').textContent = `${s.addonsPrice} د.ل`;
document.getElementById('summaryQty').textContent = `${s.quantity}`;
document.getElementById('summaryTotal').textContent = `${s.totalPrice} د.ل`;
document.getElementById('summaryDeposit').textContent = `${(s.totalPrice * 0.5).toFixed(2)} د.ل`;

const designRow = document.getElementById('summaryDesignRow');
const designEl = document.getElementById('summaryDesign');
const designLabel = s.gradDesign
    ? GRAD_DESIGNS.find((d) => d.id === s.gradDesign)?.label
    : s.logoOption
    ? LOGO_OPTIONS.find((l) => l.id === s.logoOption)?.label
    : '';

if (designLabel) {
    designRow.hidden = false;
    designEl.textContent = designLabel;
} else {
    designRow.hidden = true;
}
}

function restoreEditItem() {
if (!editItemId) return;
const item = loadCart().find((x) => x.cartItemId === editItemId);
if (!item) return;

if (item.colorId && cfg.hasColor) {
    const radio = document.querySelector(`input[name="color"][value="${item.colorId}"]`);
    if (radio) radio.checked = true;
}
if (item.gradDesign) {
    const r = document.querySelector(`input[name="gradDesign"][value="${item.gradDesign}"]`);
    if (r) r.checked = true;
}
if (item.logoOption) {
    const r = document.querySelector(`input[name="logoOption"][value="${item.logoOption}"]`);
    if (r) r.checked = true;
}
if (item.mugs) {
    Object.entries(item.mugs).forEach(([key, val]) => {
    const mainInput = document.querySelector(`[data-main-text="${key}"]`);
    if (mainInput) mainInput.value = val.mainText || '';
    ['inner', 'side', 'opposite'].forEach((type) => {
        const cb = document.querySelector(`input[data-mug="${key}"][data-addon="${type}"]`);
        const txt = document.querySelector(`[data-mug-addon-text="${key}_${type}"]`);
        const addon = val.addons?.[type];
        if (cb) cb.checked = Boolean(addon?.enabled);
        if (txt) {
        txt.hidden = !addon?.enabled;
        txt.value = addon?.text || '';
        }
    });
    });
}
if (item.plateText && document.getElementById('plateEngraving')) {
    document.getElementById('plateEngraving').value = item.plateText;
}
if (item.notes) document.getElementById('globalNotes').value = item.notes;
if (item.quantity) document.getElementById('itemQty').value = item.quantity;
document.getElementById('saveToCartBtn').textContent = 'حفظ التعديلات في السلة';
}

document.addEventListener('DOMContentLoaded', () => {
document.getElementById('productBadge').textContent = cfg.name;
document.getElementById('productTitle').textContent = cfg.name;
document.getElementById('productDesc').textContent = cfg.desc;

if (cfg.hasColor) {
    const swatches = document.getElementById('colorSwatches');
    swatches.innerHTML = COLORS.map((c, i) => `
    <label class="color-swatch-item ${i === 0 ? 'is-selected' : ''}">
        <input type="radio" name="color" value="${c.id}" ${i === 0 ? 'checked' : ''}>
        <span class="swatch-circle" style="background:${c.hex}"></span>
        <span class="swatch-name">${c.name}</span>
    </label>
    `).join('');
    renderGallery(COLORS[0].images);
} else {
    document.getElementById('colorSection').hidden = true;
    renderGallery(cfg.defaultImages);
}

if (cfg.hasGradDesign) {
    document.getElementById('graduationDesignSection').hidden = false;
    document.getElementById('graduationDesigns').innerHTML = GRAD_DESIGNS.map((d, i) => `
    <label class="choice-card ${i === 0 ? 'is-selected' : ''}">
        <input type="radio" name="gradDesign" value="${d.id}" ${i === 0 ? 'checked' : ''}>
        <span class="choice-card-title">${d.label}</span>
    </label>
    `).join('');
}

if (cfg.hasLogoPicker) {
    document.getElementById('logoPickerSection').hidden = false;
    document.getElementById('logoOptions').innerHTML = LOGO_OPTIONS.map((l, i) => `
    <label class="choice-card ${i === 0 ? 'is-selected' : ''}">
        <input type="radio" name="logoOption" value="${l.id}" ${i === 0 ? 'checked' : ''}>
        <img src="${l.preview}" alt="${l.label}" class="logo-option-thumb">
        <span class="choice-card-title">${l.label}</span>
    </label>
    `).join('');
}

const blocks = document.getElementById('engravingBlocksContainer');
blocks.innerHTML = (cfg.mugs || []).map(buildMugBlock).join('') + (cfg.hasPlate ? buildPlateBlock() : '');

restoreEditItem();
updateSummary();

const form = document.getElementById('dynamicCustomizeForm');
form.addEventListener('change', (e) => {
    if (e.target.name === 'color' && cfg.hasColor) {
    const picked = COLORS.find((c) => c.id === e.target.value);
    if (picked) renderGallery(picked.images);
    }
    document.querySelectorAll('.choice-card, .color-swatch-item').forEach((el) => {
    const inp = el.querySelector('input[type="radio"]');
    if (inp) el.classList.toggle('is-selected', inp.checked);
    });
    updateSummary();
});
form.addEventListener('input', updateSummary);

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const errEl = document.getElementById('formErrorMsg');
    const state = collectState();

    const missingRequired = (cfg.mugs || []).some((m) => m.requiredMain && !state.mugs[m.key]?.mainText)
    || (cfg.hasPlate && !state.plateText);

    if (missingRequired) {
    errEl.hidden = false;
    errEl.textContent = 'يرجى تعبئة حقول النقش المطلوبة قبل الإضافة للسلة.';
    return;
    }
    errEl.hidden = true;

    const cart = loadCart();
    if (editItemId) {
    const idx = cart.findIndex((x) => x.cartItemId === editItemId);
    if (idx !== -1) {
        cart[idx] = { ...state, cartItemId: editItemId, updatedAt: Date.now() };
    } else {
        cart.push({ ...state, cartItemId: `item_${Date.now()}`, createdAt: Date.now() });
    }
    } else {
    cart.push({ ...state, cartItemId: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, createdAt: Date.now() });
    }

    saveCart(cart);
    window.location.href = 'cart.html';
});
});
})();
