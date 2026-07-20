/* ===== 프리셋 주입 (비교 뷰 전용) =====
   URL에 ?preset=earlybird 가 있으면 "얼리버드 20% · 30일 수강권 + PDF 요약본" 시나리오를
   실제 사용자 조작(클릭·입력 이벤트)을 재현하는 방식으로 채운다.
   각 step = 사용자 조작 1회. window.__presetSteps 로 단계 목록/개수를 확인할 수 있다.
   비교 뷰(../index.html)의 단계 수 캡션은 이 목록의 실측값을 사용. */
(function () {
  if (new URLSearchParams(location.search).get("preset") !== "earlybird") return;

  function fmtDate(d) {
    var y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
    return y + "." + m + "." + dd;
  }
  function plusDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return d; }
  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }
  function setInput(el, v) { el.value = v; fire(el, "input"); fire(el, "change"); }
  function cond() { return document.querySelector(".psection .cond"); }

  var steps = [];
  function step(label, run) { steps.push({ label: label, run: run }); }

  /* ── 판매 조건 카드 (모두 한 카드 안) ── */
  step("기준 가격 100,000원 입력", function () {
    setInput(cond().querySelector('.price [data-base="krw"]'), "100000");
  });
  step("이름 '얼리버드 30일 수강권' 입력", function () {
    setInput(cond().querySelector("[data-cond-name]"), "얼리버드 30일 수강권");
  });
  step("할인 토글 ON", function () {
    cond().querySelector(".optrow--discount > .optrow__top .switch").click();
  });
  step("할인 유형 '%' 전환", function () {
    cond().querySelector('.optrow--discount .dfield[data-cur="krw"] .dtoggle__btn[data-mode="rate"]').click();
  });
  step("할인율 20 입력", function () {
    setInput(cond().querySelector('.optrow--discount .dfield[data-cur="krw"] .dinput'), "20");
  });
  step("할인 이름 칩 '얼리버드' 클릭", function () {
    var chips = cond().querySelectorAll(".dname .dchip");
    chips[chips.length - 1].click();   // 마지막 칩 = "얼리버드"
  });
  step("판매 기간 토글 ON", function () {
    cond().querySelector('.fset[data-setting="period"] .fset__toggle .switch').click();
  });
  step("판매 마감일(2주 뒤) 지정", function () {
    setInput(cond().querySelector('.fset[data-setting="period"] [data-d="due"]'), fmtDate(plusDays(14)));
  });
  step("수량 제한 토글 ON", function () {
    cond().querySelector('.fset[data-setting="qty"] .fset__toggle .switch').click();
  });
  step("최대 수량 30 입력", function () {
    setInput(cond().querySelector('.fset[data-setting="qty"] .fset__extra .field-sm .input__el'), "30");
  });
  step("수강 기간 토글 ON (30일 = 기본 선택)", function () {
    cond().querySelector('.fset[data-setting="duration"] .fset__toggle .switch').click();
  });

  /* ── 추가 구성 (같은 화면 아래 섹션) ── */
  step("추가 구성 섹션 펼치기", function () {
    var ms = document.querySelector(".moresetup");
    if (!ms.classList.contains("is-open")) ms.querySelector(".accordion").click();
  });
  step("'추가 구성' 추가 클릭", function () {
    document.querySelector(".moresetup__add").click();
  });
  step("추가 구성 이름 '추가 자료' 입력", function () {
    var card = document.querySelector(".moresetup__cards .mcard:last-child");
    setInput(card.querySelector(".mcard__name"), "추가 자료");
  });
  step("아이템 이름 'PDF 요약본' 입력", function () {
    var card = document.querySelector(".moresetup__cards .mcard:last-child");
    setInput(card.querySelector(".mitem__name"), "PDF 요약본");
  });
  step("아이템 가격 9,900원 입력", function () {
    var card = document.querySelector(".moresetup__cards .mcard:last-child");
    setInput(card.querySelector(".mitem__price"), "9900");
  });

  window.__presetSteps = steps.map(function (s, i) { return (i + 1) + ". " + s.label; });

  var i = 0;
  function runNext() {
    if (i >= steps.length) {
      // 주입 완료 후 화면 최상단으로 — 판매 조건 카드부터 훑어볼 수 있다
      // (미리보기 패널 높이 제한 해제 후에는 body가 스크롤 주체일 수 있어 둘 다 리셋)
      var panel = document.querySelector(".contents-panel");
      if (panel) panel.scrollTop = 0;
      window.scrollTo(0, 0);
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
      window.__presetDone = true;
      return;
    }
    var s = steps[i++];
    try { s.run(); } catch (e) { console.warn("[preset] 실패: " + s.label, e); }
    setTimeout(runNext, 40);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(runNext, 80); });
  else setTimeout(runNext, 80);
})();
