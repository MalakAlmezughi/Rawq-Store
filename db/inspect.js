// سكربت صغير لعرض محتوى القاعدة والتأكد أن كل شيء محفوظ

const db = require('./database');

// عدد الصفوف في كل جدول
// (وضعنا اسم الجدول داخل النص مباشرة لأنه من قائمتنا الثابتة، وليس من مدخلات مستخدم)
for (const table of ['engraving_addons', 'designs', 'orders']) {
  const { n } = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get();
  console.log(`📦 ${table}: ${n} صف`);
}

// عرض أول تصميم كاملاً — ? خانة فارغة تُملأ بالرقم 1
const design = db.prepare('SELECT * FROM designs WHERE id = ?').get(1);

// JSON.parse: العكس — تحويل النص المحفوظ إلى مصفوفة حقيقية
design.available_colors = JSON.parse(design.available_colors);
design.personalization_fields = JSON.parse(design.personalization_fields);
design.engraving_addons = JSON.parse(design.engraving_addons);

console.log('\n🔍 التصميم رقم 1:');
console.dir(design, { depth: null });  // depth: null = اعرض كل المستويات الداخلية

db.close();