    -- =====================================================
    -- مخطط قاعدة بيانات رَوْق
    -- IF NOT EXISTS = "أنشئ الجدول فقط إن لم يكن موجوداً"
    -- (حتى نستطيع تشغيل الملف أكثر من مرة بلا أخطاء)
    -- =====================================================


    -- ─────────────────────────────────────────────
    -- جدول إضافات الحفر (مثل: حفر على الوجه الخلفي)
    -- منفصل حتى تعدّل رَوْق الأسعار من لوحة التحكم بلا لمس الكود
    -- ─────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS engraving_addons (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,              -- رقم فريد يزيد تلقائياً
    name       TEXT    NOT NULL,                               -- اسم الإضافة (إجباري)
    price      REAL    NOT NULL CHECK (price >= 0),            -- السعر: لا يقبل قيمة سالبة
    is_active  INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))  -- 1 = مفعّلة، 0 = موقوفة
    );


    -- ─────────────────────────────────────────────
    -- جدول التصاميم الجاهزة
    -- ─────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS designs (
    id                     INTEGER PRIMARY KEY AUTOINCREMENT,
    name                   TEXT    NOT NULL,
    description            TEXT    NOT NULL DEFAULT '',
    image_url              TEXT    NOT NULL DEFAULT '',
    base_price             REAL    NOT NULL CHECK (base_price >= 0),

    -- هذه الأعمدة الثلاثة تحفظ "قوائم" بصيغة JSON كنص
    -- (SQLite لا تملك نوع "مصفوفة"، فنحفظ المصفوفة كنص ونحوّلها عند القراءة)
    available_colors       TEXT    NOT NULL DEFAULT '[]',  -- ألوان الكوب المتاحة
    personalization_fields TEXT    NOT NULL DEFAULT '[]',  -- حقول التخصيص: أسماء/تاريخ/عبارة
    engraving_addons       TEXT    NOT NULL DEFAULT '[]',  -- أرقام إضافات الحفر المسموحة لهذا التصميم

    is_visible             INTEGER NOT NULL DEFAULT 1 CHECK (is_visible IN (0, 1)),  -- ظاهر/مخفي
    is_deleted             INTEGER NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),  -- محذوف حذفاً ناعماً
    created_at             TEXT    NOT NULL DEFAULT (datetime('now'))                -- وقت الإنشاء تلقائياً
    );


    -- ─────────────────────────────────────────────
    -- جدول الطلبات
    -- ─────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS orders (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number         TEXT    NOT NULL UNIQUE,     -- رقم الطلب للزبون مثل RAWQ-1001 (لا يتكرر)
    customer_name        TEXT    NOT NULL,
    whatsapp             TEXT    NOT NULL,

    -- الطلب إما من تصميم جاهز (design_id) أو تصميم خاص (custom_description)
    design_id            INTEGER REFERENCES designs(id),  -- "مفتاح أجنبي": يشير لتصميم موجود
    custom_description   TEXT,

    mug_color            TEXT    NOT NULL,
    personalization_data TEXT    NOT NULL DEFAULT '{}',  -- ما كتبه الزبون: {"names": "علي و سارة", ...}
    engraving_addons     TEXT    NOT NULL DEFAULT '[]',  -- نسخة من الإضافات المختارة بأسمائها وأسعارها

    -- الأسعار تُحفظ "لحظة الطلب" — لو تغيّر سعر التصميم لاحقاً لا تتأثر الطلبات القديمة
    base_price           REAL    NOT NULL DEFAULT 0,
    addons_price         REAL    NOT NULL DEFAULT 0,
    total_price          REAL    NOT NULL DEFAULT 0,
    deposit_amount       REAL    NOT NULL DEFAULT 0,  -- العربون 50%
    remaining_amount     REAL    NOT NULL DEFAULT 0,  -- المتبقي 50%

    -- الحالة: لا تقبل إلا واحدة من هذه القيم
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN (
        'new', 'reviewing', 'designing', 'awaiting_customer', 'modification_requested',
        'awaiting_deposit', 'deposit_confirmed', 'in_production', 'ready', 'completed', 'cancelled'
    )),

    notes                TEXT,
    created_at           TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at           TEXT    NOT NULL DEFAULT (datetime('now')),

    -- قاعدة على مستوى الطلب كله: لازم يكون واحد من الاثنين موجوداً على الأقل
    CHECK (design_id IS NOT NULL OR custom_description IS NOT NULL)
    );