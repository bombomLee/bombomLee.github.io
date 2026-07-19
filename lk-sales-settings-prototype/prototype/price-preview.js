/* ===== 가격 패널 미리 보기 — 좌측 설정 상태를 읽어 실시간 렌더 =====
   Figma: ver.1 가격 패널 미리보기 (2510:58058 설정 상태 / 2510:61993 미설정 상태)
   구조: 상품명 → 가격 목록(정가+공개 오퍼) → 택1형 그룹(공개) → 추가 구매형 그룹(공개, LKA Select+드롭다운) → CTA
   미설정 상태(정가 미입력): 정가 카드 "- 원" + CTA 만 노출 */
(function () {
  var root = document.getElementById('pricePreviewRoot');
  if (!root) return;

  var PRODUCT_NAME = "돈이 되는 '비밀창고', 쿠팡에서 수익 내는 상위 1% 비법";
  var esc = function (s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
  var num = function (el) { return el ? (parseInt((el.value || '').replace(/[^0-9]/g, ''), 10) || 0) : 0; };
  var val = function (el) { return (el && el.value) ? el.value.trim() : ''; };
  var fmt = function (n) { return n.toLocaleString('en-US'); };
  var visible = function (el) { return !!el && el.offsetParent !== null; };

  function isFree() {
    var btn = document.querySelector('[data-toggle-group="paidType"] .toggle-btn.selected');
    return !!btn && btn.dataset.value === 'free';
  }
  function qtyLimitState() {
    var sel = document.querySelector('[data-toggle-group="qtyLimit"] .toggle-btn.selected');
    var mode = document.querySelector('input[name="qtyLimitMode"]:checked');
    return { limited: !!sel && sel.dataset.value === 'limited', mode: mode ? mode.value : 'separate' };
  }
  // 판매 기간 텍스트: "시작 (HH:mm) - 종료 (HH:mm)" / 종료일 없음
  function periodText(startEl, startTimeEl, endUnlim, endEl, endTimeEl) {
    var start = val(startEl);
    if (!start) return '';
    var s = start + (visible(startTimeEl) && val(startTimeEl) ? ' ' + val(startTimeEl) : '');
    if (endUnlim) return s + ' - 종료일 없음';
    var end = val(endEl);
    if (!end) return s + ' -';
    return s + ' - ' + end + (visible(endTimeEl) && val(endTimeEl) ? ' ' + val(endTimeEl) : '');
  }
  function qtyText(unlimChecked, qtyEl, q) {
    if (q.limited && q.mode === 'unified') { var t = num(document.getElementById('totalQtyInput')); return t ? fmt(t) + '명 한정' : '무제한'; }
    if (!q.limited || unlimChecked) return '무제한';
    var v = num(qtyEl);
    return v ? fmt(v) + '명 한정' : '무제한';
  }

  function metaRows(period, qty) {
    var h = '';
    if (period) h += '<div class="pp-meta">' + esc(period) + '</div>';
    if (qty) h += '<div class="pp-meta">' + esc(qty) + '</div>';
    return h;
  }

  function render() {
    var free = isFree();
    var q = qtyLimitState();
    var h = '<div class="pp-title">' + esc(PRODUCT_NAME) + '</div>';

    /* ── 가격 목록: 정가 + 공개 오퍼 ── */
    var baseName = val(document.getElementById('baseNameInput')) || '정가';
    var basePrice = num(document.getElementById('baseKrwPriceInput'));
    var baseSet = free || !!val(document.getElementById('baseKrwPriceInput'));
    h += '<div class="pp-group">';
    h += '<div class="pp-card is-selected">';
    h += '<div class="pp-card__name">' + esc(baseName) + '</div>';
    if (free) h += '<div class="pp-price"><span class="pp-price__num">무료</span></div>';
    else if (!baseSet) h += '<div class="pp-price"><span class="pp-price__num">-</span><span class="pp-price__unit">원</span></div>';
    else h += '<div class="pp-price"><span class="pp-price__num">' + fmt(basePrice) + '</span><span class="pp-price__unit">원</span></div>';
    if (baseSet && !free) {
      h += metaRows(
        periodText(document.getElementById('baseStartDateInput'), document.getElementById('baseStartTimeInput'),
          document.getElementById('baseEndUnlimCheckbox').checked, document.getElementById('baseEndDateInput'), document.getElementById('baseEndTimeInput')),
        qtyText(document.getElementById('baseQtyUnlimCheckbox').checked, document.getElementById('baseQtyInput'), q)
      );
    }
    h += '</div>';

    if (!free) {
      document.querySelectorAll('#offerList .offer-accordion').forEach(function (card) {
        var pub = card.querySelector('.offer-visibility-toggle');
        if (pub && !pub.checked) return;   // 비공개 오퍼 미노출
        var name = val(card.querySelector('.offer-name-input')) || '-';
        var rate = num(card.querySelector('.offer-krw-rate'));
        var sale = num(card.querySelector('.offer-krw-price'));
        var saleSet = !!val(card.querySelector('.offer-krw-price'));
        h += '<div class="pp-card">';
        h += '<div class="pp-card__name">' + esc(name) + '</div>';
        h += '<div class="pp-price" style="flex-direction:column;align-items:flex-start;gap:0;">';
        if (baseSet) h += '<span class="pp-strike">' + fmt(basePrice) + '원</span>';
        h += '<span style="display:flex;align-items:center;gap:2px;">'
          + (rate ? '<span class="pp-price__rate">' + rate + '%</span>' : '')
          + '<span class="pp-price__num">' + (saleSet ? fmt(sale) : '-') + '</span><span class="pp-price__unit">원</span></span>';
        h += '</div>';
        h += metaRows(
          periodText(card.querySelector('.offer-start-date'), card.querySelector('.offer-start-time'),
            (card.querySelector('.offer-end-unlim') || {}).checked, card.querySelector('.offer-end-date'), card.querySelector('.offer-end-time')),
          qtyText((card.querySelector('.offer-qty-unlim') || {}).checked, card.querySelector('.offer-qty-input'), q)
        );
        h += '</div>';
      });
    }
    h += '</div>';

    /* ── 택1형 옵션 그룹 (공개) ── */
    document.querySelectorAll('#choiceList .option-group-accordion').forEach(function (group) {
      var pub = group.querySelector('.option-group-header .switch input');
      if (pub && !pub.checked) return;
      var gname = val(group.querySelector('.accordion-body .field-block .text-field-input')) || '옵션';
      var items = '';
      group.querySelectorAll('.option-item-accordion').forEach(function (item) {
        var ipub = item.querySelector('.offer-header .switch input');
        if (ipub && !ipub.checked) return;
        var checked = (item.querySelector('.accordion-body > label.switch input') || {}).checked;
        var iname = val(item.querySelector('.accordion-body .field-block .text-field-input')) || '-';
        var priceEl = item.querySelector('.field-row .field-block .text-field-input');
        var priceSet = !!val(priceEl);
        var iprice = num(priceEl);
        var qtyBlock = item.querySelector('.accordion-body > .field-block:last-child .text-field-input');
        var unlim = (item.querySelector('.accordion-body > .field-block:last-child label.checkbox input') || item.querySelector('label.checkbox input') || {}).checked;
        items += '<div class="pp-card' + (checked ? ' is-selected' : '') + '">';
        items += '<div class="pp-opt__row">'
          + '<span class="pp-radio' + (checked ? ' is-checked' : '') + '"></span>'
          + '<span class="pp-opt__name">' + esc(iname) + '</span>'
          + (priceSet ? '<span class="pp-opt__price">+' + fmt(iprice) + '원</span>' : '')
          + '</div>';
        items += '<div class="pp-meta pp-meta--right">' + esc(qtyText(unlim, qtyBlock, q)) + '</div>';
        items += '</div>';
      });
      if (items) h += '<div class="pp-group"><div class="pp-label">' + esc(gname) + '</div>' + items + '</div>';
    });

    /* ── 추가 구매형 옵션 그룹 (공개) — LKA Select + 드롭다운 (ver2 패턴) ── */
    var addonIdx = 0;
    document.querySelectorAll('#addonList .option-group-accordion').forEach(function (group) {
      var pub = group.querySelector('.option-group-header .switch input');
      if (pub && !pub.checked) return;
      var gname = val(group.querySelector('.accordion-body .field-block .text-field-input')) || '추가 구성';
      var dd = '';
      group.querySelectorAll('.option-item-accordion').forEach(function (item) {
        var ipub = item.querySelector('.offer-header .switch input');
        if (ipub && !ipub.checked) return;
        var iname = val(item.querySelector('.accordion-body .field-block .text-field-input')) || '-';
        var priceEl = item.querySelector('.field-row .field-block .text-field-input');
        dd += '<div class="pp-dditem"><span class="pp-dditem__name">' + esc(iname) + '</span>'
          + '<span class="pp-dditem__price">+' + fmt(num(priceEl)) + '원</span></div>';
      });
      if (!dd) return;
      h += '<div class="pp-group"><div class="pp-label">' + esc(gname) + '</div>'
        + '<div class="pp-select" data-pp-select="' + (addonIdx++) + '">'
        + '<div class="pp-select__box"><span class="pp-select__ph">옵션을 선택해 주세요</span><svg class="ic"><use href="#chevron-down" /></svg></div>'
        + '<div class="pp-select__dd">' + dd + '</div>'
        + '</div></div>';
    });

    h += '<button type="button" class="pp-cta">수강 신청하기</button>';

    // 드롭다운 열림 상태 유지 (재렌더로 DOM이 갈리므로 인덱스 기준 복원)
    var openIdx = (root.querySelector('.pp-select.is-open') || { dataset: {} }).dataset.ppSelect;
    root.innerHTML = h;
    if (openIdx != null) {
      var reopened = root.querySelector('.pp-select[data-pp-select="' + openIdx + '"]');
      if (reopened) reopened.classList.add('is-open');
    }
  }

  /* 드롭다운 토글 — 렌더로 DOM이 바뀌므로 위임 방식 */
  root.addEventListener('click', function (e) {
    var box = e.target.closest('.pp-select__box');
    if (box) {
      var sel = box.parentNode;
      var wasOpen = sel.classList.contains('is-open');
      root.querySelectorAll('.pp-select.is-open').forEach(function (s) { s.classList.remove('is-open'); });
      if (!wasOpen) sel.classList.add('is-open');
      return;
    }
    if (!e.target.closest('.pp-select')) root.querySelectorAll('.pp-select.is-open').forEach(function (s) { s.classList.remove('is-open'); });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#pricePreviewRoot')) root.querySelectorAll('.pp-select.is-open').forEach(function (s) { s.classList.remove('is-open'); });
  });

  /* 좌측 변경 시 재렌더 — 요약 패널과 동일하게 문서 전역 이벤트 + 디바운스 */
  var t = null;
  function schedule(e) {
    if (e && e.target && e.target.closest && e.target.closest('#pricePreviewRoot')) return;   // 미리보기 내부 클릭은 재렌더 제외(드롭다운 유지)
    clearTimeout(t);
    t = setTimeout(render, 60);
  }
  document.addEventListener('input', schedule);
  document.addEventListener('change', schedule);
  document.addEventListener('click', schedule);

  render();
})();
