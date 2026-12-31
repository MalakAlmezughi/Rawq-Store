// =====================================================
// routes/orders.js — "قسم الطلبات"
// كل المسارات هنا تبدأ بـ /api/orders
// =====================================================

const express = require('express');
const db = require('../db/database');
const config = require('../config');
const {
parseJSON, cleanText, toEnglishDigits, normalizePhone, isValidDate, roundMoney,
parsePositiveInt, escapeLike, sqliteDateToISO,
} = require('../utils/helpers');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();


// ─────────────────────────────────────────────
// تجهيز أوامر SQL مرة واحدة عند تشغيل الخادم
// (أسرع من تجهيزها من جديد مع كل طلب)
// ─────────────────────────────────────────────
const findDesign = db.prepare(
'SELECT * FROM designs WHERE id = ? AND is_visible = 1 AND is_deleted = 0'
);

const findActiveAddons = db.prepare(
'SELECT id, name, price FROM engraving_addons WHERE is_active = 1'
);

const insertOrder = db.prepare(`
INSERT INTO orders (
order_number, customer_name, whatsapp, design_id, custom_description, mug_color,
personalization_data, engraving_addons, base_price, addons_price, total_price,
deposit_amount, remaining_amount, notes
) VALUES (
@order_number, @customer_name, @whatsapp, @design_id, @custom_description, @mug_color,
@personalization_data, @engraving_addons, @base_price, @addons_price, @total_price,
@deposit_amount, @remaining_amount, @notes
)
`);

const setOrderNumber = db.prepare('UPDATE orders SET order_number = ? WHERE id = ?');


// ─────────────────────────────────────────────
// حفظ الطلب وتوليد رقمه — داخل "عملية" (Transaction)
// ─────────────────────────────────────────────
// المشكلة: نريد رقم طلب مثل RAWQ-1001 مبنياً على id، لكن id لا نعرفه إلا بعد الحفظ!
// الحل: نحفظ برقم مؤقت ← نأخذ الـ id ← نحدّث الرقم النهائي. وكل هذا كوحدة واحدة.
const createOrder = db.transaction((data) => {
const result = insertOrder.run({ ...data, order_number: `TMP-${Date.now()}` });
const orderNumber = `${config.ORDER_PREFIX}-${1000 + Number(result.lastInsertRowid)}`;
setOrderNumber.run(orderNumber, result.lastInsertRowid);
return orderNumber;
});


// ─────────────────────────────────────────────
// دوال مساعدة
// ─────────────────────────────────────────────

// إرسال أخطاء التحقق بشكل موحّد: رسالة عامة + قائمة بكل الأخطاء
function sendValidationErrors(res, errors) {
return res.status(400).json({
error: 'يرجى تصحيح البيانات التالية',
details: errors,
});
}

// التحقق من حقول التخصيص (الأسماء/التاريخ/العبارة) حسب ما يسمح به التصميم
// fields = الحقول المسموحة، input = ما أرسله الزبون
function validatePersonalization(fields, input) {
// إن لم يرسل الزبون كائناً صحيحاً نعامله ككائن فارغ
const data = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
const values = {};
const errors = [];

for (const field of fields) {
let value = cleanText(data[field.key]);

// الحقل فارغ: خطأ فقط إن كان إجبارياً
if (!value) {
if (field.required) errors.push(`حقل «${field.label}» مطلوب`);
continue;  // انتقل للحقل التالي
}

// حقل تاريخ: نتأكد أنه تاريخ حقيقي
if (field.type === 'date') {
value = toEnglishDigits(value);
if (!isValidDate(value)) {
errors.push(`حقل «${field.label}» يجب أن يكون تاريخاً صحيحاً`);
continue;
}
}

// الطول الأقصى
if (field.maxLength && value.length > field.maxLength) {
errors.push(`حقل «${field.label}» يجب ألا يزيد عن ${field.maxLength} حرفاً`);
continue;
}

values[field.key] = value;
}
// ملاحظة: أي مفتاح أرسله الزبون غير موجود في fields يُتجاهل تماماً

return { values, errors };
}


