(function () {
  "use strict";
  var CFG = window.PAI_CONFIG || {};
  var EXAM_SEC = (CFG.EXAM_MINUTES || 60) * 60;   // one clock for the whole exam
  var MAX_EXITS = CFG.MAX_EXITS || 5;
  var STATE_KEY = "pai_state_v1";
  var HISTORY_KEY = "pai_history_v1";
  var QUEUE_KEY = "pai_queue_v1";
  var UNITS = CFG.UNITS || [];
  var BANKS = {};      // decoded banks by unit number
  var TYPE_NAMES = { mcq: "اختيار من متعدد", tf: "صح أم خطأ" };
  var LETTERS = ["أ", "ب", "جـ", "د"];

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function decodeBank(s) {
    var key = "PAI-AhmedRezk-2027", bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) ^ key.charCodeAt(i % key.length);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function toLatinDigits(s) {
    return String(s).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); });
  }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function getItem(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function delItem(k) { try { localStorage.removeItem(k); } catch (e) {} }
  // text with `latin terms` -> safe nodes, each term isolated left-to-right
  function rich(el, text) {
    el.textContent = "";
    String(text).split("`").forEach(function (part, i) {
      if (!part) return;
      if (i % 2 && part[0] === "\n") { var c = document.createElement("pre"); c.dir = "ltr"; c.className = "code"; c.textContent = part.slice(1); el.appendChild(c); } // a block of code
      else if (i % 2) { var b = document.createElement("bdi"); b.dir = "ltr"; b.className = "term"; b.textContent = part; el.appendChild(b); }
      else el.appendChild(document.createTextNode(part));
    });
  }
  function unitInfo(n) { return UNITS.filter(function (u) { return u.n === n; })[0] || { n: n, title: "الوحدة " + n }; }
  function lessonName(unit, s) { return ((CFG.LESSONS || {})[unit] || {})[s] || ""; }
  function bankOf(n) {
    if (!BANKS[n] && window.PAI_BANKS && window.PAI_BANKS[n]) BANKS[n] = decodeBank(window.PAI_BANKS[n]);
    return BANKS[n] || [];
  }
  var toastTimer;
  function toast(msg, warn) {
    var t = $("toast"); t.textContent = msg; t.className = "toast show" + (warn ? " warn" : "");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = "toast" + (warn ? " warn" : ""); }, 3200);
  }
  function show(screen) {
    document.querySelectorAll(".screen").forEach(function (s) { s.classList.remove("active"); });
    $("screen-" + screen).classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  var unit = 1;       // selected unit
  var state = null;   // current attempt
  var tick = null;
  var TAB = Math.random().toString(36).slice(2);   // one exam runs in one tab only

  // ---------- theme ----------
  $("themeBtn").addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", cur);
    setItem("pai_theme", cur);
  });

  // ---------- footer ----------
  var ICONS = {
    facebook: '<path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8z"/>',
    linkedin: '<path d="M4.98 3.5A2.5 2.5 0 1 1 5 8.5a2.5 2.5 0 0 1-.02-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/>',
    github: '<path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z"/>',
    whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.2.5.1.6 0l.9-1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.1.1.7-.2 1.5z"/>',
    telegram: '<path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2 1.8 11.7c-1-.3-1-1 .2-1.5l18.4-7.1c.9-.3 1.6.2 1.5 1.2z"/>',
    youtube: '<path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9l5.8 3.1z"/>',
    instagram: '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM12 2.2c-2.7 0-3 0-4 .1-3.6.2-5.6 2.2-5.8 5.8-.1 1-.1 1.3-.1 4s0 3 .1 4c.2 3.6 2.2 5.6 5.8 5.8 1 .1 1.3.1 4 .1s3 0 4-.1c3.6-.2 5.6-2.2 5.8-5.8.1-1 .1-1.3.1-4s0-3-.1-4c-.2-3.6-2.2-5.6-5.8-5.8-1-.1-1.3-.1-4-.1zm0 1.8c2.6 0 2.9 0 4 .1 2.6.1 3.8 1.4 3.9 3.9.1 1 .1 1.3.1 4s0 2.9-.1 4c-.1 2.5-1.3 3.8-3.9 3.9-1 .1-1.4.1-4 .1s-2.9 0-4-.1c-2.6-.1-3.8-1.4-3.9-3.9-.1-1-.1-1.4-.1-4s0-2.9.1-4C4.2 5.4 5.4 4.2 8 4.1c1-.1 1.4-.1 4-.1z"/>',
    email: '<path d="M2 5.5A1.5 1.5 0 0 1 3.5 4h17A1.5 1.5 0 0 1 22 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5zm2 .9v.3l8 5.3 8-5.3v-.3zm16 2.7-7.4 4.9a1 1 0 0 1-1.2 0L4 9.1V18h16z"/>'
  };
  (function buildFooter() {
    
    var links = CFG.LINKS || {}, box = $("socials");
    Object.keys(ICONS).forEach(function (k) {
      var url = links[k];
      if (!url) return;
      if (k === "email" && url.indexOf("mailto:") !== 0) url = "mailto:" + url;
      if (k === "whatsapp" && /^\+?\d+$/.test(url)) url = "https://wa.me/" + url.replace("+", "");
      var a = document.createElement("a");
      a.href = url; a.target = "_blank"; a.rel = "noopener"; a.title = k; a.setAttribute("aria-label", k);
      a.innerHTML = '<svg viewBox="0 0 24 24">' + ICONS[k] + "</svg>";
      box.appendChild(a);
    });
  })();

  // ---------- anti-copy ----------
  ["copy", "cut", "contextmenu", "selectstart", "dragstart"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (e.target && e.target.tagName === "INPUT") return;
      e.preventDefault();
      if (ev === "copy" || ev === "cut") copyTry();
    });
  });
  function inExam() { return !!(state && !state.finished && $("screen-quiz").classList.contains("active")); }
  var lastCopy = 0;
  function copyTry() {
    toast("النسخ والتصوير مقفولين في الامتحان", true);
    if (!inExam() || Date.now() - lastCopy < 800) return;   // one try can raise two events
    lastCopy = Date.now(); state.copyTries++; save(STATE_KEY, state);
  }
  document.addEventListener("keyup", function (e) { if (e.key === "PrintScreen") copyTry(); });
  document.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ["c", "x", "a", "p", "s", "u"].indexOf(k) > -1 && !(e.target.tagName === "INPUT" && k !== "p" && k !== "s" && k !== "u")) {
      e.preventDefault();
      if (["c", "x", "p", "s"].indexOf(k) > -1) copyTry();
    }
    if (k === "f12" || ((e.ctrlKey || e.metaKey) && e.shiftKey && ["i", "j", "c"].indexOf(k) > -1)) e.preventDefault();
  });

  // ---------- question selection ----------
  function pickQuestions(n) {
    return shuffle(bankOf(n).slice()).map(function (q) {
      var idx = q.options.map(function (_, i) { return i; });
      return { id: q.id, order: q.type === "tf" ? idx : shuffle(idx) };
    });
  }
  function bankQ(id, n) {
    var b = bankOf(n || (state && state.unit) || unit);
    for (var i = 0; i < b.length; i++) if (b[i].id === id) return b[i];
  }
  // ---------- results sheet (Google Apps Script) ----------
  function remoteAttemptCount(id, n) {
    if (!CFG.SHEET_URL) return Promise.resolve(null);
    var ctrl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { ctrl && ctrl.abort(); }, 6000);
    return fetch(CFG.SHEET_URL + "?action=count&id=" + encodeURIComponent(id) + "&unit=" + n, { signal: ctrl && ctrl.signal })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(to); return typeof j.count === "number" ? j.count : null; })
      .catch(function () { clearTimeout(to); return null; });
  }
  function sendResult(payload) {
    if (!CFG.SHEET_URL) return Promise.resolve("nourl");
    return fetch(CFG.SHEET_URL, {
      method: "POST", keepalive: true,   // still goes out if the page is closing
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || "not saved"); return "ok"; });
  }
  function flushQueue() {
    var q = load(QUEUE_KEY, []);
    if (!q.length || !CFG.SHEET_URL) return;
    var item = q[0];
    sendResult(item).then(function () {
      var rest = load(QUEUE_KEY, []).filter(function (x) { return x.uid !== item.uid || x.status !== item.status; });
      save(QUEUE_KEY, rest); if (rest.length) flushQueue();
    }).catch(function () {});
  }
  window.addEventListener("online", flushQueue);
  flushQueue();

  // ---------- login ----------
  var pending = null; // {name,id,attempt}
  function localAttempts(id, n) { return load(HISTORY_KEY, []).filter(function (h) { return h.id === id && h.unit === n; }).length; }

  $("inId").addEventListener("input", function () {
    var v = toLatinDigits(this.value).replace(/\D/g, "").replace(/^0?020?(?=1\d{9})|^20(?=1\d{9})/, "0").slice(0, 11);
    if (this.value !== v) this.value = v;
  });

  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("inName").value.trim().replace(/\s+/g, " ");
    var id = toLatinDigits($("inId").value).replace(/\D/g, "");
    var ok = true;
    $("errName").textContent = ""; $("errId").textContent = "";
    $("inName").classList.remove("invalid"); $("inId").classList.remove("invalid");
    if (name.split(" ").length < 3 || name.length < 8) {
      $("errName").textContent = "اكتب اسمك الثلاثي على الأقل"; $("inName").classList.add("invalid"); ok = false;
    }
    if (!/^01[0125]\d{8}$/.test(id)) {
      $("errId").textContent = id.length === 11 ? "الرقم لازم يبدأ بـ 010 أو 011 أو 012 أو 015" : "رقم الموبايل لازم يكون 11 رقم (دلوقتي " + id.length + ")"; $("inId").classList.add("invalid"); ok = false;
    }
    if (!ok) { $("loginForm").classList.add("shake"); setTimeout(function () { $("loginForm").classList.remove("shake"); }, 400); return; }

    var btn = $("loginBtn"); btn.disabled = true; btn.querySelector("span").textContent = "لحظة...";
    remoteAttemptCount(id, unit).then(function (remote) {
      btn.disabled = false; btn.querySelector("span").textContent = "متابعة";
      var prev = Math.max(remote == null ? 0 : remote, localAttempts(id, unit));
      pending = { name: name, id: id, attempt: prev + 1 };
      setItem("pai_last_name", name); setItem("pai_last_id", id);
      $("unitPill").textContent = unitInfo(unit).title;
      $("helloName").textContent = name.split(" ")[0];
      var pill = $("attemptPill");
      var ord = ["الأولى", "التانية", "التالتة", "الرابعة", "الخامسة", "السادسة", "السابعة", "التامنة", "التاسعة", "العاشرة"];
      pill.textContent = "دي محاولتك " + (ord[prev] || ("رقم " + (prev + 1)));
      pill.classList.toggle("repeat", prev > 0);
      if (prev > 0) toast("الرقم دا امتحن الوحدة دي قبل كدا. دي محاولتك رقم " + (prev + 1), true);
      show("rules");
    });
  });
  $("backBtn").addEventListener("click", function () { show("login"); });

  function openLogin(n) {
    if (resumeExam()) return;
    unit = n;
    var bank = bankOf(n), lessons = {};
    bank.forEach(function (q) { lessons[q.s] = 1; });
    $("loginUnit").textContent = unitInfo(n).title;
    $("statQ").textContent = bank.length;
    $("statL").textContent = Object.keys(lessons).length;
    $("statT").textContent = Math.round(EXAM_SEC / 60);
    $("inName").value = getItem("pai_last_name");
    $("inId").value = getItem("pai_last_id");
    show("login");
  }
  $("ruleExits").innerHTML = "<b>ممنوع الخروج من الامتحان</b> (تغيير التاب، فتح برنامج تاني، أو قفل الصفحة). في المرة رقم " + (MAX_EXITS - 1) + " هيظهرلك إنذار أخير، وفي المرة رقم <b>" + MAX_EXITS + " الامتحان بيتقفل ويتسلّم لوحده</b> بالإجابات اللي حليتها لحد وقتها.";
  $("ruleTime").innerHTML = "زمن الامتحان كله <b>" + Math.round(EXAM_SEC / 60) + " دقيقة</b>، والعداد بيبدأ أول ما تدوس ابدأ.";

  // ---------- home: units ----------
  var LOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  var ICON = { // one icon per unit topic; units without one show their number
    1: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9.5 2.5V6M14.5 2.5V6M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5M12 9.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>',
    2: '<svg viewBox="0 0 24 24"><path d="M12 2.8l7.5 2.7v5.8c0 4.6-3.1 8.1-7.5 9.9-4.4-1.8-7.5-5.3-7.5-9.9V5.5z"/><circle cx="12" cy="10.3" r="1.9"/><path d="M12 12.2v3.3"/></svg>',
    3: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 8.5h18M9.5 12l-2.3 2.3 2.3 2.3M14.5 12l2.3 2.3-2.3 2.3"/></svg>'
  };
  var ARROW = '<svg class="u-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var MIN = Math.round(EXAM_SEC / 60), TIME_TXT = MIN === 60 ? "ساعة" : MIN + " دقيقة";
  UNITS.forEach(function (u) {
    var bank = bankOf(u.n), ready = u.open && bank.length > 0, b = document.createElement("button"), lessons = {};
    bank.forEach(function (q) { lessons[q.s] = 1; });
    b.type = "button"; b.className = "unit" + (ready ? "" : " locked"); b.disabled = !ready;
    b.innerHTML = '<span class="u-num"></span><span class="u-body"><span class="u-title"></span><span class="u-facts"><span class="u-info"></span><span class="u-go"></span>' + (ready ? '<span class="u-time"></span>' : "") + "</span></span>" + (ready ? ARROW + '<span class="u-last hidden"><span></span><i><b></b></i></span>' : "");
    b.dataset.unit = u.n;
    if (ready && !ICON[u.n]) b.querySelector(".u-num").textContent = u.n; else b.querySelector(".u-num").innerHTML = ready ? ICON[u.n] : LOCK;
    b.querySelector(".u-title").textContent = u.title;
    b.querySelector(".u-info").textContent = ready ? Object.keys(lessons).length + " دروس" : "لسه مقفولة";
    b.querySelector(".u-go").textContent = ready ? bank.length + " سؤال" : "قريباً";
    if (ready) b.querySelector(".u-time").textContent = TIME_TXT;
    if (ready) b.addEventListener("click", function () { openLogin(u.n); });
    $("units").appendChild(b);
  });
  // the last score of the student who signed in last on this device
  function lastScores() {
    var id = getItem("pai_last_id"), hist = load(HISTORY_KEY, []);
    document.querySelectorAll("#units .unit").forEach(function (b) {
      var mine = hist.filter(function (h) { return h.id === id && h.unit === +b.dataset.unit && !h.left; }), h = mine[mine.length - 1], el = b.querySelector(".u-last");
      if (!el) return;
      el.classList.toggle("hidden", !h);
      if (h) { el.querySelector("span").textContent = "آخر درجة: " + h.score + " من " + h.total; el.querySelector("b").style.width = h.score / h.total * 100 + "%"; }
    });
  }
  lastScores();
  // course files: one row per unit, then the extra files; a row opens its Drive link once config.js has one, a short message until then
  var FILES = CFG.FILES || {}, filesFrom = $("filesBtn");
  UNITS.map(function (u) { return { title: "ملف " + u.title, url: FILES[u.n] }; }).concat(CFG.EXTRA_FILES || []).forEach(function (f) {
    var url = f.url, row = document.createElement(url ? "a" : "button");
    row.className = "file-row" + (url ? "" : " soon");
    row.innerHTML = '<span class="fr-title"></span><span class="fr-go"></span>' + (url ? ARROW : "");
    row.querySelector(".fr-title").textContent = f.title;
    row.querySelector(".fr-go").textContent = url ? "عرض أو تحميل" : "قريباً";
    if (url) { row.href = url; row.target = "_blank"; row.rel = "noopener"; }
    else {
      row.type = "button";
      row.addEventListener("click", function () {
        filesFrom = row;
        $("filesTitle").textContent = f.title + " لسه ما اترفعش";
        $("filesScreen").classList.remove("hidden"); $("filesOk").focus();
      });
    }
    $("filesList").appendChild(row);
  });
  $("filesBtn").addEventListener("click", function () {
    var closed = $("filesList").classList.toggle("hidden");
    this.setAttribute("aria-expanded", String(!closed));
    if (!closed) $("filesList").scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  function closeFiles() { if ($("filesScreen").classList.contains("hidden")) return; $("filesScreen").classList.add("hidden"); filesFrom.focus(); }
  $("filesOk").addEventListener("click", closeFiles);
  $("filesScreen").addEventListener("click", function (e) { if (e.target === this) closeFiles(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeFiles(); });
  $("toUnitsBtn").addEventListener("click", goHome);
  $("homeBtn").addEventListener("click", goHome);
  function goHome() { lastScores(); show("home"); }

  // ---------- going back into an open exam ----------
  function timeLeft(s) { return Math.max(0, EXAM_SEC - Math.floor((Date.now() - s.started) / 1000)); }
  function isDone(a) { return !!a && a.c !== null && a.c !== undefined; }
  function countDone(s) { return s.list.filter(function (it) { return isDone(s.answers[it.id]); }).length; }
  function unfinished() {
    var s = load(STATE_KEY, null);
    return s && !s.finished && s.list && s.cur < s.list.length && bankOf(s.unit).length ? s : null;
  }
  // the exam is running right now in another tab: it can't be resumed, ended or replaced from here
  function busyElsewhere() {
    var s = unfinished(), busy = !!(s && s.owner !== TAB && s.live && Date.now() - s.live < 7000);
    if (busy) toast("الامتحان مفتوح في تاب تاني. كمّله من هناك أو اقفل التاب دا الأول", true);
    return busy;
  }
  function own() { state.owner = TAB; state.live = state.lastSeen = Date.now(); save(STATE_KEY, state); }
  setInterval(function () { if (inExam() && !unloading) own(); }, 2000);
  window.addEventListener("storage", function (e) {   // another tab took the attempt over
    if (e.key !== STATE_KEY || !inExam()) return;
    var s = load(STATE_KEY, null);
    if (s && s.uid === state.uid && s.owner === TAB) return;
    clearInterval(tick); away = null; state = null;
    goHome(); toast("الامتحان اتفتح في تاب تاني، فاتقفل هنا", true);
  });
  function closeUnfinished() {   // an attempt left in the middle is still reported
    var s = unfinished();
    if (s) finishAttempt(s, "left");
    delItem(STATE_KEY); state = null;
  }
  // opens the saved attempt on the question the student left; false if there is none
  function resumeExam(refreshed) {   // refreshed: the student only reloaded the page, which is not an exit
    var s = unfinished();
    if (!s) return false;
    if (busyElsewhere()) return true;
    state = s; unit = s.unit;
    if (state.exitBase === undefined) state.exitBase = exitCount();   // started before the exit limit existed
    if (!timeLeft(state)) { toast("وقت الامتحان خلص، واتسلّم لوحده", true); finishAttempt(state, "time"); return true; }
    var counted = state.awayAt, gone = counted || state.lastSeen;      // left first, then the page was closed: one exit
    state.awayAt = 0; own();
    if (!counted && !refreshed) state.reopens++;
    if (counted || !refreshed) logExit(counted ? "خرج من المتصفح" : "قفل الصفحة ورجع", gone ? Math.round((Date.now() - gone) / 1000) : 0);
    if (exitsLeft() <= 0) { finishAttempt(state, "locked"); return true; }
    setupWatermark(); startQuiz();
    if (counted || !refreshed) warnExit();
    return true;
  }

  // ---------- quiz ----------
  $("startBtn").addEventListener("click", function () {
    if (busyElsewhere()) return;
    closeUnfinished();
    var list = pickQuestions(unit);
    state = {
      unit: unit,
      uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name: pending.name, id: pending.id, attempt: pending.attempt,
      list: list, cur: 0, answers: {}, started: Date.now(), tabSwitches: 0, awaySec: 0, reopens: 0, copyTries: 0, exitBase: 0, awayAt: 0, exits: [], lastSeen: Date.now(),
      finished: false
    };
    own();
    setupWatermark(); startQuiz();
  });

  function setupWatermark() {
    var w = $("watermark"), txt = state.name + " · " + state.id, html = "";
    for (var i = 0; i < 40; i++) html += "<span>" + txt.replace(/</g, "") + "</span>";
    w.innerHTML = html;
  }

  function startQuiz() {
    var map = $("map"); map.innerHTML = "";
    state.list.forEach(function (_, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = i + 1;
      b.addEventListener("click", function () { goTo(i); $("qCard").scrollIntoView({ block: "nearest" }); });
      map.appendChild(b);
    });
    $("submitBox").classList.add("hidden"); $("submitBtn").classList.remove("hidden");
    show("quiz"); renderQuestion(); startTimer();
  }
  function goTo(i) {
    if (!inExam() || i < 0 || i >= state.list.length) return;
    state.cur = i; save(STATE_KEY, state); renderQuestion();
  }
  function renderQuestion() {
    var item = state.list[state.cur], q = bankQ(item.id), total = state.list.length;
    $("qNum").textContent = state.cur + 1; $("qTotal").textContent = total;
    $("qSection").textContent = "الدرس " + q.s + " · " + lessonName(state.unit, q.s);
    $("qType").textContent = TYPE_NAMES[q.type];
    rich($("qText"), q.q);
    var box = $("options"); box.innerHTML = "";
    item.order.forEach(function (orig, pos) {
      var b = document.createElement("button");
      b.className = "opt" + (q.type === "tf" ? " tf" : ""); b.type = "button"; b.dataset.orig = orig;
      b.innerHTML = '<span class="l">' + LETTERS[pos] + '</span><span class="t"></span>';
      if (q.type === "tf") b.querySelector(".l").textContent = orig === 0 ? "✓" : "✗";
      rich(b.querySelector(".t"), q.options[orig]);
      b.addEventListener("click", function () { choose(orig); });
      box.appendChild(b);
    });
    $("prevBtn").disabled = state.cur === 0;
    $("nextBtn").textContent = state.cur + 1 >= total ? "إنهاء وتسليم" : "التالي";
    paint();
  }
  // selected option, answered count and question map; never says what is right
  function paint() {
    var a = state.answers[state.list[state.cur].id], n = countDone(state);
    document.querySelectorAll("#options .opt").forEach(function (b) {
      var on = isDone(a) && +b.dataset.orig === a.c;
      b.classList.toggle("sel", on); b.setAttribute("aria-pressed", on);
    });
    $("doneCount").textContent = n;
    $("progressBar").style.width = (n / state.list.length * 100) + "%";
    state.list.forEach(function (it, i) {
      var b = $("map").children[i], d = isDone(state.answers[it.id]);
      b.className = (d ? "done" : "") + (i === state.cur ? " cur" : "");
      b.setAttribute("aria-label", "سؤال " + (i + 1) + (d ? "، اتجاوب" : "، من غير إجابة"));
    });
  }
  function startTimer() {
    clearInterval(tick);
    function upd() {
      if (!state || state.finished) { clearInterval(tick); return; }
      var left = timeLeft(state);
      $("timerText").textContent = fmtTime(left);
      $("timer").className = "clock" + (left <= 60 ? " danger" : left <= 300 ? " warn" : "");
      if (left <= 0) { clearInterval(tick); toast("الوقت خلص، والامتحان اتسلّم لوحده", true); finishAttempt(state, "time"); }
    }
    tick = setInterval(upd, 500); upd();
  }

  function choose(orig) {
    if (!inExam()) return;
    state.answers[state.list[state.cur].id] = { c: orig };
    save(STATE_KEY, state); paint();
  }
  $("prevBtn").addEventListener("click", function () { goTo(state.cur - 1); });
  $("nextBtn").addEventListener("click", function () {
    if (state.cur + 1 < state.list.length) goTo(state.cur + 1); else askSubmit();
  });

  function askSubmit() {
    var missing = state.list.length - countDone(state);
    $("submitText").textContent = missing
      ? "لسه فيه " + missing + " سؤال من غير إجابة، وهيتحسبوا غلط. تسلّم برضه؟"
      : "جاوبت على كل الأسئلة. بعد التسليم مش هتقدر تغيّر إجاباتك. تسلّم؟";
    $("submitBtn").classList.add("hidden"); $("submitBox").classList.remove("hidden");
    $("submitBox").scrollIntoView({ block: "center" }); $("submitBox").focus({ preventScroll: true });
  }
  $("submitBtn").addEventListener("click", askSubmit);
  $("cancelSubmit").addEventListener("click", function () {
    $("submitBox").classList.add("hidden"); $("submitBtn").classList.remove("hidden");
    for (var i = 0; i < state.list.length; i++) if (!isDone(state.answers[state.list[i].id])) { goTo(i); break; }
    $("qCard").scrollIntoView({ block: "nearest" });
  });
  $("confirmSubmit").addEventListener("click", function () { if (inExam()) finishAttempt(state); });

  // keyboard shortcuts
  document.addEventListener("keydown", function (e) {
    if (!inExam() || !$("warnScreen").classList.contains("hidden") || e.ctrlKey || e.metaKey || e.altKey) return;
    var pos = "1234".indexOf(e.key), opts = document.querySelectorAll("#options .opt");
    if (pos > -1 && opts[pos]) { choose(+opts[pos].dataset.orig); e.preventDefault(); }
    else if (e.key === "Enter" && !(e.target.closest && e.target.closest(".map-card, .nav"))) { e.preventDefault(); $("nextBtn").click(); }
  });

  // ---------- leaving the exam ----------
  // Counted once per exit: tab/app switch (hidden), or another window in front for over 1.5 s (blur).
  var away = null, blurTimer = null, unloading = false;
  function logExit(what, sec) {
    state.awaySec += sec;
    if (state.exits.length < 30) state.exits.push({ q: state.cur + 1, sec: sec, what: what });
    save(STATE_KEY, state);
  }
  function exitCount() { return state.tabSwitches + state.reopens; }
  function exitsLeft() { return MAX_EXITS - (exitCount() - (state.exitBase || 0)); }
  function warnExit() {
    var left = exitsLeft(), used = MAX_EXITS - left;
    if (left > 1) { toast("⚠️ خرجت من الامتحان " + used + " من " + MAX_EXITS + ". في المرة رقم " + MAX_EXITS + " الامتحان هيتقفل", true); return; }
    $("warnText").textContent = "خرجت من الامتحان " + used + " مرات. لسه قدامك مرة واحدة بس: لو خرجت تاني، الامتحان هيتقفل لوحده ويتسلّم بالإجابات اللي حليتها لحد دلوقتي.";
    $("warnScreen").classList.remove("hidden"); $("warnOk").focus();
  }
  $("warnOk").addEventListener("click", function () { $("warnScreen").classList.add("hidden"); });
  function leave(what, at) {
    clearTimeout(blurTimer);
    if (away || unloading || !inExam()) return;
    away = { at: at || Date.now(), what: what };
    state.tabSwitches++; state.awayAt = away.at; state.lastSeen = Date.now(); save(STATE_KEY, state);
    if (exitsLeft() <= 0) finishAttempt(state, "locked");   // submitted at once, even if the student never comes back
  }
  function back() {
    clearTimeout(blurTimer);
    if (!away || document.hidden) return;
    var a = away; away = null;
    if (!inExam()) return;
    state.awayAt = 0;
    logExit(a.what, Math.round((Date.now() - a.at) / 1000));
    warnExit();
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) leave("غيّر التاب أو خرج من المتصفح"); else back(); });
  window.addEventListener("blur", function () {
    var at = Date.now(); clearTimeout(blurTimer);
    blurTimer = setTimeout(function () { if (!document.hasFocus()) leave("فتح نافذة أو برنامج تاني", at); }, 1500);
  });
  window.addEventListener("focus", back);
  window.addEventListener("pagehide", function () { unloading = true; if (inExam()) { own(); state.live = 0; save(STATE_KEY, state); } });
  window.addEventListener("pageshow", function () { unloading = false; });

  // ---------- result ----------
  // why: undefined (student submitted), "time", "locked" (too many exits) or "left" (never finished)
  function finishAttempt(s, why) {
    var abandoned = why === "left";
    clearInterval(tick); $("warnScreen").classList.add("hidden");
    if (away && s === state) { var a0 = away; away = null; logExit(a0.what, Math.round((Date.now() - a0.at) / 1000)); }
    s.finished = true; s.ended = Math.min(abandoned ? (s.lastSeen || Date.now()) : Date.now(), s.started + EXAM_SEC * 1000);
    var total = s.list.length, answered = countDone(s);
    s.score = 0;
    s.list.forEach(function (it) { var a = s.answers[it.id]; if (isDone(a)) { a.ok = a.c === bankQ(it.id, s.unit).answer; if (a.ok) s.score++; } });
    var per = {};
    s.list.forEach(function (it) {
      var q = bankQ(it.id, s.unit), a = s.answers[it.id];
      per[q.s] = per[q.s] || { r: 0, t: 0 }; per[q.s].t++; if (a && a.ok) per[q.s].r++;
    });
    var wrongIds = s.list.filter(function (it) { var a = s.answers[it.id]; return !(a && a.ok); }).map(function (it) { return it.id; });
    var durSec = Math.round((s.ended - s.started) / 1000);
    var payload = {
      uid: s.uid, unit: s.unit, unitTitle: unitInfo(s.unit).title, name: s.name, id: s.id, attempt: s.attempt, score: s.score, total: total,
      percent: Math.round(s.score / total * 1000) / 10, durationSec: durSec, duration: fmtTime(durSec),
      answered: answered, tabSwitches: s.tabSwitches, awaySec: s.awaySec, reopens: s.reopens, copyTries: s.copyTries, exits: s.exits, status: abandoned ? "لم يكمل" : why === "locked" ? "اتقفل بعد " + MAX_EXITS + " مرات خروج" : "مكتمل",
      perSection: Object.keys(per).map(function (k) { return { n: +k, name: lessonName(s.unit, k), r: per[k].r, t: per[k].t }; }),
      wrong: wrongIds.join(","), device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "Mobile" : "Desktop",
      startedAt: new Date(s.started).toISOString(), finishedAt: new Date(s.ended).toISOString()
    };
    var hist = load(HISTORY_KEY, []); hist.push({ id: s.id, unit: s.unit, score: s.score, total: total, at: s.ended, left: abandoned }); save(HISTORY_KEY, hist);
    var q = load(QUEUE_KEY, []).filter(function (x) { return x.uid !== payload.uid; }); q.push(payload); save(QUEUE_KEY, q);
    delItem(STATE_KEY);
    if (abandoned) { flushQueue(); return; }
    renderResult(s, payload, per, wrongIds);
    $("lockNote").classList.toggle("hidden", why !== "locked");
    $("lockNote").textContent = "الامتحان اتقفل واتسلّم لوحده لأنك خرجت منه " + MAX_EXITS + " مرات.";
    var st = $("sendStatus");
    if (!CFG.SHEET_URL) { st.textContent = "نسخة تجربة: إرسال النتيجة لسه مش متوصل"; st.className = "send-status"; return; }
    st.textContent = "جاري إرسال نتيجتك..."; st.className = "send-status";
    sendResult(payload).then(function () {
      save(QUEUE_KEY, load(QUEUE_KEY, []).filter(function (x) { return x.uid !== payload.uid; }));
      st.textContent = "✓ نتيجتك وصلت للمهندس أحمد"; st.className = "send-status ok";
    }).catch(function () {
      st.textContent = "النتيجة لسه ما اتبعتتش. هي محفوظة على جهازك وهتتبعت لوحدها لما تفتح الموقع والنت شغال"; st.className = "send-status bad";
    });
  }

  function renderResult(s, p, per, wrongIds) {
    show("result");
    var pct = p.percent;
    $("resName").textContent = s.name + " · " + s.id;
    $("resUnit").textContent = unitInfo(s.unit).title;
    $("resScore").textContent = s.score + " / " + p.total;
    $("resAttempt").textContent = s.attempt;
    $("resTime").textContent = p.duration;
    $("resRight").textContent = s.score;
    $("resWrong").textContent = p.total - s.score;
    var grade = pct >= 85 ? "ممتاز 🏆" : pct >= 75 ? "جيد جداً 🌟" : pct >= 65 ? "جيد 👍" : pct >= 50 ? "مقبول 🙂" : "محتاج مراجعة 📚";
    $("resGrade").textContent = grade;
    var C = 326.7, ring = $("resRing");
    ring.style.stroke = pct >= 75 ? "var(--ok)" : pct >= 50 ? "var(--primary-text)" : "var(--bad)";
    var n = 0, step = Math.max(1, Math.round(pct / 40));
    var anim = setInterval(function () { n = Math.min(pct, n + step); $("resPct").textContent = Math.round(n) + "%"; if (n >= pct) clearInterval(anim); }, 30);
    setTimeout(function () { ring.style.strokeDashoffset = C * (1 - pct / 100); }, 80);

    var bars = $("secBars"); bars.innerHTML = "";
    var weakest = null;
    Object.keys(per).sort(function (a, b) { return a - b; }).forEach(function (k) {
      var v = per[k], pc = Math.round(v.r / v.t * 100);
      if (!weakest || pc < weakest.pc) weakest = { k: k, pc: pc };
      var d = document.createElement("div"); d.className = "sb";
      d.innerHTML = '<span class="n"></span><span class="v"></span><div class="bar"><i></i></div>';
      d.querySelector(".n").textContent = "الدرس " + k + " · " + lessonName(s.unit, k);
      d.querySelector(".v").textContent = v.r + "/" + v.t;
      var bar = d.querySelector("i");
      bar.style.background = pc >= 75 ? "var(--ok)" : pc >= 50 ? "var(--primary-text)" : "var(--bad)";
      bars.appendChild(d);
      setTimeout(function () { bar.style.width = pc + "%"; }, 120);
    });
    $("resTip").textContent = weakest && weakest.pc < 100
      ? "💡 ركّز في المذاكرة على الدرس " + weakest.k + " (" + lessonName(s.unit, weakest.k) + ")، دي أقل درجة عندك."
      : "💯 ما شاء الله! قفلت كل الدروس.";

    // every question, in the order the student saw it
    var rl = $("reviewList"); rl.innerHTML = "";
    s.list.forEach(function (it, i) {
      var q = bankQ(it.id, s.unit), a = s.answers[it.id], ok = !!(a && a.ok), d = document.createElement("div");
      d.className = "rv " + (ok ? "good" : "miss");
      d.innerHTML = '<span class="chip soft"></span><div class="rq"></div>' + (ok ? "" : '<div class="ans bad"></div>') +
        '<div class="ans ok"></div><div class="exp"></div>';
      d.querySelector(".chip").textContent = "الدرس " + q.s + " · " + TYPE_NAMES[q.type];
      rich(d.querySelector(".rq"), (i + 1) + ". " + q.q);
      if (!ok) rich(d.querySelector(".ans.bad"), isDone(a) ? "✗ إجابتك: " + q.options[a.c] : "✗ سبته من غير إجابة");
      rich(d.querySelector(".ans.ok"), (ok ? "✓ إجابتك صح: " : "✓ الصح: ") + q.options[q.answer]);
      rich(d.querySelector(".exp"), q.exp);
      rl.appendChild(d);
    });
    $("fAll").textContent = "كل الأسئلة (" + s.list.length + ")";
    $("fWrong").textContent = "الغلط بس (" + wrongIds.length + ")";
    $("fWrong").disabled = !wrongIds.length;
    filterReview(false);
    if (pct >= 75) confetti();
  }
  function filterReview(wrongOnly) {
    $("reviewList").classList.toggle("only-wrong", wrongOnly);
    $("fAll").classList.toggle("on", !wrongOnly); $("fWrong").classList.toggle("on", wrongOnly);
  }
  $("fAll").addEventListener("click", function () { filterReview(false); });
  $("fWrong").addEventListener("click", function () { filterReview(true); });
  $("againBtn").addEventListener("click", function () { openLogin(unit); });

  // confetti
  function confetti() {
    var cv = $("confetti"), ctx = cv.getContext("2d"), W = cv.width = cv.offsetWidth, H = cv.height = cv.offsetHeight;
    var cols = ["#1877F2", "#4599FF", "#0A66C2", "#22C55E", "#FBBF24", "#F472B6"], ps = [];
    for (var i = 0; i < 140; i++) ps.push({ x: Math.random() * W, y: -20 - Math.random() * H * .5, r: 4 + Math.random() * 5, c: cols[i % cols.length], vy: 2 + Math.random() * 3, vx: -1.5 + Math.random() * 3, a: Math.random() * 6 });
    var frames = 0;
    (function draw() {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(function (p) { p.y += p.vy; p.x += p.vx; p.a += .1; ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); ctx.restore(); });
      if (++frames < 220) requestAnimationFrame(draw); else ctx.clearRect(0, 0, W, H);
    })();
  }

  // warn before leaving mid-exam
  window.addEventListener("beforeunload", function (e) {
    if (state && !state.finished && $("screen-quiz").classList.contains("active")) { e.preventDefault(); e.returnValue = ""; }
  });

  // an open exam comes back by itself; a tab that crashed looks busy for a few seconds, so try again
  if (unfinished()) {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    resumeExam(!!nav && nav.type === "reload");
    var tries = 0, again = setInterval(function () {
      if (++tries > 5 || inExam() || !unfinished() || !$("screen-home").classList.contains("active")) { clearInterval(again); return; }
      resumeExam();
    }, 2000);
  }
})();
