// =====================================================
// server.js — نقطة تشغيل خادم رَوْق
// =====================================================

// 1) تحميل الإعدادات من .env — يجب أن يكون أول سطر
//    حتى تكون القيم جاهزة قبل أي ملف آخر يحتاجها
require('dotenv').config({ quiet: true });

const path = require('path');
const express = require('express');
const db = require('./db/database');  // الاتصال بقاعدة البيانات (من الخطوة 2)
const designsRoutes = require('./routes/designs');
const ordersRoutes = require('./routes/orders');
const authRoutes = require('./routes/auth');

// 2) إنشاء التطبيق — هذا هو "المطعم"
const app = express();
const PORT = process.env.PORT || 3000;  // من .env، وإن لم يوجد نستخدم 3000


// =====================================================
// الوسائط (Middleware) — المحطات التي يمرّ عليها كل طلب
// =====================================================

// [1] المسجّل: يطبع كل طلب ونتيجته ومدّته
//     هذا middleware كتبناه بأنفسنا لنفهم الفكرة: دالة تستقبل (req, res, next)
app.use((req, res, next) => {
const start = Date.now();

// 'finish' = "عندما ينتهي الرد ويُرسَل" — حينها نطبع النتيجة
res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${ms}ms)`);
});

next();  // ⚠️ بدون هذا السطر يتوقف الطلب هنا للأبد ولا يصل للمحطة التالية!
});

// [2] قارئ JSON: إذا أرسلت الواجهة بيانات بصيغة JSON يحوّلها إلى كائن في req.body
//     limit: نرفض أي طلب حجمه أكبر من 100 كيلوبايت (حماية من الطلبات الضخمة)
app.use(express.json({ limit: '100kb' }));

// [3] الملفات الثابتة: أي ملف داخل مجلد public يُرسَل كما هو
//     مثال: public/index.html يُفتح على http://localhost:3000/
app.use(express.static(path.join(__dirname, 'public')));

// توافق مع روابط الخدمات القديمة
app.get('/service.html', (req, res) => {
const idMap = {
'1': 'graduation_mug',
'2': 'wedding_mugs',
'3': 'wedding_set',
'4': 'engraved_plate',
'5': 'name_mug',
'6': 'logo_mug',
};
const id = String(req.query.id || '').trim();
const product = idMap[id] || req.query.product || 'graduation_mug';
const edit = req.query.edit ? `&edit=${encodeURIComponent(req.query.edit)}` : '';
res.redirect(`/customize.html?product=${encodeURIComponent(product)}${edit}`);
});

// =====================================================
// المسارات (Routes)
// =====================================================

// مسار فحص الصحة: هل الخادم يعمل؟ هل قاعدة البيانات متصلة؟
// (req = الطلب الوارد، res = الرد الذي سنرسله)
app.get('/api/health', (req, res) => {
const { count } = db.prepare('SELECT COUNT(*) AS count FROM designs').get();

// res.json: يرسل كائن JavaScript للمتصفح بصيغة JSON (الحالة الافتراضية 200)
res.json({
    ok: true,
    message: 'خادم رَوْق يعمل',
    database: 'متصلة',
    designsCount: count,
});
});

// ربط الأقسام: كل طلب يبدأ بـ /api/designs يذهب إلى routes/designs.js
app.use('/api/designs', designsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/auth', authRoutes);


// =====================================================
// [5] معالج 404 — لأي مسار /api لم يتطابق مع شيء فوقه
// =====================================================
app.use('/api', (req, res) => {
res.status(404).json({ error: 'المسار المطلوب غير موجود' });
});


// =====================================================
// [6] معالج الأخطاء — يُعرف بأنه يستقبل 4 معاملات (err أولها)
// أي خطأ في أي مكان يقفز إلى هنا
// =====================================================
app.use((err, req, res, next) => {
// خطأ: البيانات المرسلة ليست JSON صحيحاً
if (err.type === 'entity.parse.failed') {
// للمطوّر فقط: نطبع سبب الخطأ والنص الذي وصل فعلاً
console.warn('⚠️ JSON غير صالح:', err.message);
console.warn('   النص المستلم:', String(err.body).slice(0, 300));  // أول 300 حرف فقط
return res.status(400).json({ error: 'البيانات المرسلة ليست بصيغة JSON صحيحة' });
}

// خطأ: حجم البيانات أكبر من المسموح
if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'حجم البيانات المرسلة كبير جداً' });
}

// أي خطأ آخر غير متوقع: نطبع تفاصيله في شاشتنا نحن (للمطوّر)
// لكن لا نرسل التفاصيل للزبون، لأنها قد تكشف معلومات داخلية
console.error('❌ خطأ في الخادم:', err);
res.status(500).json({ error: 'حدث خطأ غير متوقع في الخادم، حاول مرة أخرى' });
});


// =====================================================
// تشغيل الخادم — "افتح المطعم وانتظر الزبائن على الباب رقم PORT"
// =====================================================
app.listen(PORT, () => {
console.log(`🚀 خادم رَوْق يعمل على http://localhost:${PORT}`);
});