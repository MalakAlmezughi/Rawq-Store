    // هذا السكربت يقرأ ملف schema.sql وينفّذه لإنشاء الجداول

    const fs = require('fs');       // مكتبة مدمجة لقراءة وكتابة الملفات
    const path = require('path');
    const db = require('./database');

    // قراءة محتوى schema.sql كنص
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // exec: تنفيذ أوامر SQL متعددة دفعة واحدة
    db.exec(schema);

    // للتأكد: نسأل SQLite عن أسماء الجداول الموجودة
    // (sqlite_master جدول داخلي تحفظ فيه SQLite وصف كل الجداول)
    const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    .all();

    console.log('✅ تم إنشاء الجداول بنجاح');
    console.log('📋 الجداول:', tables.map((t) => t.name).join(' ، '));

    db.close();  // إغلاق الاتصال لأن السكربت انتهى