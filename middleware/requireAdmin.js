    // =====================================================
    // middleware/requireAdmin.js — حارس بوابة المسارات الخاصة
    // يوضع قبل أي مسار لا يجوز أن يصله إلا الأدمن
    // =====================================================

    const { verifyToken } = require('../utils/token');

    function requireAdmin(req, res, next) {
    // السوار يأتي في "ترويسة" الطلب بهذا الشكل:  Authorization: Bearer <token>
    // (Bearer = "حامل" — أي: "حامل هذا الرمز مسموح له")
    const header = req.get('Authorization') || '';
    const [scheme, token] = header.split(' ');

    // لا يوجد سوار أصلاً
    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'يجب تسجيل الدخول أولاً' });
    }

    // يوجد سوار — نفحصه
    const payload = verifyToken(token);
    if (!payload) {
        return res.status(401).json({ error: 'انتهت الجلسة أو رمز الدخول غير صالح، سجّل الدخول من جديد' });
    }

    // السوار سليم ✅ — نعلّق معلوماته على الطلب (قد تحتاجها المسارات) ونمرّره
    req.admin = payload;
    next();
    }

    module.exports = requireAdmin;