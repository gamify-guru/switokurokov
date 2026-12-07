/* «Свиток уроков» — сохранение заполненной таблицы в PDF (jsPDF + autoTable, шрифты с кириллицей лежат рядом) */
(function () {
  "use strict";
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, "") : "pdf/"; })();
  var libsPromise = null, fontsPromise = null;
  function loadScript(src) {
    return new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { bad(new Error("script " + src)); }; document.head.appendChild(s); });
  }
  function loadLibs() {
    if (!libsPromise) libsPromise = (window.jspdf ? Promise.resolve() : loadScript(BASE + "jspdf.umd.min.js")).then(function () { return loadScript(BASE + "jspdf.plugin.autotable.min.js"); });
    return libsPromise;
  }
  function b64(buf) { var bytes = new Uint8Array(buf), bin = "", CH = 0x8000; for (var i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); return btoa(bin); }
  function loadFonts() {
    if (!fontsPromise) fontsPromise = Promise.all(["PTSans-Regular.ttf", "PTSans-Bold.ttf", "Lobster-Regular.ttf"].map(function (f) {
      return fetch(BASE + f).then(function (r) { if (!r.ok) throw new Error("font " + f); return r.arrayBuffer(); }).then(b64);
    }));
    return fontsPromise;
  }
  var MON = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  var GOAL_COLOR = { "Знание": [26, 128, 74], "Умение": [140, 98, 0], "Навык": [176, 82, 0], "Рефлексия": [150, 40, 170] };
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function build(data, fonts) {
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
    doc.addFileToVFS("PTSans-Regular.ttf", fonts[0]); doc.addFont("PTSans-Regular.ttf", "PTSans", "normal");
    doc.addFileToVFS("PTSans-Bold.ttf", fonts[1]); doc.addFont("PTSans-Bold.ttf", "PTSans", "bold");
    doc.addFileToVFS("Lobster-Regular.ttf", fonts[2]); doc.addFont("Lobster-Regular.ttf", "Lobster", "normal");
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 12, now = new Date();
    doc.setProperties({ title: "Свиток уроков", subject: "План уроков", author: "@gamify_guru", creator: "Свиток уроков" });
    // header
    doc.setFont("Lobster", "normal"); doc.setFontSize(28); doc.setTextColor(58, 31, 143);
    doc.text("Свиток уроков", M, M + 10);
    doc.setFont("PTSans", "bold"); doc.setFontSize(8.5); doc.setTextColor(138, 75, 0);
    doc.text("БЫСТРАЯ ПРОКАЧКА", M + 1, M + 16, { charSpace: 0.6 });
    doc.setFont("PTSans", "normal"); doc.setFontSize(9); doc.setTextColor(85, 85, 85);
    doc.text("Сохранено " + now.getDate() + " " + MON[now.getMonth()] + " " + now.getFullYear(), W - M, M + 5, { align: "right" });
    var st = data.stats;
    doc.text("Уроков в плане: " + st.total + "   ·   с целью и темой: " + st.ready + "   ·   сыграно: " + st.played, W - M, M + 10.5, { align: "right" });
    doc.setFontSize(11); doc.setTextColor(17, 17, 17);
    var world = doc.splitTextToSize("Мир проекта: " + (data.world.trim() || "—"), W - 2 * M);
    doc.text(world, M, M + 23);
    var startY = M + 23 + world.length * 4.8 + 1.5;
    var body = data.rows.map(function (r, i) {
      return [String(i + 1), r.day, r.goal, r.subject, r.topicText, r.gameText, r.statusText];
    });
    doc.autoTable({
      startY: startY,
      head: [["№", "День", "Цель", "Предмет", "Тема и результат", "Игра", "Статус и заметки"]],
      body: body,
      theme: "grid",
      margin: { top: M, left: M, right: M, bottom: M + 10 },
      rowPageBreak: "avoid",
      showHead: "everyPage",
      styles: { font: "PTSans", fontStyle: "normal", fontSize: 9.5, textColor: [17, 17, 17], cellPadding: 1.8, lineColor: [155, 143, 216], lineWidth: 0.25, valign: "top", overflow: "linebreak" },
      headStyles: { font: "PTSans", fontStyle: "bold", fillColor: [42, 28, 120], textColor: 255, fontSize: 9.5 },
      alternateRowStyles: { fillColor: [247, 245, 255] },
      columnStyles: { 0: { cellWidth: 8, halign: "center" }, 1: { cellWidth: 20 }, 2: { cellWidth: 22, fontStyle: "bold" }, 3: { cellWidth: 28 }, 4: { cellWidth: 62 }, 5: { cellWidth: 83 }, 6: { cellWidth: "auto" } },
      didParseCell: function (h) { if (h.section === "body" && h.column.index === 2 && GOAL_COLOR[h.cell.raw]) h.cell.styles.textColor = GOAL_COLOR[h.cell.raw]; }
    });
    // footer strip on every page
    var n = doc.getNumberOfPages();
    for (var p = 1; p <= n; p++) {
      doc.setPage(p);
      doc.setFillColor(255, 243, 223); doc.rect(0, H - 9, W, 9, "F");
      doc.setDrawColor(255, 209, 102); doc.setLineWidth(0.4); doc.line(0, H - 9, W, H - 9);
      doc.setFont("PTSans", "bold"); doc.setFontSize(9.5); doc.setTextColor(43, 23, 0);
      doc.text("© @gamify_guru", W / 2, H - 3.4, { align: "center" });
      doc.setFont("PTSans", "normal"); doc.setFontSize(8); doc.setTextColor(90, 70, 40);
      doc.text("Сначала реальные уроки, потом мир · t.me/game_kwest", M, H - 3.4);
      doc.text("стр. " + p + " из " + n, W - M, H - 3.4, { align: "right" });
    }
    return doc;
  }

  function fileName() { var d = new Date(); return "Свиток-уроков_" + d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + ".pdf"; }

  function run(btn) {
    var get = window.__svitokData, toast = window.__svitokToast || function (t) { alert(t); };
    if (!get) return;
    var data = get();
    if (!data.rows.length) { toast("Сначала заполните хотя бы один урок — тогда будет что сохранить в PDF"); return; }
    var label = btn.textContent; btn.disabled = true; btn.textContent = "Готовлю PDF…";
    Promise.all([loadLibs(), loadFonts()]).then(function (res) {
      var doc = build(data, res[1]);
      doc.save(fileName());
      toast("PDF сохранён: " + fileName());
    }).catch(function (e) {
      console.warn(e); toast("Не получилось собрать PDF. Попробуйте «Печать / PDF».");
    }).then(function () { btn.disabled = false; btn.textContent = label; });
  }
  function init() {
    var btn = document.getElementById("btnPdf");
    if (btn) btn.addEventListener("click", function () { run(btn); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.svitokPdf = { build: build, fileName: fileName };
})();
