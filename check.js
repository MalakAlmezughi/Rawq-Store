// ملف فحص مؤقت: نتأكد أن المكتبات الثلاث تعمل وأن ملف .env يُقرأ

// 1) تحميل الإعدادات من ملف .env (الخيار quiet يُخفي رسائل dotenv الإعلانية)
require('dotenv').config({ quiet: true });

// 2) تحميل Express — إن لم يكن مثبتاً سيظهر خطأ هنا
const express = require('express');

// 3) تحميل better-sqlite3 وإنشاء قاعدة بيانات مؤقتة في الذاكرة فقط (لا تُحفظ على القرص)
const Database = require('better-sqlite3');
const db = new Database(':memory:');

// نسأل SQLite عن رقم نسخته — إن نجح السؤال فالمكتبة تعمل
const row = db.prepare('SELECT sqlite_version() AS version').get();

console.log('✅ Express جاهز');
console.log('✅ SQLite جاهز — النسخة:', row.version);
console.log('✅ المنفذ من .env:', process.env.PORT);
console.log('✅ كلمة سر الأدمن موجودة؟', process.env.ADMIN_PASSWORD ? 'نعم' : 'لا ❌');

db.close();