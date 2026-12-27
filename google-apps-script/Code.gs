/**
 * امتحانات البرمجة والذكاء الاصطناعي — استقبال النتائج
 * -----------------------------------------------------
 * كل نتيجة بتتسجل في الشيت وبيتبعت بيها إيميل في نفس اللحظة.
 * ومن تاب "التحكم" بتفتح وتقفل كل وحدة وقت ما تحب.
 *
 * 1) افتح Google Sheet جديد  →  Extensions  →  Apps Script
 * 2) امسح أي كود والزق الكود دا كله  →  Save
 * 3) اختار الدالة setup من فوق ودوس Run ووافق على الصلاحيات (هيوصلك إيميل تجربة)
 * 4) Deploy → New deployment → Web app
 *      Execute as: Me      Who has access: Anyone
 * 5) انسخ لينك الـ Web app (آخره /exec) وحطه في config.js  (SHEET_URL)
 *
 * لو بتحدّث الكود بعد كدا: الزقه مكان القديم → Save → شغّل setup مرة →
 *   Deploy → Manage deployments → القلم → Version: New version → Deploy   (اللينك بيفضل زي ما هو)
 */

// الإيميل اللي توصل عليه النتائج. سيبه فاضي عشان تتبعت لنفس حساب جوجل بتاعك
var TEACHER_EMAIL = "";

var SHEET_NAME = "Results";
var HEADERS = ["الوقت", "الاسم", "رقم الموبايل", "الوحدة", "المحاولة", "الدرجة", "النسبة %", "المدة", "الحالة",
  "خرج من الامتحان", "وقت الخروج (ث)", "قفل/حدّث الصفحة", "محاولات نسخ", "درجات الدروس", "الإيميل", "UID", "Data"];
var COL = { PHONE: 3, UNIT: 4, EXITS: 10, MAIL: 15, UID: 16, DATA: 17 };

function setup() {
  getSheet_();
  makeControl_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "sendWaiting") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("sendWaiting").timeBased().everyHours(1).create(); // لو إيميل اتأخر، بيتبعت لوحده بعدين
  MailApp.sendEmail(teacher_(), "تجربة: نتائج الامتحانات شغالة ✅", "لو الإيميل دا وصلك، يبقى نتائج الطلبة هتوصلك هنا.");
}

function teacher_() { return TEACHER_EMAIL || Session.getEffectiveUser().getEmail(); }

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.setRightToLeft(true);
    sh.getRange("C:C").setNumberFormat("@");
    sh.getRange("F:F").setNumberFormat("@");
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
      .setFontWeight("bold").setBackground("#1877F2").setFontColor("#ffffff");
    sh.setFrozenRows(1);
    sh.hideColumns(COL.UID, 2);
  }
  return sh;
}

/* ---------- تاب التحكم: فتح وقفل الوحدات ---------- */
var CONTROL_NAME = "التحكم";

function makeControl_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss.getSheetByName(CONTROL_NAME)) return; // موجود: سيب اختياراتك زي ما هي
  ss.setSpreadsheetTimeZone("Africa/Cairo");
  ss.setRecalculationInterval(SpreadsheetApp.RecalculationInterval.MINUTE);
  var sh = ss.insertSheet(CONTROL_NAME, 0);
  sh.setRightToLeft(true);
  sh.getRange(1, 1, 1, 5).setValues([["الوحدة", "الحالة", "يفتح إمتى", "يقفل إمتى", "الوضع دلوقتي"]])
    .setFontWeight("bold").setBackground("#1877F2").setFontColor("#ffffff");
  sh.getRange(2, 1, 4, 2).setValues([[unitName_(1), "مفتوح"], [unitName_(2), "مفتوح"], [unitName_(3), "مقفول"], [unitName_(4), "مقفول"]]);
  sh.getRange(2, 2, 4, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(["مفتوح", "مقفول", "بالميعاد"], true).setAllowInvalid(false).build());
  sh.getRange(2, 3, 4, 2).setNumberFormat("yyyy-mm-dd hh:mm am/pm").setDataValidation(SpreadsheetApp.newDataValidation()
    .requireDate().setAllowInvalid(false).setHelpText("اكتب التاريخ والوقت كدا: 2026-12-30 20:00").build());
  for (var r = 2; r <= 5; r++) {
    sh.getRange(r, 5).setFormula('=IF(B' + r + '="مفتوح","✅ مفتوح",IF(B' + r + '<>"بالميعاد","🔒 مقفول",IF(NOT(ISNUMBER(C' + r + ')),"⚠️ اكتب ميعاد الفتح",IF(NOW()<C' + r +
      ',"⏳ مستني الميعاد",IF(AND(ISNUMBER(D' + r + '),NOW()>=D' + r + '),"🔒 الميعاد خلص","✅ مفتوح")))))');
  }
  sh.getRange(7, 1, 3, 1).setValues([
    ["مفتوح = الطلبة يقدروا يدخلوا دلوقتي.   مقفول = محدش يقدر يبدأ."],
    ["بالميعاد = يفتح ويقفل لوحده. اكتب التاريخ والوقت كدا: 2026-12-30 20:00 (سيب القفل فاضي لو مش عايزه يقفل)."],
    ["اللي بدأ الامتحان قبل القفل بيكمّل وقته عادي، ونتيجته بتوصلك."]]);
  sh.setColumnWidth(1, 130); sh.setColumnWidth(2, 110); sh.setColumnWidth(3, 190); sh.setColumnWidth(4, 190); sh.setColumnWidth(5, 170);
  sh.setFrozenRows(1);
}

