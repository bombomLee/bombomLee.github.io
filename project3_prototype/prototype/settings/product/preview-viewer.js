/* ===========================================================================
   가격 패널 비교 뷰어 — 3축 상태관리
   - 축1 디자인(design): current | opt1 | opt2 | opt3
   - 축2 뷰포트(view):   desktop | mobile   (CSS가 iframe 너비 제어)
   - 축3 시나리오(scenario): 1 | 2 | 3               (iframe에 lk 해시로 전달)
   - (design, view) → iframe src, scenario → 해시 payload
   - 새 디자인 파일은 아직 없음(Figma 대기) → placeholder 로 연결.
   =========================================================================== */
(function () {
  const script = document.currentScript;
  const PREVIEW_BASE = (script && script.dataset.previewBase) || 'preview/';
  function previewFile(name) {
    return PREVIEW_BASE + name;
  }

  /* ── (design, view) → iframe 소스 매핑 ────────────────────────────────
     current: 기존 상세페이지. desktop / mobile 별도 파일.
     opt2:    최종 채택안. 기본 진입값.                                  */
  const CONTENT = {
    current: {
      desktop: previewFile('figma-detail-page.html'),
      mobile:  previewFile('figma-detail-page-mobile.html'),
    },
    opt1: {
      desktop: previewFile('new-detail-page.html'),         // 신규 OPT1 — 기존 새 판매조건 카드 디자인(유지)
      mobile:  previewFile('new-detail-page-mobile.html'),  // 신규 OPT1 모바일 — 세로 플랫 리스트 + 3개초과 축약 + 옵션 모달
    },
    opt2: {
      desktop: previewFile('new-detail-page-opt2.html'),        // 신규 OPT2 — 카드 가격/넛지 재구성(할인율 인라인·괄호 총액·파랑 넛지 줄)
      mobile:  previewFile('new-detail-page-opt2-mobile.html'), // 신규 OPT2 모바일 — 동일 카드 디자인 적용
    },
    opt3: {
      desktop: previewFile('new-detail-page-opt3.html'),        // 신규 OPT3 — OPT2와 동일하나 긴급 넛지를 상단 파랑 솔리드 배지로
      mobile:  previewFile('new-detail-page-opt3-mobile.html'), // 신규 OPT3 모바일 — 동일 적용
    },
  };
  const CACHE_VERSION = '20260730-8';

  /* ── 시나리오별 가격 패널 데이터 (best-scenario 기준) ──────────────────
     기준가 240,000원 · 12개월 할부(취소선 월 20,000). 배너 색: 마감임박2 연블루
     / 마감임박1 다크 / 오픈예정 cream / 매진임박 red.                       */
  // 원본 상세페이지 카드 디자인에 맞춤 = 일시불 큰 가격 표기 (install 미사용)
  const BASE = { base: 240000, cur: 'krw' };
  // 추가 구성 (3 시나리오 공통) — 사용자 지정
  const ADDONS = [
    { id: 'textbook', label: '교재 추가', required: true, items: [
      { id: 'ebook', name: '전자책', price: 0, free: true, remaining: null },   // 무료 · 수량 무제한
      { id: 'paper', name: '종이 교재', price: 10000, remaining: 20 },            // +10,000 · 20개 한정
    ]},
    { id: 'coaching', label: '1:1 코칭', required: false, items: [
      { id: 'coach', name: '1:1 코칭', price: 50000, remaining: null },          // TODO: 실제 가격/수량 확정 필요
    ]},
  ];
  const SCENARIOS = {
    // ① 기간 얼리버드 래더 — 복수 3카드, 카드1 자동 선택
    '1': { title: '쿠팡 로켓그로스 3기', offers: [
      Object.assign({}, BASE, { name: '슈퍼얼리버드', hasDisc: true, rate: 30, sale: 168000,
        banner: { color: 'blue', text: '마감까지 5일 04:12:33' }, period: '마감 D-5',
        cta: { label: '수강 신청하기' } }),
      Object.assign({}, BASE, { name: '얼리버드', hasDisc: true, rate: 15, sale: 204000,
        period: '마감 D-15', cta: { label: '수강 신청하기' } }),
      Object.assign({}, BASE, { name: '정가', hasDisc: false, sale: 240000,
        banner: { color: 'cream', text: '오픈까지 3일 12:00:00' }, period: '오픈예정',
        cta: { label: '아직 오픈 전이에요', disabled: true } }),
    ]},
    // ② 마감 D-day 라스트콜 — 단일 1카드
    '2': { title: '쿠팡 로켓그로스 3기', offers: [
      Object.assign({}, BASE, { name: '얼리버드 특가', hasDisc: true, rate: 15, sale: 204000,
        banner: { color: 'dark', text: '마감까지 0일 03:47:21' }, period: '오늘 마감',
        cta: { label: '수강 신청하기' } }),
    ]},
    // ③ 정원 한정 — 등급 2카드, 카드1(일반석) 자동 선택
    '3': { title: '쿠팡 로켓그로스 3기', offers: [
      Object.assign({}, BASE, { name: '일반석', hasDisc: false, sale: 240000, qty: 3,
        banner: { color: 'red', text: '매진 임박 · 잔여 3개' }, period: '상시 판매',
        cta: { label: '수강 신청하기' } }),
      Object.assign({}, BASE, { name: 'VIP석 (1:1 피드백)', hasDisc: false, base: 360000, sale: 360000,
        qty: 0, soldout: true, period: '상시 판매',
        cta: { label: '정원이 다 찼어요', disabled: true } }),
    ]},
  };

  const body  = document.body;
  const frame = document.getElementById('previewFrame');
  const portfolioHeader = document.querySelector('.portfolio-header');

  const designSeg = document.getElementById('designSeg');
  const viewSeg   = document.getElementById('viewSeg');
  const scenarioList = document.getElementById('scenarioList');

  const panel = document.getElementById('scenarioPanel');
  const fab   = document.getElementById('scenarioFab');
  const btnCollapse = document.getElementById('spCollapse');
  const btnClose    = document.getElementById('spClose');

  // 현재 상태
  const state = { design: 'opt2', view: 'desktop', scenario: '1' };

  let lastScrollTop = 0;
  function setPortfolioHeaderHidden(hidden) {
    if (portfolioHeader) portfolioHeader.classList.toggle('is-hidden', hidden);
  }
  function updatePortfolioHeader(scrollTop) {
    if (!portfolioHeader) return;
    const nextTop = Math.max(0, scrollTop || 0);
    if (nextTop > lastScrollTop + 4 && nextTop > 24) setPortfolioHeaderHidden(true);
    if (nextTop < lastScrollTop - 4) setPortfolioHeaderHidden(false);
    if (nextTop <= 0) setPortfolioHeaderHidden(false);
    lastScrollTop = nextTop;
  }
  function attachFrameScroll() {
    try {
      const win = frame.contentWindow;
      if (!win) return;
      win.addEventListener('scroll', () => {
        updatePortfolioHeader(win.scrollY || win.document.documentElement.scrollTop || 0);
      }, { passive: true });
    } catch (e) {}
  }

  /* ── 설정값(lk:*) → iframe 해시 payload (file:// 에선 storage 공유 불가) ── */
  function ss(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function jp(k, dflt) { try { return JSON.parse(ss(k) || ''); } catch (e) { return dflt; } }
  var DEFAULTS = { name: "돈이 되는 '비밀창고', 쿠팡에서 수익내는 상위 1% 비법" };
  function buildPreviewData() {
    // Figma 기반 시나리오 구현 전까지는 offers/addons 를 주입하지 않는다.
    // (주입하면 복원된 셩 원본 페이지가 offerCard 렌더러로 다시 그려 디자인이 달라짐)
    return {
      name: ss('lk:productName') || DEFAULTS.name,
      contents: jp('lk:contents', null) || [],
      offers: [],                    // ← 비움: 셩의 정적 카드 유지
      status: ss('lk:productStatus') || '설정중',
      thumb: jp('lk:thumb', null) || { showName: true },
      scenario: state.scenario,      // (전달만; 페이지는 아직 미사용)
    };
  }
  function currentHash() {
    return '#lk=' + encodeURIComponent(JSON.stringify(buildPreviewData()));
  }

  /* ── iframe 갱신: (design, view)로 파일 결정, scenario는 해시로 ── */
  function render() {
    const src = CONTENT[state.design][state.view];
    const nextSrc = src + '?v=' + CACHE_VERSION + currentHash();
    if (frame.getAttribute('src') !== nextSrc) frame.setAttribute('src', nextSrc);
  }

  /* ── 세그먼트 활성 토글 유틸 ── */
  function activate(container, attr, value) {
    Array.from(container.querySelectorAll('button')).forEach(b => {
      const on = b.dataset[attr] === value;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function setDesign(design) {
    if (!CONTENT[design]) return;
    state.design = design;
    body.setAttribute('data-design', design);
    activate(designSeg, 'design', design);
    render();
  }
  function setView(view) {
    if (!CONTENT[state.design][view]) return;
    state.view = view;
    body.setAttribute('data-view', view);
    activate(viewSeg, 'view', view);
    render();
  }
  function postToFrame() {
    try { frame.contentWindow.postMessage({ __lkPreview: buildPreviewData() }, '*'); } catch (e) {}
  }
  function setScenario(scenario) {
    state.scenario = String(scenario);
    Array.from(scenarioList.querySelectorAll('.sp-item')).forEach(b => {
      const on = b.dataset.scenario === state.scenario;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    // iframe 리로드(해시 변경) 대신 postMessage로 시나리오만 전달 — 배포(https)에선 해시-only 변경 시 리로드가 안 돼 전환이 안 되던 문제 해결
    postToFrame();
  }

  /* ── 이벤트 바인딩 ── */
  designSeg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (b) setDesign(b.dataset.design);
  });
  viewSeg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (b) setView(b.dataset.view);
  });
  window.addEventListener('scroll', () => {
    updatePortfolioHeader(window.scrollY || document.documentElement.scrollTop || 0);
  }, { passive: true });
  document.querySelector('.pv-stage').addEventListener('scroll', e => {
    updatePortfolioHeader(e.currentTarget.scrollTop);
  }, { passive: true });
  scenarioList.addEventListener('click', e => {
    const b = e.target.closest('.sp-item'); if (b) setScenario(b.dataset.scenario);
  });

  // 플로팅 메뉴 접기 / 닫기 / 다시 열기
  btnCollapse.addEventListener('click', () => panel.classList.toggle('collapsed'));
  btnClose.addEventListener('click', () => { panel.hidden = true; fab.hidden = false; });
  fab.addEventListener('click', () => { fab.hidden = true; panel.hidden = false; panel.classList.remove('collapsed'); });

  // iframe 로드(디자인/뷰포트 전환 등)마다 현재 시나리오 재전달
  frame.addEventListener('load', () => {
    postToFrame();
    attachFrameScroll();
  });

  /* ── 초기 렌더 ── */
  render();
})();
