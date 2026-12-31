    // =====================================================
    // routes/auth.js — "الاستقبال": تسجيل دخول الأدمن
    // كل المسارات هنا تبدأ بـ /api/auth
    // =====================================================

    const express = require('express');
    const config = require('../config');
    const { createToken, safeEqual } = require('../utils/token');
    const requireAdmin = require('../middleware/requireAdmin');

    const router = express.Router();

    // فحص أمان عند التشغيل: كلمة مرور الأدمن موجودة وليست قصيرة
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
    if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    throw new Error('❌ ADMIN_PASSWORD في ملف .env مفقودة أو قصيرة جداً (8 أحرف على الأقل)');
    }


    // ─────────────────────────────────────────────
    // حماية من التخمين: 5 محاولات خاطئة كحد أقصى كل 15 دقيقة لكل جهاز
    // بدون هذا يستطيع أحدهم تجربة آلاف كلمات المرور في دقائق
    // ─────────────────────────────────────────────
    const MAX_ATTEMPTS = 5;
    const WINDOW_MS = 15 * 60 * 1000;   // 15 دقيقة بالميلي ثانية
    const failedAttempts = new Map();   // IP الجهاز ← { count: عدد المحاولات, firstAt: وقت أول محاولة }
    // ملاحظة: هذه القائمة في الذاكرة — تُمسح عند إعادة تشغيل الخادم (كافٍ لمشروعنا)

    function isBlocked(ip) {
    const record = failedAttempts.get(ip);
    if (!record) return false;

    // انتهت الـ 15 دقيقة؟ نمسح السجل ونعطيه فرصة جديدة
    if (Date.now() - record.firstAt > WINDOW_MS) {
        failedAttempts.delete(ip);
        return false;
    }
    return record.count >= MAX_ATTEMPTS;
    }

    function recordFailure(ip) {
    const record = failedAttempts.get(ip);
    if (record) {
        record.count += 1;
    } else {
        failedAttempts.set(ip, { count: 1, firstAt: Date.now() });
    }
    }


    // ─────────────────────────────────────────────
    // POST /api/auth/login — تسجيل الدخول
    // ─────────────────────────────────────────────
    router.post('/login', (req, res) => {
    const ip = req.ip;  // عنوان الجهاز الذي أرسل الطلب

    // 1) هل هذا الجهاز محظور مؤقتاً؟
    if (isBlocked(ip)) {
        // 429 = "طلبات كثيرة جداً"
        return res.status(429).json({ error: 'محاولات دخول كثيرة، حاول مرة أخرى بعد 15 دقيقة' });
    }

    // 2) هل أُرسلت كلمة مرور؟
    const password = req.body?.password;  // ?. = إن كانت body فارغة لا ينهار الكود
    if (typeof password !== 'string' || password.length === 0) {
        return res.status(400).json({ error: 'الرجاء إدخال كلمة المرور' });
    }

    // 3) هل هي صحيحة؟
    if (!safeEqual(password, ADMIN_PASSWORD)) {
        recordFailure(ip);
        return res.status(401).json({ error: 'كلمة المرور غير صحيحة' });
    }

    // 4) صحيحة ✅ — نمسح سجل المحاولات الفاشلة ونعطيه السوار
    failedAttempts.delete(ip);
    const { token, expiresAt } = createToken();

    res.json({
        token,
        expires_at: new Date(expiresAt).toISOString(),
    });
    });


    // ─────────────────────────────────────────────
    // GET /api/auth/verify — "هل سواري ما زال صالحاً؟"
    // لاحظ: requireAdmin موضوع بين المسار والدالة — هكذا نحمي أي مسار
    // ستستخدمه لوحة التحكم عند فتحها: إن كان الرمز صالحاً تدخل مباشرة، وإلا تعرض صفحة الدخول
    // ─────────────────────────────────────────────
    router.get('/verify', requireAdmin, (req, res) => {
    res.json({
        ok: true,
        expires_at: new Date(req.admin.exp).toISOString(),
    });
    });


    module.exports = router;