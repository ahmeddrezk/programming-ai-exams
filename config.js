/* ============================================================
   إعدادات الموقع — عدّل هنا بس
   ============================================================ */
window.PAI_CONFIG = {
  // لينك الـ Web App بتاع Google Apps Script (بيبعت النتيجة على الإيميل ويسجلها في الشيت)
  SHEET_URL: "https://script.google.com/macros/s/AKfycbyUEKP1aQPnQUPy-C69bghwoANwClCq7fxGn0K_LceMfKZ4RwuHvcwFVfZqFJQeYJKdCg/exec",

  // الوحدات: عشان تفتح وحدة، ضيف ملف أسئلتها في data/ وخلي open: true
  UNITS: [
    { n: 1, title: "الوحدة الأولى",  open: true },
    { n: 2, title: "الوحدة الثانية", open: true },
    { n: 3, title: "الوحدة الثالثة", open: true },
    { n: 4, title: "الوحدة الرابعة", open: false }
  ],

  // أسماء الدروس في كل وحدة
  LESSONS: {
    1: {
      1: "تطور تكنولوجيا المعلومات والتحول الاجتماعي",
      2: "كيف يعمل الذكاء الاصطناعي",
      3: "الذكاء الاصطناعي في الحياة اليومية والصناعة",
      4: "القضايا الأخلاقية المتعلقة بالذكاء الاصطناعي"
    },
    2: {
      1: "التشفير والمصادقة وتأمين الاتصالات",
      2: "تصميم أمان الشبكات والدفاع في العمق وانعدام الثقة",
      3: "الاستجابة للحوادث الأمنية وإدارة المخاطر"
    },
    3: {
      1: "البنية العامة لتطبيقات الويب",
      2: "طرق اتصال تطبيقات الويب",
      3: "أساسيات تقنية الواجهة الأمامية"
    }
  },

  // زمن الامتحان كله بالدقايق
  EXAM_MINUTES: 60,

  // عدد مرات الخروج اللي بعدها الامتحان يتقفل ويتسلّم (الإنذار بيظهر قبلها بمرة)
  MAX_EXITS: 5,

  // لينك ملف كل وحدة على Google Drive. طول ما هو فاضي "" الطالب بيشوف رسالة إنه لسه هيترفع
  FILES: {
    1: "https://drive.google.com/file/d/1-zxDxgiIgNn5MsFYWxYVboCzl9oTVoeY/view?usp=sharing",
    2: "",
    3: "",
    4: ""
  },

  // ملفات زيادة بتظهر تحت ملفات الوحدات (ورش ومراجعات): الاسم واللينك
  EXTRA_FILES: [
    { title: "ورشة مراجعة الوحدة الأولى والثانية", url: "https://drive.google.com/file/d/1janwEpUUDwiGtMx0EZzkVOcB3KIQnkT0/view?usp=sharing" },
    { title: "ورشة مراجعة الوحدة الثالثة والرابعة", url: "https://drive.google.com/file/d/1vfBGbEYycR8HAcD4Fxzg-BUxwcP7LP2r/view?usp=sharing" }
  ],

  // لينكاتك: سيب أي لينك فاضي "" ومش هيظهر
  LINKS: {
    facebook: "",
    linkedin: "https://www.linkedin.com/in/ahmed-rezk-ramadan",
    github: "https://github.com/ahmeddrezk",
    whatsapp: "201286686528",
    telegram: "",
    youtube: "",
    instagram: "",
    email: ""
  }
};
