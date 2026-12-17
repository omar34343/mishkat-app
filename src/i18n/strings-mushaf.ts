/** Interface text for the Mushaf page view. */
const ar = {
  mushaf_page: 'صفحة {p}',
  mushaf_surahs: 'السور',
  mushaf_juzs: 'الأجزاء',
  mushaf_juz_n: 'الجزء {n}',
  mushaf_list_view: 'الآيات مع التفسير',
  mushaf_close: 'إغلاق',
  mushaf_save_mark: 'حفظ علامة',
  mushaf_remove_mark: 'إزالة العلامة',
  mushaf_hint: 'اضغط على أي كلمة لعرض تفسير الآية، واسحب يميناً أو يساراً لتقليب الصفحات.',
};

type Dict = typeof ar;

const en: Dict = {
  mushaf_page: 'Page {p}',
  mushaf_surahs: 'Surahs',
  mushaf_juzs: 'Juz',
  mushaf_juz_n: 'Juz {n}',
  mushaf_list_view: 'Verses with tafsir',
  mushaf_close: 'Close',
  mushaf_save_mark: 'Bookmark',
  mushaf_remove_mark: 'Remove bookmark',
  mushaf_hint: 'Tap any word to see the verse’s tafsir. Swipe right or left to turn pages.',
};

const ur: Dict = {
  mushaf_page: 'صفحہ {p}',
  mushaf_surahs: 'سورتیں',
  mushaf_juzs: 'پارے',
  mushaf_juz_n: 'پارہ {n}',
  mushaf_list_view: 'آیات مع تفسیر',
  mushaf_close: 'بند کریں',
  mushaf_save_mark: 'نشان لگائیں',
  mushaf_remove_mark: 'نشان ہٹائیں',
  mushaf_hint: 'آیت کی تفسیر دیکھنے کے لیے کسی لفظ کو دبائیں، صفحہ پلٹنے کے لیے دائیں یا بائیں سوائپ کریں۔',
};

const id: Dict = {
  mushaf_page: 'Halaman {p}',
  mushaf_surahs: 'Surah',
  mushaf_juzs: 'Juz',
  mushaf_juz_n: 'Juz {n}',
  mushaf_list_view: 'Ayat dengan tafsir',
  mushaf_close: 'Tutup',
  mushaf_save_mark: 'Simpan penanda',
  mushaf_remove_mark: 'Hapus penanda',
  mushaf_hint: 'Ketuk kata mana pun untuk melihat tafsir ayat. Geser ke kanan atau kiri untuk membalik halaman.',
};

const tr: Dict = {
  mushaf_page: 'Sayfa {p}',
  mushaf_surahs: 'Sureler',
  mushaf_juzs: 'Cüzler',
  mushaf_juz_n: '{n}. Cüz',
  mushaf_list_view: 'Ayetler ve tefsir',
  mushaf_close: 'Kapat',
  mushaf_save_mark: 'İşaretle',
  mushaf_remove_mark: 'İşareti kaldır',
  mushaf_hint: 'Ayetin tefsirini görmek için bir kelimeye dokunun. Sayfa çevirmek için sağa veya sola kaydırın.',
};

const fr: Dict = {
  mushaf_page: 'Page {p}',
  mushaf_surahs: 'Sourates',
  mushaf_juzs: 'Juz',
  mushaf_juz_n: 'Juz {n}',
  mushaf_list_view: 'Versets avec tafsir',
  mushaf_close: 'Fermer',
  mushaf_save_mark: 'Ajouter un signet',
  mushaf_remove_mark: 'Retirer le signet',
  mushaf_hint: 'Touchez un mot pour voir le tafsir du verset. Balayez à droite ou à gauche pour tourner les pages.',
};

export const MUSHAF_STRINGS = { ar, en, ur, id, tr, fr };