// null لو تاب التحكم لسه ما اتعملش، والموقع ساعتها بيمشي على config.js
function readControl_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONTROL_NAME);
  if (!sh) return null;
  return sh.getRange(2, 1, 4, 4).getValues().map(function (r, i) {
    function ms(v) { return v && typeof v.getTime === "function" ? v.getTime() : null; }
    var mode = { "مفتوح": "open", "بالميعاد": "timed" }[String(r[1]).trim()] || "closed";
    if (mode === "timed" && ms(r[2]) === null) mode = "closed"; // من غير ميعاد فتح مفهوم يفضل مقفول
    return { n: i + 1, mode: mode, opensAt: ms(r[2]), closesAt: ms(r[3]) };
  });
}

function countAttempts_(sh, id, unit) {
  var last = sh.getLastRow(), n = 0;
  if (last < 2) return 0;
  var rows = sh.getRange(2, COL.PHONE, last - 1, 2).getDisplayValues();
  for (var i = 0; i < rows.length; i++) if (rows[i][0] === String(id) && rows[i][1] === unitName_(unit)) n++;
  return n;
}

function unitName_(n) {
  return "الوحدة " + (["", "الأولى", "الثانية", "الثالثة", "الرابعة"][Number(n)] || n);
}

function doGet(e) {
  var out = { ok: true }, p = (e && e.parameter) || {};
  if (p.action === "units") { out.now = Date.now(); out.units = readControl_(); }
  if (p.action === "count") out.count = countAttempts_(getSheet_(), p.id || "", p.unit || 1);
  return json_(out);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var p = JSON.parse(e.postData.contents);
    if (!/^01\d{9}$/.test(String(p.id)) || !p.name || !p.uid) return json_({ ok: false, error: "bad data" });
    var sh = getSheet_(), last = sh.getLastRow(), row = last + 1;
    // نفس المحاولة لو اتبعتت مرتين بتتسجل مرة واحدة، ولو كانت "لم يكمل" ورجع كمّلها بتتحدّث
    if (last >= 2) {
      var uids = sh.getRange(2, COL.UID, last - 1, 1).getDisplayValues();
      for (var i = 0; i < uids.length; i++) {
        if (uids[i][0] !== String(p.uid)) continue;
        var old = sh.getRange(i + 2, 5, 1, 5).getValues()[0]; // المحاولة ... الحالة
        if (p.status !== "مكتمل" || old[4] === "مكتمل") return json_({ ok: true, dup: true });
        row = i + 2; p.attempt = Number(old[0]);
      }
    }
    if (row > last) p.attempt = countAttempts_(sh, p.id, p.unit) + 1;
    p.at = new Date().getTime();
    var lessons = (p.perSection || []).map(function (s) { return "الدرس " + s.n + ": " + s.r + "/" + s.t; }).join(" | ");
    sh.getRange(row, 1, 1, HEADERS.length).setValues([[new Date(p.at), safe_(p.name), String(p.id), unitName_(p.unit), p.attempt,
      p.score + "/" + p.total, Number(p.percent), safe_(p.duration), safe_(p.status), Number(p.tabSwitches) || 0, Number(p.awaySec) || 0,
      Number(p.reopens) || 0, Number(p.copyTries) || 0, safe_(lessons), "مستني", String(p.uid), JSON.stringify(p)]]);
    if (p.attempt > 1) sh.getRange(row, 5).setBackground("#fff3cd");
    if (cheats_(p) > 0) sh.getRange(row, COL.EXITS, 1, 4).setBackground("#f8d7da");
    SpreadsheetApp.flush();
    mailRow_(sh, row, p);
    return json_({ ok: true, attempt: p.attempt });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- الإيميل ---------- */
// النتيجة متسجلة في الشيت قبل الإيميل، فلو الإيميل فشل بيفضل "مستني" ويتبعت بعدين
function mailRow_(sh, row, p) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return false; // حد جيميل العادي حوالي 100 إيميل في اليوم
    MailApp.sendEmail({ to: teacher_(), subject: subject_(p), body: plain_(p), htmlBody: html_(p), name: "امتحانات البرمجة" });
    sh.getRange(row, COL.MAIL).setValue("اتبعت");
    sh.getRange(row, COL.DATA).clearContent();
    return true;
  } catch (err) { return false; }
}