// =====================================================
// POST /api/orders — إنشاء طلب جديد (عام: لا يحتاج تسجيل دخول)
// =====================================================
router.post('/', (req, res) => {
// في Express 5 تكون req.body فارغة (undefined) إن لم تُرسل بيانات — نحمي أنفسنا
const body = req.body ?? {};
const errors = [];

// ── 1) اسم الزبون ──
const customerName = cleanText(body.customer_name);
if (customerName.length < 2 || customerName.length > 60) {
errors.push('الاسم يجب أن يكون بين 2 و 60 حرفاً');
}

// ── 2) رقم الواتساب ──
// ^\+?\d{8,15}$ = علامة + اختيارية في البداية، ثم من 8 إلى 15 رقماً، ولا شيء غيرها
const whatsapp = normalizePhone(body.whatsapp);
if (!/^\+?\d{8,15}$/.test(whatsapp)) {
errors.push('رقم الواتساب غير صحيح');
}

// ── 3) الملاحظات (اختيارية) ──
const notes = cleanText(body.notes);
if (notes.length > 500) {
errors.push('الملاحظات يجب ألا تزيد عن 500 حرف');
}

// ── 4) نوع الطلب: تصميم جاهز أم خاص؟ ──
const hasDesign = body.design_id !== undefined && body.design_id !== null && body.design_id !== '';
const customDescription = cleanText(body.custom_description);
const hasCustom = customDescription.length > 0;

// "المنتج" = الشيء الذي سنتحقق من الألوان والإضافات ونحسب السعر بناءً عليه
let product = null;

if (hasDesign && hasCustom) {
errors.push('اختر تصميماً جاهزاً أو اطلب تصميماً خاصاً، وليس الاثنين معاً');
} else if (!hasDesign && !hasCustom) {
errors.push('يجب اختيار تصميم جاهز أو كتابة وصف للتصميم الخاص');
} else if (hasDesign) {
// تصميم جاهز: نجلبه من القاعدة
const designId = Number(body.design_id);
const row = Number.isInteger(designId) && designId > 0 ? findDesign.get(designId) : undefined;

if (!row) {
errors.push('التصميم المختار غير متاح');
} else {
product = {
design_id: row.id,
name: row.name,
base_price: row.base_price,
colors: parseJSON(row.available_colors, []),
fields: parseJSON(row.personalization_fields, []),
allowedAddonIds: parseJSON(row.engraving_addons, []),
};
}
} else {
// تصميم خاص: من ملف الإعدادات
if (customDescription.length < 10 || customDescription.length > 1000) {
errors.push('وصف التصميم الخاص يجب أن يكون بين 10 و 1000 حرف');
}
const custom = config.CUSTOM_DESIGN;
product = {
design_id: null,
name: custom.name,
base_price: custom.base_price,
colors: custom.available_colors,
fields: custom.personalization_fields,
allowedAddonIds: null,  // null = كل الإضافات المفعّلة مسموحة
};
}

// بدون "منتج" لا نستطيع فحص اللون والإضافات — نرجع الأخطاء الآن
if (!product) return sendValidationErrors(res, errors);

// ── 5) لون الكوب: يجب أن يكون من ألوان هذا المنتج ──
const color = product.colors.find((c) => c.key === body.mug_color);
if (!color) {
errors.push('لون الكوب المختار غير متاح لهذا التصميم');
}

// ── 6) حقول التخصيص ──
const personalization = validatePersonalization(product.fields, body.personalization_data);
errors.push(...personalization.errors);  // ... = أضف كل عناصر المصفوفة

// ── 7) إضافات الحفر ──
const selectedAddons = [];
const addonIds = body.engraving_addon_ids ?? [];  // ?? = إن لم تُرسل نعتبرها قائمة فارغة

if (!Array.isArray(addonIds)) {
errors.push('إضافات الحفر يجب أن تكون قائمة');
} else {
const activeAddons = new Map(findActiveAddons.all().map((a) => [a.id, a]));
// Set = مجموعة بلا تكرار: لو أرسل [1, 1, 1] نحسبها مرة واحدة
const uniqueIds = [...new Set(addonIds.map(Number))];

for (const id of uniqueIds) {
if (!Number.isInteger(id)) {
errors.push('رقم إضافة الحفر غير صحيح');
continue;
}
const addon = activeAddons.get(id);
const isAllowed = product.allowedAddonIds === null || product.allowedAddonIds.includes(id);

if (!addon || !isAllowed) {
errors.push(`إضافة الحفر رقم ${id} غير متاحة لهذا التصميم`);
} else {
selectedAddons.push(addon);  // نحفظ نسخة كاملة: {id, name, price}
}
}
}

// ── هل هناك أي خطأ؟ ──
if (errors.length > 0) return sendValidationErrors(res, errors);

// ── 8) حساب الأسعار — من القاعدة فقط، وليس مما أرسله الزبون ──
const basePrice = product.base_price;
const addonsPrice = roundMoney(selectedAddons.reduce((sum, a) => sum + a.price, 0));
const totalPrice = roundMoney(basePrice + addonsPrice);
const depositAmount = roundMoney(totalPrice * config.DEPOSIT_RATE);
const remainingAmount = roundMoney(totalPrice - depositAmount);
// (المتبقي = الإجمالي - العربون، وليس 50% مرة ثانية، حتى يكون المجموع مضبوطاً دائماً)

// ── 9) الحفظ ──
const orderNumber = createOrder({
customer_name: customerName,
whatsapp,
design_id: product.design_id,
custom_description: hasCustom ? customDescription : null,
mug_color: color.key,
personalization_data: JSON.stringify(personalization.values),
engraving_addons: JSON.stringify(selectedAddons),
base_price: basePrice,
addons_price: addonsPrice,
total_price: totalPrice,
deposit_amount: depositAmount,
remaining_amount: remainingAmount,
notes: notes || null,
});

// ── 10) الرد: ملخص الطلب (ستبني منه الواجهة رسالة الواتساب) ──
// 201 = "تم الإنشاء"
res.status(201).json({
order_number: orderNumber,
status: 'new',
customer_name: customerName,
whatsapp,
design_name: product.name,
custom_description: hasCustom ? customDescription : null,
mug_color: { key: color.key, label: color.label },
personalization: product.fields
.filter((f) => personalization.values[f.key])
.map((f) => ({ label: f.label, value: personalization.values[f.key] })),
engraving_addons: selectedAddons,
base_price: basePrice,
addons_price: addonsPrice,
total_price: totalPrice,
deposit_amount: depositAmount,
remaining_amount: remainingAmount,
});
});

