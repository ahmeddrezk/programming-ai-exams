/* ============================================================
   إعدادات الموقع — عدّل هنا بس
   ============================================================ */
window.PAI_CONFIG = {
  // لينك الـ Web App بتاع Google Apps Script (بيبعت النتيجة على الإيميل ويسجلها في الشيت)
  SHEET_URL: "https://script.google.com/macros/s/AKfycbyUEKP1aQPnQUPy-C69bghwoANwClCq7fxGn0K_LceMfKZ4RwuHvcwFVfZqFJQeYJKdCg/exec",

  // الوحدات: عشان تفتح وحدة، ضيف ملف أسئلتها في data/ وخلي open: true
  UNITS: [
    { n: 1, title: "الوحدة الأولى",  open: true },
    { n: 2, title: "الوحدة الثانية", open: false },
    { n: 3, title: "الوحدة الثالثة", open: false },
    { n: 4, title: "الوحدة الرابعة", open: false }
  ],

  // أسماء الدروس في كل وحدة
  LESSONS: {
    1: {
      1: "تطور تكنولوجيا المعلومات والتحول الاجتماعي",
      2: "كيف يعمل الذكاء الاصطناعي",
      3: "الذكاء الاصطناعي في الحياة اليومية والصناعة",
      4: "القضايا الأخلاقية المتعلقة بالذكاء الاصطناعي"
    }
  },

  // زمن الامتحان كله بالدقايق
  EXAM_MINUTES: 60,

  // عدد مرات الخروج اللي بعدها الامتحان يتقفل ويتسلّم (الإنذار بيظهر قبلها بمرة)
  MAX_EXITS: 5,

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
