// Sprachen. Der deutsche Text ist zugleich der Schlüssel: t('Heute') → 'Today' / 'اليوم'.
// i18n.test.js prüft, dass kein Text ohne Übersetzung bleibt.
{
const LANGS = { de: ['Deutsch', 'de-DE'], en: ['English', 'en-GB'], ar: ['العربية', 'ar-EG-u-nu-latn'] };
const WORDS = { // deutsch: [englisch, arabisch]
  'Getränke-Tracker': ['Drink Tracker', 'متتبع المشروبات'],
  'Bereiche': ['Sections', 'الأقسام'],
  'Heute': ['Today', 'اليوم'], 'Tage': ['Days', 'الأيام'], 'Statistik': ['Statistics', 'إحصائيات'], 'Optionen': ['Options', 'الخيارات'],
  'Wasser': ['Water', 'ماء'], 'Kaffee': ['Coffee', 'قهوة'], 'Tee': ['Tea', 'شاي'], 'Saft': ['Juice', 'عصير'], 'Softdrink': ['Soft drink', 'مشروب غازي'], 'Milch': ['Milk', 'حليب'], 'Cola': ['Cola', 'كولا'], 'Energydrink': ['Energy drink', 'مشروب طاقة'],
  '{n} ml': ['{n} ml', '{n} مل'], '{n} l': ['{n} l', '{n} لتر'], '{n} %': ['{n}%', '{n}%'], '{a} von {b}': ['{a} of {b}', '{a} من {b}'], '{time} Uhr': ['{time}', '{time}'],

  'Getränk hinzufügen': ['Add a drink', 'إضافة مشروب'], 'Eintrag bearbeiten': ['Edit entry', 'تعديل المشروب'],
  'Was haben Sie getrunken?': ['What did you drink?', 'ماذا شربت؟'], 'Menge in ml': ['Amount in ml', 'الكمية بالمل'],
  '50 ml weniger': ['50 ml less', 'أقل بـ 50 مل'], '50 ml mehr': ['50 ml more', 'أكثر بـ 50 مل'],
  'Tag': ['Day', 'اليوم'], 'Uhrzeit': ['Time', 'الوقت'], 'Abbrechen': ['Cancel', 'إلغاء'], 'Hinzufügen': ['Add', 'إضافة'], 'Änderungen speichern': ['Save changes', 'حفظ التعديلات'],
  'Dieser Zeitpunkt liegt in der Zukunft. Wählen Sie eine frühere Uhrzeit.': ['This time is in the future. Choose an earlier one.', 'هذا الوقت في المستقبل. اختر وقتاً أسبق.'],
  'Rückgängig': ['Undo', 'تراجع'], '{drink} hinzugefügt': ['{drink} added', 'تمت إضافة {drink}'], '{drink} gelöscht': ['{drink} deleted', 'تم حذف {drink}'], 'Änderungen gespeichert': ['Changes saved', 'تم حفظ التعديلات'],
  '{drink} bearbeiten': ['Edit {drink}', 'تعديل {drink}'], '{drink} löschen': ['Delete {drink}', 'حذف {drink}'],

  'Ziel': ['Goal', 'الهدف'], '{a} von {b} ml getrunken': ['{a} of {b} ml so far', 'شربت {a} من {b} مل'], 'von {n} ml': ['of {n} ml', 'من {n} مل'],
  'Tagesziel erreicht, {n} ml darüber.': ['Daily goal reached, {n} ml over.', 'حققت هدف اليوم، وزيادة {n} مل.'], 'Tagesziel erreicht.': ['Daily goal reached.', 'حققت هدف اليوم.'],
  'Schnell hinzufügen': ['Quick add', 'إضافة سريعة'], 'Heute getrunken': ['Your drinks today', 'ما شربته اليوم'],
  'Noch nichts eingetragen. Tippen Sie oben auf Ihr erstes Getränk.': ['Nothing logged yet. Tap your first drink above.', 'لا يوجد شيء بعد. اضغط في الأعلى على أول مشروب لك.'],
  'Übersicht': ['Overview', 'ملخص'], 'noch offen': ['to go', 'المتبقي'], 'Tagesziel': ['Daily goal', 'هدف اليوم'], 'Lieblingsgetränk': ['Favourite drink', 'المشروب المفضل'],
  'Ø 7 Tage': ['Avg. 7 days', 'متوسط 7 أيام'], 'Ø 30 Tage': ['Avg. 30 days', 'متوسط 30 يوماً'],

  'Vorheriger Tag': ['Previous day', 'اليوم السابق'], 'Nächster Tag': ['Next day', 'اليوم التالي'], 'Tag wählen': ['Choose a day', 'اختيار يوم'],
  '{p} % von {n} ml': ['{p}% of {n} ml', '{p}% من {n} مل'], 'An diesem Tag ist nichts eingetragen.': ['Nothing was logged on this day.', 'لم يُسجَّل شيء في هذا اليوم.'],
  'Getränk für diesen Tag hinzufügen': ['Add a drink for this day', 'إضافة مشروب لهذا اليوم'],

  '7 Tage': ['7 days', '7 أيام'], '30 Tage': ['30 days', '30 يوماً'], '90 Tage': ['90 days', '90 يوماً'], '1 Jahr': ['1 year', 'سنة'],
  'Ihre letzten 7 Tage': ['Your last 7 days', 'آخر 7 أيام'], 'Ihre letzten 30 Tage': ['Your last 30 days', 'آخر 30 يوماً'], 'Ihre letzten 90 Tage': ['Your last 90 days', 'آخر 90 يوماً'], 'Ihr letztes Jahr': ['Your last year', 'آخر سنة'],
  'Linie': ['Line', 'خط'], 'Balken': ['Bars', 'أعمدة'], 'Ziel {n} ml': ['Goal {n} ml', 'الهدف {n} مل'], 'Ø {n} ml': ['Average {n} ml', 'المتوسط {n} مل'], 'Woche ab {day}': ['Week from {day}', 'أسبوع يبدأ في {day}'],
  'Insgesamt': ['Total', 'المجموع'], 'Ohne Eintrag': ['No entries', 'بدون تسجيل'], 'Ziel erreicht': ['Goal reached', 'تحقيق الهدف'], 'Tage in Folge am Ziel': ['Days in a row at goal', 'أيام متتالية بالهدف'],
  'Bester Tag': ['Best day', 'أفضل يوم'], 'Bester Tag, {day}': ['Best day, {day}', 'أفضل يوم، {day}'], 'Gegenüber vorher': ['Compared to before', 'مقارنة بما قبلها'],
  'Tippen Sie im Diagramm auf einen Tag, um ihn zu öffnen.': ['Tap a day in the chart to open it.', 'اضغط على أي يوم في الرسم لفتحه.'],
  'Das Diagramm zeigt den Tagesschnitt je Woche.': ['The chart shows the daily average per week.', 'يعرض الرسم المتوسط اليومي لكل أسبوع.'], 'Das Diagramm zeigt den Tagesschnitt je Monat.': ['The chart shows the daily average per month.', 'يعرض الرسم المتوسط اليومي لكل شهر.'],
  'Der Schnitt (Ø) zählt nur Tage mit Einträgen.': ['Averages only count days with entries.', 'يُحسب المتوسط من الأيام التي سُجّل فيها شيء فقط.'],
  'Was Sie trinken': ['What you drink', 'ماذا تشرب'], 'Sobald Sie etwas eintragen, sehen Sie hier, was Sie wie oft trinken.': ['Once you log something, you will see here what you drink and how often.', 'بعد أن تسجّل مشروباتك، سترى هنا ماذا تشرب وكم مرة.'],

  'Sprache': ['Language', 'اللغة'], 'Tagesziel in ml': ['Daily goal in ml', 'هدف اليوم بالمل'], 'Übliche Mengen in ml': ['Usual amounts in ml', 'الكميات المعتادة بالمل'],
  'Daten': ['Data', 'البيانات'], 'Als Tabelle (CSV) sichern': ['Save as a table (CSV)', 'حفظ كجدول (CSV)'], 'Backup (JSON) sichern': ['Save a backup (JSON)', 'حفظ نسخة احتياطية (JSON)'],
  'Backup einlesen': ['Restore a backup', 'استعادة نسخة احتياطية'], 'Auch Backups aus dem bisherigen Getränke-Tracker funktionieren.': ['Backups from the previous drink tracker work too.', 'تعمل أيضاً النسخ الاحتياطية من التطبيق القديم.'],
  'Alle Einträge löschen': ['Delete all entries', 'حذف كل المشروبات'], 'Wirklich alle Einträge endgültig löschen?': ['Really delete all entries for good?', 'هل تريد حذف كل المشروبات نهائياً؟'], 'Alle Einträge gelöscht': ['All entries deleted', 'تم حذف كل المشروبات'],
  'Einstellungen gespeichert': ['Settings saved', 'تم حفظ الإعدادات'], 'Datum': ['Date', 'التاريخ'], 'Getränk': ['Drink', 'المشروب'],
  'Die Datei konnte hier nicht gesichert werden. Öffnen Sie die App im Browser.': ['The file could not be saved here. Open the app in a browser.', 'تعذّر حفظ الملف هنا. افتح التطبيق في المتصفح.'],
  'Diese Datei ist kein lesbares Backup. Wählen Sie die JSON-Datei aus dem Export.': ['This file is not a readable backup. Choose the exported JSON file.', 'هذا الملف ليس نسخة احتياطية صالحة. اختر ملف JSON الذي صدّرته.'],
  'In dieser Datei stehen keine Einträge.': ['There are no entries in this file.', 'لا توجد مشروبات في هذا الملف.'],
  'Nicht gespeichert. Prüfen Sie die Verbindung und versuchen Sie es erneut.': ['Not saved. Check your connection and try again.', 'لم يتم الحفظ. تحقق من الاتصال وحاول مرة أخرى.'],
  'Nicht gespeichert: Für diesen Monat sind zu viele Einträge vorhanden.': ['Not saved: there are too many entries for this month.', 'لم يتم الحفظ: وصلت إلى الحد الأقصى لهذا الشهر.'],

  'Anmelden': ['Sign in', 'تسجيل الدخول'], 'Konto erstellen': ['Create account', 'إنشاء حساب'], 'Neues Konto erstellen': ['Create a new account', 'إنشاء حساب جديد'], 'Zurück zur Anmeldung': ['Back to sign in', 'العودة إلى تسجيل الدخول'],
  'Passwort vergessen?': ['Forgot your password?', 'نسيت كلمة المرور؟'], 'Passwort zurücksetzen': ['Reset password', 'إعادة تعيين كلمة المرور'], 'Link per E-Mail senden': ['Email me a link', 'إرسال رابط بالإيميل'],
  'E-Mail': ['Email', 'الإيميل'], 'Passwort': ['Password', 'كلمة المرور'], 'Passwort (mindestens 10 Zeichen)': ['Password (at least 10 characters)', 'كلمة المرور (10 أحرف على الأقل)'],
  'Ein Glas mit Getränkeschichten': ['A glass with layers of drinks', 'كأس فيه طبقات من المشروبات'],
  'Falls es dieses Konto gibt, ist die E-Mail unterwegs. Sehen Sie auch im Spam-Ordner nach.': ['If this account exists, the email is on its way. Check your spam folder too.', 'إذا كان الحساب موجوداً فستصلك رسالة. تحقق أيضاً من مجلد Spam.'],
  'Ihre E-Mail-Adresse und Ihre Einträge werden bei Google Firebase gespeichert.': ['Your email address and your entries are stored with Google Firebase.', 'يُحفظ إيميلك ومشروباتك لدى Google Firebase.'],
  'Konto': ['Account', 'الحساب'], 'Angemeldet als': ['Signed in as', 'مسجّل الدخول باسم'], 'Abmelden': ['Sign out', 'تسجيل الخروج'],
  'Passwort ändern': ['Change password', 'تغيير كلمة المرور'], 'Bisheriges Passwort': ['Current password', 'كلمة المرور الحالية'], 'Neues Passwort (mindestens 10 Zeichen)': ['New password (at least 10 characters)', 'كلمة المرور الجديدة (10 أحرف على الأقل)'], 'Passwort geändert': ['Password changed', 'تم تغيير كلمة المرور'],
  'Konto löschen': ['Delete account', 'حذف الحساب'], 'Löscht Ihr Konto und alle Einträge endgültig.': ['Deletes your account and all entries for good.', 'يحذف حسابك وكل مشروباتك نهائياً.'], 'Passwort zur Bestätigung': ['Password to confirm', 'كلمة المرور للتأكيد'],
  'Konto endgültig löschen': ['Delete account for good', 'حذف الحساب نهائياً'], 'Ihr Konto und alle Einträge sind gelöscht.': ['Your account and all entries have been deleted.', 'تم حذف حسابك وكل مشروباتك.'],
  'Sie sind über Ihr Claude-Konto angemeldet. Ihre Einträge sind nur für Sie sichtbar und auf allen Ihren Geräten gleich.': ['You are signed in with your Claude account. Only you can see your entries, and they are the same on all your devices.', 'أنت مسجّل الدخول بحسابك في Claude. مشروباتك تظهر لك وحدك، وهي نفسها على كل أجهزتك.'],
  'Melden Sie sich mit Ihrem Claude-Konto an, um Ihre Getränke zu speichern.': ['Sign in with your Claude account to save your drinks.', 'سجّل الدخول بحسابك في Claude لحفظ مشروباتك.'],

  'Für diese E-Mail gibt es schon ein Konto. Melden Sie sich an.': ['There is already an account for this email. Sign in instead.', 'يوجد حساب بهذا الإيميل. سجّل الدخول به.'],
  'Geben Sie eine gültige E-Mail-Adresse ein.': ['Enter a valid email address.', 'اكتب إيميلاً صحيحاً.'], 'Dieses Passwort ist zu schwach. Wählen Sie ein längeres.': ['This password is too weak. Choose a longer one.', 'كلمة المرور ضعيفة. اختر واحدة أطول.'],
  'Das Passwort braucht mindestens 10 Zeichen.': ['The password needs at least 10 characters.', 'يجب أن تكون كلمة المرور 10 أحرف على الأقل.'],
  'Zu viele Versuche. Warten Sie einige Minuten.': ['Too many attempts. Wait a few minutes.', 'محاولات كثيرة. انتظر بضع دقائق.'], 'Keine Verbindung. Prüfen Sie das Internet und versuchen Sie es erneut.': ['No connection. Check your internet and try again.', 'لا يوجد اتصال. تحقق من الإنترنت وحاول مرة أخرى.'],
  'E-Mail oder Passwort stimmt nicht.': ['Email or password is wrong.', 'الإيميل أو كلمة المرور غير صحيحة.'], 'Das Passwort stimmt nicht.': ['The password is wrong.', 'كلمة المرور غير صحيحة.'], 'Das bisherige Passwort stimmt nicht.': ['The current password is wrong.', 'كلمة المرور الحالية غير صحيحة.'],
  'Das hat nicht geklappt. Versuchen Sie es gleich noch einmal.': ['That did not work. Try again in a moment.', 'لم ينجح ذلك. حاول مرة أخرى بعد قليل.'],
  'Der Server antwortet nicht. Versuchen Sie es gleich noch einmal.': ['The server is not responding. Try again in a moment.', 'الخادم لا يستجيب. حاول مرة أخرى بعد قليل.'], 'Bitte melden Sie sich an.': ['Please sign in.', 'سجّل الدخول من فضلك.'],
  'Ihre Einträge werden geladen …': ['Loading your entries …', 'جارٍ تحميل مشروباتك …'],
  'Das Laden dauert länger als üblich. Prüfen Sie die Verbindung oder laden Sie die Seite neu.': ['Loading is taking longer than usual. Check your connection or reload the page.', 'التحميل يستغرق وقتاً أطول من المعتاد. تحقق من الاتصال أو أعد تحميل الصفحة.'],
  'Ihre Einträge konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.': ['Your entries could not be loaded. Check your connection and reload the page.', 'تعذّر تحميل مشروباتك. تحقق من الاتصال وأعد تحميل الصفحة.'],
  'Die Verbindung zu Ihren Daten ist unterbrochen. Laden Sie die Seite neu.': ['The connection to your data was lost. Reload the page.', 'انقطع الاتصال ببياناتك. أعد تحميل الصفحة.'],
  'Die App konnte nicht starten. Prüfen Sie die Verbindung und laden Sie die Seite neu.': ['The app could not start. Check your connection and reload the page.', 'تعذّر تشغيل التطبيق. تحقق من الاتصال وأعد تحميل الصفحة.'],
  'Neue Version verfügbar': ['New version available', 'يتوفر إصدار جديد'], 'Aktualisieren': ['Update', 'تحديث'], 'Version vom {date}': ['Version from {date}', 'إصدار {date}'],
};
// Formen nach Anzahl; Arabisch unterscheidet sechs.
const COUNTS = {
  days: { de: { one: '1 Tag', other: '{n} Tage' }, en: { one: '1 day', other: '{n} days' }, ar: { zero: 'لا يوجد', one: 'يوم واحد', two: 'يومان', few: '{n} أيام', other: '{n} يوماً' } },
  saved: { de: { one: '1 Eintrag gespeichert.', other: '{n} Einträge gespeichert.' }, en: { one: '1 entry saved.', other: '{n} entries saved.' }, ar: { zero: 'لا توجد مشروبات محفوظة.', one: 'مشروب واحد محفوظ.', two: 'مشروبان محفوظان.', few: '{n} مشروبات محفوظة.', other: '{n} مشروباً محفوظاً.' } },
  imported: { de: { one: '1 Eintrag eingelesen', other: '{n} Einträge eingelesen' }, en: { one: '1 entry restored', other: '{n} entries restored' }, ar: { one: 'تمت استعادة مشروب واحد', two: 'تمت استعادة مشروبين', few: 'تمت استعادة {n} مشروبات', other: 'تمت استعادة {n} مشروباً' } },
  glasses: { de: { one: 'Noch etwa 1 Glas Wasser bis zum Tagesziel.', other: 'Noch etwa {n} Gläser Wasser bis zum Tagesziel.' }, en: { one: 'About 1 more glass of water to your daily goal.', other: 'About {n} more glasses of water to your daily goal.' }, ar: { one: 'بقي حوالي كأس ماء واحد لتحقيق هدفك.', two: 'بقي حوالي كأسين من الماء لتحقيق هدفك.', few: 'بقي حوالي {n} كؤوس ماء لتحقيق هدفك.', other: 'بقي حوالي {n} كأس ماء لتحقيق هدفك.' } },
};
let lang;
try { lang = localStorage.getItem('lang'); } catch { /* ohne Speicher gilt die Sprache des Geräts */ }
if (!LANGS[lang]) lang = (navigator.languages || [navigator.language]).map(l => String(l).slice(0, 2)).find(l => LANGS[l]) || 'en';
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const num = (n, o) => n.toLocaleString(LANGS[lang][1], o);
function t(text, values = {}) {
  const words = lang !== 'de' && WORDS[text];
  return fill(words ? words[lang === 'en' ? 0 : 1] : text, values);
}
// Elemente mit data-t (Text) oder data-ta (aria-label) übersetzen; der deutsche Text steht im HTML.
function apply(root = document) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('Getränke-Tracker');
  for (const el of root.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t ||= el.textContent);
  for (const el of root.querySelectorAll('[data-ta]')) el.setAttribute('aria-label', t(el.dataset.ta ||= el.getAttribute('aria-label')));
}
window.t = t;
window.I18N = {
  WORDS, COUNTS, apply, num,
  get lang() { return lang; },
  get rtl() { return lang === 'ar'; },
  count: (key, n) => { const f = COUNTS[key][lang]; return fill(f[new Intl.PluralRules(lang).select(n)] ?? f.other, { n: num(n) }); },
  date: (d, o) => d.toLocaleDateString(LANGS[lang][1], o),
  time: (d, o) => d.toLocaleString(LANGS[lang][1], o),
  // Kurzer Wochentag; im Arabischen ohne Artikel, damit sieben nebeneinander passen.
  weekday: d => d.toLocaleDateString(LANGS[lang][1], { weekday: 'short' }).replace(/^ال/, ''),
  picker: () => `<div class="seg langs" role="group" aria-label="${t('Sprache')}">${Object.entries(LANGS).map(([k, [name]]) => `<button type="button" id="lang-${k}" data-lang="${k}" lang="${k}" aria-pressed="${k === lang}">${name}</button>`).join('')}</div>`,
  set(next) {
    if (!LANGS[next] || next === lang) return;
    lang = next;
    try { localStorage.setItem('lang', lang); } catch { /* gilt dann nur bis zum Schließen */ }
    apply(); document.dispatchEvent(new Event('app-language'));
  },
};
document.documentElement.lang = lang;
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
