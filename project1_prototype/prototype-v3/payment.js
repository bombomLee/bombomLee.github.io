/* 판매 설정 탭 (settings/product/payment) — 페이지 전용 스크립트
 * [State] 컴포넌트별 자기 상태(variant) 구현 + 다중 판매조건(2개 이상).
 * 구조: 전역 1회 셋업 + wireControls(scope)(공용 컨트롤) + setupCond(cond)(카드별 스테이트).
 */
(function () {
  var body = document.body;
  function isSetup() { return (body.dataset.status || "설정중") === "설정중"; }
  function numEl(el) { return el ? (parseInt((el.value || "").replace(/[^0-9]/g, ""), 10) || 0) : 0; }
  var section = document.querySelector(".psection");

  // ===== 판매 유형 (유료 / 무료) =====
  var saletype = document.querySelector(".saletype");
  var col = document.querySelector(".pcol-main");
  if (saletype) {
    var items = saletype.querySelectorAll(".segmented__item");
    items.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!isSetup()) return;
        var value = btn.dataset.value;
        if (saletype.dataset.type === value) return;
        items.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-selected", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        saletype.dataset.type = value;
        if (col) col.dataset.saletype = value;
      });
    });
  }

  // ===== 아코디언 (인라인 설정 / 무료 설정 섹션) =====
  var inlineSetup = document.querySelector(".saletype__settings .accordion");
  if (inlineSetup) {
    var iwrap = inlineSetup.closest(".saletype__settings");
    inlineSetup.addEventListener("click", function () {
      var open = !iwrap.classList.contains("is-open");
      iwrap.classList.toggle("is-open", open);
      inlineSetup.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  var freeSetup = document.querySelector(".free-setup");
  if (freeSetup) {
    var fh = freeSetup.querySelector(".accordion");
    fh.addEventListener("click", function () {
      var open = !freeSetup.classList.contains("is-open");
      freeSetup.classList.toggle("is-open", open);
      fh.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // ===== 공용 컨트롤 와이어링 (switch / radio / preset / lselect / fcheck) — scope 단위, _wired 가드 =====
  function closeAllSelects() {
    document.querySelectorAll(".lselect.is-open").forEach(function (s) {
      s.classList.remove("is-open");
      var t = s.querySelector(".lselect__trigger");
      if (t) t.setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", closeAllSelects);

  function wireControls(scope) {
    // 제너릭 토글 스위치 (fset / 인라인 setup-row) — discount/coupon/rep 은 자체 핸들러
    scope.querySelectorAll(".fset .switch, .setup-row .switch").forEach(function (sw) {
      if (sw._wired) return; sw._wired = true;
      sw.addEventListener("click", function () {
        if (sw.getAttribute("aria-disabled") === "true") return;
        var on = sw.getAttribute("aria-checked") !== "true";
        sw.setAttribute("aria-checked", on ? "true" : "false");
        var row = sw.closest(".setup-row, .fset");
        if (row) row.classList.toggle("is-on", on);
        updateWaitlist();
      });
    });
    // 라디오 (KRW/USD 노출 순서)
    scope.querySelectorAll(".radio-group").forEach(function (group) {
      if (group._wired) return; group._wired = true;
      group.querySelectorAll(".radio").forEach(function (radio) {
        radio.addEventListener("click", function () {
          group.querySelectorAll(".radio").forEach(function (r) { r.classList.toggle("is-checked", r === radio); });
        });
      });
    });
    // 프리셋 (수강 기간)
    scope.querySelectorAll(".preset-row").forEach(function (group) {
      if (group._wired) return; group._wired = true;
      var extra = group.closest(".fset__extra");
      var isDuration = !!group.closest('[data-setting="duration"]');
      group.querySelectorAll(".preset").forEach(function (btn) {
        btn.addEventListener("click", function () {
          group.querySelectorAll(".preset").forEach(function (b) { b.classList.toggle("is-selected", b === btn); });
          if (isDuration && extra) {
            var label = btn.textContent.trim();
            var badge = extra.querySelector(".duration-badge");
            if (label === "무제한") {                                     // 무제한
              extra.dataset.dmode = "unlimited";
              if (badge) badge.textContent = "무제한";
            } else if (label === "직접 입력") {                            // 일수 직접 입력
              extra.dataset.dmode = "days";
              var di = extra.querySelector(".duration-days__input");
              if (badge) badge.textContent = (di ? (parseInt((di.value || "").replace(/[^0-9]/g, ""), 10) || 0) : 0) + "일간";
            } else if (label === "종료일 지정") {                          // 종료일 date
              extra.dataset.dmode = "enddate";
              var ei = extra.querySelector('[data-d="duration-end"]');
              var until = extra.querySelector(".duration-until");
              if (until) until.textContent = ((ei && ei.value) || "") + "까지";
            } else {                                                       // 30~150일
              extra.dataset.dmode = "period";
              if (badge) badge.textContent = label + "간";
            }
          }
        });
      });
    });
    // 수강 기간 '직접 입력' — 일수 input → 배지 "N일간" 갱신 + 유효성 검사(1~999 정수)
    scope.querySelectorAll(".duration-days__input").forEach(function (inp) {
      if (inp._wired) return; inp._wired = true;
      var field = inp.closest(".field-sm");
      var errEl = field && field.querySelector(".field-sm__error");
      var setErr = function (msg) { if (field) field.classList.toggle("is-error", !!msg); if (errEl && msg) errEl.textContent = msg; };
      inp.addEventListener("input", function () {
        inp.value = (inp.value || "").replace(/[^0-9]/g, "");        // 정수만
        var extra = inp.closest(".fset__extra");
        var badge = extra && extra.querySelector(".duration-badge");
        if (badge) badge.textContent = (parseInt(inp.value, 10) || 0) + "일간";
        setErr("");                                                  // 입력 중 에러 해제(실시간)
      });
      inp.addEventListener("blur", function () {                     // blur 시점 검사
        var v = inp.value.trim();
        if (v === "") setErr("기간을 입력해 주세요.");
        else { var n = parseInt(v, 10) || 0; setErr(n < 1 ? "1일 이상 입력해 주세요." : (n > 999 ? "999일 이하로 입력해 주세요." : "")); }
      });
    });
    // 체크박스 (대기자 — 무료 수량제한)
    scope.querySelectorAll(".fcheck").forEach(function (chk) {
      if (chk._wired) return; chk._wired = true;
      chk.addEventListener("click", function (e) {
        e.preventDefault();
        var cb = chk.querySelector(".checkbox"); if (cb) cb.classList.toggle("checkbox--checked");
      });
    });
    // select (월 할부 · 수강 시작일)
    scope.querySelectorAll(".lselect").forEach(function (sel) {
      if (sel._wired) return; sel._wired = true;
      var trigger = sel.querySelector(".lselect__trigger");
      var valueEl = sel.querySelector(".lselect__value");
      trigger.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = !sel.classList.contains("is-open");
        closeAllSelects();
        sel.classList.toggle("is-open", open);
        trigger.setAttribute("aria-expanded", open ? "true" : "false");
      });
      sel.querySelectorAll(".lselect__opt").forEach(function (opt) {
        opt.addEventListener("click", function () {
          var v = opt.dataset.value;
          sel.dataset.value = v; valueEl.textContent = v;
          sel.querySelectorAll(".lselect__opt").forEach(function (o) { o.classList.toggle("is-selected", o === opt); });
          sel.classList.remove("is-open");
          trigger.setAttribute("aria-expanded", "false");
          var durExtra = sel.closest('[data-setting="duration"]') && sel.closest(".fset__extra");
          if (durExtra) durExtra.dataset.startmode = v;
        });
      });
    });
  }

  // ===== 무료 제한 설정 — 판매 시작 후 [수정] 플로우 (Figma 14605:78598 기본 / 14605:78765 수정 모드) =====
  // 읽기 모드(잠금) 하단 [수정] → 편집 가능 / [저장] = 값 반영 후 다시 잠금 / [취소] = 스냅샷 원복
  var freeEditExit = null;   // 상태 전환 시 편집 강제 종료용 (onStatusChange에서 호출)
  if (freeSetup) {
    var freeSnap = null;
    var freeBody = function () { return freeSetup.querySelector(".free-setup__body"); };
    var rewireFree = function () {
      wireControls(freeSetup);
      if (window.lkInitDates) window.lkInitDates(freeSetup);
    };
    var snapFree = function () {
      var b = freeBody();
      // cloneNode는 value 속성만 복사 — JS로 채운 값(property)을 속성으로 동기화 후 복제
      b.querySelectorAll("input").forEach(function (i) { i.setAttribute("value", i.value); });
      return b.cloneNode(true);
    };
    freeEditExit = function () {
      if (!freeSetup.classList.contains("is-editing")) return;
      if (freeSnap) { var b = freeBody(); b.parentNode.replaceChild(freeSnap, b); rewireFree(); }
      freeSnap = null;
      freeSetup.classList.remove("is-editing");
    };
    var setFreeError = function (field, msg) {
      field.classList.add("is-error");
      var el = field.querySelector(".field-sm__error");
      if (el) el.textContent = msg;
    };
    var validateFree = function () {
      var ok = true;
      var qty = freeSetup.querySelector('.fset[data-setting="qty"]');
      if (qty && qty.classList.contains("is-on")) {
        var f = qty.querySelector(".fset__extra .field-sm");
        var inp = f && f.querySelector(".input__el");
        if (inp && !inp.value.trim()) { setFreeError(f, "판매 수량을 입력해 주세요."); ok = false; }
      }
      var dur = freeSetup.querySelector('.fset[data-setting="duration"]');
      if (dur && dur.classList.contains("is-on")) {
        var ex = dur.querySelector(".fset__extra");
        var di = ex && ex.dataset.dmode === "days" && ex.querySelector(".duration-days__input");
        if (di) {
          var v = (di.value || "").trim(), n = parseInt(v, 10) || 0;
          var msg = v === "" ? "기간을 입력해 주세요." : (n < 1 ? "1일 이상 입력해 주세요." : (n > 999 ? "999일 이하로 입력해 주세요." : ""));
          if (msg) { setFreeError(di.closest(".field-sm"), msg); ok = false; }
        }
      }
      return ok;
    };
    freeSetup.addEventListener("click", function (e) {
      var btn = e.target.closest(".fset-footer__btn");
      if (!btn) return;
      if (btn.classList.contains("fset-edit")) {
        freeSnap = snapFree();
        freeSetup.classList.add("is-editing");
      } else if (btn.classList.contains("fset-cancel")) {
        freeEditExit();
      } else if (btn.classList.contains("fset-save")) {
        if (!validateFree()) return;
        freeSnap = null;
        freeSetup.classList.remove("is-editing");
      }
    });
  }

  // ===== KRW/USD 사용 → 모든 판매조건 기준가격 전환 =====
  function updateUsd() {
    var sw = document.querySelector('.setup-row[data-setting="krwusd"] .switch');
    var on = !!sw && sw.getAttribute("aria-checked") === "true";
    document.querySelectorAll(".price").forEach(function (price) {
      price.dataset.usd = on ? "true" : "false";
      var krwLabel = price.querySelector(".price__krwlabel");
      if (krwLabel) krwLabel.textContent = on ? "기준 가격 KRW" : "기준 가격";
    });
    document.querySelectorAll(".cond").forEach(function (c) { if (c._updateDiscount) c._updateDiscount(); });
    if (window.updatePaymentMoreUsd) window.updatePaymentMoreUsd();   // 추가구성 테이블 KRW/USD 컬럼
  }
  window.updatePaymentUsd = updateUsd;

  // ===== 대기자(인라인) 가용: 어느 판매조건이든 수량제한 ON 이면 활성 =====
  function updateWaitlist() {
    var row = document.querySelector('.setup-row[data-setting="waitlist"]');
    if (!row) return;
    var sw = row.querySelector(".switch");
    var qtyLimited = false;
    document.querySelectorAll('.cond .fset[data-setting="qty"] .switch').forEach(function (s) {
      if (s.getAttribute("aria-checked") === "true") qtyLimited = true;
    });
    var disabled = !qtyLimited;
    row.classList.toggle("is-disabled", disabled);
    sw.setAttribute("aria-disabled", disabled ? "true" : "false");
    if (disabled) { sw.setAttribute("aria-checked", "false"); row.classList.remove("is-on"); }
  }
  window.updatePaymentWaitlist = updateWaitlist;

  // ===== 날짜 기본값 + 오픈일 시간 활성 =====
  var today = new Date();
  var fmt = function (d) { return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0"); };
  var plus = function (n) { var d = new Date(today); d.setDate(d.getDate() + n); return d; };
  var setDate = function (key, d) { document.querySelectorAll('[data-d="' + key + '"]').forEach(function (el) { el.value = fmt(d); }); };
  setDate("due", plus(30));
  setDate("designated", plus(7));
  setDate("duration-end", plus(30));   // 수강 기간 '종료일 지정' 기본값 = 오늘 +30일

  function applyOpenDefault() {
    var selling = !isSetup();
    document.querySelectorAll('.fset[data-setting="period"]').forEach(function (fset) {
      var open = fset.querySelector('[data-d="open"]');
      var openTime = fset.querySelector("[data-opentime]");
      if (!open) return;
      if (selling && !open.value) {
        var n = new Date();
        open.value = fmt(n);
        var t = openTime && openTime.querySelector(".input__el");
        if (t) t.value = String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0");
      }
      if (openTime) openTime.classList.toggle("input--disabled", !open.value);
    });
  }

  // 상태(설정중/판매중/판매중단) 변경 → 날짜 + 각 카드 onStatus
  function onStatusChange() {
    applyOpenDefault();
    if (freeEditExit) freeEditExit();   // 상태가 바뀌면 제한 설정 편집 모드 종료(원복)
    document.querySelectorAll(".cond").forEach(function (c) { if (c._onStatus) c._onStatus(); });
    if (window.syncPaymentCompletion) window.syncPaymentCompletion();
  }
  new MutationObserver(onStatusChange).observe(body, { attributes: true, attributeFilter: ["data-status"] });

  // ===== 카드별 스테이트 (collapse/summary/id/name/checkbox/discount/coupon/multi 컨트롤) =====
  function setupCond(cond) {
    if (cond._setup) return; cond._setup = true;
    // 설정중이거나, 판매 시작 후 새로 추가한 조건(born=selling)이면 편집 가능
    var condEditable = function () { return isSetup() || cond.dataset.born === "selling"; };
    var num = numEl;
    var cfmt = function (n) { return n.toLocaleString("en-US"); };
    var shortY = function (s) { return (s && s.length >= 4) ? s.slice(2) : s; };

    // ---- 접힘 badge 요약 ----
    var summaryEl = cond.querySelector(".cond__summary");
    function discRate(cur) {
      var drow = cond.querySelector(".optrow--discount");
      if (!drow || !drow.classList.contains("is-on")) return null;
      var f = drow.querySelector('.dfield[data-cur="' + cur + '"]');
      var di = f && f.querySelector(".dinput");
      var base = num(cond.querySelector('.price [data-base="' + cur + '"]'));
      if (!di || !di.value.trim() || base < 1) return null;
      var v = num(di);
      if (drow.dataset.mode === "rate") return v <= 100 ? v : null;
      return v < base ? Math.round((base - v) / base * 100) : null;
    }
    function priceBadge(cur) {
      var baseEl = cond.querySelector('.price [data-base="' + cur + '"]');
      var base = num(baseEl);
      if (!(baseEl && baseEl.value.trim())) return '<span class="pbadge">-</span>';   // 기준 가격 미입력
      var money = cur === "usd" ? "$" + cfmt(base) : cfmt(base) + "원";
      var r = discRate(cur);
      var disc = r != null ? ' <span class="pbadge__disc">| ' + r + "% ↓</span>" : "";
      return '<span class="pbadge">' + money + disc + "</span>";
    }
    function iconBadge(icon, text) { return '<span class="pbadge"><svg class="pbadge__ic"><use href="#' + icon + '"/></svg>' + text + "</span>"; }
    function periodText() {
      var p = cond.querySelector('.fset[data-setting="period"]');
      if (!p || !p.classList.contains("is-on")) return "상시 판매";
      var openV = (p.querySelector('[data-d="open"]') || {}).value || "";
      var dueV = (p.querySelector('[data-d="due"]') || {}).value || "";
      var rows = p.querySelectorAll(".dt-row");
      var dueTimeEl = rows[1] && rows[1].querySelector(".tfield-time input");
      var dueTime = dueTimeEl ? dueTimeEl.value.trim() : "23:59";
      var otEl = p.querySelector("[data-opentime] .input__el");
      var openTime = (otEl && otEl.value.trim()) || "00:00";
      var dueStr = shortY(dueV) + (dueTime && dueTime !== "23:59" ? " " + dueTime : "");
      if (openV) {
        var openStr = shortY(openV) + (openTime && openTime !== "00:00" ? " " + openTime : "");
        return openStr + " - " + dueStr;
      }
      return dueStr + "까지";
    }
    function qtyText() {
      var q = cond.querySelector('.fset[data-setting="qty"]');
      if (!q || !q.classList.contains("is-on")) return "무제한";
      var n = num(q.querySelector(".fset__extra .input__el"));
      return n ? cfmt(n) + "개" : "무제한";
    }
    function durText() {
      var d = cond.querySelector('.fset[data-setting="duration"]');
      if (!d || !d.classList.contains("is-on")) return "무제한";
      var extra = d.querySelector(".fset__extra");
      var dmode = extra ? extra.dataset.dmode : "period";
      if (dmode === "unlimited") return "무제한";
      if (dmode === "days") {                                    // 직접 입력(일수)
        var di = extra.querySelector(".duration-days__input");
        return (di ? (num(di) || 0) : 0) + "일";
      }
      if (dmode === "enddate") {                                 // 종료일 지정
        var e = (d.querySelector('[data-d="duration-end"]') || {}).value || "";
        return shortY(e) + "까지";
      }
      var selEl = d.querySelector(".preset.is-selected");        // 30~150일
      return (selEl ? selEl.textContent.trim() : "") || "무제한";
    }
    function renderSummary() {
      if (!summaryEl) return;
      var priceEl = cond.querySelector(".price");
      var usdOn = priceEl && priceEl.dataset.usd === "true";
      var couponSw = cond.querySelector('.optrow[data-setting="coupon"] .switch');
      var couponOn = couponSw && couponSw.getAttribute("aria-checked") === "true";
      var h = priceBadge("krw");
      if (usdOn) h += priceBadge("usd");
      h += iconBadge("i-calendar", periodText());
      h += iconBadge("i-user", qtyText());
      h += iconBadge("i-clock", durText());
      if (couponOn) h += '<span class="pbadge">쿠폰</span>';
      summaryEl.innerHTML = h;
    }

    // ---- 판매조건 ID ----
    var idBtn = cond.querySelector(".cond__id");
    if (idBtn) {
      var idVal = idBtn.querySelector(".cond__id-val");
      if (idVal && !idVal.textContent) idVal.textContent = String(Math.floor(100000 + Math.random() * 900000));
      idBtn.addEventListener("click", function () {
        var txt = idVal ? idVal.textContent : "";
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function () {});
        if (window.ProductShell && window.ProductShell.showToast) window.ProductShell.showToast("ID가 복사되었습니다.");
      });
    }

    // ---- 접기/펼치기 ----
    var collapse = cond.querySelector(".cond__collapse");
    if (collapse) {
      collapse.addEventListener("click", function () {
        var open = cond.dataset.open !== "true";
        if (!open) renderSummary();
        cond.dataset.open = open ? "true" : "false";
        collapse.setAttribute("aria-expanded", open ? "true" : "false");
        collapse.setAttribute("aria-label", open ? "접기" : "펼치기");
        updateCollapseAll();
      });
    }

    // ---- 이름 → 타이틀/툴팁/글자수 ----
    var nameInput = cond.querySelector("[data-cond-name]");
    var titleEl = cond.querySelector(".cond__title");
    var titleWrap = cond.querySelector(".cond__titlewrap");
    var nameCount = nameInput && nameInput.closest(".input") ? nameInput.closest(".input").querySelector(".input__count") : null;
    if (nameInput) {
      nameInput.addEventListener("input", function () {
        var raw = nameInput.value;
        var v = raw.trim() || "판매 조건";
        if (titleEl) titleEl.textContent = v;
        if (titleWrap) titleWrap.setAttribute("data-tip", v);
        if (nameCount) nameCount.textContent = raw.length + "/70";
      });
    }

    // ---- 가격 영역에 이름 표시 체크박스 ----
    cond.querySelectorAll(".checkrow").forEach(function (row) {
      row.addEventListener("click", function (e) {
        e.preventDefault();
        var cb = row.querySelector(".checkbox"); if (cb) cb.classList.toggle("checkbox--checked");
      });
    });

    // ---- 할인 (가격/율) ----
    (function () {
      var drow = cond.querySelector(".optrow--discount");
      if (!drow) return;
      var dsw = drow.querySelector(".switch");
      var krwField = drow.querySelector('.dfield[data-cur="krw"]');
      var usdField = drow.querySelector('.dfield[data-cur="usd"]');
      var labelEl = drow.querySelector(".optrow__label");
      var descEl = drow.querySelector(".optrow__desc");
      var dfmt = function (n) { return n.toLocaleString("en-US"); };
      var usdOn = function () { var p = cond.querySelector(".price"); return p && p.dataset.usd === "true"; };
      var baseVal = function (cur) { return num(cond.querySelector('.price [data-base="' + cur + '"]')); };

      function renderField(field, submit) {
        if (!field) return true;
        var cur = field.dataset.cur;
        var mode = drow.dataset.mode;
        var input = field.querySelector(".dinput");
        var affix = field.querySelector(".daffix");
        var dlabel = field.querySelector(".dlabel");
        var errEl = field.querySelector(".dfield__error");
        var summary = field.querySelector(".dfield__summary");
        var base = baseVal(cur);
        var kind = mode === "rate" ? "할인율" : "할인 가격";
        var pre = usdOn() ? (cur === "usd" ? "USD " : "KRW ") : "";
        dlabel.textContent = pre + kind;
        affix.textContent = mode === "rate" ? "%" : (cur === "usd" ? "$" : "₩");
        var inputWrap = input.closest(".input");
        if (base < 1 && condEditable()) {
          inputWrap.classList.add("input--disabled");
          input.placeholder = "기준 가격이 " + (cur === "usd" ? "$1" : "1원") + " 이상이면 사용할 수 있습니다.";
          if (summary) summary.hidden = true;
          if (submit) {   // 판매시작: 할인 ON인데 미입력(disabled placeholder) → 에러
            field.classList.add("is-error");
            if (errEl) errEl.textContent = mode === "rate" ? "할인율을 입력해 주세요." : "할인 가격을 입력해 주세요.";
            return false;
          }
          field.classList.remove("is-error");
          if (errEl) errEl.textContent = "";
          return true;
        }
        inputWrap.classList.remove("input--disabled");
        input.placeholder = mode === "rate" ? "할인율을 입력해 주세요." : "할인 가격을 입력해 주세요.";
        var empty = input.value.trim() === "";
        var v = num(input);
        var err = "";
        if (empty) { if (submit) err = mode === "rate" ? "할인율을 입력해 주세요." : "할인 가격을 입력해 주세요."; }
        else if (mode === "rate") { if (v > 100) err = "할인율은 100%를 초과할 수 없습니다."; }
        else { if (v >= base) err = "할인 가격은 기준 가격보다 낮아야 합니다."; }
        field.classList.toggle("is-error", !!err);
        if (errEl) errEl.textContent = err;
        var valid = !empty && !err;
        if (summary) {
          if (valid) {
            var salePrice, discAmt, rate;
            if (mode === "rate") { rate = v; discAmt = Math.round(base * v / 100); salePrice = base - discAmt; }
            else { salePrice = v; discAmt = base - v; rate = base > 0 ? Math.round(discAmt / base * 100) : 0; }
            var money = function (n) { return cur === "usd" ? "$" + dfmt(n) : dfmt(n) + "원"; };
            summary.querySelector(".dsum__price").textContent = money(salePrice);
            summary.querySelector(".dsum__rate").textContent = rate + "%";
            summary.querySelector(".dsum__detail").textContent = "기준가 " + money(base) + "에서 " + money(discAmt) + " 할인";
            summary.hidden = false;
          } else summary.hidden = true;
        }
        return valid || (empty && !submit);
      }
      function renderAll(submit) {
        var ok = renderField(krwField, submit);
        if (usdOn() && !renderField(usdField, submit)) ok = false;
        return ok;
      }
      function renderLabel() {
        var on = drow.classList.contains("is-on");
        if (condEditable()) { labelEl.textContent = "할인"; descEl.textContent = "기준 가격에 할인을 적용합니다."; }
        else { labelEl.textContent = "할인 설정"; descEl.textContent = on ? "설정된 할인은 변경할 수 없습니다." : "할인이 적용되지 않았습니다."; }
      }
      function updateAvail() {
        var locked = !condEditable();
        drow.classList.toggle("is-locked", locked);
        dsw.setAttribute("aria-disabled", locked ? "true" : "false");
        drow.classList.toggle("is-usd", !!usdOn());
      }
      dsw.addEventListener("click", function () {
        if (dsw.getAttribute("aria-disabled") === "true" || !condEditable()) return;
        var on = dsw.getAttribute("aria-checked") !== "true";
        dsw.setAttribute("aria-checked", on ? "true" : "false");
        drow.classList.toggle("is-on", on);
        renderLabel();
        if (on) renderAll(false);
      });
      function convertField(field, from, to) {
        if (!field || from === to) return;
        var input = field.querySelector(".dinput");
        var base = baseVal(field.dataset.cur);
        if (input.value.trim() === "" || base < 1) return;
        var v = num(input);
        var out = from === "price" && to === "rate" ? Math.round((base - v) / base * 100) : base - Math.round(base * v / 100);
        input.value = String(Math.max(0, out));
      }
      drow.querySelectorAll(".dtoggle__btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (!condEditable()) return;
          var from = drow.dataset.mode, to = btn.dataset.mode;
          if (from === to) return;
          convertField(krwField, from, to);
          if (usdOn()) convertField(usdField, from, to);
          drow.dataset.mode = to;
          drow.querySelectorAll(".dtoggle__btn").forEach(function (b) { b.classList.toggle("is-selected", b.dataset.mode === to); });
          renderAll(false);
          if (to === "price") drow.querySelectorAll(".dinput").forEach(formatComma);   // 가격 모드 전환 시 콤마 재적용
        });
      });
      drow.querySelectorAll(".dinput").forEach(function (input) { input.addEventListener("input", function () { renderAll(false); }); });
      cond.querySelectorAll('.price [data-base]').forEach(function (el) { el.addEventListener("input", function () { updateAvail(); renderAll(false); }); });

      // 할인 이름
      var dname = drow.querySelector(".dname");
      if (dname) {
        var nInput = dname.querySelector(".dname__input");
        var nCount = dname.querySelector(".input__count");
        var nClear = dname.querySelector(".dname__clear");
        var syncName = function () {
          var len = nInput.value.length;
          if (nCount) nCount.textContent = len + "/20";
          if (nClear) nClear.hidden = len === 0;
        };
        nInput.addEventListener("input", syncName);
        if (nClear) nClear.addEventListener("click", function () { nInput.value = ""; syncName(); nInput.focus(); });
        dname.querySelectorAll(".dchip").forEach(function (chip) {
          chip.addEventListener("click", function () {
            if (!condEditable()) return;
            nInput.value = chip.textContent.trim().slice(0, 20);
            syncName(); nInput.focus();
          });
        });
        syncName();
      }

      cond._updateDiscount = function () { updateAvail(); renderLabel(); renderAll(false); };
      cond._validateDiscount = function () { return (drow.classList.contains("is-on") && drow.offsetParent !== null) ? renderAll(true) : true; };
      updateAvail(); renderLabel(); renderAll(false);
    })();

    // ---- 쿠폰 ----
    (function () {
      var crow = cond.querySelector('.optrow[data-setting="coupon"]');
      if (!crow) return;
      var sw = crow.querySelector(".switch");
      var desc = crow.querySelector(".optrow__desc");
      cond._renderCoupon = function () {
        var setup = condEditable();
        var on = sw.getAttribute("aria-checked") === "true";
        sw.setAttribute("aria-disabled", setup ? "false" : "true");
        if (desc) desc.textContent = setup ? "결제 시 쿠폰 사용을 허용합니다."
          : (on ? "결제 시 쿠폰 사용이 허용되어 있습니다." : "결제 시 쿠폰 사용이 허용되지 않고 있습니다.");
      };
      sw.addEventListener("click", function () {
        if (sw.getAttribute("aria-disabled") === "true") return;
        sw.setAttribute("aria-checked", sw.getAttribute("aria-checked") === "true" ? "false" : "true");
        cond._renderCoupon();
      });
      cond._renderCoupon();
    })();

    // ---- 유효성 검사 (카드 단위) ----
    var fieldOf = function (el) { return el && el.closest(".field"); };
    var setErr = function (field, on) { if (field) field.classList.toggle("is-error", !!on); };
    cond.querySelectorAll('[data-cond-name], .price [data-base]').forEach(function (el) {
      el.addEventListener("input", function () { setErr(fieldOf(el), false); });
    });
    cond._validate = function () {
      var ok = true;
      var nm = cond.querySelector("[data-cond-name]");
      if (nm) { var nmok = nm.value.trim().length > 0; setErr(fieldOf(nm), !nmok); if (!nmok) ok = false; }
      cond.querySelectorAll('.price [data-base]').forEach(function (el) {
        if (el.offsetParent === null) { setErr(fieldOf(el), false); return; }
        var over = num(el) > 999999999;
        setErr(fieldOf(el), over);
        if (over) ok = false;
      });
      if (cond._validateDiscount && !cond._validateDiscount()) ok = false;
      return ok;
    };

    // ---- 상태 변경 핸들러(할인/쿠폰 재렌더) ----
    cond._onStatus = function () { if (cond._updateDiscount) cond._updateDiscount(); if (cond._renderCoupon) cond._renderCoupon(); };

    // ---- 다중: 공개/비공개 · 삭제 ----
    var vis = cond.querySelector(".cond__vis");
    if (vis) {
      vis.addEventListener("click", function () {
        var priv = cond.dataset.vis === "private";
        var now = priv ? "public" : "private";
        cond.dataset.vis = now;
        var use = vis.querySelector("use");
        var label = vis.querySelector(".cond__vis-label");
        if (now === "private") { if (use) use.setAttribute("href", "#i-eye-off"); if (label) label.textContent = "비공개"; vis.setAttribute("data-tip", "공개로 전환"); }
        else { if (use) use.setAttribute("href", "#i-eye"); if (label) label.textContent = "공개"; vis.setAttribute("data-tip", "비공개로 전환"); }
      });
    }
    var del = cond.querySelector(".cond__delete");
    if (del) del.addEventListener("click", function () { if (!isSetup()) return; deleteCondition(cond); });
    var copyBtn = cond.querySelector(".cond__copy");
    if (copyBtn) copyBtn.addEventListener("click", function () { if (!isSetup()) return; copyCondition(cond); });

    // ---- 핸들 드래그 정렬 (핸들에서만 시작) ----
    var handle = cond.querySelector(".cond__handle");
    if (handle) {
      handle.addEventListener("mousedown", function () { if (isSetup()) cond.setAttribute("draggable", "true"); });
      handle.addEventListener("mouseup", function () { cond.removeAttribute("draggable"); });
      cond.addEventListener("dragstart", function (e) {
        if (cond.getAttribute("draggable") !== "true") { e.preventDefault(); return; }   // 핸들 외 시작 차단
        draggingCard = cond;
        cond.classList.add("dragging");
        if (e.dataTransfer) { e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", ""); } catch (_) {} }
      });
      cond.addEventListener("dragend", function () {
        cond.classList.remove("dragging");
        cond.removeAttribute("draggable");
        draggingCard = null;
        if (section) flipCleanup(section, ".cond");
        updateMulti();
        if (window.renderPaymentPreview) window.renderPaymentPreview();   // 미리보기 패널에 새 순서 반영
      });
    }
  }

  // ===== 다중 판매조건 관리 =====
  function conds() { return section ? Array.prototype.slice.call(section.querySelectorAll(".cond")) : []; }
  function updateMulti() {
    var list = conds();
    var multi = list.length >= 2;
    if (section) section.classList.toggle("is-multi", multi);
    list.forEach(function (c) { c.classList.toggle("cond--multi", multi); });
    updateWaitlist();
    updateCollapseAll();
  }
  function anyOpen() { return conds().some(function (c) { return c.dataset.open === "true"; }); }
  function updateCollapseAll() {
    // 하나라도 열려 있을 때만 "모두 접기" 노출 (모두 접히면 버튼 숨김)
    if (section) section.classList.toggle("is-anyopen", anyOpen());
  }
  function deleteCondition(cond) {
    cond.remove();
    updateMulti();
  }
  // 복사: 원본 값 보존 + 바로 아래 삽입. 이름이 있으면 '-복사' 추가
  function copyCondition(cond) {
    if (!isSetup()) return;
    var clone = cond.cloneNode(true);
    // input 라이브 값 복사 (cloneNode는 속성만 복사 → 사용자가 입력한 .value는 별도 복사)
    var oin = cond.querySelectorAll("input"), cin = clone.querySelectorAll("input");
    oin.forEach(function (o, i) { if (cin[i]) cin[i].value = o.value; });
    clone.classList.remove("cond--multi");
    clone.dataset.open = "true";
    var cb = clone.querySelector(".cond__collapse");
    if (cb) { cb.setAttribute("aria-expanded", "true"); cb.setAttribute("aria-label", "접기"); }
    var idv = clone.querySelector(".cond__id-val"); if (idv) idv.textContent = String(Math.floor(100000 + Math.random() * 900000));
    clone.querySelectorAll(".is-error").forEach(function (e) { e.classList.remove("is-error"); });
    // 이름 + '-복사' (이름이 있을 때만)
    var oName = cond.querySelector("[data-cond-name]");
    var cName = clone.querySelector("[data-cond-name]");
    if (oName && cName && oName.value.trim()) {
      cName.value = oName.value + "-복사";
      var t = clone.querySelector(".cond__title"); if (t) t.textContent = cName.value;
      var tw = clone.querySelector(".cond__titlewrap"); if (tw) tw.setAttribute("data-tip", cName.value);
      var wrap = cName.closest(".input"); var cnt = wrap ? wrap.querySelector(".input__count") : null;
      if (cnt) cnt.textContent = cName.value.length + "/70";
    }
    cond.parentNode.insertBefore(clone, cond.nextSibling);   // 원본 바로 아래
    wireControls(clone);
    setupCond(clone);
    if (window.lkInitDates) window.lkInitDates(clone);
    applyOpenDefault();
    updateUsd();
    updateMulti();
    if (window.lkPreviewScrollToNew) window.lkPreviewScrollToNew("offer", clone);   // 미리보기: 복사된 판매조건으로 스크롤
  }
  function resetCond(c) {
    c.dataset.open = "true";
    c.classList.remove("cond--multi");
    c.removeAttribute("data-vis");
    var collapse = c.querySelector(".cond__collapse");
    if (collapse) { collapse.setAttribute("aria-expanded", "true"); collapse.setAttribute("aria-label", "접기"); }
    c.querySelectorAll('.price [data-base="krw"]').forEach(function (el) { el.value = ""; });
    c.querySelectorAll('.price [data-base="usd"]').forEach(function (el) { el.value = ""; });
    // 날짜 기본값(클론 한정)
    c.querySelectorAll('[data-d="open"]').forEach(function (el) { el.value = ""; });
    c.querySelectorAll('[data-d="due"]').forEach(function (el) { el.value = fmt(plus(30)); });
    c.querySelectorAll('[data-d="designated"]').forEach(function (el) { el.value = fmt(plus(7)); });
    c.querySelectorAll('[data-d="duration-end"]').forEach(function (el) { el.value = fmt(plus(30)); });
    c.querySelectorAll(".duration-days__input").forEach(function (el) { el.value = "7"; });
    // 수강 기간 프리셋 초기화: 30일(period) 선택
    c.querySelectorAll('.fset[data-setting="duration"] .fset__extra').forEach(function (ex) {
      ex.dataset.dmode = "period"; ex.dataset.startmode = "구매일";
      var presets = ex.querySelectorAll(".preset");
      presets.forEach(function (b, i) { b.classList.toggle("is-selected", i === 0); });
      var badge = ex.querySelector(".duration-badge"); if (badge) badge.textContent = "30일간";
      var from = ex.querySelector(".duration-from"); if (from) { from.dataset.value = "구매일"; var fv = from.querySelector(".lselect__value"); if (fv) fv.textContent = "구매일"; from.querySelectorAll(".lselect__opt").forEach(function (o, i) { o.classList.toggle("is-selected", i === 0); }); }
    });
    var nm = c.querySelector("[data-cond-name]"); if (nm) nm.value = "";
    var tt = c.querySelector(".cond__title"); if (tt) tt.textContent = "판매 조건";
    var tw = c.querySelector(".cond__titlewrap"); if (tw) tw.setAttribute("data-tip", "판매 조건");
    var nameInput2 = c.querySelector("[data-cond-name]");
    if (nameInput2 && nameInput2.closest(".input")) { var nc = nameInput2.closest(".input").querySelector(".input__count"); if (nc) nc.textContent = "0/70"; }
    c.querySelectorAll(".fset").forEach(function (f) { f.classList.remove("is-on"); var s = f.querySelector(".switch"); if (s) s.setAttribute("aria-checked", "false"); });
    var drow = c.querySelector(".optrow--discount");
    if (drow) {
      drow.classList.remove("is-on", "is-usd");
      drow.dataset.mode = "price";
      var ds = drow.querySelector(".switch"); if (ds) ds.setAttribute("aria-checked", "false");
      drow.querySelectorAll(".dinput").forEach(function (i) { i.value = ""; });
      drow.querySelectorAll(".dtoggle__btn").forEach(function (b) { b.classList.toggle("is-selected", b.dataset.mode === "price"); });
      var dn = drow.querySelector(".dname__input"); if (dn) dn.value = "";
      var dnc = drow.querySelector(".dname .input__count"); if (dnc) dnc.textContent = "0/20";
      var dncl = drow.querySelector(".dname__clear"); if (dncl) dncl.hidden = true;
    }
    var cs = c.querySelector('.optrow[data-setting="coupon"] .switch'); if (cs) cs.setAttribute("aria-checked", "true");
    c.querySelectorAll(".is-error").forEach(function (e) { e.classList.remove("is-error"); });
    var idv = c.querySelector(".cond__id-val"); if (idv) idv.textContent = String(Math.floor(100000 + Math.random() * 900000));
  }
  function addCondition() {
    if (!section) return;
    var tmpl = section.querySelector(".cond");
    var addBtn = section.querySelector(".addopt");
    if (!tmpl || !addBtn) return;
    var clone = tmpl.cloneNode(true);
    resetCond(clone);
    if (isSetup()) clone.removeAttribute("data-born"); else clone.dataset.born = "selling";   // 판매 시작 후 추가분은 편집 가능
    section.insertBefore(clone, addBtn);
    wireControls(clone);
    setupCond(clone);
    if (window.lkInitDates) window.lkInitDates(clone);
    applyOpenDefault();
    updateUsd();
    updateMulti();
    if (window.lkPreviewScrollToNew) window.lkPreviewScrollToNew("offer", clone);   // 미리보기: 새 판매조건으로 스크롤
  }
  var addBtn = section ? section.querySelector(".addopt") : null;
  if (addBtn) addBtn.addEventListener("click", addCondition);
  var collapseAllBtn = section ? section.querySelector(".psection__collapseall") : null;
  if (collapseAllBtn) collapseAllBtn.addEventListener("click", function () {
    conds().forEach(function (c) {
      var cb = c.querySelector(".cond__collapse");
      if (cb && c.dataset.open === "true") cb.click();   // 열린 카드 모두 접기
    });
    updateCollapseAll();
  });

  // ===== 핸들 드래그 정렬 (카드 단위 재정렬) =====
  // ===== 드래그 정렬 부드럽게 (FLIP) — 재배치 직전/직후 위치차를 transform 트랜지션으로 보간 =====
  // 드래그 중인 요소는 제외(커서/고스트가 따라감), 밀려나는 형제들만 부드럽게 이동
  function flipReorder(container, selector, dragged, doMove) {
    var items = Array.prototype.slice.call(container.querySelectorAll(selector)).filter(function (el) { return el !== dragged; });
    var rects = items.map(function (el) { return el.getBoundingClientRect(); });
    doMove();
    var anim = [];
    items.forEach(function (el, i) {
      var n = el.getBoundingClientRect();
      var dx = rects[i].left - n.left, dy = rects[i].top - n.top;
      if (dx || dy) { el.style.transition = "none"; el.style.transform = "translate(" + dx + "px," + dy + "px)"; anim.push(el); }
    });
    if (!anim.length) return;
    container.getBoundingClientRect();   // 강제 reflow로 시작 위치 확정
    requestAnimationFrame(function () {
      anim.forEach(function (el) { el.style.transition = "transform .18s cubic-bezier(.2,0,0,1)"; el.style.transform = ""; });
    });
  }
  function flipCleanup(container, selector) {
    container.querySelectorAll(selector).forEach(function (el) { el.style.transition = ""; el.style.transform = ""; });
  }

  var draggingCard = null;
  function getDragAfterY(y) {
    var els = conds().filter(function (c) { return !c.classList.contains("dragging"); });
    var closest = null, closestOffset = -Infinity;
    els.forEach(function (el) {
      var box = el.getBoundingClientRect();
      var offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closestOffset) { closestOffset = offset; closest = el; }
    });
    return closest;
  }
  if (section) {
    section.addEventListener("dragover", function (e) {
      if (!draggingCard) return;
      e.preventDefault();
      var after = getDragAfterY(e.clientY);
      flipReorder(section, ".cond", draggingCard, function () {
        if (after) { if (after !== draggingCard) section.insertBefore(draggingCard, after); }
        else { var addB = section.querySelector(".addopt"); if (addB) section.insertBefore(draggingCard, addB); }   // 맨 아래(+버튼 위)
      });
    });
    section.addEventListener("drop", function (e) { e.preventDefault(); });
  }

  // ===== 판매 시작 유효성 검사 (보이는 카드만) =====
  // 오류 발생 시: 첫 오류로 스크롤 앵커링 + 오류가 든 닫힌 아코디언(판매조건/추가구성 카드·섹션·무료설정) 펼치기
  function openErrAncestors(el) {
    var ms = el.closest(".moresetup");
    if (ms && !ms.classList.contains("is-open")) { var a = ms.querySelector(".accordion"); if (a) a.click(); }
    var fs = el.closest(".free-setup");
    if (fs && !fs.classList.contains("is-open")) { var fa = fs.querySelector(".accordion"); if (fa) fa.click(); }
    var mc = el.closest(".mcard");
    if (mc && mc.dataset.open !== "true") { var mcb = mc.querySelector(".mcard__collapse"); if (mcb) mcb.click(); }
    var cd = el.closest(".cond");
    if (cd && cd.dataset.open !== "true") { var cb = cd.querySelector(".cond__collapse"); if (cb) cb.click(); }
  }
  var ERR_SEL = '.cond .field.is-error, .cond .dfield.is-error, .fset[data-setting="qty"] .field-sm.is-error, .moresetup .mcard__namefield.is-error, .moresetup .mitem__cell--name.is-error';
  function anchorFirstError() {
    var errs = Array.prototype.slice.call(document.querySelectorAll(ERR_SEL));
    if (!errs.length) return;
    errs.forEach(openErrAncestors);                          // 오류가 든 아코디언은 모두 펼침
    var first = errs[0];                                      // DOM 순서상 가장 위 오류로 앵커
    requestAnimationFrame(function () {                       // 아코디언 펼친 뒤 레이아웃 확정되면 스크롤
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      var inp = first.querySelector(".input__el, .dinput, input, textarea");
      if (inp && inp.focus) inp.focus({ preventScroll: true });
    });
  }
  var VALIDATE_ON_START = false;   // 일단 판매 시작 유효성 검사 미시행 (true 로 바꾸면 재활성)
  document.addEventListener("click", function (e) {
    var start = e.target.closest && e.target.closest('[data-act="start"]');
    if (!start || !VALIDATE_ON_START) return;   // 검사 OFF면 그냥 통과 → 셸이 판매 시작 다이얼로그 오픈
    var ok = true;
    conds().forEach(function (cond) {
      if (cond.offsetParent === null) return;
      if (cond._validate && !cond._validate()) ok = false;
    });
    if (window.validatePaymentMore && !window.validatePaymentMore()) ok = false;   // 추가구성 이름·아이템 이름 필수
    // 수량 제한 ON + 최대수량 미입력 (유료·무료, 보이는 것만)
    document.querySelectorAll('.fset[data-setting="qty"]').forEach(function (f) {
      var fsm = f.querySelector(".field-sm");
      if (f.offsetParent === null || !f.classList.contains("is-on")) { if (fsm) fsm.classList.remove("is-error"); return; }
      var inp = f.querySelector(".field-sm .input__el");
      var empty = !inp || inp.value.trim() === "";
      if (fsm) fsm.classList.toggle("is-error", empty);
      if (empty) ok = false;
    });
    if (!ok) {
      e.stopPropagation(); e.preventDefault();
      anchorFirstError();
    }
  }, true);
  // 최대 수량 입력 시 에러 해제 (위임 — 클론 카드 포함)
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains("input__el")) {
      var fsm = t.closest(".field-sm");
      if (fsm) fsm.classList.remove("is-error");
    }
  });

  // ===== 숫자 input 천 단위 콤마 (가격·수량·할인가) — 입력 중 실시간, 캐럿 보존 =====
  // 값 읽기는 numEl이 숫자만 추출하므로 콤마 무관. 할인율(%)·수강기간 일수·시간/날짜는 제외.
  var COMMA_SEL = '.price [data-base], .optrow--discount .dinput, .fset[data-setting="qty"] .field-sm .input__el, .mitem__price, .mitem__priceusd, .mitem__qty';
  function formatComma(input) {
    var raw = input.value;
    var digits = raw.replace(/[^0-9]/g, "");
    var formatted = digits === "" ? "" : parseInt(digits, 10).toLocaleString("en-US");
    if (formatted === raw) return;
    var focused = document.activeElement === input;
    var digitsBefore = focused ? raw.slice(0, input.selectionStart || 0).replace(/[^0-9]/g, "").length : 0;
    input.value = formatted;
    if (focused) {
      var pos = 0, seen = 0;
      while (pos < formatted.length && seen < digitsBefore) { var c = formatted.charCodeAt(pos); if (c >= 48 && c <= 57) seen++; pos++; }
      try { input.setSelectionRange(pos, pos); } catch (e) {}
    }
  }
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || !t.matches || !t.matches(COMMA_SEL)) return;
    if (t.matches(".dinput")) { var drow = t.closest(".optrow--discount"); if (drow && drow.dataset.mode === "rate") return; }   // 할인율(%) 모드 제외
    formatComma(t);
  });
  document.querySelectorAll(COMMA_SEL).forEach(formatComma);   // 진입 시 기존 값 포맷

  // ===== 필수항목 완료(completion) — "판매 시작 가능 여부"를 비파괴적으로 평가해 셸 인디케이터에 반영 =====
  // 위 판매시작 검증과 같은 술어를 쓰되, 에러 클래스/메시지는 건드리지 않는다(읽기 전용).
  function condComplete(cond) {
    if (cond.offsetParent === null) return true;          // 숨김 카드(무료 모드 등)는 제외 — 검증과 동일
    var nm = cond.querySelector("[data-cond-name]");
    if (nm && nm.value.trim().length === 0) return false; // 이름 필수
    var ok = true;
    cond.querySelectorAll('.price [data-base]').forEach(function (el) {  // 기준 가격 한도
      if (el.offsetParent === null) return;
      if (numEl(el) > 999999999) ok = false;
    });
    if (!ok) return false;
    var drow = cond.querySelector(".optrow--discount");                  // 할인 ON & 보임 → 유효 입력 필요
    if (drow && drow.classList.contains("is-on") && drow.offsetParent !== null) {
      var p = cond.querySelector(".price");
      var usdOn = !!(p && p.dataset.usd === "true");
      var mode = drow.dataset.mode;
      var checkD = function (cur) {
        var input = drow.querySelector('.dfield[data-cur="' + cur + '"] .dinput');
        if (!input) return true;
        var base = numEl(cond.querySelector('.price [data-base="' + cur + '"]'));
        if (base < 1) return false;                       // 기준가<1 → 할인 입력 불가 = 미완료
        if (input.value.trim() === "") return false;
        var v = numEl(input);
        return mode === "rate" ? v <= 100 : v < base;
      };
      if (!checkD("krw")) return false;
      if (usdOn && !checkD("usd")) return false;
    }
    return true;
  }
  function evalComplete() {
    var ok = true;
    conds().forEach(function (cond) { if (!condComplete(cond)) ok = false; });
    document.querySelectorAll(".moresetup .mcard").forEach(function (card) {  // 추가구성 이름·아이템 이름(접힘 포함)
      var nm = card.querySelector(".mcard__name");
      if (nm && nm.value.trim().length === 0) ok = false;
      card.querySelectorAll(".mitem").forEach(function (it) {
        var ni = it.querySelector(".mitem__name");
        if (ni && ni.value.trim().length === 0) ok = false;
      });
    });
    document.querySelectorAll('.fset[data-setting="qty"]').forEach(function (f) {  // 수량 제한 ON + 최대수량(보이는 것만)
      if (f.offsetParent === null || !f.classList.contains("is-on")) return;
      var inp = f.querySelector(".field-sm .input__el");
      if (!inp || inp.value.trim() === "") ok = false;
    });
    return ok;
  }
  var _lastComplete = null, _completeTimer = null;
  function syncCompletion() {
    var done = evalComplete();
    if (done === _lastComplete) return;                   // 값이 바뀔 때만 셸 render (헤더 리바인딩 최소화)
    _lastComplete = done;
    if (window.ProductShell && window.ProductShell.setCompletion) window.ProductShell.setCompletion("payment", done);
  }
  function scheduleCompletion() {                          // 동기 핸들러(토글/추가 등) 완료 후 DOM 안정 상태에서 평가
    if (_completeTimer) return;
    _completeTimer = setTimeout(function () { _completeTimer = null; syncCompletion(); }, 0);
  }
  document.addEventListener("input", scheduleCompletion);
  document.addEventListener("change", scheduleCompletion);
  document.addEventListener("click", scheduleCompletion);
  window.syncPaymentCompletion = syncCompletion;          // 명시 호출용(상태 변경/저장)

  // ===== 추가 구성 (moresetup) — 아코디언 + 카드/아이템 추가·복사·삭제 =====
  (function moresetup() {
    var root = document.querySelector(".moresetup");
    if (!root) return;
    var cardsWrap = root.querySelector(".moresetup__cards");
    var addBtn = root.querySelector(".moresetup__add");
    var cardTmpl = root.querySelector(".mcard-template");
    var itemTmpl = root.querySelector(".mitem-template");
    var acc = root.querySelector(".accordion");
    var rid = function () { return String(Math.floor(100000 + Math.random() * 900000)); };
    var isSetupNow = function () { return (document.body.dataset.status || "설정중") === "설정중"; };
    function updateEmpty() { root.classList.toggle("is-empty", cardsWrap.children.length === 0); }
    // USD 사용 → 가격 컬럼 KRW/USD 분리(4컬럼)
    function applyUsd() {
      var on = !!(document.querySelector(".price") && document.querySelector(".price").dataset.usd === "true");
      root.querySelectorAll(".mtable").forEach(function (t) { t.classList.toggle("is-usd", on); });
      root.querySelectorAll(".mtable__th--krw .mtable__th-label").forEach(function (l) { l.textContent = on ? "KRW 가격" : "가격"; });
      root.querySelectorAll(".mcard").forEach(function (c) { if (c._updateShadow) requestAnimationFrame(c._updateShadow); });
    }
    window.updatePaymentMoreUsd = applyUsd;

    // 판매 시작 검증: 추가구성 이름 + 아이템 이름 필수. 에러 시 접힌 카드 펼침
    window.validatePaymentMore = function () {
      var ok = true;
      root.querySelectorAll(".mcard").forEach(function (card) {
        var bad = false;
        var nf = card.querySelector(".mcard__namefield");
        var nm = card.querySelector(".mcard__name");
        if (nm) { var nok = nm.value.trim().length > 0; if (nf) nf.classList.toggle("is-error", !nok); if (!nok) { ok = false; bad = true; } }
        card.querySelectorAll(".mitem").forEach(function (it) {
          var cell = it.querySelector(".mitem__cell--name");
          var ni = it.querySelector(".mitem__name");
          if (cell && ni) { var iok = ni.value.trim().length > 0; cell.classList.toggle("is-error", !iok); if (!iok) { ok = false; bad = true; } }
        });
        if (bad && card.dataset.open !== "true") { var cb = card.querySelector(".mcard__collapse"); if (cb) cb.click(); }
      });
      return ok;
    };

    // ---- 드래그 정렬 (카드 / 아이템, 핸들에서만) ----
    var dragCard = null, dragItem = null;
    function afterByY(list, y) {
      var closest = null, off = -Infinity;
      list.forEach(function (el) {
        var b = el.getBoundingClientRect(); var o = y - b.top - b.height / 2;
        if (o < 0 && o > off) { off = o; closest = el; }
      });
      return closest;
    }
    cardsWrap.addEventListener("dragover", function (e) {
      if (!dragCard) return;
      e.preventDefault();
      var after = afterByY(Array.prototype.slice.call(cardsWrap.querySelectorAll(".mcard")).filter(function (c) { return c !== dragCard; }), e.clientY);
      flipReorder(cardsWrap, ".mcard", dragCard, function () {
        if (after) cardsWrap.insertBefore(dragCard, after); else cardsWrap.appendChild(dragCard);
      });
    });
    cardsWrap.addEventListener("drop", function (e) { if (dragCard) e.preventDefault(); });

    if (acc) acc.addEventListener("click", function () {
      var open = !root.classList.contains("is-open");
      root.classList.toggle("is-open", open);
      acc.setAttribute("aria-expanded", open ? "true" : "false");
    });

    // ---- 아이템 ----
    function closeAllItemMenus() { document.querySelectorAll(".mitem__menu").forEach(function (m) { m.hidden = true; }); }
    document.addEventListener("click", closeAllItemMenus);
    function copyItem(item) {
      var clone = item.cloneNode(true);
      var oin = item.querySelectorAll("input"), cin = clone.querySelectorAll("input");
      oin.forEach(function (o, i) { if (cin[i]) cin[i].value = o.value; });
      var on = item.querySelector(".mitem__name"), cn = clone.querySelector(".mitem__name");
      if (on && cn && on.value.trim()) cn.value = on.value + "-복사";
      clone.removeAttribute("data-id");     // 새 ID
      clone.removeAttribute("data-born");   // 새 아이템(현재 상태 기준) — 판매중이면 편집 가능
      var m = clone.querySelector(".mitem__menu"); if (m) m.hidden = true;
      item.parentNode.insertBefore(clone, item.nextSibling);
      setupItem(clone);
      var w = cn && cn.closest(".input"); var cc = w ? w.querySelector(".input__count") : null;
      if (cc && cn) cc.textContent = cn.value.length + "/70";
      var card = clone.closest(".mcard");
      if (card && card._updateShadow) requestAnimationFrame(card._updateShadow);
    }
    function setupItem(item) {
      if (item._setup) return; item._setup = true;
      if (!item.dataset.id) item.dataset.id = rid();
      if (!item.dataset.born) item.dataset.born = isSetupNow() ? "setup" : "selling";   // 판매시작 후 추가분(selling)은 잠기지 않음
      var name = item.querySelector(".mitem__name");
      var w = name && name.closest(".input"); var cnt = w ? w.querySelector(".input__count") : null;
      if (name) name.addEventListener("input", function () { if (cnt) cnt.textContent = name.value.length + "/70"; var cell = name.closest(".mitem__cell"); if (cell) cell.classList.remove("is-error"); });
      var vis = item.querySelector(".mitem__vis");
      if (vis) vis.addEventListener("click", function () {
        var priv = item.dataset.vis === "private";
        item.dataset.vis = priv ? "public" : "private";
        var use = vis.querySelector("use");
        if (use) use.setAttribute("href", priv ? "#i-eye" : "#i-eye-off");
        vis.setAttribute("aria-label", priv ? "공개" : "비공개");
        vis.setAttribute("data-tip", priv ? "비공개로 전환" : "공개로 전환");
      });
      // 케밥 메뉴 (복사 / 삭제 / ID 복사)
      var kebab = item.querySelector(".mitem__kebabbtn");
      var menu = item.querySelector(".mitem__menu");
      if (kebab && menu) {
        kebab.addEventListener("click", function (e) {
          e.stopPropagation();
          var open = menu.hidden;
          closeAllItemMenus();
          menu.hidden = !open;
        });
        menu.addEventListener("click", function (e) { e.stopPropagation(); });
        menu.querySelectorAll(".mitem__mi").forEach(function (mi) {
          mi.addEventListener("click", function () {
            menu.hidden = true;
            var act = mi.dataset.act;
            if (act === "delete") { var c = item.closest(".mcard"); item.remove(); if (c && c._updateShadow) requestAnimationFrame(c._updateShadow); }
            else if (act === "copy") copyItem(item);
            else if (act === "idcopy") {
              if (navigator.clipboard) navigator.clipboard.writeText(item.dataset.id || "").catch(function () {});
              if (window.ProductShell && window.ProductShell.showToast) window.ProductShell.showToast("ID가 복사되었습니다.");
            }
          });
        });
      }
      // 아이템 드래그 정렬 (핸들에서만, 같은 카드 내)
      var ih = item.querySelector(".mitem__handle");
      if (ih) {
        ih.addEventListener("mousedown", function () { item.setAttribute("draggable", "true"); });
        ih.addEventListener("mouseup", function () { item.removeAttribute("draggable"); });
        item.addEventListener("dragstart", function (e) {
          if (item.getAttribute("draggable") !== "true") { e.preventDefault(); return; }
          e.stopPropagation();   // 카드 드래그로 전파 방지
          dragItem = item; item.classList.add("dragging");
          if (e.dataTransfer) { e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", ""); } catch (_) {} }
        });
        item.addEventListener("dragend", function (e) { e.stopPropagation(); item.classList.remove("dragging"); item.removeAttribute("draggable"); dragItem = null; var ib = item.parentNode; if (ib) flipCleanup(ib, ".mitem"); if (window.renderPaymentPreview) window.renderPaymentPreview(); });
      }
    }
    function addItem(mcard) {
      var node = itemTmpl.content.firstElementChild.cloneNode(true);
      mcard.querySelector(".mtable__body").appendChild(node);
      setupItem(node);
      if (mcard._updateShadow) requestAnimationFrame(mcard._updateShadow);
      return node;
    }

    // ---- 카드 ----
    function setupMcard(mcard) {
      if (mcard._setup) return; mcard._setup = true;
      var summaryEl = mcard.querySelector(".mcard__summary");
      function renderSummary() {
        if (!summaryEl) return;
        var h = "";
        mcard.querySelectorAll(".mitem__name").forEach(function (inp) {
          var v = (inp.value.trim() || "아이템 이름").replace(/</g, "&lt;");
          h += '<span class="pbadge">' + v + "</span>";
        });
        summaryEl.innerHTML = h;
      }
      var collapse = mcard.querySelector(".mcard__collapse");
      if (collapse) collapse.addEventListener("click", function () {
        var open = mcard.dataset.open !== "true";
        if (!open) renderSummary();
        mcard.dataset.open = open ? "true" : "false";
        collapse.setAttribute("aria-expanded", open ? "true" : "false");
        collapse.setAttribute("aria-label", open ? "접기" : "펼치기");
      });
      // 이름 → 타이틀/툴팁/글자수
      var name = mcard.querySelector(".mcard__name");
      var titleEl = mcard.querySelector(".mcard__title");
      var titleWrap = mcard.querySelector(".mcard__titlewrap");
      var nameCount = name && name.closest(".input") ? name.closest(".input").querySelector(".input__count") : null;
      if (name) name.addEventListener("input", function () {
        var v = name.value.trim() || "추가 구성";
        if (titleEl) titleEl.textContent = v;
        if (titleWrap) titleWrap.setAttribute("data-tip", v);
        if (nameCount) nameCount.textContent = name.value.length + "/70";
        var nf = mcard.querySelector(".mcard__namefield"); if (nf) nf.classList.remove("is-error");
      });
      // 필수/선택
      mcard.querySelectorAll(".mseg__btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          mcard.dataset.req = btn.dataset.req;
          mcard.querySelectorAll(".mseg__btn").forEach(function (b) { b.classList.toggle("is-selected", b.dataset.req === btn.dataset.req); });
        });
      });
      // 공개/비공개
      var vis = mcard.querySelector(".mcard__vis");
      if (vis) vis.addEventListener("click", function () {
        var priv = mcard.dataset.vis === "private";
        mcard.dataset.vis = priv ? "public" : "private";
        var use = vis.querySelector("use");
        var label = vis.querySelector(".cond__vis-label");
        if (priv) { if (use) use.setAttribute("href", "#i-eye"); if (label) label.textContent = "공개"; vis.setAttribute("data-tip", "비공개로 전환"); }
        else { if (use) use.setAttribute("href", "#i-eye-off"); if (label) label.textContent = "비공개"; vis.setAttribute("data-tip", "공개로 전환"); }
      });
      // ID
      var idBtn = mcard.querySelector(".mcard__id");
      var idVal = idBtn && idBtn.querySelector(".mcard__id-val");
      if (idVal && !idVal.textContent) idVal.textContent = rid();
      if (idBtn) idBtn.addEventListener("click", function () {
        if (navigator.clipboard && idVal) navigator.clipboard.writeText(idVal.textContent).catch(function () {});
        if (window.ProductShell && window.ProductShell.showToast) window.ProductShell.showToast("ID가 복사되었습니다.");
      });
      // 아이템 추가 / 복사 / 삭제
      var additem = mcard.querySelector(".mtable__additem");
      if (additem) additem.addEventListener("click", function () { addItem(mcard); });
      var copyBtn = mcard.querySelector(".mcard__copy");
      if (copyBtn) copyBtn.addEventListener("click", function () { copyMcard(mcard); });
      var del = mcard.querySelector(".mcard__delete");
      if (del) del.addEventListener("click", function () { mcard.remove(); updateEmpty(); });
      mcard.querySelectorAll(".mitem").forEach(setupItem);
      // 헤더 ⓘ 툴팁 — overflow 밖(body fixed) 노출
      mcard.querySelectorAll(".mhint[data-tip]").forEach(function (h) {
        h.addEventListener("mouseenter", function () {
          var tip = document.createElement("div");
          tip.className = "mhint-pop";
          tip.textContent = h.getAttribute("data-tip");
          document.body.appendChild(tip);
          var r = h.getBoundingClientRect();
          tip.style.left = Math.round(r.left) + "px";
          tip.style.top = Math.round(r.bottom + 6) + "px";
          h._pop = tip;
        });
        h.addEventListener("mouseleave", function () { if (h._pop) { h._pop.remove(); h._pop = null; } });
      });
      // 헤더/아이템 가로 스크롤 동기화 + 가려진 영역 그림자
      var table = mcard.querySelector(".mtable");
      function updateShadow() {
        if (!table) return;
        var sc = table.querySelector(".mtable__headscroll") || table.querySelector(".mtable__scroll");
        if (!sc) return;
        var max = sc.scrollWidth - sc.clientWidth;
        table.classList.toggle("is-scroll-left", sc.scrollLeft > 1);
        table.classList.toggle("is-scroll-right", sc.scrollLeft < max - 1);
      }
      mcard._updateShadow = updateShadow;
      if (table) {
        table.addEventListener("scroll", function (e) {   // scroll은 버블 안 함 → capture
          var t = e.target;
          if (!t.classList || !t.classList.contains("mtable__scroll")) return;
          var x = t.scrollLeft;
          table.querySelectorAll(".mtable__scroll").forEach(function (s) { if (s !== t && s.scrollLeft !== x) s.scrollLeft = x; });
          updateShadow();
        }, true);
        window.addEventListener("resize", updateShadow);
        requestAnimationFrame(updateShadow);
      }
      // 카드 드래그 정렬 (핸들에서만)
      var mh = mcard.querySelector(".mcard__handle");
      if (mh) {
        mh.addEventListener("mousedown", function () { mcard.setAttribute("draggable", "true"); });
        mh.addEventListener("mouseup", function () { mcard.removeAttribute("draggable"); });
        mcard.addEventListener("dragstart", function (e) {
          if (mcard.getAttribute("draggable") !== "true") { e.preventDefault(); return; }
          dragCard = mcard; mcard.classList.add("dragging");
          if (e.dataTransfer) { e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", ""); } catch (_) {} }
        });
        mcard.addEventListener("dragend", function () { mcard.classList.remove("dragging"); mcard.removeAttribute("draggable"); dragCard = null; flipCleanup(cardsWrap, ".mcard"); if (window.renderPaymentPreview) window.renderPaymentPreview(); });
      }
      // 아이템 드래그 정렬 컨테이너 (이 카드 body)
      var ibody = mcard.querySelector(".mtable__body");
      if (ibody) {
        ibody.addEventListener("dragover", function (e) {
          if (!dragItem || dragItem.parentNode !== ibody) return;
          e.preventDefault();
          var after = afterByY(Array.prototype.slice.call(ibody.querySelectorAll(".mitem")).filter(function (it) { return it !== dragItem; }), e.clientY);
          flipReorder(ibody, ".mitem", dragItem, function () {
            if (after) ibody.insertBefore(dragItem, after); else ibody.appendChild(dragItem);
          });
        });
        ibody.addEventListener("drop", function (e) { if (dragItem) e.preventDefault(); });
      }
      applyUsd();   // 현재 USD 사용 상태 반영(KRW/USD 컬럼)
    }
    function syncMcard(card) {
      var name = card.querySelector(".mcard__name");
      if (name) {
        var v = name.value.trim() || "추가 구성";
        var t = card.querySelector(".mcard__title"); if (t) t.textContent = v;
        var tw = card.querySelector(".mcard__titlewrap"); if (tw) tw.setAttribute("data-tip", v);
        var w = name.closest(".input"); var nc = w ? w.querySelector(".input__count") : null;
        if (nc) nc.textContent = name.value.length + "/70";
      }
      card.querySelectorAll(".mitem__name").forEach(function (inp) {
        var w = inp.closest(".input"); var nc = w ? w.querySelector(".input__count") : null;
        if (nc) nc.textContent = inp.value.length + "/70";
      });
    }
    function addCard() {
      var card = cardTmpl.content.firstElementChild.cloneNode(true);
      cardsWrap.appendChild(card);
      setupMcard(card);
      addItem(card);   // 기본 아이템 1개
      var idv = card.querySelector(".mcard__id-val"); if (idv) idv.textContent = rid();
      updateEmpty();
      if (window.lkPreviewScrollToNew) window.lkPreviewScrollToNew("more", card);   // 미리보기: 새 추가구성으로 스크롤
    }
    function copyMcard(mcard) {
      var clone = mcard.cloneNode(true);   // 판매중에도 복사 가능
      var oin = mcard.querySelectorAll("input"), cin = clone.querySelectorAll("input");
      oin.forEach(function (o, i) { if (cin[i]) cin[i].value = o.value; });
      clone.dataset.open = "true";
      // 복사된 카드의 아이템은 새 아이템 — 현재 상태 기준(판매중이면 편집 가능)
      clone.querySelectorAll(".mitem").forEach(function (it) { it.removeAttribute("data-id"); it.removeAttribute("data-born"); });
      var on = mcard.querySelector(".mcard__name"), cn = clone.querySelector(".mcard__name");
      if (on && cn && on.value.trim()) cn.value = on.value + "-복사";
      var oI = mcard.querySelectorAll(".mitem__name"), cI = clone.querySelectorAll(".mitem__name");
      oI.forEach(function (o, i) { if (cI[i] && o.value.trim()) cI[i].value = o.value + "-복사"; });
      var idv = clone.querySelector(".mcard__id-val"); if (idv) idv.textContent = rid();
      mcard.parentNode.insertBefore(clone, mcard.nextSibling);
      setupMcard(clone);
      syncMcard(clone);
      updateEmpty();
      if (window.lkPreviewScrollToNew) window.lkPreviewScrollToNew("more", clone);   // 미리보기: 복사된 추가구성으로 스크롤
    }
    if (addBtn) addBtn.addEventListener("click", addCard);
    cardsWrap.querySelectorAll(".mcard").forEach(setupMcard);
    updateEmpty();
  })();

  // ===== 우측 미리보기 패널 — 좌측 설정 반영 =====
  (function preview() {
    var offerEl = document.querySelector(".ppv__offer");
    var moreEl = document.querySelector(".ppv__more");
    var prodEl = document.querySelector(".ppv__product");
    if (!offerEl) return;
    var pvSelected = 0;
    var num = function (el) { return el ? (parseInt((el.value || "").replace(/[^0-9]/g, ""), 10) || 0) : 0; };
    var fmt = function (n) { return n.toLocaleString("en-US"); };
    var shortY = function (s) { return (s && s.length >= 4) ? s.slice(2) : s; };
    var esc = function (s) { return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); };

    // 전역 가격 옵션 (인라인 설정): USD 사용·노출순서, 월 할부
    function gPrice() {
      var g = { usdFirst: false, install: false, months: 0 };
      var sw = document.querySelector('.setup-row[data-setting="krwusd"] .switch');
      if (sw && sw.getAttribute("aria-checked") === "true") {
        var r = document.querySelector('.setup-row[data-setting="krwusd"] .radio.is-checked .radio__label');
        g.usdFirst = !!(r && /USD/.test(r.textContent));
      }
      var isw = document.querySelector('.setup-row[data-setting="installment"] .switch');
      if (isw && isw.getAttribute("aria-checked") === "true") {
        g.install = true;
        g.months = parseInt(((document.querySelector('.setup-row[data-setting="installment"] .lselect__value') || {}).textContent) || "", 10) || 0;
      }
      return g;
    }
    function money(cur, n) { return cur === "usd" ? "$" + fmt(n) : fmt(n) + "원"; }
    function amtUnit(cur, n, prefix) {
      prefix = prefix || "";
      return cur === "usd"
        ? '<span class="pvoffer__amt">' + prefix + "$" + fmt(n) + "</span>"
        : '<span class="pvoffer__amt">' + prefix + fmt(n) + '</span><span class="pvoffer__unit">원</span>';
    }

    function offerData(scope, isFree, g) {
      var d = { cur: g.usdFirst ? "usd" : "krw", install: g.install, months: g.months };
      d.name = isFree ? "판매 조건" : ((((scope.querySelector("[data-cond-name]") || {}).value) || "").trim() || "판매 조건");
      d.showName = isFree ? true : !!scope.querySelector(".checkrow .checkbox--checked");   // '가격 영역에 이름 표시'
      var baseEl = isFree ? null : scope.querySelector('.price [data-base="' + d.cur + '"]');
      d.base = isFree ? 0 : num(baseEl);
      d.baseEmpty = !isFree && !(baseEl && baseEl.value.trim());   // 기준 가격 미입력 → 미리보기에 "-" 표시
      d.hasDisc = false; d.rate = 0; d.sale = d.base; d.discName = "";
      if (!isFree) {
        var drow = scope.querySelector(".optrow--discount");
        if (drow && drow.classList.contains("is-on")) {
          var di = drow.querySelector('.dfield[data-cur="' + d.cur + '"] .dinput');
          var dv = num(di);
          if (di && di.value.trim() && d.base >= 1) {
            if (drow.dataset.mode === "rate") { if (dv <= 100) { d.rate = dv; d.sale = d.base - Math.round(d.base * dv / 100); d.hasDisc = true; } }
            else { if (dv < d.base) { d.sale = dv; d.rate = Math.round((d.base - dv) / d.base * 100); d.hasDisc = true; } }
          }
          d.discName = (((drow.querySelector(".dname__input") || {}).value) || "").trim();
        }
      }
      var qty = scope.querySelector('.fset[data-setting="qty"]');
      d.qty = (qty && qty.classList.contains("is-on")) ? num(qty.querySelector(".fset__extra .input__el")) : null;
      var p = scope.querySelector('.fset[data-setting="period"]');
      d.periodHasTime = false;
      if (p && p.classList.contains("is-on")) {
        var openV = ((p.querySelector('[data-d="open"]') || {}).value) || "";
        var dueV = ((p.querySelector('[data-d="due"]') || {}).value) || "";
        var rows = p.querySelectorAll(".dt-row");
        var dueTEl = rows[1] && rows[1].querySelector(".tfield-time input"); var dueT = dueTEl ? dueTEl.value.trim() : "23:59";
        var otEl = p.querySelector("[data-opentime] .input__el"); var openT = (otEl && otEl.value.trim()) || "00:00";
        var dueTimed = dueT && dueT !== "23:59", openTimed = openT && openT !== "00:00";
        if (openV) { d.period = shortY(openV) + (openTimed ? " " + openT : "") + " - " + shortY(dueV) + (dueTimed ? " " + dueT : ""); d.periodHasTime = openTimed || dueTimed; }
        else { d.period = " - " + dueV + (dueTimed ? " " + dueT : ""); d.periodHasTime = dueTimed; }   // 오픈일 미설정: 풀 연도 " - YYYY.MM.DD"
      } else d.period = null;
      // 수강 기간 (풀 연도, "N일간")
      var dur = scope.querySelector('.fset[data-setting="duration"]');
      if (dur && dur.classList.contains("is-on")) {
        var ex = dur.querySelector(".fset__extra");
        var dmode = ex ? ex.dataset.dmode : "period";
        var startmode = ex ? ex.dataset.startmode : "구매일";
        var desig = ((dur.querySelector('[data-d="designated"]') || {}).value) || "";
        var pre = startmode === "지정일" ? (desig + "부터 ") : "구매 후 ";
        if (dmode === "enddate") {                              // 종료일 지정: "…부터 [종료일]까지 수강"
          var e = ((dur.querySelector('[data-d="duration-end"]') || {}).value) || "";
          var pre2 = startmode === "지정일" ? (desig + "부터 ") : "구매일부터 ";
          d.dur = pre2 + e + "까지 수강";
        } else if (dmode === "days") {                          // 직접 입력(일수)
          var di = ex.querySelector(".duration-days__input");
          d.dur = pre + (di ? (num(di) || 0) : 0) + "일간 수강";
        } else if (dmode === "unlimited") d.dur = pre + "무제한 수강";
        else {                                                  // 30~150일
          var sel = ((dur.querySelector(".preset.is-selected") || {}).textContent || "").trim();
          d.dur = pre + sel + "간 수강";
        }
      } else d.dur = "구매 후 무제한 수강";
      return d;
    }

    // 미리보기(고객 페이지)용 판매조건 직렬화 — offerData 재사용. 비공개 조건은 제외.
    window.__lkSerializeOffers = function () {
      var st = document.querySelector(".saletype");
      var g = gPrice();
      function toOffer(d, free) {
        return { free: !!free, name: d.showName ? d.name : "", discName: d.discName || "",
          base: d.base, baseEmpty: !!d.baseEmpty, sale: d.sale, rate: d.rate, hasDisc: d.hasDisc, cur: d.cur,
          qty: d.qty, period: d.period, periodHasTime: d.periodHasTime, dur: d.dur,
          install: d.install, months: d.months };
      }
      if (st && st.dataset.type === "무료") return [toOffer(offerData(document.querySelector(".free-setup"), true, g), true)];
      return Array.prototype.slice.call(document.querySelectorAll(".psection .cond"))
        .filter(function (c) { return c.dataset.vis !== "private"; })
        .map(function (c) { return toOffer(offerData(c, false, g), false); });
    };

    function offerHTML(d, isFree) {
      var h = "";
      if (d.discName) h += '<span class="pvbadge-disc">' + esc(d.discName) + "</span>";
      if (d.showName) h += '<div class="pvoffer__name">' + esc(d.name) + "</div>";
      h += '<div class="pvoffer__price">';
      if (isFree) h += '<div class="pvoffer__pricerow"><span class="pvoffer__amt">무료</span></div>';
      else if (d.baseEmpty) h += '<div class="pvoffer__pricerow"><span class="pvoffer__amt">-</span></div>';
      else if (d.install && d.months > 0) {
        h += '<div class="pvoffer__inst">' + d.months + "개월 할부 시" + (d.hasDisc ? ' <s>' + money(d.cur, Math.round(d.base / d.months)) + "</s>" : "") + "</div>";
        h += '<div class="pvoffer__pricerow">' + (d.hasDisc ? '<span class="pvoffer__rate">' + d.rate + "%</span>" : "") + amtUnit(d.cur, Math.round(d.sale / d.months), "월 ") + "</div>";
        h += '<div class="pvoffer__total">총 ' + money(d.cur, d.sale) + "</div>";
      } else {
        if (d.hasDisc) h += '<div class="pvoffer__orig">' + money(d.cur, d.base) + "</div>";
        h += '<div class="pvoffer__pricerow">' + (d.hasDisc ? '<span class="pvoffer__rate">' + d.rate + "%</span>" : "") + amtUnit(d.cur, d.sale) + "</div>";
      }
      h += "</div>";
      h += '<div class="pvoffer__badges">';
      h += '<span class="pbadge"><svg class="pbadge__ic"><use href="#i-user"/></svg>' + (d.qty != null ? "잔여 " + fmt(d.qty) : "무제한") + "</span>";
      if (d.periodHasTime) h += '<span class="pbadge-break"></span>';   // 시간 표시 시 판매기간 뱃지 줄바꿈
      h += '<span class="pbadge"><svg class="pbadge__ic"><use href="#i-calendar"/></svg>' + (d.period || "상시 판매") + "</span>";
      h += "</div>";
      h += '<div class="pvoffer__dur">' + esc(d.dur) + "</div>";
      return h;
    }

    function render() {
      if (prodEl && window.ProductShell && window.ProductShell.getProductName) { var nm = window.ProductShell.getProductName(); if (nm) prodEl.textContent = nm; }
      var g = gPrice();
      var st = document.querySelector(".saletype");
      var isFree = st && st.dataset.type === "무료";
      if (isFree) {
        offerEl.className = "ppv__offer";
        offerEl.innerHTML = '<div class="pvoffer">' + offerHTML(offerData(document.querySelector(".free-setup"), true, g), true) + "</div>";
      } else {
        var conds = Array.prototype.slice.call(document.querySelectorAll(".psection .cond")).filter(function (c) { return c.dataset.vis !== "private"; }); // 비공개 판매조건은 미리보기 미노출
        if (conds.length <= 1) {
          offerEl.className = "ppv__offer";
          offerEl.innerHTML = conds.length ? '<div class="pvoffer">' + offerHTML(offerData(conds[0], false, g), false) + "</div>" : "";
        } else {
          if (pvSelected >= conds.length) pvSelected = 0;
          offerEl.className = "ppv__offer is-multi";
          offerEl.innerHTML = conds.map(function (c, i) {
            return '<div class="pvcard' + (i === pvSelected ? " is-selected" : "") + '"><div class="pvoffer">' + offerHTML(offerData(c, false, g), false) + "</div></div>";
          }).join("");
        }
      }
      if (moreEl) {
        var cur2 = g.usdFirst ? "usd" : "krw";
        moreEl.innerHTML = Array.prototype.slice.call(document.querySelectorAll(".moresetup .mcard")).filter(function (card) { return card.dataset.vis !== "private"; }).map(function (card) { // 비공개 추가구성 카드는 미리보기 미노출
          var nm = (((card.querySelector(".mcard__name") || {}).value) || "").trim() || "추가 구성 이름";
          var req = card.dataset.req === "required";
          var dd = Array.prototype.slice.call(card.querySelectorAll(".mitem")).filter(function (it) { return it.dataset.vis !== "private"; }).map(function (it) {   // 비공개 아이템 제외
            var inm = (((it.querySelector(".mitem__name") || {}).value) || "").trim() || "아이템 이름";
            var ip = num(it.querySelector(cur2 === "usd" ? ".mitem__priceusd" : ".mitem__price"));
            var qEl = it.querySelector(".mitem__qty"); var qHas = qEl && qEl.value.trim() !== "";
            return '<div class="pvopt"><div class="pvopt__name">' + esc(inm) + "</div>"
              + '<div class="pvopt__detail"><span class="pvopt__price">+' + (cur2 === "usd" ? "$" + fmt(ip) : fmt(ip) + "원") + "</span>"
              + (qHas ? '<span class="pvopt__qty">' + fmt(num(qEl)) + " 남음</span>" : "") + "</div></div>";
          }).join("");
          if (!dd) dd = '<div class="pvopt pvopt--empty">옵션이 없습니다</div>';   // 노출 아이템 없음(전부 비공개) → 빈 상태
          return '<div class="pvselect"><div class="pvselect__label">' + esc(nm) + (req ? ' <span class="req">*</span>' : "") + "</div>"
            + '<div class="pvselect__box"><span class="pvselect__ph">옵션을 선택해 주세요</span><svg class="ic"><use href="#i-chevron"/></svg></div>'
            + '<div class="pvselect__dd" hidden>' + dd + "</div>"
            + (req ? '<div class="pvselect__help">최소 한 개의 항목을 선택해 주세요.</div>' : "") + "</div>";
        }).join("");
      }
    }
    // 스크롤 그림자 — 가려진 영역 어포던스. 콘텐츠 변경(render) 후에도 갱신되도록 render를 래핑
    var ppvScroll = document.querySelector(".ppv__scroll");
    var ppvEl = document.querySelector(".ppv");
    function updatePpvShadow() {
      if (!ppvScroll || !ppvEl) return;
      var max = ppvScroll.scrollHeight - ppvScroll.clientHeight;
      ppvEl.classList.toggle("is-scroll-up", ppvScroll.scrollTop > 1);
      ppvEl.classList.toggle("is-scroll-down", ppvScroll.scrollTop < max - 1);
    }
    if (ppvScroll) ppvScroll.addEventListener("scroll", updatePpvShadow);
    window.addEventListener("resize", updatePpvShadow);

    // 판매조건/추가구성 추가·복사 시: 다음 렌더 후 새로 생긴 요소가 보이도록 패널만 스크롤
    // 복사는 원본 옆에 삽입되므로 "맨 아래"가 아닌 해당 요소의 인덱스로 타깃을 잡는다.
    var pendingScroll = null;   // { kind: "offer"|"more", el: Element|null }
    window.lkPreviewScrollToNew = function (kind, el) { pendingScroll = { kind: kind, el: el || null }; };
    function doPreviewScroll(req) {
      if (!ppvScroll || !req) return;
      var target = null;
      if (req.kind === "more" && moreEl) {
        var cards = Array.prototype.slice.call(document.querySelectorAll(".moresetup .mcard")).filter(function (c) { return c.dataset.vis !== "private"; });
        var sels = moreEl.querySelectorAll(".pvselect");
        var idx = req.el ? cards.indexOf(req.el) : sels.length - 1;
        if (idx < 0) return;                                     // 비공개 등 미리보기에 없는 요소면 스크롤 안 함
        target = sels[idx];
      } else if (offerEl) {
        var conds = Array.prototype.slice.call(document.querySelectorAll(".psection .cond")).filter(function (c) { return c.dataset.vis !== "private"; });
        var pcards = offerEl.querySelectorAll(".pvcard");
        var i2 = req.el ? conds.indexOf(req.el) : pcards.length - 1;
        if (i2 < 0) return;
        target = pcards[i2];
      }
      if (!target) return;
      var ct = ppvScroll.getBoundingClientRect(), tt = target.getBoundingClientRect();
      var delta = tt.bottom - ct.bottom + 12;                    // 아래로 넘어간 만큼 + 여유
      if (delta > 0) ppvScroll.scrollTo({ top: ppvScroll.scrollTop + delta, behavior: "smooth" });
      else if (tt.top < ct.top) ppvScroll.scrollTo({ top: ppvScroll.scrollTop - (ct.top - tt.top) - 12, behavior: "smooth" });
    }

    var _render = render;
    render = function () {
      _render();
      requestAnimationFrame(function () {
        updatePpvShadow();
        if (pendingScroll) { doPreviewScroll(pendingScroll); pendingScroll = null; }
      });
    };
    window.renderPaymentPreview = render;

    // 2개+ 카드 선택
    offerEl.addEventListener("click", function (e) {
      var card = e.target.closest(".pvcard");
      if (!card) return;
      var cards = Array.prototype.slice.call(offerEl.querySelectorAll(".pvcard"));
      pvSelected = cards.indexOf(card);
      render();
    });

    // 추가구성 select 드롭다운 토글 + 외부 클릭 닫기
    // 패널(.ppv overflow:hidden / .ppv__scroll overflow:auto)에 가려지지 않도록 열 때 position:fixed로 띄운다
    function closeAllDd() {
      if (!moreEl) return;
      moreEl.querySelectorAll(".pvselect__dd").forEach(function (x) {
        x.hidden = true; x.style.position = ""; x.style.top = ""; x.style.left = ""; x.style.width = ""; x.style.right = ""; x.style.maxHeight = "";
      });
    }
    function openDd(box, dd) {
      dd.hidden = false;
      var r = box.getBoundingClientRect();
      dd.style.position = "fixed";
      dd.style.left = r.left + "px";
      dd.style.width = r.width + "px";
      dd.style.right = "auto";
      var below = window.innerHeight - r.bottom - 8;   // 박스 아래 가용 높이
      var h = dd.offsetHeight;
      if (below < h && r.top - 8 > below) {            // 아래 공간 부족 + 위가 더 넓으면 위로 펼침
        var up = Math.min(h, r.top - 12);
        dd.style.maxHeight = up + "px";
        dd.style.top = (r.top - 4 - up) + "px";
      } else {
        dd.style.maxHeight = Math.min(240, below) + "px";
        dd.style.top = (r.bottom + 4) + "px";
      }
    }
    if (moreEl) moreEl.addEventListener("click", function (e) {
      var box = e.target.closest(".pvselect__box");
      if (!box) return;
      var dd = box.parentNode.querySelector(".pvselect__dd");
      var willOpen = dd && dd.hidden;
      closeAllDd();
      if (dd && willOpen) openDd(box, dd);
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest(".pvselect")) closeAllDd();
    });
    // 스크롤 시 닫기 — fixed 드롭다운이 박스와 분리되어 떠 있는 것 방지 (capture로 내부 .ppv__scroll까지 포착)
    // 단, 드롭다운 자체 내부 스크롤은 제외 (옵션 목록 스크롤 시 닫힘 방지)
    window.addEventListener("scroll", function (e) {
      if (e.target && e.target.closest && e.target.closest(".pvselect__dd")) return;
      closeAllDd();
    }, true);

    // 좌측 변경 시 재렌더 (rAF 디바운스). 미리보기 내부 클릭은 제외(드롭다운 유지)
    var sched = false;
    function schedule() { if (sched) return; sched = true; requestAnimationFrame(function () { sched = false; render(); }); }
    document.addEventListener("input", schedule);
    document.addEventListener("change", schedule);
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".ppv")) return; schedule(); });
    new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ["data-status"] });
    render();
  })();

  // 미리보기 패널 헤더 ⓘ 툴팁 — .ppv가 overflow:hidden이라 내부 절대배치로는 잘리므로 body fixed로 포탈
  (function () {
    var info = document.querySelector(".ppv__info");
    var tip = info && info.querySelector(".ppv__tip");
    if (!info || !tip) return;
    var pop = null;
    info.addEventListener("mouseenter", function () {
      pop = document.createElement("div");
      pop.className = "ppv__tip-pop";
      pop.innerHTML = tip.innerHTML;
      document.body.appendChild(pop);
      var r = info.getBoundingClientRect();
      var margin = 8;
      var left = Math.min(r.left, window.innerWidth - pop.offsetWidth - margin);
      pop.style.left = Math.round(Math.max(margin, left)) + "px";
      pop.style.top = Math.round(r.bottom + 6) + "px";
    });
    info.addEventListener("mouseleave", function () { if (pop) { pop.remove(); pop = null; } });
  })();

  // ===== 초기 실행 =====
  wireControls(document);
  document.querySelectorAll(".cond").forEach(setupCond);
  var krwusdSwitch = document.querySelector('.setup-row[data-setting="krwusd"] .switch');
  if (krwusdSwitch) krwusdSwitch.addEventListener("click", function () { requestAnimationFrame(updateUsd); });
  updateUsd();
  updateWaitlist();
  applyOpenDefault();
  updateMulti();
  syncCompletion();   // 진입 시 1회 — 필수값(이름 등) 충족 여부로 인디케이터 초기화

  // 저장 시점에 현재 추가구성 카드들의 ID를 노출(data-saved) — 저장된 카드만 ID 표시. (셸이 저장 시 호출)
  if (window.ProductShell && window.ProductShell.registerSave) {
    window.ProductShell.registerSave(function () {
      document.querySelectorAll(".moresetup .mcard").forEach(function (c) { c.dataset.saved = "true"; });
      // 미리보기용 판매조건 직렬화
      try { if (window.__lkSerializeOffers) sessionStorage.setItem("lk:offers", JSON.stringify(window.__lkSerializeOffers())); } catch (e) {}
      if (window.syncPaymentCompletion) window.syncPaymentCompletion();   // 저장 시점 완료상태 확정 커밋
    });
  }
})();