// =====================================================
// ━━━━━━━━━━━━  مسارات الإدارة (محمية)  ━━━━━━━━━━━━
// =====================================================

// ─── أوامر SQL جاهزة ───

// طلب واحد مع اسم تصميمه (LEFT JOIN: يُبقي طلبات التصميم الخاص أيضاً)
const findOrderById = db.prepare(`
SELECT o.*, d.name AS design_name
FROM orders o
LEFT JOIN designs d ON d.id = o.design_id
WHERE o.id = ?
`);

// تغيير الحالة + تحديث وقت آخر تعديل
const updateOrderStatus = db.prepare(`
UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?
`);

// قاموس أسماء الألوان: { white: 'أبيض', black: 'أسود', ... }
const COLOR_LABELS = Object.fromEntries(
config.CUSTOM_DESIGN.available_colors.map((c) => [c.key, c.label])
);


// ─── "تغليف" الطلب قبل إرساله للوحة التحكم ───

// اسم الحالة بالعربية
function statusLabel(status) {
return config.ORDER_STATUSES[status] ?? status;
}

// نسخة مختصرة: لقائمة الطلبات (لا نحتاج كل التفاصيل في الجدول)
function formatOrderSummary(row) {
return {
id: row.id,
order_number: row.order_number,
customer_name: row.customer_name,
whatsapp: row.whatsapp,
design_name: row.design_id === null
? config.CUSTOM_DESIGN.name                // طلب تصميم خاص
: (row.design_name ?? 'تصميم غير موجود'),  // احتياط لو حُذف التصميم نهائياً
is_custom: row.design_id === null,
total_price: row.total_price,
deposit_amount: row.deposit_amount,
status: row.status,
status_label: statusLabel(row.status),
created_at: sqliteDateToISO(row.created_at),
};
}

// نسخة كاملة: لصفحة تفاصيل الطلب
function formatOrderDetail(row) {
const personalization = parseJSON(row.personalization_data, {});

return {
...formatOrderSummary(row),  // ... = انسخ كل حقول النسخة المختصرة، ثم أضف عليها:
design_id: row.design_id,
custom_description: row.custom_description,
mug_color: { key: row.mug_color, label: COLOR_LABELS[row.mug_color] ?? row.mug_color },
// تحويل { names: 'علي', date: '...' } إلى [{ label: 'الأسماء', value: 'علي' }, ...]
personalization: Object.entries(personalization).map(([key, value]) => ({
key,
label: config.PERSONALIZATION_LABELS[key] ?? key,
value,
})),
engraving_addons: parseJSON(row.engraving_addons, []),
base_price: row.base_price,
addons_price: row.addons_price,
remaining_amount: row.remaining_amount,
notes: row.notes,
updated_at: sqliteDateToISO(row.updated_at),
};
}


// ─────────────────────────────────────────────
// GET /api/orders/statuses — قائمة الحالات
// ⚠️ يجب أن يكون قبل /:id — وإلا سيظن Express أن "statuses" رقم طلب!
// ─────────────────────────────────────────────
router.get('/statuses', requireAdmin, (req, res) => {
const statuses = Object.entries(config.ORDER_STATUSES).map(([key, label]) => ({ key, label }));
res.json(statuses);
});


