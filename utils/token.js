    // =====================================================
    // utils/token.js — إنشاء رموز الدخول والتحقق منها
    // نستخدم مكتبة crypto المدمجة في Node (لا نحتاج تثبيت أي شيء)
    // =====================================================

    const crypto = require('crypto');
    const config = require('../config');
    const { parseJSON } = require('./helpers');

    // "آلة الختم" — المفتاح السري من .env
    const SECRET = process.env.TOKEN_SECRET;

    // فحص أمان عند تشغيل الخادم: لو المفتاح مفقود أو قصير نرفض التشغيل تماماً
    // (أفضل أن يتوقف الخادم بخطأ واضح من أن يعمل بحماية ضعيفة دون أن ننتبه)
    if (!SECRET || SECRET.length < 32) {
    throw new Error('❌ TOKEN_SECRET في ملف .env مفقود أو قصير جداً (يجب 32 حرفاً على الأقل)');
    }

    // "الختم": توقيع النص بالمفتاح السري
    // HMAC = طريقة توقيع: نفس النص + نفس المفتاح = نفس التوقيع دائماً
    // لكن بدون المفتاح يستحيل عملياً إنتاج التوقيع الصحيح
    function sign(text) {
    return crypto.createHmac('sha256', SECRET).update(text).digest('base64url');
    }

    // صنع سوار جديد
    function createToken() {
    const expiresAt = Date.now() + config.ADMIN_SESSION_HOURS * 60 * 60 * 1000;

    // "الكتابة على السوار": من أنت ومتى ينتهي
    const payload = { role: 'admin', exp: expiresAt };

    // تحويلها لنص آمن للروابط (base64url) — هذا ترميز وليس تشفيراً! أي أحد يستطيع قراءته
    const payloadPart = Buffer.from(JSON.stringify(payload)).toString('base64url');

    // السوار النهائي = الكتابة + "." + الختم
    return {
        token: `${payloadPart}.${sign(payloadPart)}`,
        expiresAt,
    };
    }

    // فحص السوار: يرجع محتواه إن كان سليماً، أو null إن كان مزوّراً أو منتهياً
    function verifyToken(token) {
    if (typeof token !== 'string') return null;

    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadPart, signaturePart] = parts;

    // 1) هل الختم أصلي؟ نختم الكتابة من جديد ونقارن
    const expected = Buffer.from(sign(payloadPart));
    const received = Buffer.from(signaturePart);
    // timingSafeEqual: مقارنة تستغرق نفس الوقت دائماً
    // (المقارنة العادية تتوقف عند أول حرف مختلف، والمهاجم قد يستغل فرق التوقيت ليخمّن)
    if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
        return null;
    }

    // 2) قراءة الكتابة
    const payload = parseJSON(Buffer.from(payloadPart, 'base64url').toString('utf8'), null);
    if (!payload || payload.role !== 'admin' || typeof payload.exp !== 'number') return null;

    // 3) هل انتهى الوقت؟
    if (payload.exp < Date.now()) return null;

    return payload;
    }

    // مقارنة كلمتي مرور بأمان (بنفس منطق timingSafeEqual)
    // نحوّل الاثنتين أولاً لبصمة sha256 حتى يكون طولهما متساوياً دائماً
    function safeEqual(a, b) {
    const hashA = crypto.createHash('sha256').update(String(a)).digest();
    const hashB = crypto.createHash('sha256').update(String(b)).digest();
    return crypto.timingSafeEqual(hashA, hashB);
    }

    module.exports = { createToken, verifyToken, safeEqual };