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

  var steps = [];
  function step(label, run) { steps.push({ label: label, run: run }); }

  /* ── [기본 설정 탭] ── */
  step("수강 기간 모드 → '옵션 설정' 선택", function () {
    document.querySelector('[data-toggle-group="periodMode"] .toggle-btn[data-value="option"]').click();
  });

  /* ── [가격 및 할인(오퍼) 탭으로 이동] ── */
  step("'가격 및 할인(오퍼)' 탭 이동", function () {
    document.querySelector('.hub-tab[data-step="pricing"]').click();
  });
  step("판매 수량 '제한 있음' 선택 (분리 설정 = 기본값)", function () {
    document.querySelector('[data-toggle-group="qtyLimit"] .toggle-btn[data-value="limited"]').click();
  });
  step("정가 이름 '정가' 입력", function () {
    setInput(document.getElementById("baseNameInput"), "정가");
  });
  step("정가 100,000원 입력", function () {
    setInput(document.getElementById("baseKrwPriceInput"), "100000");
  });
  step("정가 판매 기간 '종료일 없음' 체크", function () {
    var start = document.getElementById("baseStartDateInput");
    if (start && !start.value.trim()) setInput(start, fmtDate(new Date()));
    document.getElementById("baseEndUnlimCheckbox").click();
  });
  step("정가 판매 수량 '무제한' 체크", function () {
    document.getElementById("baseQtyUnlimCheckbox").click();
  });
  step("'오퍼 추가' 클릭", function () {
    document.getElementById("addOfferBtn").click();
  });
  step("오퍼 이름 '얼리버드' 입력", function () {
    var card = document.querySelector("#offerList .offer-accordion:last-child");
    setInput(card.querySelector(".offer-name-input"), "얼리버드");
  });
  step("오퍼 할인율 20% 입력", function () {
    var card = document.querySelector("#offerList .offer-accordion:last-child");
    setInput(card.querySelector(".offer-krw-rate"), "20");
  });
  step("오퍼 판매 종료일(2주 뒤) 지정", function () {
    var card = document.querySelector("#offerList .offer-accordion:last-child");
    setInput(card.querySelector(".offer-end-date"), fmtDate(plusDays(14)));
  });
  step("오퍼 판매 수량 30 입력", function () {
    var card = document.querySelector("#offerList .offer-accordion:last-child");
    setInput(card.querySelector(".offer-qty-input"), "30");
  });

  /* ── [옵션 탭으로 이동] ── */
  step("'옵션' 탭 이동", function () {
    document.querySelector('.hub-tab[data-step="option"]').click();
  });
  step("'옵션 추가' 클릭(유형 선택 열기)", function () {
    document.getElementById("optionAddMenuBtn").click();
  });
  step("'기간 단위형 옵션 추가' 선택", function () {
    document.querySelector('#optionAddMenu [data-add-choice-type="preset"]').click();
  });
  step("옵션 이름 '수강 기간' 입력", function () {
    var group = document.querySelector("#choiceList .option-group-accordion:last-child");
    setInput(group.querySelector(".accordion-body .field-block .text-field-input"), "수강 기간");
  });
  step("아이템 이름 '30일 수강권' 입력 (기간 30일 = 기본값)", function () {
    var item = document.querySelector("#choiceList .option-group-accordion:last-child .option-item-accordion");
    setInput(item.querySelector(".accordion-body .field-block .text-field-input"), "30일 수강권");
  });
  step("아이템 추가 가격 20,000원 입력", function () {
    var item = document.querySelector("#choiceList .option-group-accordion:last-child .option-item-accordion");
    setInput(item.querySelector(".field-row .field-block .text-field-input"), "20000");
  });
  step("아이템 수량 30 입력", function () {
    var item = document.querySelector("#choiceList .option-group-accordion:last-child .option-item-accordion");
    var qtyBlock = item.querySelector(".accordion-body > .field-block:last-child .text-field-input");
    setInput(qtyBlock, "30");
  });

  /* ── [추가 구매형 옵션 서브탭으로 이동] ── */
  step("'추가 구매형 옵션' 탭 이동", function () {
    document.querySelector('.option-tab[data-option-tab="addon"]').click();
  });
  step("'옵션 추가' 클릭", function () {
    document.getElementById("addAddonBtn").click();
  });
  step("옵션 이름 '추가 자료' 입력", function () {
    var group = document.querySelector("#addonList .option-group-accordion:last-child");
    setInput(group.querySelector(".accordion-body .field-block .text-field-input"), "추가 자료");
  });
  step("아이템 이름 'PDF 요약본' 입력", function () {
    var item = document.querySelector("#addonList .option-group-accordion:last-child .option-item-accordion");
    setInput(item.querySelector(".accordion-body .field-block .text-field-input"), "PDF 요약본");
  });
  step("아이템 가격 9,900원 입력", function () {
    var item = document.querySelector("#addonList .option-group-accordion:last-child .option-item-accordion");
    setInput(item.querySelector(".field-row .field-block .text-field-input"), "9900");
  });

  window.__presetSteps = steps.map(function (s, i) { return (i + 1) + ". " + s.label; });

  // 각 step 사이 짧은 간격 — 프로토타입 내부의 setTimeout(0) 후처리(버튼 상태 갱신 등)가 끼어들 시간을 준다
  var i = 0;
  function runNext() {
    if (i >= steps.length) {
      // 주입 완료 후 정리(단계 수에 미포함): 옵션 서브탭을 기본값(택1형)으로 되돌리고 첫 탭으로 복귀 + 스크롤 최상단
      document.querySelector('.option-tab[data-option-tab="choice"]').click();
      document.querySelector('.hub-tab[data-step="basic"]').click();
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
