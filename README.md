# حساب ستوديو — Hisab Studio

> مدير فواتير ومصروفات ثنائي اللغة (عربي RTL افتراضياً / إنجليزي LTR) للمستقلين والشركات الصغيرة.
> تطبيق صفحة واحدة (SPA) يعمل بالكامل داخل المتصفح: **لا يوجد خادم (backend) ولا حساب ولا إرسال بيانات لأي جهة.**

---

## 1) نظرة عامة (Overview)

| | |
|---|---|
| **ثنائي اللغة** | عربي (افتراضي، `dir="rtl"`) ⇄ إنجليزي (`dir="ltr"`) بتبديل فوري، والاختيار محفوظ محلياً. |
| **لوحة التحكم** | مؤشرات: إجمالي الفواتير، المدفوع، المتأخر، المصروفات، صافي الربح + رسم بياني SVG monthly (بدون مكتبات رسم). |
| **بناء الفواتير** | بنود متعددة (كمية × سعر)، خصم **بنسبة أو بمبلغ (واحد فقط في كل مرة)**، ضريبة القيمة المضافة 15% على المجموع بعد الخصم، عملات SAR / EGP / USD، حالات: مسودة / مرسلة / مدفوعة / متأخرة. |
| **معاينة وطباعة** | معاينة فاتورة + تنسيق طباعة (`@media print`) يخفي كل الواجهة ويطبع `#invoice-print` فقط. |
| **المصروفات** | إضافة/تعديل/حذف مصروف (فئة، مبلغ، تاريخ)، ويؤثر مباشرة في صافي الربح. |
| **البيانات** | تصدير/استيراد JSON (نسخة احتياطية كاملة) وتصدير CSV للفواتير. |
| **الحفظ** | `localStorage` فقط — لا شبكة ولا تتبّع. |
| **المظهر** | فاتح/داكن محفوظ، تباين WCAG AA، خطوط مستضافة محلياً (Cairo + Tajawal). |

---

## 2) المتطلبات (Requirements)

- **Node.js >= 20** (تم التطوير والاختبار على Node 24) و npm.
- متصفح Chrome أو Edge (أو Chromium) — مطلوب فقط لتشغيل `npm run qa:smoke` (اختياري: تعيين `CHROME_PATH`).
- لا يحتاج خادماً ولا قاعدة بيانات ولا اتصال إنترنت بعد `npm install` (الخطوط مُضمّنة محلياً).

---

## 3) الأوامر (Commands)

```bash
npm install       # install dependencies
npm run dev       # dev server (Vite) — http://localhost:5173
npm run build     # type-check (tsc --noEmit) + production build into dist/
npm run preview   # preview the production build
npm run typecheck # TypeScript strict type-check only
npm run test:run  # run the Vitest unit suite once (32 tests)
npm run qa:smoke  # REAL browser QA smoke: shared harness + deep CDP checks
```

`npm run qa:smoke` يبني المشروع أولاً (`npm run build`) ما لم تُمرّر `--skip-build`:

```bash
npm run qa:smoke -- --skip-build   # reuse the existing dist/
```

---

## 4) ماذا يتحقق منه `qa:smoke`؟

سكربت `scripts/qa-smoke.mjs` (Node ESM، بدون أي اعتمادية جديدة) يشغّل متصفحاً حقيقياً عبر Chrome DevTools Protocol:

1. **الطبقة المشتركة (`browser-qa.mjs`)** — RTL + أخطاء الـ console + فشل الشبكة + الصور المكسورة + التمرير الأفقي عند 3 مقاسات: `1440x900`, `768x1024`, `390x844`. تُحفظ نتيجة JSON في
   `.opencode/work/hisab-studio-invoice-app/phase-6-browser-qa.json`.
2. **فحوص عميقة (CDP خاصة بنا)**:
   - **Print media**: `Emulation.setEmulatedMedia({media:'print'})` → التأكد أن `nav`/`header` مخفيان (`visibility: hidden`)، وأن `#invoice-print` ظاهر (`visibility: visible`)، ولا يوجد تجاوز أفقي (`scrollWidth <= innerWidth + 1`).
   - **تبديل الاتجاه**: الحالة الافتراضية `dir="rtl"` + `direction: rtl` ← الضغط على زر اللغة ← `dir="ltr"` + `direction: ltr` ← الضغط مرة أخرى للعودة إلى RTL.
   - **جميع الشاشات الأربع**: التنقل عبر `dashboard` و`invoices` و`expenses` و`data` والتأكد أن جذر كل شاشة ظاهر (`#invoice-form` / `#expense-panel` / `#import-export`).
3. يطبع `PASS <name>` / `FAIL <name>: <detail>` لكل فحص، ثم `QA SMOKE: PASS (n/n)` أو `FAIL`، ويخرج برمز غير صفري عند أي فشل.

---

## 5) البيانات والخصوصية (Data & Privacy)

