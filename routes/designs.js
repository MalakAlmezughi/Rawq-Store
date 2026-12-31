// =====================================================
// routes/designs.js — "قسم التصاميم"
// كل المسارات هنا تبدأ تلقائياً بـ /api/designs
// (لأن server.js سيربط هذا الملف بهذا البادئة)
// =====================================================

const express = require('express');
const db = require('../db/database');  // ../ = "اصعد مجلداً واحداً" لأننا داخل routes
const config = require('../config');
const { parseJSON, parsePositiveInt, sqliteDateToISO } = require('../utils/helpers');
const requireAdmin = require('../middleware/requireAdmin');
const validateDesign = require('../utils/validateDesign');

// إنشاء "قسم" جديد — Router هو تطبيق Express مصغّر
const router = express.Router();


// ─────────────────────────────────────────────
// دوال مساعدة
// ─────────────────────────────────────────────

// تحويل نص JSON إلى قيمة حقيقية بأمان
// لو كان النص تالفاً لأي سبب نرجع قيمة احتياطية بدل أن ينهار الخادم

// جلب إضافات الحفر المفعّلة فقط، ووضعها في Map (قاموس) للبحث السريع بالرقم
// النتيجة مثلاً: Map { 1 → {id:1, name:'حفر على الوجه الخلفي', price:10}, 2 → {...} }
function getActiveAddonsMap() {
const rows = db
    .prepare('SELECT id, name, price FROM engraving_addons WHERE is_active = 1')
    .all();
return new Map(rows.map((addon) => [addon.id, addon]));
}

// "تغليف الطبق": تحويل صف القاعدة إلى الشكل الذي تحتاجه الواجهة
// نختار الحقول التي نرسلها بأنفسنا — أي عمود غير مذكور هنا لن يصل للزبون
function formatDesign(row, addonsMap) {
const addonIds = parseJSON(row.engraving_addons, []);

return {
    id: row.id,
    name: row.name,
    description: row.description,
    image_url: row.image_url,
    base_price: row.base_price,
    available_colors: parseJSON(row.available_colors, []),
    personalization_fields: parseJSON(row.personalization_fields, []),
    // تحويل الأرقام [1, 3] إلى كائنات كاملة، واستبعاد أي إضافة موقوفة أو محذوفة
    // filter(Boolean) = احذف أي قيمة فارغة (undefined) من المصفوفة
    engraving_addons: addonIds.map((id) => addonsMap.get(id)).filter(Boolean),
};
}


// ─────────────────────────────────────────────
// GET /api/designs — كل التصاميم الظاهرة
// ─────────────────────────────────────────────
router.get('/', (req, res) => {
// نجلب فقط: الظاهرة (is_visible = 1) وغير المحذوفة (is_deleted = 0)
// ORDER BY id DESC = الأحدث أولاً
const rows = db
    .prepare('SELECT * FROM designs WHERE is_visible = 1 AND is_deleted = 0 ORDER BY id DESC')
    .all();

const addonsMap = getActiveAddonsMap();  // نجلب الإضافات مرة واحدة لكل التصاميم
const designs = rows.map((row) => formatDesign(row, addonsMap));

res.json(designs);
});

// =====================================================
// ━━━━━━━━━━━━  مسارات الإدارة (محمية)  ━━━━━━━━━━━━
// ⚠️ موضوعة قبل /:id حتى لا يظن Express أن "admin" رقم تصميم
// =====================================================

// ─── أوامر SQL جاهزة ───
const findDesignForAdmin = db.prepare('SELECT * FROM designs WHERE id = ? AND is_deleted = 0');

const insertDesign = db.prepare(`
INSERT INTO designs
(name, description, image_url, base_price, available_colors, personalization_fields, engraving_addons, is_visible)
VALUES
(@name, @description, @image_url, @base_price, @available_colors, @personalization_fields, @engraving_addons, @is_visible)
`);

const updateDesign = db.prepare(`
UPDATE designs SET
name = @name,
description = @description,
image_url = @image_url,
base_price = @base_price,
available_colors = @available_colors,
personalization_fields = @personalization_fields,
engraving_addons = @engraving_addons,
is_visible = @is_visible
WHERE id = @id AND is_deleted = 0
`);

// الحذف الناعم: نضع علامة "محذوف" ونخفيه أيضاً
const softDeleteDesign = db.prepare(
'UPDATE designs SET is_deleted = 1, is_visible = 0 WHERE id = ? AND is_deleted = 0'
);