function sendWaiting() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    var sh = getSheet_(), last = sh.getLastRow();
    if (last < 2) return;
    var rows = sh.getRange(2, COL.MAIL, last - 1, 3).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][0] === "مستني" && rows[i][2] && !mailRow_(sh, i + 2, JSON.parse(rows[i][2]))) return;
    }
  } finally { lock.releaseLock(); }
}

function cheats_(p) { return (Number(p.tabSwitches) || 0) + (Number(p.reopens) || 0) + (Number(p.copyTries) || 0); }

function subject_(p) {
  var c = cheats_(p);
  return String(p.name).slice(0, 80) + " — " + unitName_(p.unit) + " — " + p.score + "/" + p.total + (p.status === "مكتمل" ? "" : " (لم يكمل)") + (c ? " ⚠️ " + c + " محاولة خروج أو نسخ" : "");
}

function facts_(p) {
  return [
    ["اسم الطالب", p.name], ["رقم الموبايل", p.id], ["الامتحان", unitName_(p.unit)],
    ["الدرجة", p.score + " من " + p.total + " (" + p.percent + "%)"], ["رقم المحاولة", p.attempt],
    ["الحالة", p.status + " (جاوب " + p.answered + " من " + p.total + ")"], ["المدة", p.duration],
    ["وقت الامتحان", Utilities.formatDate(new Date(p.at), "Africa/Cairo", "yyyy-MM-dd HH:mm")]
  ];
}
function cheatFacts_(p) {
  return [
    ["خرج من التاب أو الصفحة", (Number(p.tabSwitches) || 0) + " مرة"],
    ["قفل الصفحة أو حدّثها ورجع", (Number(p.reopens) || 0) + " مرة"],
    ["حاول ينسخ أو يصوّر", (Number(p.copyTries) || 0) + " مرة"],
    ["إجمالي الوقت بره الامتحان", (Number(p.awaySec) || 0) + " ثانية"]
  ];
}

function plain_(p) {
  return facts_(p).concat(cheatFacts_(p)).map(function (r) { return r[0] + ": " + r[1]; }).join("\n");
}

function html_(p) {
  var c = cheats_(p), color = c ? "#B3261E" : "#1E7B34";
  function table(rows) {
    return '<table dir="rtl" style="width:100%;border-collapse:collapse;font-size:15px">' + rows.map(function (r) {
      return '<tr><td style="padding:8px 0;color:#65676B;border-bottom:1px solid #EBEDF0">' + esc_(r[0]) +
        '</td><td style="padding:8px 0;font-weight:bold;text-align:left;border-bottom:1px solid #EBEDF0">' + esc_(r[1]) + '</td></tr>';
    }).join("") + "</table>";
  }
  var lessons = (p.perSection || []).map(function (s) { return ["الدرس " + s.n + " · " + s.name, s.r + " من " + s.t]; });
  var exits = (p.exits || []).slice(0, 30).map(function (x) { return ["سؤال " + x.q + ": " + x.what, x.sec + " ثانية"]; });
  return '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:560px;margin:auto;color:#1C1E21;text-align:right">' +
    '<div style="background:#1877F2;color:#fff;padding:18px 20px;border-radius:12px 12px 0 0"><div style="font-size:14px">البرمجة والذكاء الاصطناعي · ' + esc_(unitName_(p.unit)) +
    '</div><div style="font-size:21px;font-weight:bold;margin-top:4px">' + esc_(p.name) + '</div><div style="font-size:28px;font-weight:bold;margin-top:6px" dir="ltr" align="right">' + esc_(p.score + " / " + p.total) + "</div></div>" +
    '<div style="border:1px solid #DADDE1;border-top:0;padding:16px 20px;border-radius:0 0 12px 12px">' + table(facts_(p)) +
    '<h3 style="color:' + color + ';margin:22px 0 6px">' + (c ? "⚠️ محاولات الخروج والنسخ: " + c : "✅ ما خرجش من الامتحان ولا حاول ينسخ") + "</h3>" +
    (c ? table(cheatFacts_(p)) : "") + (exits.length ? '<h4 style="margin:16px 0 4px">خرج إمتى؟</h4>' + table(exits) : "") +
    '<h3 style="margin:22px 0 6px">درجات الدروس</h3>' + table(lessons) + "</div></div>";
}

function esc_(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function safe_(s) { s = String(s == null ? "" : s).slice(0, 300); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
