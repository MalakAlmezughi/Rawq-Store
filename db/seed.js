// هذا السكربت يملأ القاعدة ببيانات تجريبية
// ⚠️ للتطوير فقط: يمسح كل البيانات الموجودة (بما فيها الطلبات) ثم يعيد إضافتها

const db = require('./database');

// ─── إضافات الحفر ───
// key: اسم مختصر نستخدمه هنا فقط لربط الإضافات بالتصاميم
const addons = [
  { key: 'back',   name: 'حفر على الوجه الخلفي',                  price: 10 },
  { key: 'handle', name: 'حفر اسم على المقبض',                    price: 5 },
  { key: 'icon',   name: 'رسمة صغيرة إضافية (قلب، نجمة، غصن)',   price: 7 },
  { key: 'frame',  name: 'إطار زخرفي حول التصميم',                price: 6 },
];

// ─── ألوان الأكواب ───
const COLORS = {
  white: { key: 'white', label: 'أبيض',      hex: '#FFFFFF' },
  black: { key: 'black', label: 'أسود',      hex: '#1F1F1F' },
  olive: { key: 'olive', label: 'أخضر زيتي', hex: '#7A8F6A' },
  beige: { key: 'beige', label: 'بيج',       hex: '#E8DCC8' },
};

// ─── حقول التخصيص ───
// الواجهة ستقرأ هذه الأوصاف وتبني منها حقول الإدخال تلقائياً
const FIELDS = {
  names:  { key: 'names',  label: 'الأسماء', type: 'text', required: true,  maxLength: 30 },
  date:   { key: 'date',   label: 'التاريخ', type: 'date', required: false },
  phrase: { key: 'phrase', label: 'العبارة', type: 'text', required: false, maxLength: 60 },
};

// ─── التصاميم ───
const designs = [
  {
    name: 'نحن',
    description: 'تصميم لشخصين يجمع اسميكما وتاريخكما المميز في نقشٍ واحد.',
    image_url: '/images/designs/nahnu.jpg',
    base_price: 55,
    colors: [COLORS.white, COLORS.black, COLORS.beige],
    fields: [FIELDS.names, FIELDS.date],
    addons: ['back', 'handle', 'icon'],
    is_visible: 1,
  },
  {
    name: 'صباحك',
    description: 'عبارة صباحية تختارها أنت، تُحفر لتبدأ يومك بها.',
    image_url: '/images/designs/sabahak.jpg',
    base_price: 45,
    colors: [COLORS.white, COLORS.olive, COLORS.beige],
    fields: [FIELDS.phrase],
    addons: ['back', 'icon', 'frame'],
    is_visible: 1,
  },
  {
    name: 'ذكرى',
    description: 'لتاريخٍ لا يُنسى: تخرّج، خطوبة، أو أول لقاء.',
    image_url: '/images/designs/thikra.jpg',
    base_price: 50,
    colors: [COLORS.white, COLORS.black],
    fields: [FIELDS.names, FIELDS.date, FIELDS.phrase],
    addons: ['back', 'handle', 'frame'],
    is_visible: 1,
  },
  {
    name: 'أمّي',
    description: 'هدية لأغلى إنسانة، باسمها وعبارة منك.',
    image_url: '/images/designs/ommi.jpg',
    base_price: 50,
    colors: [COLORS.white, COLORS.beige, COLORS.olive],
    fields: [FIELDS.names, FIELDS.phrase],
    addons: ['back', 'icon', 'frame'],
    is_visible: 1,
  },
  {
    // تصميم مخفي عمداً — سنستخدمه في الخطوة 4 للتأكد أن الـ API لا يعرض المخفي
    name: 'شتاء',
    description: 'تصميم موسمي — غير معروض حالياً.',
    image_url: '/images/designs/shita.jpg',
    base_price: 48,
    colors: [COLORS.white],
    fields: [FIELDS.names],
    addons: ['back'],
    is_visible: 0,
  },
];

// ─── "عملية" (Transaction) ───
// كل ما بداخلها يُنفَّذ كوحدة واحدة: إما ينجح كله، أو يُلغى كله
const seed = db.transaction(() => {
  // 1) مسح البيانات القديمة (الطلبات أولاً لأنها تشير للتصاميم)
  db.exec(`
    DELETE FROM orders;
    DELETE FROM designs;
    DELETE FROM engraving_addons;
    DELETE FROM sqlite_sequence WHERE name IN ('orders', 'designs', 'engraving_addons');
  `);
  // السطر الأخير يعيد عدّاد الأرقام التلقائية إلى البداية، فيبدأ الترقيم من 1

  // 2) إضافة إضافات الحفر
  // prepare: نجهّز "استمارة" فيها خانات فارغة (@name، @price) ثم نملؤها لكل إضافة
  const insertAddon = db.prepare(
    'INSERT INTO engraving_addons (name, price) VALUES (@name, @price)'
  );

  const addonIds = {};  // سنحفظ هنا: { back: 1, handle: 2, ... }
  for (const addon of addons) {
    const result = insertAddon.run({ name: addon.name, price: addon.price });
    addonIds[addon.key] = result.lastInsertRowid;  // رقم الصف الذي أُضيف للتو
  }

  // 3) إضافة التصاميم
  const insertDesign = db.prepare(`
    INSERT INTO designs
      (name, description, image_url, base_price, available_colors, personalization_fields, engraving_addons, is_visible)
    VALUES
      (@name, @description, @image_url, @base_price, @available_colors, @personalization_fields, @engraving_addons, @is_visible)
  `);

  for (const d of designs) {
    insertDesign.run({
      name: d.name,
      description: d.description,
      image_url: d.image_url,
      base_price: d.base_price,
      // JSON.stringify: تحويل المصفوفة إلى نص لنحفظها
      available_colors: JSON.stringify(d.colors),
      personalization_fields: JSON.stringify(d.fields),
      // نحوّل المفاتيح المختصرة ['back','icon'] إلى أرقامها الحقيقية [1,3]
      engraving_addons: JSON.stringify(d.addons.map((key) => addonIds[key])),
      is_visible: d.is_visible,
    });
  }
});

// تشغيل العملية
seed();

const visibleCount = designs.filter((d) => d.is_visible === 1).length;
console.log('🧹 تم مسح البيانات القديمة');
console.log(`✅ تمت إضافة ${addons.length} إضافات حفر`);
console.log(`✅ تمت إضافة ${designs.length} تصاميم (${visibleCount} ظاهرة + ${designs.length - visibleCount} مخفي)`);

db.close();