// ─── شكل التصميم في لوحة التحكم ───
// يختلف عن formatDesign العامة: فيه is_visible و created_at،
// والإضافات كأرقام فقط (لأن نموذج التعديل يحتاج "أي الإضافات مختارة")
function formatAdminDesign(row) {
return {
id: row.id,
name: row.name,
description: row.description,
image_url: row.image_url,
base_price: row.base_price,
available_colors: parseJSON(row.available_colors, []),
personalization_fields: parseJSON(row.personalization_fields, []),
engraving_addon_ids: parseJSON(row.engraving_addons, []),
is_visible: row.is_visible === 1,  // تحويل 1/0 إلى true/false
created_at: sqliteDateToISO(row.created_at),
};
}

// إرسال أخطاء التحقق (نفس شكل أخطاء الطلبات)
function sendValidationErrors(res, errors) {
return res.status(400).json({ error: 'يرجى تصحيح البيانات التالية', details: errors });
}


// ─────────────────────────────────────────────
// GET /api/designs/admin — كل ما تحتاجه صفحة إدارة التصاميم
// ─────────────────────────────────────────────
router.get('/admin', requireAdmin, (req, res) => {
// كل التصاميم غير المحذوفة — الظاهرة والمخفية
const designs = db
.prepare('SELECT * FROM designs WHERE is_deleted = 0 ORDER BY id DESC')
.all()
.map(formatAdminDesign);

// كل إضافات الحفر (ليختار منها الأدمن في نموذج التصميم)
const addons = db
.prepare('SELECT id, name, price, is_active FROM engraving_addons ORDER BY id')
.all()
.map((a) => ({ ...a, is_active: a.is_active === 1 }));

// قوالب حقول التخصيص المتاحة
const personalizationFields = Object.values(config.PERSONALIZATION_FIELD_TEMPLATES);

res.json({ designs, addons, personalization_fields: personalizationFields });
});


// ─────────────────────────────────────────────
// POST /api/designs — إضافة تصميم جديد
// ─────────────────────────────────────────────
router.post('/', requireAdmin, (req, res) => {
const { errors, data } = validateDesign(req.body);
if (errors.length > 0) return sendValidationErrors(res, errors);

const result = insertDesign.run(data);

// 201 = تم الإنشاء — ونرجع التصميم كما حُفظ (مع رقمه الجديد)
res.status(201).json(formatAdminDesign(findDesignForAdmin.get(result.lastInsertRowid)));
});


// ─────────────────────────────────────────────
// PUT /api/designs/:id — تعديل تصميم (كل البيانات)
// ─────────────────────────────────────────────
router.put('/:id', requireAdmin, (req, res) => {
const id = parsePositiveInt(req.params.id);
if (!id) return res.status(400).json({ error: 'رقم التصميم غير صحيح' });

// نتأكد أولاً أن التصميم موجود (وغير محذوف) قبل أن نتعب في التحقق
if (!findDesignForAdmin.get(id)) {
return res.status(404).json({ error: 'التصميم غير موجود' });
}

const { errors, data } = validateDesign(req.body);
if (errors.length > 0) return sendValidationErrors(res, errors);

updateDesign.run({ ...data, id });

res.json(formatAdminDesign(findDesignForAdmin.get(id)));
});


// ─────────────────────────────────────────────
// DELETE /api/designs/:id — حذف ناعم
// ─────────────────────────────────────────────
router.delete('/:id', requireAdmin, (req, res) => {
const id = parsePositiveInt(req.params.id);
if (!id) return res.status(400).json({ error: 'رقم التصميم غير صحيح' });

const result = softDeleteDesign.run(id);
if (result.changes === 0) {
return res.status(404).json({ error: 'التصميم غير موجود' });
}

res.json({ ok: true, message: 'تم حذف التصميم' });
});

// ─────────────────────────────────────────────
// GET /api/designs/:id — تصميم واحد
// ─────────────────────────────────────────────
router.get('/:id', (req, res) => {
// كل ما يأتي من الرابط نص — نحوّله لرقم
const id = Number(req.params.id);

// التحقق: يجب أن يكون رقماً صحيحاً موجباً (يرفض "abc" و "1.5" و "-3")
if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'رقم التصميم غير صحيح' });
}

// ? = خانة فارغة تُملأ بقيمة id بأمان (تذكّر درس SQL Injection)
const row = db
    .prepare('SELECT * FROM designs WHERE id = ? AND is_visible = 1 AND is_deleted = 0')
    .get(id);

// .get() ترجع undefined إن لم تجد شيئاً
if (!row) {
    return res.status(404).json({ error: 'التصميم غير موجود' });
}

res.json(formatDesign(row, getActiveAddonsMap()));
});


// تصدير القسم ليستخدمه server.js
module.exports = router;