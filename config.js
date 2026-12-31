    // =====================================================
    // config.js — إعدادات تجارية لرَوْق
    // قيم قد تتغير مع الوقت، فجمعناها في مكان واحد بدل نثرها في الكود
    // =====================================================

    module.exports = {
    // بادئة رقم الطلب: RAWQ-1001
    ORDER_PREFIX: 'RAWQ',

    // نسبة العربون: 0.5 = 50%
    DEPOSIT_RATE: 0.5,
      // مدة صلاحية رمز دخول الأدمن بالساعات
    ADMIN_SESSION_HOURS: 12,
      // حالات الطلب: المفتاح بالإنجليزية (يُحفظ في القاعدة) ← الاسم بالعربية (للعرض)
  // الترتيب هنا هو ترتيب مراحل الطلب الطبيعية
    ORDER_STATUSES: {
        new: 'جديد',
        reviewing: 'قيد المراجعة',
        designing: 'جارٍ التصميم',
        awaiting_customer: 'بانتظار رد الزبون',
        modification_requested: 'مطلوب تعديل',
        awaiting_deposit: 'بانتظار العربون',
        deposit_confirmed: 'تم استلام العربون',
        in_production: 'قيد التنفيذ',
        ready: 'جاهز للتسليم',
        completed: 'مكتمل',
        cancelled: 'ملغي',
    },

    // أسماء حقول التخصيص بالعربية (لعرضها في تفاصيل الطلب)
    PERSONALIZATION_LABELS: {
        names: 'الأسماء',
        date: 'التاريخ',
        phrase: 'العبارة',
    },

      // قوالب حقول التخصيص المتاحة — الأدمن يختار منها فقط، ولا يخترع حقولاً جديدة
  // (الاسم والنوع والطول الأقصى ثابتة هنا، والأدمن يحدد فقط: هل الحقل مطلوب؟)
  PERSONALIZATION_FIELD_TEMPLATES: {
    names:  { key: 'names',  label: 'الأسماء', type: 'text', maxLength: 30 },
    date:   { key: 'date',   label: 'التاريخ', type: 'date' },
    phrase: { key: 'phrase', label: 'العبارة', type: 'text', maxLength: 60 },
  },

    // إعدادات "التصميم الخاص" (لأنه ليس صفاً في جدول التصاميم)
    CUSTOM_DESIGN: {
        name: 'تصميم خاص',
        base_price: 80,  // ⚠️ سعر مؤقت — تقرره رَوْق

        available_colors: [
        { key: 'white', label: 'أبيض',      hex: '#FFFFFF' },
        { key: 'black', label: 'أسود',      hex: '#1F1F1F' },
        { key: 'olive', label: 'أخضر زيتي', hex: '#7A8F6A' },
        { key: 'beige', label: 'بيج',       hex: '#E8DCC8' },
        ],

        // في التصميم الخاص كل حقول التخصيص اختيارية — الوصف هو الأساس
        personalization_fields: [
        { key: 'names',  label: 'الأسماء', type: 'text', required: false, maxLength: 30 },
        { key: 'date',   label: 'التاريخ', type: 'date', required: false },
        { key: 'phrase', label: 'العبارة', type: 'text', required: false, maxLength: 60 },
        ],
    },
    };



    // =====================================================
// config.js — إعدادات تجارية لرَوْق
// قيم قد تتغير مع الوقت، فجمعناها في مكان واحد بدل نثرها في الكود
// =====================================================

module.exports = {
  // بادئة رقم الطلب: RAWQ-1001
  ORDER_PREFIX: 'RAWQ',

  // نسبة العربون: 0.5 = 50%
  DEPOSIT_RATE: 0.5,

  // مدة صلاحية رمز دخول الأدمن بالساعات
  ADMIN_SESSION_HOURS: 12,

  // حالات الطلب: المفتاح بالإنجليزية (يُحفظ في القاعدة) ← الاسم بالعربية (للعرض)
  // الترتيب هنا هو ترتيب مراحل الطلب الطبيعية
  ORDER_STATUSES: {
    new: 'جديد',
    reviewing: 'قيد المراجعة',
    designing: 'جارٍ التصميم',
    awaiting_customer: 'بانتظار رد الزبون',
    modification_requested: 'مطلوب تعديل',
    awaiting_deposit: 'بانتظار العربون',
    deposit_confirmed: 'تم استلام العربون',
    in_production: 'قيد التنفيذ',
    ready: 'جاهز للتسليم',
    completed: 'مكتمل',
    cancelled: 'ملغي',
  },

  // أسماء حقول التخصيص بالعربية (لعرضها في تفاصيل الطلب)
  PERSONALIZATION_LABELS: {
    names: 'الأسماء',
    cup1_name: 'اسم الكوب الأول',
    cup2_name: 'اسم الكوب الثاني',
    engraving_text: 'النص أو العبارة',
    date: 'التاريخ',
    phrase: 'العبارة',
    logo_file: 'ملف الشعار / التصميم',
  },

  // قوالب حقول التخصيص المتاحة — الأدمن يختار منها لكل خدمة حسب حاجتها
  PERSONALIZATION_FIELD_TEMPLATES: {
    names:          { key: 'names',          label: 'الأسماء',              type: 'text', maxLength: 40 },
    cup1_name:      { key: 'cup1_name',      label: 'اسم الكوب الأول',      type: 'text', maxLength: 25 },
    cup2_name:      { key: 'cup2_name',      label: 'اسم الكوب الثاني',      type: 'text', maxLength: 25 },
    engraving_text: { key: 'engraving_text', label: 'النص أو العبارة',      type: 'text', maxLength: 80 },
    date:           { key: 'date',           label: 'التاريخ',              type: 'date' },
    phrase:         { key: 'phrase',         label: 'العبارة',              type: 'text', maxLength: 60 },
    logo_file:      { key: 'logo_file',      label: 'ملف الشعار / التصميم', type: 'file' },
  },

  // إعدادات "التصميم الخاص" (لأنه ليس صفاً في جدول التصاميم)
  CUSTOM_DESIGN: {
    name: 'تصميم خاص',
    base_price: 80,  // ⚠️ سعر مؤقت — تقرره رَوْق

    available_colors: [
      { key: 'white', label: 'أبيض',      hex: '#FFFFFF' },
      { key: 'black', label: 'أسود',      hex: '#1F1F1F' },
      { key: 'olive', label: 'أخضر زيتي', hex: '#7A8F6A' },
      { key: 'beige', label: 'بيج',       hex: '#E8DCC8' },
    ],

    // في التصميم الخاص كل حقول التخصيص اختيارية — الوصف هو الأساس
    personalization_fields: [
      { key: 'names',     label: 'الأسماء',              type: 'text', required: false, maxLength: 40 },
      { key: 'date',      label: 'التاريخ',              type: 'date', required: false },
      { key: 'phrase',    label: 'العبارة',              type: 'text', required: false, maxLength: 60 },
      { key: 'logo_file', label: 'ملف الشعار / التصميم', type: 'file', required: false },
    ],
  },
};
