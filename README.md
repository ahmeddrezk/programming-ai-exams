<p align="center"><img src="docs/banner.svg" alt="امتحانات البرمجة والذكاء الاصطناعي" width="100%"></p>

<p align="center">
  <a href="https://ahmeddrezk.github.io/programming-ai-exams/"><img src="https://img.shields.io/badge/▶_Start_the_exam-1877F2?style=for-the-badge" alt="Start the exam"></a>
</p>

<div dir="rtl" align="right">

### 👋 أهلًا بيك

امتحانات تفاعلية على وحدات مادة **البرمجة والذكاء الاصطناعي** للصف الثاني الثانوي، الترم الأول.

**🔗 لينك الامتحان:** https://ahmeddrezk.github.io/programming-ai-exams/

| الوحدة | الحالة | الأسئلة |
| --- | --- | :---: |
| الوحدة الأولى | ✅ متاحة | 50 |
| الوحدة الثانية | ✅ متاحة | 50 |
| الوحدة الثالثة | ✅ متاحة | 50 |
| الوحدة الرابعة | 🔒 قريباً | |

### ✨ المميزات

- 🔀 ترتيب الأسئلة والاختيارات بيتغير في كل محاولة
- ⏱️ ساعة واحدة للامتحان كله، والطالب يتنقل بين الأسئلة ويغيّر إجابته لحد ما يسلّم
- ✅ التصحيح في الآخر: الدرجة ومراجعة كل الأسئلة بالإجابة الصح وشرح قصير
- 📊 درجة لكل درس
- 🌗 وضع فاتح وغامق، وشغال على الموبايل واللابتوب
- 🔄 لو الصفحة اتقفلت، الامتحان بيرجع لوحده لنفس السؤال
- 🛡️ الخروج من الامتحان ومحاولات النسخ بتتعد: إنذار أخير في المرة الرابعة، وقفل وتسليم تلقائي في الخامسة

</div>

<p align="center">
  <img src="docs/home-light.png" width="270" alt="اختيار الوحدة">&nbsp;
  <img src="docs/question-light.png" width="270" alt="شاشة السؤال">
</p>
<p align="center"><img src="docs/home-dark.png" width="780" alt="الوضع الغامق"></p>

<details dir="rtl">
<summary><b>🛠️ للمدرس: الإعداد</b></summary>

- `config.js`: لينك النتائج، والوحدات المفتوحة، والتايمر، واللينكات.
- `data/unit-1.js` و `data/unit-2.js`: بنوك أسئلة الوحدتين الأولى والثانية.
- `google-apps-script/Code.gs`: بيسجل النتيجة في Google Sheet ويبعتها على الإيميل. خطوات التركيب مكتوبة في أول الملف.
- **ملفات المادة:** حط لينك Google Drive بتاع كل وحدة قدام رقمها في `FILES` في `config.js`. واللي لينكها فاضي، الطالب بيشوف رسالة إن ملفها لسه هيترفع. والورش والمراجعات بتتضاف في `EXTRA_FILES`.
- **فتح وحدة جديدة:** ضيف `data/unit-4.js` وسطر `<script>` ليه في `index.html`، وخلي `open: true` في `config.js`.

</details>

<h3 align="center">👨‍🏫 Made with care by Eng. Ahmed Rezk</h3>
<p align="center">
  <a href="https://wa.me/201286686528"><img src="https://img.shields.io/badge/WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp"></a>
  <a href="https://www.linkedin.com/in/ahmed-rezk-ramadan"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn"></a>
  <a href="https://github.com/ahmeddrezk"><img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub"></a>
</p>
