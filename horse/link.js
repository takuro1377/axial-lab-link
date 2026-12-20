/* HORSE DATA LAB 中継ページ。
   同じフォルダの horse.json（PC が URL 変更のたびに書き直す）から今の公開URLを読み、
   そのURLの /healthz が応答すれば移動、応答しなければ「停止中」の案内を出す。 */
(function () {
  "use strict";
  var TIMEOUT_MS = 8000;
  var msg = document.getElementById("msg");
  var actions = document.getElementById("actions");

  function show(cls, lead, sub) {
    msg.className = "msg " + cls;
    msg.innerHTML = "";
    var a = document.createElement("p"); a.className = "lead"; a.textContent = lead; msg.appendChild(a);
    if (sub) { var b = document.createElement("p"); b.className = "sub"; b.textContent = sub; msg.appendChild(b); }
  }
  function stopped(detail) {
    show("stopped", "競馬ツールは現在停止しています",
      "β版のため、運用PCの再起動・メンテナンス中などに一時停止することがあります。時間をおいて、もう一度お試しください。" + (detail ? "（" + detail + "）" : ""));
    actions.hidden = false;
    document.body.setAttribute("data-state", "stopped");
  }
  function withTimeout(url, opt) {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, TIMEOUT_MS);
    if (ctl) opt.signal = ctl.signal;
    return fetch(url, opt).finally(function () { clearTimeout(t); });
  }
  function valid(u) {
    return typeof u === "string" && /^https:\/\/[a-z0-9.-]+(\/)?$/i.test(u);
  }
  function go() {
    actions.hidden = true;
    document.body.setAttribute("data-state", "checking");
    show("", "競馬ツールに接続しています…", "数秒で切り替わります。");
    withTimeout("horse.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("json " + r.status); return r.json(); })
      .then(function (j) {
        if (!j || j.status !== "running" || !valid(j.url)) { stopped(""); return null; }
        var base = j.url.replace(/\/$/, "");
        return withTimeout(base + "/healthz?t=" + Date.now(), { cache: "no-store", mode: "cors" })
          .then(function (r) {
            if (!r.ok) throw new Error("healthz " + r.status);
            document.body.setAttribute("data-state", "redirect");
            document.body.setAttribute("data-target", base + "/");
            show("", "競馬ツールを開いています…", "");
            if (!/[?&]dry=1/.test(window.location.search)) window.location.replace(base + "/");   // dry=1 は確認用（移動しない）
          });
      })
      .catch(function () { stopped(""); });
  }
  if (document.referrer && /^https?:/.test(document.referrer)) {            // HP から来たときだけ「戻る」を出す
    document.getElementById("home").href = document.referrer;
    document.getElementById("back").hidden = false;
  }
  document.getElementById("retry").addEventListener("click", go);
  go();
})();
