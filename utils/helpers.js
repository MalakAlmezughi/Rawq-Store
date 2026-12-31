    // =====================================================
    // utils/helpers.js — دوال صغيرة نحتاجها في أكثر من ملف
    // =====================================================

    // تحويل نص JSON إلى قيمة حقيقية بأمان (نقلناها هنا من routes/designs.js)
    function parseJSON(text, fallback) {
    try {
        return JSON.parse(text);
    } catch {
        return fallback;
    }
    }

    // تنظيف النص: إن لم تكن القيمة نصاً نرجع نصاً فارغاً،
    // وإن كانت نصاً نحذف المسافات الزائدة من البداية والنهاية
    function cleanText(value) {
    return typeof value === 'string' ? value.trim() : '';
    }

    // تحويل الأرقام العربية (٠١٢٣) إلى إنجليزية (0123)
    // مهم جداً: كثير من الزبائن يكتبون من جوال بلوحة مفاتيح عربية
    function toEnglishDigits(text) {
    return text.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
    }

    // توحيد رقم الواتساب: أرقام إنجليزية، بدون مسافات أو شرطات أو أقواس
    // و 00 في البداية تصبح + (مثل 00218 → +218)
    function normalizePhone(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return '';
    let phone = toEnglishDigits(String(value)).replace(/[\s\-()]/g, '');
    if (phone.startsWith('00')) phone = '+' + phone.slice(2);
    return phone;
    }

    // هل النص تاريخ حقيقي بصيغة YYYY-MM-DD؟ (يرفض مثلاً 2026-02-30)
    function isValidDate(text) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    const date = new Date(text + 'T00:00:00Z');
    // لو كان التاريخ غير موجود (مثل 30 فبراير) سيتحول لتاريخ آخر، فلن يتطابق مع الأصل
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
    }

    // تقريب المبالغ لخانتين عشريتين (لتجنّب نتائج غريبة مثل 36.00000001)
    function roundMoney(amount) {
    return Math.round(amount * 100) / 100;
    }

// تحويل قيمة لرقم صحيح موجب، أو null إن لم تكن كذلك
// "3" ← 3 ،  "abc" ← null ،  "-1" ← null ،  "1.5" ← null
function parsePositiveInt(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

// في البحث بـ LIKE: الرمزان % و _ لهما معنى خاص
// لو كتبهما المستخدم في البحث، نضع قبلهما \ حتى يُبحث عنهما كحروف عادية
function escapeLike(text) {
  return text.replace(/[\\%_]/g, (ch) => '\\' + ch);
}

// SQLite تحفظ الوقت هكذا: "2026-10-27 17:26:33" (بتوقيت غرينتش UTC)
// نحوّله للصيغة العالمية "2026-10-27T17:26:33Z" ليعرضه المتصفح بتوقيت ليبيا تلقائياً
function sqliteDateToISO(value) {
  return value ? value.replace(' ', 'T') + 'Z' : null;
}

module.exports = {
  parseJSON, cleanText, toEnglishDigits, normalizePhone, isValidDate, roundMoney,
  parsePositiveInt, escapeLike, sqliteDateToISO,
};