/** Interface text for the Hajj/Umrah and prayer guides. The guide content itself is Arabic. */
const ar = {
  guide_hajj: 'دليل الحج والعمرة',
  guide_salah: 'صفة الصلاة',
  guide_hajj_sub: 'المناسك خطوة بخطوة من المواقيت والإحرام حتى طواف الوداع، مع التنبيه على الأخطاء الشائعة.',
  guide_salah_sub: 'صفة الصلاة وأحكامها مرتّبة على الأدلة الصحيحة.',
  guide_hajj_source: 'على هدي «التحقيق والإيضاح لكثير من مسائل الحج والعمرة» للشيخ ابن باز.',
  guide_salah_source: 'مطابق لكتب الفقه المعتمدة، ومنها رسالة «كيفية صلاة النبي ﷺ» للشيخ ابن باز.',
  guide_copy: 'نسخ',
  guide_copied: 'تم النسخ',
  guide_arabic_note: 'محتوى هذا الدليل باللغة العربية.',
};

type Dict = typeof ar;

const en: Dict = {
  guide_hajj: 'Hajj & Umrah guide',
  guide_salah: 'How to pray',
  guide_hajj_sub: 'The rites step by step, from the miqat and ihram to the farewell tawaf, with common mistakes to avoid.',
  guide_salah_sub: 'How to pray and its rulings, based on authentic evidence.',
  guide_hajj_source: 'Following “At-Tahqiq wal-Idah” by Sheikh Ibn Baz.',
  guide_salah_source: 'In line with established fiqh works, including “How the Prophet ﷺ Prayed” by Sheikh Ibn Baz.',
  guide_copy: 'Copy',
  guide_copied: 'Copied',
  guide_arabic_note: 'This guide is in Arabic.',
};

const ur: Dict = {
  guide_hajj: 'حج و عمرہ گائیڈ',
  guide_salah: 'نماز کا طریقہ',
  guide_hajj_sub: 'میقات اور احرام سے طوافِ وداع تک مناسک قدم بہ قدم، عام غلطیوں کی نشاندہی کے ساتھ۔',
  guide_salah_sub: 'نماز کا طریقہ اور احکام، صحیح دلائل کی روشنی میں۔',
  guide_hajj_source: 'شیخ ابن باز کی کتاب «التحقیق والإیضاح» کی روشنی میں۔',
  guide_salah_source: 'معتبر فقہی کتب کے مطابق، جن میں شیخ ابن باز کا رسالہ «کیفیۃ صلاۃ النبی ﷺ» شامل ہے۔',
  guide_copy: 'کاپی',
  guide_copied: 'کاپی ہو گیا',
  guide_arabic_note: 'اس گائیڈ کا مواد عربی میں ہے۔',
};

const id: Dict = {
  guide_hajj: 'Panduan Haji & Umrah',
  guide_salah: 'Tata cara salat',
  guide_hajj_sub: 'Manasik langkah demi langkah dari miqat dan ihram hingga tawaf wada, dengan peringatan atas kesalahan umum.',
  guide_salah_sub: 'Tata cara dan hukum salat berdasarkan dalil yang sahih.',
  guide_hajj_source: 'Mengikuti “At-Tahqiq wal-Idah” karya Syaikh Ibnu Baz.',
  guide_salah_source: 'Sesuai kitab fikih yang muktabar, termasuk risalah “Sifat Salat Nabi ﷺ” karya Syaikh Ibnu Baz.',
  guide_copy: 'Salin',
  guide_copied: 'Disalin',
  guide_arabic_note: 'Isi panduan ini berbahasa Arab.',
};

const tr: Dict = {
  guide_hajj: 'Hac ve Umre rehberi',
  guide_salah: 'Namaz nasıl kılınır',
  guide_hajj_sub: 'Mîkat ve ihramdan veda tavafına kadar menâsik adım adım, sık yapılan hatalarla birlikte.',
  guide_salah_sub: 'Namazın kılınışı ve hükümleri, sahih delillere göre.',
  guide_hajj_source: 'Şeyh İbn Bâz’ın “et-Tahkîk ve’l-Îzâh” eserine göre.',
  guide_salah_source: 'Muteber fıkıh kitaplarına uygun; Şeyh İbn Bâz’ın “Peygamber ﷺ Nasıl Namaz Kılardı” risalesi dahil.',
  guide_copy: 'Kopyala',
  guide_copied: 'Kopyalandı',
  guide_arabic_note: 'Bu rehberin içeriği Arapçadır.',
};

const fr: Dict = {
  guide_hajj: 'Guide du Hajj et de la Omra',
  guide_salah: 'Comment prier',
  guide_hajj_sub: 'Les rites étape par étape, du miqat et de l’ihram jusqu’au tawaf d’adieu, avec les erreurs courantes.',
  guide_salah_sub: 'La prière et ses règles, d’après les preuves authentiques.',
  guide_hajj_source: 'D’après « At-Tahqiq wal-Idah » du cheikh Ibn Baz.',
  guide_salah_source: 'Conforme aux ouvrages de fiqh reconnus, dont « La prière du Prophète ﷺ » du cheikh Ibn Baz.',
  guide_copy: 'Copier',
  guide_copied: 'Copié',
  guide_arabic_note: 'Le contenu de ce guide est en arabe.',
};

export const GUIDE_STRINGS = { ar, en, ur, id, tr, fr };