- **كل البيانات محلية**: تُحفظ في `localStorage` داخل متصفح المستخدم فقط — لا خادم، ولا API، ولا طلبات خارجية (الخطوط من `@fontsource` مُضمّنة في الحزمة).
- **المفاتيح**:
  - `hisab-studio:v1` — بيانات التطبيق (الفواتير + المصروفات). النسخة القديمة `hisab-studio:v0` تُرحَّل تلقائياً.
  - `hisab.theme` — المظهر (light/dark).
  - `hisab.lang` — اللغة (ar/en).
- **الاستيراد/التصدير**: تصدير JSON (نسخة احتياطية كاملة) واستيراده، وتصدير CSV للفواتير (يدعم BOM و CRLF والفواصل داخل الحقول).
- **التنقية (sanitization)**: كل نص مستخدم يمر عبر `src/lib/sanitize.ts` — إزالة وسوم HTML، إزالة سمات `on*`، منع روابط `javascript:`/`vbscript:`/`data:`، وتهريب HTML عند العرض. الاستيراد يتحقق من بنية البيانات ويطبّق التنقية قبل التخزين.
- **الحذف**: مسح بيانات الموقع من المتصفح يمحو كل شيء — صدّر نسخة JSON قبل ذلك. لا تُخزّن في هذا التطبيق أي أسرار أو مفاتيح API.

---

## 6) هيكل المشروع (Project structure)

```
hisab-studio/
├─ index.html                 # lang="ar" dir="rtl"
├─ package.json               # scripts: dev / build / preview / typecheck / test:run / qa:smoke
├─ vite.config.ts  vitest.config.ts  tsconfig.json
├─ tailwind.config.js  postcss.config.js
├─ public/
│  └─ favicon.svg
├─ scripts/
│  └─ qa-smoke.mjs            # QA smoke (shared browser-qa + deep CDP checks)
├─ src/
│  ├─ main.tsx  App.tsx       # نقاط الدخول وتبديل الشاشات
│  ├─ i18n/                    # index.ts (context) + ar.ts + en.ts
│  ├─ lib/                    # types, money, invoice, expenses, sanitize, storage, csv, json, date
│  │  └─ __tests__/           # 32 اختبار وحدة (Vitest + jsdom)
│  ├─ components/             # Layout, NavBar, ThemeToggle, LangToggle, KpiCard, BarChart,
│  │                          # InvoiceForm, InvoiceList, InvoicePreview, ExpensePanel, ImportExport
│  └─ styles/index.css        # design tokens + @media print + .bidi-isolate
└─ .opencode/work/hisab-studio-invoice-app/   # تقارير المراحل ونتيجة browser-qa
```

---

## 7) قائمة تحقّق ما قبل الإطلاق (PRE-LAUNCH CHECKLIST)

نسخة العرض الحالية تحتوي قيماً تجريبية — **استبدلها قبل أي نشر حقيقي**:

- [ ] **اسم العلامة التجارية**: `حساب ستوديو / Hisab Studio` في `src/i18n/ar.ts` و`src/i18n/en.ts` (`appName`, `invoiceBrand`) ← ضع اسم شركتك وشعارك.
- [ ] **الرقم الضريبي (Tax ID)**: لا يوجد حقل رقم ضريبي في ترويسة الفاتورة في نسخة الـ MVP ← أضف رقمك الضريبي الحقيقي (ورخصة VAT) في `src/components/InvoicePreview.tsx` قبل النشر.
- [ ] **العملة الافتراضية**: الافتراضي `SAR` (`src/components/App.tsx` / `InvoiceForm.tsx`) ← غيّرها إلى عملتك الرسمية (المدعومة حالياً: SAR / EGP / USD).
- [ ] **بريد التواصل**: لا يوجد بريد دعم في الواجهة ← أضف بريدك الحقيقي في `Layout.tsx` (التذييل) أو في ترويسة الفاتورة.
- [ ] **ترخيص الخطوط**: Cairo و Tajawal عبر `@fontsource` برخصة SIL OFL ← أبقِ إشعار الرخصة في التطبيق أو استبدلها بخطوط مرخّصة لعلامتك.
- [ ] **نص الخصوصية**: راجع سياسة التخزين المحلي (localStorage فقط) قبل التعامل مع بيانات عملاء حقيقية.
- [ ] **إعادة التحقق قبل النشر**: `npm run typecheck && npm run test:run && npm run qa:smoke` (يجب أن ينتهي بـ `QA SMOKE: PASS`).

---

## 8) طباعة الفاتورة (Print)

1. من شاشة **الفواتير** اختر الفاتورة ثم اضغط **معاينة**.
2. اضغط `Ctrl + P` (أو `Cmd + P` على macOS).
3. في نافذة الطباعة: اختر **Destination = Save as PDF** أو طابعة، الورق **A4**، الهوامش **Default**، وألغِ **Headers and footers** (اختياري: فعّل **Background graphics**).
4. أثناء الطباعة تُخفى القائمة والنماذج والقوائم وتُطبع معاينة الفاتورة فقط (`#invoice-print`) مع المجموع الفرعي والخصم وضريبة 15% والإجمالي.

> لا يوجد توليد PDF داخل التطبيق (قرار مقصود): الطباعة عبر المتصفح فقط.

## Author
**Ahmed Yakout**