// ─────────────────────────────────────────────
// GET /api/orders — قائمة الطلبات + بحث + فلترة + صفحات
// أمثلة:  /api/orders?q=سارة   /api/orders?status=new   /api/orders?page=2&limit=10
// ─────────────────────────────────────────────
router.get('/', requireAdmin, (req, res) => {
const search = cleanText(req.query.q);
const status = cleanText(req.query.status);
const page = parsePositiveInt(req.query.page) ?? 1;                    // الافتراضي: الصفحة 1
const limit = Math.min(parsePositiveInt(req.query.limit) ?? 20, 100);  // الافتراضي 20، والحد الأقصى 100

// نجمع الشروط في مصفوفة، والقيم في كائن منفصل
const conditions = [];
const params = {};

// ── البحث: في رقم الطلب أو الاسم أو الواتساب ──
if (search) {
const searchParts = [
"o.order_number LIKE @text ESCAPE '\\'",
"o.customer_name LIKE @text ESCAPE '\\'",
];
params.text = `%${escapeLike(search)}%`;

// البحث في الواتساب: نوحّد النص مثل الأرقام المحفوظة (أرقام عربية ← إنجليزية، بلا مسافات)
// ونبحث فيه فقط إن كان النص يحتوي رقماً
const phone = normalizePhone(search);
if (/\d/.test(phone)) {
searchParts.push("o.whatsapp LIKE @phone ESCAPE '\\'");
params.phone = `%${escapeLike(phone)}%`;
}

// (أ OR ب OR ج) — بين قوسين حتى لا تختلط مع شرط الحالة
conditions.push(`(${searchParts.join(' OR ')})`);
}

// ── الفلترة بالحالة ──
if (status) {
// Object.hasOwn بدل ORDER_STATUSES[status] — لأن كل كائن في JS يملك خصائص مخفية
// مثل "toString"، فلو أرسل أحدهم status=toString لاعتبرناها حالة صحيحة بالخطأ!
if (!Object.hasOwn(config.ORDER_STATUSES, status)) {
return res.status(400).json({ error: 'حالة الطلب غير معروفة' });
}
conditions.push('o.status = @status');
params.status = status;
}

// تجميع جملة WHERE — من قطع ثابتة كتبناها نحن فقط ✅
const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

// العدد الكلي (لنعرف كم صفحة)
const { total } = db.prepare(`SELECT COUNT(*) AS total FROM orders o ${where}`).get(params);

// طلبات الصفحة الحالية — الأحدث أولاً
const rows = db.prepare(`
SELECT o.*, d.name AS design_name
FROM orders o
LEFT JOIN designs d ON d.id = o.design_id
${where}
ORDER BY o.id DESC
LIMIT @limit OFFSET @offset
`).all({ ...params, limit, offset: (page - 1) * limit });

res.json({
orders: rows.map(formatOrderSummary),
total,
page,
limit,
pages: Math.max(1, Math.ceil(total / limit)),  // عدد الصفحات (صفحة واحدة على الأقل)
});
});


// ─────────────────────────────────────────────
// GET /api/orders/:id — تفاصيل طلب واحد
// ─────────────────────────────────────────────
router.get('/:id', requireAdmin, (req, res) => {
const id = parsePositiveInt(req.params.id);
if (!id) {
return res.status(400).json({ error: 'رقم الطلب غير صحيح' });
}

const row = findOrderById.get(id);
if (!row) {
return res.status(404).json({ error: 'الطلب غير موجود' });
}

res.json(formatOrderDetail(row));
});


// ─────────────────────────────────────────────
// PATCH /api/orders/:id/status — تغيير حالة الطلب
// PATCH = "تعديل جزئي" (نغيّر حقلاً واحداً فقط، لا الطلب كله)
// ─────────────────────────────────────────────
router.patch('/:id/status', requireAdmin, (req, res) => {
const id = parsePositiveInt(req.params.id);
if (!id) {
return res.status(400).json({ error: 'رقم الطلب غير صحيح' });
}

const status = cleanText(req.body?.status);
if (!Object.hasOwn(config.ORDER_STATUSES, status)) {
return res.status(400).json({ error: 'حالة الطلب غير صحيحة' });
}

// .run() ترجع result.changes = عدد الصفوف التي تغيّرت فعلاً
// 0 = لا يوجد طلب بهذا الرقم
const result = updateOrderStatus.run(status, id);
if (result.changes === 0) {
return res.status(404).json({ error: 'الطلب غير موجود' });
}

// نرجع الطلب بعد التعديل، لتعرض اللوحة الحالة الجديدة مباشرة
res.json(formatOrderDetail(findOrderById.get(id)));
});

module.exports = router;