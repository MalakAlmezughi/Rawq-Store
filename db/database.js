// هذا الملف يفتح الاتصال بقاعدة البيانات مرة واحدة
// وأي ملف آخر في المشروع يحتاج القاعدة سيستورده من هنا

const path = require('path');            // مكتبة مدمجة في Node للتعامل مع مسارات الملفات
const Database = require('better-sqlite3');

// المسار الكامل لملف القاعدة: داخل مجلد db نفسه
// __dirname = "المجلد الذي يوجد فيه هذا الملف"
const dbPath = path.join(__dirname, 'rawq.db');

// فتح القاعدة — إن لم يكن الملف موجوداً، تُنشئه SQLite تلقائياً
const db = new Database(dbPath);

// WAL: وضع كتابة أسرع وأكثر أماناً من الوضع الافتراضي
db.pragma('journal_mode = WAL');

// مهم جداً: SQLite لا تتحقق من المفاتيح الأجنبية افتراضياً!
// بهذا السطر نجبرها أن ترفض طلباً يشير لتصميم غير موجود
db.pragma('foreign_keys = ON');

// تصدير الاتصال ليستخدمه أي ملف آخر بـ require('./database')
module.exports = db;