    // =====================================================
    // utils/validateDesign.js — التحقق من بيانات التصميم
    // يُستخدم في الإضافة (POST) والتعديل (PUT)
    // =====================================================

    const db = require('../db/database');
    const config = require('../config');
    const { cleanText, roundMoney } = require('./helpers');

    // للتأكد أن إضافة الحفر موجودة فعلاً في القاعدة
    const findAddon = db.prepare('SELECT id FROM engraving_addons WHERE id = ?');


    // ترجع: { errors: [...], data: {...} }
    // data جاهزة للحفظ مباشرة في القاعدة (المصفوفات محوّلة إلى نصوص JSON)
    function validateDesign(body) {
    const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
    const errors = [];


    // ── 1) الاسم ──
    const name = cleanText(input.name);
    if (name.length < 2 || name.length > 60) {
        errors.push('اسم التصميم يجب أن يكون بين 2 و 60 حرفاً');
    }


    // ── 2) الوصف (اختياري) ──
    const description = cleanText(input.description);
    if (description.length > 500) {
        errors.push('الوصف يجب ألا يزيد عن 500 حرف');
    }


    // ── 3) رابط الصورة (اختياري) ──
    // نقبل فقط: مساراً داخل الموقع (/images/...) أو رابطاً آمناً (https://...)
    const imageUrl = cleanText(input.image_url);
    const isLocalPath = imageUrl.startsWith('/') && !imageUrl.startsWith('//');  // "//" قد يقود لموقع آخر
    const isHttps = imageUrl.startsWith('https://');
    if (imageUrl && (!(isLocalPath || isHttps) || imageUrl.length > 300)) {
        errors.push('رابط الصورة يجب أن يبدأ بـ / أو https:// وألا يزيد عن 300 حرف');
    }


    // ── 4) السعر الأساسي ──
    // نقبل رقماً (45) أو نصاً فيه رقم ("45") — ونرفض الفراغ و null و true...
    const rawPrice = input.base_price;
    const isNumberLike = typeof rawPrice === 'number' || (typeof rawPrice === 'string' && rawPrice.trim() !== '');
    const basePrice = isNumberLike ? Number(rawPrice) : NaN;
    if (!Number.isFinite(basePrice) || basePrice < 0 || basePrice > 10000) {
        errors.push('السعر الأساسي يجب أن يكون رقماً بين 0 و 10000');
    }


    // ── 5) ألوان الكوب: لون واحد على الأقل ──
    const colors = [];
    if (!Array.isArray(input.available_colors) || input.available_colors.length === 0 || input.available_colors.length > 10) {
        errors.push('يجب إضافة لون واحد على الأقل (10 ألوان كحد أقصى)');
    } else {
        const seenKeys = new Set();

        for (const color of input.available_colors) {
        const key = cleanText(color?.key).toLowerCase();  // ?. = لو كان العنصر فارغاً لا ينهار الكود
        const label = cleanText(color?.label);
        const hex = cleanText(color?.hex);

        // key: حروف إنجليزية صغيرة وأرقام و - و _ فقط  |  hex: مثل #7A8F6A
        const isValid = /^[a-z0-9_-]{1,30}$/.test(key)
            && label.length >= 1 && label.length <= 20
            && /^#[0-9a-fA-F]{6}$/.test(hex);

        if (!isValid) {
            errors.push(`بيانات اللون «${label || key || '؟'}» غير صحيحة`);
            continue;
        }
        if (seenKeys.has(key)) {
            errors.push(`اللون «${label}» مكرر`);
            continue;
        }
        seenKeys.add(key);
        colors.push({ key, label, hex });  // نبني الكائن بأنفسنا — أي خصائص إضافية أرسلها المستخدم تُهمل
        }
    }


    // ── 6) حقول التخصيص: من القوالب المسموحة فقط ──
    // المستخدم يرسل: [{ "key": "names", "required": true }]
    // ونحن نكمل الباقي (الاسم العربي والنوع والطول) من القالب
    const templates = config.PERSONALIZATION_FIELD_TEMPLATES;
    const fields = [];
    const rawFields = input.personalization_fields ?? [];

    if (!Array.isArray(rawFields)) {
        errors.push('حقول التخصيص يجب أن تكون قائمة');
    } else {
        const seenKeys = new Set();

        for (const field of rawFields) {
        const key = cleanText(field?.key);
        if (!Object.hasOwn(templates, key)) {
            errors.push(`حقل التخصيص «${key || '؟'}» غير معروف`);
            continue;
        }
        if (seenKeys.has(key)) continue;  // نتجاهل التكرار بصمت
        seenKeys.add(key);
        fields.push({ ...templates[key], required: field.required === true });
        }
    }


    // ── 7) إضافات الحفر المسموحة لهذا التصميم ──
    const addonIds = [];
    const rawAddons = input.engraving_addon_ids ?? [];

    if (!Array.isArray(rawAddons)) {
        errors.push('إضافات الحفر يجب أن تكون قائمة');
    } else {
        for (const id of new Set(rawAddons.map(Number))) {
        if (!Number.isInteger(id) || id <= 0) {
            errors.push('رقم إضافة الحفر غير صحيح');
            continue;
        }
        if (!findAddon.get(id)) {
            errors.push(`إضافة الحفر رقم ${id} غير موجودة`);
            continue;
        }
        addonIds.push(id);
        }
    }


    // ── 8) ظاهر أم مخفي؟ (الافتراضي: ظاهر) ──
    // نقبل true أو false فقط — أي قيمة أخرى تُعامل كـ "مخفي" للأمان
    const isVisible = input.is_visible === undefined ? true : input.is_visible === true;


    return {
        errors,
        data: {
        name,
        description,
        image_url: imageUrl,
        base_price: roundMoney(basePrice),
        available_colors: JSON.stringify(colors),
        personalization_fields: JSON.stringify(fields),
        engraving_addons: JSON.stringify(addonIds),
        is_visible: isVisible ? 1 : 0,
        },
    };
    }

    module.exports = validateDesign;