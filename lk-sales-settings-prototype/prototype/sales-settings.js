// State/Flow 단계에서 채울 예정
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.hub-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.hub-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const step = tab.dataset.step;
      document.querySelectorAll('.step-panel').forEach((panel) => {
        panel.classList.toggle('hidden', panel.id !== `step-${step}`);
      });
    });
  });

  document.querySelectorAll('.sidebar-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const key = tab.dataset.tab;
      document.querySelectorAll('.sidebar-tab-content').forEach((content) => {
        content.classList.toggle('active', content.dataset.tabContent === key);
      });
    });
  });

  document.querySelectorAll('.option-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.option-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const key = tab.dataset.optionTab;
      document.querySelectorAll('.option-tab-content').forEach((content) => {
        content.classList.toggle('hidden', content.dataset.optionTabContent !== key);
      });
    });
  });

  // 아코디언 접기/펼치기 — 이벤트 위임(추후 Flow 단계에서 동적으로 추가되는 카드도 동작)
  document.addEventListener('click', (e) => {
    const header = e.target.closest('[data-accordion-toggle]');
    if (!header) return;
    // 헤더 안의 조작 요소(삭제 버튼/스위치/체크박스) 클릭은 접기/펼치기로 처리하지 않는다
    if (e.target.closest('.offer-delete-btn') || e.target.closest('.switch') || e.target.closest('.checkbox')) return;
    const body = header.nextElementSibling;
    const chevron = header.querySelector('.chevron');
    body.classList.toggle('hidden');
    chevron.classList.toggle('open');
    // 공통 규칙: 열림 = chevron-up / 닫힘 = chevron-down
    const use = chevron.querySelector('use');
    if (use) use.setAttribute('href', chevron.classList.contains('open') ? '#chevron-up' : '#chevron-down');
  });

  // 토글 버튼 그룹: 선택 상태 전환 + 연결된 content-switch 표시/숨김
  document.querySelectorAll('[data-toggle-group]').forEach((group) => {
    group.dataset.bound = '1'; // 초기 바인딩 완료 표시 (복제 카드용 위임 핸들러가 중복 처리하지 않도록)
    const key = group.dataset.toggleGroup;
    const buttons = group.querySelectorAll('.toggle-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        const value = btn.dataset.value;
        document.querySelectorAll(`[data-content-for="${key}"]`).forEach((content) => {
          const isNowVisible = content.dataset.contentValue === value;
          content.classList.toggle('hidden', !isNowVisible);
          if (isNowVisible) {
            content.querySelectorAll('[data-autofill-start]').forEach((input) => {
              if (!input.value) input.value = formatDate(new Date());
            });
          }
        });
      });
    });
  });

  // 복제된 카드 안의 토글 버튼 그룹(초기 바인딩 안 된 것) — 이벤트 위임, 같은 카드(.accordion) 범위에서만 content-switch 처리
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.toggle-btn');
    if (!btn) return;
    const group = btn.closest('[data-toggle-group]');
    if (!group || group.dataset.bound === '1') return;
    const key = group.dataset.toggleGroup;
    group.querySelectorAll('.toggle-btn').forEach((b) => b.classList.toggle('selected', b === btn));
    const scope = group.closest('.accordion') || document;
    scope.querySelectorAll(`[data-content-for="${key}"]`).forEach((content) => {
      const isNowVisible = content.dataset.contentValue === btn.dataset.value;
      content.classList.toggle('hidden', !isNowVisible);
      if (isNowVisible) {
        content.querySelectorAll('[data-autofill-start]').forEach((input) => {
          if (!input.value) input.value = formatDate(new Date());
        });
      }
    });
  });

  // 라디오 그룹: 선택 상태(.selected 박스 하이라이트) 전환 + 연결된 content-switch 표시/숨김 — 이벤트 위임
  document.addEventListener('change', (e) => {
    const radio = e.target.closest('[data-radio-group]');
    if (!radio) return;
    const key = radio.dataset.radioGroup;
    document.querySelectorAll(`[data-radio-group="${key}"]`).forEach((r) => {
      const box = r.closest('.radio-option-box');
      if (box) box.classList.toggle('selected', r.checked);
    });
    document.querySelectorAll(`[data-content-for="${key}"]`).forEach((content) => {
      content.classList.toggle('hidden', content.dataset.contentValue !== radio.value);
    });
  });

  // Switch: 라벨 텍스트 OFF/ON 전환 (라벨이 OFF/ON인 경우만) — 이벤트 위임
  document.addEventListener('change', (e) => {
    if (e.target.matches('.switch input[type="checkbox"]')) {
      const label = e.target.closest('.switch').querySelector('.switch-label');
      if (label.textContent === 'OFF' || label.textContent === 'ON') {
        label.textContent = e.target.checked ? 'ON' : 'OFF';
      }
    }
  });

  // ══════════ 옵션 공개/비공개 + 공개 개수 제한 ══════════
  // 택1형 그룹: 공개 최대 3개 / 추가 구매형 그룹: 공개 최대 1개 / 옵션 아이템: 그룹당 공개 최대 30개
  const MAX_PUBLIC_CHOICE_GROUPS = 3;   // 택1형: 공개 최대 3개
  const MAX_PUBLIC_ADDON_GROUPS = 1;    // 추가 구매형: 공개 최대 1개
  const MAX_OPTION_GROUPS = 10;         // 그룹 총 개수(비공개 포함) 상한
  const MAX_PUBLIC_OPTION_ITEMS = 5;    // 아이템: 공개 최대 5개 (실서비스는 30, 프로토타입 축소)
  const MAX_OPTION_ITEMS = 10;          // 아이템 총 개수(비공개 포함) 상한 (실서비스는 40, 프로토타입 축소)

  function cardHeaderToggle(card) {
    return card.querySelector(':scope > .accordion-header .switch input[type="checkbox"]');
  }

  function setCardVisibility(card, isPublic) {
    const toggle = cardHeaderToggle(card);
    if (!toggle) return;
    toggle.checked = isPublic;
    const label = toggle.closest('.switch').querySelector('.switch-label');
    if (label) label.textContent = isPublic ? '공개' : '비공개';
    card.querySelector(':scope > .accordion-header').classList.toggle('private', !isPublic);
  }

  function publicCardCount(cards) {
    return cards.filter((card) => {
      const toggle = cardHeaderToggle(card);
      return toggle && toggle.checked;
    }).length;
  }

  function choiceGroupCards() {
    return Array.from(document.querySelectorAll('#choiceList .option-group-accordion'));
  }

  function addonGroupCards() {
    return Array.from(document.querySelectorAll('#addonList .option-group-accordion'));
  }

  function showOptionToast(toastId, message) {
    const toast = document.getElementById(toastId);
    if (!toast) return;
    toast.querySelector('.toast-message').textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => toast.classList.add('hidden'), 3000);
  }

  // 공개 배지 갱신: 탭 배지(택1형 n/3, 추가 구매형 n/1) + 그룹 내 옵션 아이템 배지(n/30)
  function updateOptionBadges() {
    const choiceBadge = document.getElementById('choiceCounterBadge');
    if (choiceBadge) choiceBadge.textContent = `공개 ${publicCardCount(choiceGroupCards())}/${MAX_PUBLIC_CHOICE_GROUPS}`;
    const addonBadge = document.getElementById('addonCounterBadge');
    if (addonBadge) addonBadge.textContent = `공개 ${publicCardCount(addonGroupCards())}/${MAX_PUBLIC_ADDON_GROUPS}`;
    document.querySelectorAll('#choiceList .option-group-accordion, #addonList .option-group-accordion').forEach((group) => {
      const badge = group.querySelector('.option-item-section-label .badge');
      if (!badge) return;
      const items = Array.from(group.querySelectorAll('.option-item-accordion'));
      badge.textContent = `공개 ${publicCardCount(items)}/${MAX_PUBLIC_OPTION_ITEMS}`;
    });
  }

  document.addEventListener('change', (e) => {
    if (!e.target.matches('.accordion-header .switch input[type="checkbox"]')) return;
    if (e.target.matches('.offer-visibility-toggle')) return;
    const label = e.target.closest('.switch').querySelector('.switch-label');
    if (label.textContent !== '공개' && label.textContent !== '비공개') return;
    const card = e.target.closest('.accordion');

    // 공개 전환 시 개수 제한 검사 (제한 초과면 되돌리고 경고 토스트)
    if (e.target.checked) {
      if (card.classList.contains('option-item-accordion')) {
        const group = card.closest('.option-group-accordion');
        const items = Array.from(group.querySelectorAll('.option-item-accordion'));
        if (publicCardCount(items) > MAX_PUBLIC_OPTION_ITEMS) {
          e.target.checked = false;
          showOptionToast('optionPublicLimitToast', `공개 가능한 옵션 아이템은 최대 ${MAX_PUBLIC_OPTION_ITEMS}개입니다. 기존 아이템을 비공개로 전환 후 시도해 주세요.`);
        }
      } else if (card.classList.contains('option-group-accordion')) {
        const inAddon = !!card.closest('#addonList');
        const groups = inAddon ? addonGroupCards() : choiceGroupCards();
        const limit = inAddon ? MAX_PUBLIC_ADDON_GROUPS : MAX_PUBLIC_CHOICE_GROUPS;
        if (publicCardCount(groups) > limit) {
          e.target.checked = false;
          showOptionToast('optionPublicLimitToast', `공개 가능한 옵션은 최대 ${limit}개입니다. 기존 옵션을 비공개로 전환 후 시도해 주세요.`);
        }
      }
    }

    label.textContent = e.target.checked ? '공개' : '비공개';
    e.target.closest('.accordion-header').classList.toggle('private', !e.target.checked);
    updateOptionBadges();
  });

  // 숫자만 입력 가능한 필드: 숫자 이외 문자는 제거하고, 천 단위 콤마를 자동으로 붙인다
  // 포맷이 바뀌면 input 이벤트를 한 번 더 쏴서 헤더/요약 등 파생 표시도 콤마 포함 값으로 갱신한다
  document.addEventListener('input', (e) => {
    if (!e.target.matches('[data-numeric-only]')) return;
    const input = e.target;
    const digits = input.value.replace(/[^0-9]/g, '');
    const formatted = digits ? parseInt(digits, 10).toLocaleString('en-US') : '';
    if (formatted === input.value) return;
    // 커서 위치: 끝에서부터의 거리를 유지 (콤마 삽입/삭제로 길이가 변해도 자연스럽게)
    const fromEnd = input.value.length - (input.selectionStart || 0);
    input.value = formatted;
    const pos = Math.max(0, formatted.length - fromEnd);
    try { input.setSelectionRange(pos, pos); } catch (err) { /* 포커스 없는 경우 무시 */ }
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  // 필드 에러 표시 공용 함수 — message: 문자열(해당 문구로 표시) / true(기존 문구 유지하며 표시) / null·false(숨김)
  // (ID가 아니라 같은 .field-block 안의 .field-error를 찾으므로, 카드가 여러 개 복제돼도 각자 올바르게 동작한다)
  function setFieldError(input, message) {
    const field = input.closest('.text-field');
    const fieldBlock = input.closest('.field-block');
    const errorEl = fieldBlock && fieldBlock.querySelector('.field-error');
    const accordion = field.closest('.accordion');
    const hasError = !!message;

    field.classList.toggle('error', hasError);
    if (errorEl) {
      if (typeof message === 'string') errorEl.textContent = message;
      errorEl.classList.toggle('hidden', !hasError);
    }
    // 아코디언 에러 테두리: 카드 안에 에러 필드가 하나라도 남아 있으면 유지
    if (accordion) {
      accordion.classList.toggle('error', hasError || !!accordion.querySelector('.text-field.error'));
    }
  }

  function setRequiredFieldError(input, hasError) {
    setFieldError(input, hasError ? true : null);
  }

  // 필수 입력 필드: blur 시 비어있으면 에러 표시
  document.addEventListener(
    'focusout',
    (e) => {
      if (!e.target.matches('[data-required-field]')) return;
      setRequiredFieldError(e.target, !e.target.value.trim());
    },
    true
  );

  // 필수 입력 필드: 값을 입력하는 즉시 에러 해제 (blur를 기다리지 않음)
  document.addEventListener('input', (e) => {
    if (!e.target.matches('[data-required-field]')) return;
    if (e.target.value.trim()) setRequiredFieldError(e.target, false);
  });

  // ══════════ 정가 설정 (Figma flow: 정가 설정 섹션) ══════════
  // 헤더 실시간 갱신 + 이름 글자수 검증 + 가격 검증 + 판매기간 동작 + 판매수량/대기자 모집 연동
  const baseAccordionEl = document.getElementById('baseAccordion');
  if (baseAccordionEl) {
    const baseNameDisplay = document.getElementById('baseNameDisplay');
    const baseSummaryPriceKey = document.getElementById('baseSummaryPriceKey');
    const baseSummaryPriceVal = document.getElementById('baseSummaryPriceVal');
    const baseSummaryQtyKey = document.getElementById('baseSummaryQtyKey');
    const baseSummaryQtyVal = document.getElementById('baseSummaryQtyVal');
    const baseSummaryPeriodVal = document.getElementById('baseSummaryPeriodVal');
    const baseNameInput = document.getElementById('baseNameInput');
    const baseNameCount = document.getElementById('baseNameCount');
    const basePriceRow = document.getElementById('basePriceRow');
    const baseUsdBlock = document.getElementById('baseUsdBlock');
    const baseKrwPriceInput = document.getElementById('baseKrwPriceInput');
    const baseUsdPriceInput = document.getElementById('baseUsdPriceInput');
    const baseQtyBlock = document.getElementById('baseQtyBlock');
    const baseQtyInput = document.getElementById('baseQtyInput');
    const baseQtyUnlimCheckbox = document.getElementById('baseQtyUnlimCheckbox');
    const baseStartDateInput = document.getElementById('baseStartDateInput');
    const baseStartTimeField = document.getElementById('baseStartTimeField');
    const baseStartTimeInput = document.getElementById('baseStartTimeInput');
    const baseEndDateInput = document.getElementById('baseEndDateInput');
    const baseEndTimeField = document.getElementById('baseEndTimeField');
    const baseEndTimeInput = document.getElementById('baseEndTimeInput');
    const baseEndUnlimCheckbox = document.getElementById('baseEndUnlimCheckbox');
    const baseTimeToggleSwitch = document.getElementById('baseTimeToggleSwitch');
    const baseTimeToggleCheckbox = document.getElementById('baseTimeToggleCheckbox');
    const baseWaitlistRow = document.getElementById('baseWaitlistRow');
    const baseWaitlistToggle = document.getElementById('baseWaitlistToggle');
    const paidTypeGroup = document.querySelector('[data-toggle-group="paidType"]');
    const currencyMulti = document.getElementById('currencyMultiToggle');
    const offerListEl = document.getElementById('offerList');

    const PRICE_MAX = 999999999;
    const NAME_MAX = 70;

    function isPaidTypeFree() {
      const selected = paidTypeGroup && paidTypeGroup.querySelector('.toggle-btn.selected');
      return selected && selected.dataset.value === 'free';
    }

    function isMultiCurrency() {
      return !!(currencyMulti && currencyMulti.checked);
    }

    // ── 헤더 요약 ──
    function updateBaseAccordionHeader() {
      baseNameDisplay.textContent = baseNameInput.value.trim() || '-';

      const isFree = isPaidTypeFree();
      baseSummaryPriceKey.classList.toggle('hidden', isFree);
      baseSummaryPriceVal.classList.toggle('hidden', isFree);
      if (!isFree) {
        let priceText = `KRW ${baseKrwPriceInput.value.trim() || '0'}`;
        if (isMultiCurrency() && baseUsdPriceInput.value.trim()) priceText += `/USD ${baseUsdPriceInput.value.trim()}`;
        baseSummaryPriceVal.textContent = priceText;
      }

      // 통합 설정이면 헤더에 판매 수량 자체를 노출하지 않는다
      const qtyHidden = getQtyLimitValue() === 'limited' && getQtyLimitMode() === 'unified';
      baseSummaryQtyKey.classList.toggle('hidden', qtyHidden);
      baseSummaryQtyVal.classList.toggle('hidden', qtyHidden);
      if (!qtyHidden) baseSummaryQtyVal.textContent = qtySummaryText();

      if (!baseStartDateInput.value.trim()) {
        baseSummaryPeriodVal.textContent = '-';
      } else {
        const withTime = baseTimeToggleCheckbox.checked;
        const start = withTime ? `${baseStartDateInput.value} ${baseStartTimeInput.value}` : baseStartDateInput.value;
        if (baseEndUnlimCheckbox.checked || !baseEndDateInput.value.trim()) {
          baseSummaryPeriodVal.textContent = `${start} - 종료일\u00A0없음`;
        } else {
          const end = withTime ? `${baseEndDateInput.value} ${baseEndTimeInput.value}` : baseEndDateInput.value;
          baseSummaryPeriodVal.textContent = `${start} - ${end}`;
        }
      }
    }

    // ── 이름: 글자 수 카운터 + 미입력(blur)/최대 글자 수 초과 에러 ──
    function validateBaseName(isBlur) {
      const len = baseNameInput.value.length;
      baseNameCount.textContent = `${len}/${NAME_MAX}`;
      baseNameCount.classList.toggle('over', len > NAME_MAX);
      if (len > NAME_MAX) setFieldError(baseNameInput, '최대 글자 수를 초과했습니다.');
      else if (len === 0) setFieldError(baseNameInput, isBlur ? '이름을 입력해 주세요.' : null);
      else setFieldError(baseNameInput, null);
    }

    // ── 가격: 미입력(blur) / 최대값 초과 / 오퍼 할인가보다 낮음 ──
    function parsePrice(value) {
      const digits = value.replace(/[^0-9]/g, '');
      return digits ? parseInt(digits, 10) : null;
    }

    // 오퍼 카드들의 "{화폐} 할인 가격" 필드 중 최댓값 (오퍼가 없거나 모두 비어있으면 null)
    function maxOfferDiscount(kind) {
      if (!offerListEl) return null;
      let max = null;
      offerListEl.querySelectorAll('.field-label').forEach((label) => {
        if (!label.textContent.startsWith(`${kind} 할인 가격`)) return;
        const input = label.closest('.field-block').querySelector('.text-field-input');
        const n = input && parsePrice(input.value);
        if (n !== null && (max === null || n > max)) max = n;
      });
      return max;
    }

    // mode: 'input'(비면 에러 해제) / 'blur'(비면 에러 표시) / 'passive'(비면 그대로 둠 — 오퍼/화폐 변경발 재검증)
    function validateBasePrice(input, kind, mode) {
      const raw = input.value.trim();
      if (!raw) {
        if (mode === 'blur') setFieldError(input, '가격을 입력해 주세요.');
        else if (mode === 'input') setFieldError(input, null);
        return;
      }
      const n = parsePrice(raw);
      if (n === null) return;
      if (n > PRICE_MAX) {
        setFieldError(input, kind === 'KRW'
          ? '판매 가격은 최대 999,999,999원까지 입력할 수 있습니다.'
          : '판매 가격은 최대 $999,999,999까지 입력할 수 있습니다.');
        return;
      }
      const maxDiscount = maxOfferDiscount(kind);
      if (maxDiscount !== null && n < maxDiscount) {
        setFieldError(input, isMultiCurrency()
          ? '정가는 할인가보다 낮게 설정할 수 없습니다. 할인가를 먼저 조정해 주세요.'
          : '정가는 오퍼 할인가보다 낮게 설정할 수 없습니다. 할인가를 먼저 조정해 주세요.');
        return;
      }
      setFieldError(input, null);
    }

    function revalidateBasePrices() {
      validateBasePrice(baseKrwPriceInput, 'KRW', 'passive');
      if (isMultiCurrency()) validateBasePrice(baseUsdPriceInput, 'USD', 'passive');
    }

    // ── 화폐 설정: 2가지 화폐 사용 시에만 USD 가격 필드 노출 (정가 + 오퍼 + 옵션 아이템) ──
    function applyCurrencyMode() {
      // 옵션 아이템의 USD 추가 가격(.option-usd-part)은 body 클래스 기반 CSS로 일괄 제어
      document.body.classList.toggle('multi-currency', isMultiCurrency());
      baseUsdBlock.classList.toggle('hidden', !isMultiCurrency());
      if (!isMultiCurrency()) setFieldError(baseUsdPriceInput, null);
      revalidateBasePrices();
      offerCards().forEach((card) => {
        card.querySelectorAll('.offer-usd-part').forEach((el) => el.classList.toggle('hidden', !isMultiCurrency()));
        setOfferHint(card, 'USD');
        updateOfferHeader(card);
      });
      updateBaseAccordionHeader();
    }

    // ── 판매 기간: 시간 설정 ON/OFF에 따라 시간 필드 표시 (ON 시 기본값 12:00 / 23:59) ──
    function applyTimeToggle() {
      const on = baseTimeToggleCheckbox.checked;
      baseTimeToggleSwitch.querySelector('.switch-label').textContent = on ? '시간 설정 ON' : '시간 설정 OFF';
      baseStartTimeField.classList.toggle('hidden', !on);
      baseEndTimeField.classList.toggle('hidden', !on || baseEndUnlimCheckbox.checked);
      if (on) {
        if (!baseStartTimeInput.value.trim()) baseStartTimeInput.value = '00:00';
        if (!baseEndTimeInput.value.trim()) baseEndTimeInput.value = '23:59';
      }
    }

    // ── 판매 기간: 종료일 없음 체크 시 종료일 필드 비활성 (시간 설정 토글과는 무관하게 동작) ──
    function applyEndUnlim() {
      const noEnd = baseEndUnlimCheckbox.checked;
      baseEndDateInput.closest('.text-field').classList.toggle('disabled', noEnd);
      baseEndDateInput.disabled = noEnd;
      if (noEnd) {
        baseEndDateInput.value = '';
        baseEndDateInput.placeholder = '종료일 없이 무제한으로 판매합니다.';
        setFieldError(baseEndDateInput, null);
      } else {
        baseEndDateInput.placeholder = '종료일을 선택해 주세요.';
      }
      applyTimeToggle();
    }

    // ── 판매 수량: 미입력(blur)/최대값 초과 에러 ──
    function validateBaseQty(mode) {
      const raw = baseQtyInput.value.trim();
      if (!raw) {
        if (mode === 'blur') setFieldError(baseQtyInput, '판매 수량을 입력해 주세요.');
        else if (mode === 'input') setFieldError(baseQtyInput, null);
        return;
      }
      const n = parsePrice(raw);
      if (n !== null && n > PRICE_MAX) setFieldError(baseQtyInput, '판매 수량은 최대 999,999,999까지 입력할 수 있습니다.');
      else setFieldError(baseQtyInput, null);
    }

    // ── 판매 수량 설정(공통 아코디언)과의 연동 ──
    // 판매 수량 입력 필드: "제한 있음 + 분리 설정"일 때만 표시
    // 대기자 모집: "제한 있음"일 때만 표시 (분리 설정에서 정가 수량 무제한 체크 시 숨김)
    function getQtyLimitValue() {
      const selected = document.querySelector('[data-toggle-group="qtyLimit"] .toggle-btn.selected');
      return selected ? selected.dataset.value : 'unlimited';
    }

    function getQtyLimitMode() {
      const checked = document.querySelector('input[name="qtyLimitMode"]:checked');
      return checked ? checked.value : 'separate';
    }

    function qtySummaryText() {
      if (isPaidTypeFree() || getQtyLimitValue() !== 'limited') return '무제한';
      if (getQtyLimitMode() === 'unified') {
        const totalQtyInput = document.getElementById('totalQtyInput');
        return (totalQtyInput && totalQtyInput.value.trim()) || '-';
      }
      return baseQtyUnlimCheckbox.checked ? '무제한' : baseQtyInput.value.trim() || '-';
    }

    function updateWaitlistVisibility() {
      const limited = getQtyLimitValue() === 'limited';
      const separateUnlim = getQtyLimitMode() === 'separate' && baseQtyUnlimCheckbox.checked;
      baseWaitlistRow.classList.toggle('hidden', isPaidTypeFree() || !limited || separateUnlim);
    }

    function applyQtySettingsVisibility() {
      const showQtyField = !isPaidTypeFree() && getQtyLimitValue() === 'limited' && getQtyLimitMode() === 'separate';
      baseQtyBlock.classList.toggle('hidden', !showQtyField);
      offerCards().forEach((card) => card.querySelector('.offer-qty-block').classList.toggle('hidden', !showQtyField));
      updateWaitlistVisibility();
    }

    function applyQtyUnlim() {
      const unlimited = baseQtyUnlimCheckbox.checked;
      baseQtyInput.disabled = unlimited;
      baseQtyInput.closest('.text-field').classList.toggle('disabled', unlimited);
      if (unlimited) {
        baseQtyInput.value = '';
        baseQtyInput.placeholder = '무제한으로 판매합니다.';
        setFieldError(baseQtyInput, null);
      } else {
        baseQtyInput.placeholder = '판매 수량을 입력해 주세요.';
      }
      updateWaitlistVisibility();
    }

    // ── 판매 유형: 무료면 가격/판매 수량/대기자 모집 + 오퍼 섹션 전체 숨김 ──
    // 오퍼 섹션은 숨기기만 하고 DOM은 유지 → 유료로 되돌리면 입력했던 오퍼 내용이 그대로 복귀된다
    const offerSectionEl = document.querySelector('.offer-section');
    function applyPaidTypeVisibility() {
      const isFree = isPaidTypeFree();
      basePriceRow.classList.toggle('hidden', isFree);
      if (offerSectionEl) offerSectionEl.classList.toggle('hidden', isFree);
      applyQtySettingsVisibility();
    }

    // ── 이벤트 연결 ──
    baseAccordionEl.addEventListener('input', updateBaseAccordionHeader);
    baseAccordionEl.addEventListener('change', updateBaseAccordionHeader);
    if (paidTypeGroup) {
      paidTypeGroup.addEventListener('click', () => setTimeout(() => {
        applyPaidTypeVisibility();
        updateBaseAccordionHeader();
      }, 0));
    }

    baseNameInput.addEventListener('input', () => validateBaseName(false));
    baseNameInput.addEventListener('focusout', () => validateBaseName(true));

    baseKrwPriceInput.addEventListener('input', () => validateBasePrice(baseKrwPriceInput, 'KRW', 'input'));
    baseKrwPriceInput.addEventListener('focusout', () => validateBasePrice(baseKrwPriceInput, 'KRW', 'blur'));
    baseUsdPriceInput.addEventListener('input', () => validateBasePrice(baseUsdPriceInput, 'USD', 'input'));
    baseUsdPriceInput.addEventListener('focusout', () => validateBasePrice(baseUsdPriceInput, 'USD', 'blur'));
    if (offerListEl) offerListEl.addEventListener('input', revalidateBasePrices);
    if (currencyMulti) currencyMulti.addEventListener('change', applyCurrencyMode);

    baseQtyInput.addEventListener('input', () => validateBaseQty('input'));
    baseQtyInput.addEventListener('focusout', () => validateBaseQty('blur'));

    // 판매 수량 설정(제한 없음/있음, 분리/통합) 변경 → 정가 카드의 수량 필드·대기자 모집 노출 + 헤더 갱신
    const syncQtySettings = () => {
      applyQtySettingsVisibility();
      updateBaseAccordionHeader();
      offerCards().forEach(updateOfferHeader);
    };
    document.querySelectorAll('[data-toggle-group="qtyLimit"] .toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTimeout(syncQtySettings, 0));
    });
    document.querySelectorAll('input[name="qtyLimitMode"]').forEach((radio) => {
      radio.addEventListener('change', syncQtySettings);
    });
    const totalQtyInputEl = document.getElementById('totalQtyInput');
    if (totalQtyInputEl) totalQtyInputEl.addEventListener('input', updateBaseAccordionHeader);

    baseTimeToggleCheckbox.addEventListener('change', applyTimeToggle);
    baseEndUnlimCheckbox.addEventListener('change', applyEndUnlim);
    baseQtyUnlimCheckbox.addEventListener('change', applyQtyUnlim);
    baseWaitlistToggle.addEventListener('change', () => {
      baseWaitlistRow.classList.toggle('waitlist-on', baseWaitlistToggle.checked);
    });

    // ══════════ 오퍼 카드 (Figma flow: 오퍼 카드 섹션) ══════════
    // 기본 동작은 정가 카드와 동일. 차이: 할인 가격↔할인율 상호 계산, 정가 대비 힌트,
    // 공개/비공개 헤더, 오퍼 간 이름 중복 검사, 무제한 조건(정가 무제한일 때만) + 안내 다이얼로그, 쿠폰 중복 사용
    const offerCounterBadge = document.getElementById('offerCounterBadge');
    const offerEmptyBoxEl = document.getElementById('offerEmptyBox');
    const offerTemplate = document.getElementById('offerCardTemplate');
    const addOfferBtnEl = document.getElementById('addOfferBtn');
    const allUnlimDialog = document.getElementById('allUnlimDialog');
    const allUnlimConfirmBtn = document.getElementById('allUnlimConfirmBtn');

    function formatNum(n) {
      return n.toLocaleString('en-US');
    }

    function offerCards() {
      return offerListEl ? Array.from(offerListEl.querySelectorAll('.offer-accordion')) : [];
    }

    // ── 헤더: 이름/가격/판매 수량/판매 기간 요약 (미입력 값은 "-") ──
    function updateOfferHeader(card) {
      card.querySelector('.offer-header-title').textContent = card.querySelector('.offer-name-input').value.trim() || '-';

      const krw = card.querySelector('.offer-krw-price').value.trim();
      let priceText = '-';
      if (krw) {
        priceText = `KRW ${krw}`;
        const usd = card.querySelector('.offer-usd-price').value.trim();
        if (isMultiCurrency() && usd) priceText += `/USD ${usd}`;
      }
      card.querySelector('.offer-summary-price').textContent = priceText;

      // 통합 설정이면 판매 수량 미노출, 제한 없음이면 무제한
      const qtyHidden = getQtyLimitValue() === 'limited' && getQtyLimitMode() === 'unified';
      card.querySelector('.offer-summary-qty-key').classList.toggle('hidden', qtyHidden);
      const qtyVal = card.querySelector('.offer-summary-qty');
      qtyVal.classList.toggle('hidden', qtyHidden);
      if (!qtyHidden) {
        if (getQtyLimitValue() !== 'limited' || card.querySelector('.offer-qty-unlim').checked) qtyVal.textContent = '무제한';
        else qtyVal.textContent = card.querySelector('.offer-qty-input').value.trim() || '-';
      }

      const startDate = card.querySelector('.offer-start-date').value.trim();
      const periodVal = card.querySelector('.offer-summary-period');
      if (!startDate) {
        periodVal.textContent = '-';
      } else {
        const withTime = card.querySelector('.offer-time-toggle').checked;
        const start = withTime ? `${startDate} ${card.querySelector('.offer-start-time').value}` : startDate;
        const endDate = card.querySelector('.offer-end-date').value.trim();
        if (card.querySelector('.offer-end-unlim').checked || !endDate) {
          periodVal.textContent = `${start} - 종료일\u00A0없음`;
        } else {
          periodVal.textContent = `${start} - ${withTime ? `${endDate} ${card.querySelector('.offer-end-time').value}` : endDate}`;
        }
      }
    }

    // ── 가격 힌트: "정가 대비 {정가}원 ↓ {할인금액}원 ({할인율}%)" / 정가 미설정 시 안내 ──
    function setOfferHint(card, kind) {
      const hint = card.querySelector(kind === 'KRW' ? '.offer-krw-hint' : '.offer-usd-hint');
      const base = parsePrice((kind === 'KRW' ? baseKrwPriceInput : baseUsdPriceInput).value);
      if (base === null) {
        hint.textContent = '정가를 먼저 설정해 주세요.';
        return;
      }
      const price = parsePrice(card.querySelector(kind === 'KRW' ? '.offer-krw-price' : '.offer-usd-price').value);
      const unit = kind === 'KRW' ? '원' : '';
      const sign = kind === 'KRW' ? '' : '$';
      let accent;
      if (price === null) {
        accent = '↓ - (-%)';
      } else {
        const diff = base - price;
        const rate = base > 0 ? Math.round((diff / base) * 100) : 0;
        accent = `↓ ${sign}${formatNum(diff)}${unit} (${rate}%)`;
      }
      hint.textContent = `정가 대비 ${sign}${formatNum(base)}${unit} `;
      const span = document.createElement('span');
      span.className = 'price-hint-accent';
      span.textContent = accent;
      hint.appendChild(span);
    }

    // ── 할인 가격 ↔ 할인율 상호 계산 ──
    // 음수 방지: 할인가가 정가보다 커도 할인율은 0 밑으로 내려가지 않고,
    //           할인율이 100을 넘어도 할인가는 0 밑으로 내려가지 않는다 (유효성 에러는 별도 표시)
    function syncOfferRateFromPrice(card, kind) {
      const base = parsePrice((kind === 'KRW' ? baseKrwPriceInput : baseUsdPriceInput).value);
      const price = parsePrice(card.querySelector(kind === 'KRW' ? '.offer-krw-price' : '.offer-usd-price').value);
      if (base === null || base <= 0 || price === null) return;
      const rate = Math.max(0, Math.min(100, Math.round(((base - price) / base) * 100)));
      card.querySelector(kind === 'KRW' ? '.offer-krw-rate' : '.offer-usd-rate').value = String(rate);
    }

    function syncOfferPriceFromRate(card, kind) {
      const base = parsePrice((kind === 'KRW' ? baseKrwPriceInput : baseUsdPriceInput).value);
      const rate = parsePrice(card.querySelector(kind === 'KRW' ? '.offer-krw-rate' : '.offer-usd-rate').value);
      if (base === null || rate === null) return;
      const price = Math.max(0, Math.round(base * (1 - rate / 100)));
      card.querySelector(kind === 'KRW' ? '.offer-krw-price' : '.offer-usd-price').value = formatNum(price);
    }

    // ── 검증: 할인가는 정가보다 낮아야 함 + 미입력(blur한 필드만) ──
    function validateOfferPricePair(card, kind, mode, blurredInput) {
      const priceInput = card.querySelector(kind === 'KRW' ? '.offer-krw-price' : '.offer-usd-price');
      const rateInput = card.querySelector(kind === 'KRW' ? '.offer-krw-rate' : '.offer-usd-rate');
      const base = parsePrice((kind === 'KRW' ? baseKrwPriceInput : baseUsdPriceInput).value);
      const price = parsePrice(priceInput.value);
      const tooHigh = base !== null && price !== null && price >= base;

      [priceInput, rateInput].forEach((input) => {
        const emptyMsg = input === priceInput ? '할인 가격을 입력해 주세요.' : '할인율을 입력해 주세요.';
        if (tooHigh) {
          setFieldError(input, '정가보다 낮은 가격으로 설정해 주세요.');
        } else if (!input.value.trim()) {
          if (mode === 'blur' && input === blurredInput) setFieldError(input, emptyMsg);
          else if (mode === 'input') setFieldError(input, null);
        } else {
          setFieldError(input, null);
        }
      });
    }

    // ── USD: KRW 할인율 적용 체크 시 USD 필드 비활성 + 자동 계산 ──
    function applyOfferUsdFollow(card) {
      const follow = card.querySelector('.offer-usd-follow').checked;
      const usdPrice = card.querySelector('.offer-usd-price');
      const usdRate = card.querySelector('.offer-usd-rate');
      usdPrice.disabled = follow;
      usdRate.disabled = follow;
      usdPrice.closest('.text-field').classList.toggle('disabled', follow);
      usdRate.closest('.text-field').classList.toggle('disabled', follow);
      if (follow) {
        const krwRate = parsePrice(card.querySelector('.offer-krw-rate').value);
        const usdBase = parsePrice(baseUsdPriceInput.value);
        if (krwRate !== null) {
          usdRate.value = String(krwRate);
          if (usdBase !== null) usdPrice.value = formatNum(Math.round(usdBase * (1 - krwRate / 100)));
        }
        validateOfferPricePair(card, 'USD', 'passive');
        setOfferHint(card, 'USD');
      }
    }

    // ── 판매 수량 ──
    function validateOfferQty(card, mode) {
      const input = card.querySelector('.offer-qty-input');
      const raw = input.value.trim();
      if (!raw) {
        if (mode === 'blur') setFieldError(input, '판매 수량을 입력해 주세요.');
        else if (mode === 'input') setFieldError(input, null);
        return;
      }
      const n = parsePrice(raw);
      if (n !== null && n > PRICE_MAX) setFieldError(input, '판매 수량은 최대 999,999,999까지 입력할 수 있습니다.');
      else setFieldError(input, null);
    }

    function applyOfferQtyUnlim(card) {
      const unlimited = card.querySelector('.offer-qty-unlim').checked;
      const input = card.querySelector('.offer-qty-input');
      input.disabled = unlimited;
      input.closest('.text-field').classList.toggle('disabled', unlimited);
      if (unlimited) {
        input.value = '';
        input.placeholder = '무제한으로 판매합니다.';
        setFieldError(input, null);
      } else {
        input.placeholder = '판매 수량을 입력해 주세요.';
      }
    }

    // 오퍼 "판매 수량 무제한"은 정가 판매 수량이 무제한일 때만 체크 가능 (비활성 시 호버 툴팁 안내)
    function applyOfferQtyUnlimAvailability(card) {
      const allowed = baseQtyUnlimCheckbox.checked;
      const checkbox = card.querySelector('.offer-qty-unlim');
      card.querySelector('.offer-qty-unlim-label').classList.toggle('disabled', !allowed);
      checkbox.disabled = !allowed;
      if (!allowed && checkbox.checked) {
        checkbox.checked = false;
        applyOfferQtyUnlim(card);
        updateOfferHeader(card);
      }
    }

    // 정가+모든 "공개" 오퍼가 무제한이 되는 순간 안내 다이얼로그 표시 (비공개 오퍼는 카운트 제외)
    let allUnlimNoticeShown = false;
    function checkAllUnlimDialog() {
      const publicCards = offerCards().filter((c) => c.querySelector('.offer-visibility-toggle').checked);
      const allUnlim = baseQtyUnlimCheckbox.checked && publicCards.length > 0 && publicCards.every((c) => c.querySelector('.offer-qty-unlim').checked);
      if (allUnlim && !allUnlimNoticeShown && allUnlimDialog) allUnlimDialog.classList.remove('hidden');
      allUnlimNoticeShown = allUnlim;
    }

    // ── 판매 기간 (정가와 동일 규칙) ──
    function applyOfferTimeToggle(card) {
      const on = card.querySelector('.offer-time-toggle').checked;
      card.querySelector('.offer-time-switch .switch-label').textContent = on ? '시간 설정 ON' : '시간 설정 OFF';
      card.querySelector('.offer-start-time-field').classList.toggle('hidden', !on);
      card.querySelector('.offer-end-time-field').classList.toggle('hidden', !on || card.querySelector('.offer-end-unlim').checked);
      if (on) {
        const startTime = card.querySelector('.offer-start-time');
        const endTime = card.querySelector('.offer-end-time');
        if (!startTime.value.trim()) startTime.value = '00:00';
        if (!endTime.value.trim()) endTime.value = '23:59';
      }
    }

    function applyOfferEndUnlim(card) {
      const noEnd = card.querySelector('.offer-end-unlim').checked;
      const endDate = card.querySelector('.offer-end-date');
      endDate.closest('.text-field').classList.toggle('disabled', noEnd);
      endDate.disabled = noEnd;
      if (noEnd) {
        endDate.value = '';
        endDate.placeholder = '종료일 없이 무제한으로 판매합니다.';
        setFieldError(endDate, null);
      } else {
        endDate.placeholder = '종료일을 선택해 주세요.';
      }
      applyOfferTimeToggle(card);
    }

    // ── 이름: 글자 수 + 미입력/초과 + 오퍼 간 중복 검사 ──
    function validateOfferName(card, isBlur) {
      const input = card.querySelector('.offer-name-input');
      const count = card.querySelector('.offer-name-count');
      const len = input.value.length;
      count.textContent = `${len}/${NAME_MAX}`;
      count.classList.toggle('over', len > NAME_MAX);
      const name = input.value.trim();
      const isDup = !!name && offerCards().some((c) => c !== card && c.querySelector('.offer-name-input').value.trim() === name);
      if (len > NAME_MAX) setFieldError(input, '최대 글자 수를 초과했습니다.');
      else if (isDup) setFieldError(input, '다른 오퍼에서 사용 중인 이름입니다.');
      else if (len === 0) setFieldError(input, isBlur ? '이름을 입력해 주세요.' : null);
      else setFieldError(input, null);
    }

    // ── 공개/비공개: 헤더 스위치 → 라벨/헤더 회색 처리/카운터 배지 ──
    function applyOfferVisibility(card) {
      const toggle = card.querySelector('.offer-visibility-toggle');
      toggle.closest('.switch').querySelector('.switch-label').textContent = toggle.checked ? '공개' : '비공개';
      card.querySelector('.offer-header').classList.toggle('private', !toggle.checked);
      updateOfferCounter();
    }

    function updateOfferCounter() {
      if (!offerCounterBadge) return;
      const publicCount = offerCards().filter((c) => c.querySelector('.offer-visibility-toggle').checked).length;
      offerCounterBadge.textContent = `공개 ${publicCount}/3`;
    }

    // ── 카드 초기화(추가 직후) ──
    function initOfferCard(card) {
      const startDateInput = card.querySelector('.offer-start-date');
      if (!startDateInput.value.trim()) startDateInput.value = formatDate(new Date()); // 시작일 디폴트: 오늘
      card.querySelectorAll('.offer-usd-part').forEach((el) => el.classList.toggle('hidden', !isMultiCurrency()));
      const showQtyField = !isPaidTypeFree() && getQtyLimitValue() === 'limited' && getQtyLimitMode() === 'separate';
      card.querySelector('.offer-qty-block').classList.toggle('hidden', !showQtyField);
      applyOfferQtyUnlimAvailability(card);
      applyOfferTimeToggle(card);
      setOfferHint(card, 'KRW');
      setOfferHint(card, 'USD');
      updateOfferHeader(card);
      updateOfferCounter();
    }

    // ── 오퍼 추가 (엣지: 최대 개수 도달 시 버튼 비활성 / 공개 3개 도달 시 비공개로 추가) ──
    const MAX_PUBLIC_OFFERS = 3;
    const MAX_OFFERS = 10;
    const offerAutoPrivateAlert = document.getElementById('offerAutoPrivateAlert');
    const offerPublicLimitAlert = document.getElementById('offerPublicLimitAlert');

    function publicOfferCount() {
      return offerCards().filter((c) => c.querySelector('.offer-visibility-toggle').checked).length;
    }

    function updateAddOfferBtnState() {
      if (!addOfferBtnEl) return;
      const maxed = offerCards().length >= MAX_OFFERS;
      addOfferBtnEl.classList.toggle('disabled', maxed);
      if (maxed) addOfferBtnEl.setAttribute('data-tooltip', '오퍼 최대 개수에 도달했습니다. 기존 오퍼를 삭제 후 다시 시도해 주세요.');
      else addOfferBtnEl.removeAttribute('data-tooltip');
    }

    // 토스트: 표시 후 3초 뒤 자동으로 사라진다
    function flashAlert(alertEl) {
      if (!alertEl) return;
      alertEl.classList.remove('hidden');
      clearTimeout(alertEl._hideTimer);
      alertEl._hideTimer = setTimeout(() => alertEl.classList.add('hidden'), 3000);
    }

    if (addOfferBtnEl && offerListEl && offerTemplate) {
      addOfferBtnEl.addEventListener('click', () => {
        if (offerCards().length >= MAX_OFFERS) return;
        // 추가 전 기준으로 공개 오퍼가 이미 3개면, 새 오퍼는 비공개로 추가 + 안내
        const shouldAddPrivate = publicOfferCount() >= MAX_PUBLIC_OFFERS;
        offerListEl.appendChild(offerTemplate.content.cloneNode(true));
        if (offerEmptyBoxEl) offerEmptyBoxEl.classList.add('hidden');
        const card = offerListEl.lastElementChild;
        if (shouldAddPrivate) {
          card.querySelector('.offer-visibility-toggle').checked = false;
          applyOfferVisibility(card);
          flashAlert(offerAutoPrivateAlert);
        }
        initOfferCard(card);
        updateAddOfferBtnState();
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    // ── 오퍼 삭제 ──
    // 사용자가 입력한 값이 있으면 확인 다이얼로그를 거치고, 없으면 바로 삭제한다 (Figma 주석)
    const deleteConfirmDialog = document.getElementById('deleteConfirmDialog');
    const deleteConfirmBtn = document.getElementById('deleteConfirmBtn');
    const deleteCancelBtn = document.getElementById('deleteCancelBtn');
    let pendingDeleteCard = null;

    // 자동 입력값(시작일=오늘, 시간 00:00/23:59)은 사용자 입력으로 치지 않는다
    function offerHasUserContent(card) {
      const filled = ['.offer-name-input', '.offer-krw-price', '.offer-krw-rate', '.offer-usd-price', '.offer-usd-rate', '.offer-qty-input', '.offer-end-date']
        .some((sel) => card.querySelector(sel).value.trim() !== '');
      return filled || card.querySelector('.offer-end-unlim').checked || card.querySelector('.offer-qty-unlim').checked || card.querySelector('.offer-coupon-toggle').checked;
    }

    function removeOfferCard(card) {
      card.remove();
      if (offerListEl && offerListEl.children.length === 0 && offerEmptyBoxEl) {
        offerEmptyBoxEl.classList.remove('hidden');
      }
      updateOfferCounter();
      updateAddOfferBtnState();
      revalidateBasePrices();
      offerCards().forEach((c) => validateOfferName(c, false));
      checkAllUnlimDialog();
    }

    document.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('.offer-delete-btn');
      if (!deleteBtn) return;
      const card = deleteBtn.closest('.accordion');
      // 옵션 아이템 카드도 .offer-accordion 클래스를 쓰므로 오퍼 리스트 소속 여부로 판별한다
      if (!card.closest('#offerList')) return;
      if (!offerHasUserContent(card)) {
        removeOfferCard(card);
        return;
      }
      pendingDeleteCard = card;
      if (deleteConfirmDialog) deleteConfirmDialog.classList.remove('hidden');
    });

    if (deleteCancelBtn) {
      deleteCancelBtn.addEventListener('click', () => {
        pendingDeleteCard = null;
        deleteConfirmDialog.classList.add('hidden');
      });
    }

    if (deleteConfirmBtn) {
      deleteConfirmBtn.addEventListener('click', () => {
        if (pendingDeleteCard) {
          removeOfferCard(pendingDeleteCard);
          pendingDeleteCard = null;
        }
        deleteConfirmDialog.classList.add('hidden');
      });
    }

    // ── 오퍼 순서 변경: 드래그 핸들로 드래그 앤 드롭 ──
    let draggedOfferCard = null;

    if (offerListEl) {
      // 핸들을 잡았을 때만 카드가 드래그 가능해진다
      offerListEl.addEventListener('mousedown', (e) => {
        const handle = e.target.closest('.offer-drag-handle');
        if (!handle) return;
        const card = handle.closest('.offer-accordion');
        if (card) card.setAttribute('draggable', 'true');
      });

      offerListEl.addEventListener('dragstart', (e) => {
        const card = e.target.closest && e.target.closest('.offer-accordion');
        if (!card || card.getAttribute('draggable') !== 'true') return;
        draggedOfferCard = card;
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', ''); } catch (err) { /* IE 호환 무시 */ }
      });

      offerListEl.addEventListener('dragover', (e) => {
        if (!draggedOfferCard) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        // 마우스 Y가 각 카드의 세로 중앙보다 위면 그 카드 앞에 삽입
        const target = offerCards()
          .filter((c) => c !== draggedOfferCard)
          .find((c) => {
            const rect = c.getBoundingClientRect();
            return e.clientY < rect.top + rect.height / 2;
          });
        if (target) offerListEl.insertBefore(draggedOfferCard, target);
        else offerListEl.appendChild(draggedOfferCard);
      });

      offerListEl.addEventListener('dragend', () => {
        if (!draggedOfferCard) return;
        draggedOfferCard.classList.remove('dragging');
        draggedOfferCard.removeAttribute('draggable');
        draggedOfferCard = null;
      });
    }

    if (allUnlimConfirmBtn && allUnlimDialog) {
      allUnlimConfirmBtn.addEventListener('click', () => allUnlimDialog.classList.add('hidden'));
    }

    // ── 위임 이벤트 ──
    if (offerListEl) {
      offerListEl.addEventListener('input', (e) => {
        const card = e.target.closest('.offer-accordion');
        if (!card) return;
        if (e.target.matches('.offer-name-input')) validateOfferName(card, false);
        if (e.target.matches('.offer-krw-price') || e.target.matches('.offer-krw-rate')) {
          // 마지막으로 편집한 필드를 기억해 두면, 정가가 나중에 바뀌어도 그 필드 기준으로 재계산할 수 있다
          card.dataset.krwSource = e.target.matches('.offer-krw-price') ? 'price' : 'rate';
          if (card.dataset.krwSource === 'price') syncOfferRateFromPrice(card, 'KRW');
          else syncOfferPriceFromRate(card, 'KRW');
          validateOfferPricePair(card, 'KRW', 'input');
          setOfferHint(card, 'KRW');
          if (card.querySelector('.offer-usd-follow').checked) applyOfferUsdFollow(card);
        }
        if (e.target.matches('.offer-usd-price') || e.target.matches('.offer-usd-rate')) {
          card.dataset.usdSource = e.target.matches('.offer-usd-price') ? 'price' : 'rate';
          if (card.dataset.usdSource === 'price') syncOfferRateFromPrice(card, 'USD');
          else syncOfferPriceFromRate(card, 'USD');
          validateOfferPricePair(card, 'USD', 'input');
          setOfferHint(card, 'USD');
        }
        if (e.target.matches('.offer-qty-input')) validateOfferQty(card, 'input');
        updateOfferHeader(card);
      });

      offerListEl.addEventListener('focusout', (e) => {
        const card = e.target.closest('.offer-accordion');
        if (!card) return;
        if (e.target.matches('.offer-name-input')) validateOfferName(card, true);
        if (e.target.matches('.offer-krw-price') || e.target.matches('.offer-krw-rate')) validateOfferPricePair(card, 'KRW', 'blur', e.target);
        if (e.target.matches('.offer-usd-price') || e.target.matches('.offer-usd-rate')) validateOfferPricePair(card, 'USD', 'blur', e.target);
        if (e.target.matches('.offer-qty-input')) validateOfferQty(card, 'blur');
      });

      offerListEl.addEventListener('change', (e) => {
        const card = e.target.closest('.offer-accordion');
        if (!card) return;
        if (e.target.matches('.offer-visibility-toggle')) {
          // 엣지: 이미 공개 오퍼가 3개면 공개 전환 불가 → 되돌리고 경고
          if (e.target.checked && publicOfferCount() > MAX_PUBLIC_OFFERS) {
            e.target.checked = false;
            flashAlert(offerPublicLimitAlert);
          }
          applyOfferVisibility(card);
          checkAllUnlimDialog(); // 공개/비공개 전환도 "모든 공개 오퍼 무제한" 조건에 영향
        }
        if (e.target.matches('.offer-time-toggle')) applyOfferTimeToggle(card);
        if (e.target.matches('.offer-end-unlim')) applyOfferEndUnlim(card);
        if (e.target.matches('.offer-qty-unlim')) {
          applyOfferQtyUnlim(card);
          checkAllUnlimDialog();
        }
        if (e.target.matches('.offer-usd-follow')) applyOfferUsdFollow(card);
        if (e.target.matches('.offer-coupon-toggle')) {
          card.querySelector('.offer-coupon-row').classList.toggle('waitlist-on', e.target.checked);
        }
        updateOfferHeader(card);
      });
    }

    // ── 정가 값/설정 변경 → 오퍼 힌트·검증·가용성 갱신 ──
    // 정가가 나중에 입력/수정돼도 할인가↔할인율 짝을 재계산한다
    // (할인가가 있으면 할인가 기준으로 할인율을, 할인율만 있으면 할인율 기준으로 할인가를 계산)
    function refreshOffersFromBase(kind) {
      offerCards().forEach((card) => {
        const priceInput = card.querySelector(kind === 'KRW' ? '.offer-krw-price' : '.offer-usd-price');
        const rateInput = card.querySelector(kind === 'KRW' ? '.offer-krw-rate' : '.offer-usd-rate');
        // 사용자가 마지막으로 편집한 필드를 소스로 반대편을 재계산 (기록 없으면 값이 있는 필드 기준)
        const source = kind === 'KRW' ? card.dataset.krwSource : card.dataset.usdSource;
        if (source === 'rate' && rateInput.value.trim()) syncOfferPriceFromRate(card, kind);
        else if (source === 'price' && priceInput.value.trim()) syncOfferRateFromPrice(card, kind);
        else if (priceInput.value.trim()) syncOfferRateFromPrice(card, kind);
        else if (rateInput.value.trim()) syncOfferPriceFromRate(card, kind);
        if (card.querySelector('.offer-usd-follow').checked) applyOfferUsdFollow(card);
        setOfferHint(card, kind);
        validateOfferPricePair(card, kind, 'passive');
        updateOfferHeader(card);
      });
    }
    baseKrwPriceInput.addEventListener('input', () => refreshOffersFromBase('KRW'));
    baseUsdPriceInput.addEventListener('input', () => refreshOffersFromBase('USD'));
    baseQtyUnlimCheckbox.addEventListener('change', () => {
      offerCards().forEach(applyOfferQtyUnlimAvailability);
      checkAllUnlimDialog();
    });

    // ── 초기 상태 반영 ──
    if (!baseStartDateInput.value.trim()) baseStartDateInput.value = formatDate(new Date()); // 시작일 디폴트: 오늘
    validateBaseName(false);
    applyCurrencyMode();
    applyTimeToggle();
    applyQtyUnlim();
    applyQtySettingsVisibility();
    applyPaidTypeVisibility();
    updateBaseAccordionHeader();
  }

  // 판매 수량 설정 아코디언 헤더: 제한없음/제한있음 토글에 따라 헤더 요약 값 갱신
  const qtyLimitSummaryVal = document.getElementById('qtyLimitSummaryVal');
  const qtyLimitToggleGroup = document.querySelector('[data-toggle-group="qtyLimit"]');
  if (qtyLimitSummaryVal && qtyLimitToggleGroup) {
    qtyLimitToggleGroup.querySelectorAll('.toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        qtyLimitSummaryVal.textContent = btn.dataset.value === 'unlimited' ? '제한 없음' : '제한 있음';
      });
    });
  }

  // 화폐 설정: 다중 화폐 체크 시 노출 순서 박스 표시
  const currencyMultiToggle = document.getElementById('currencyMultiToggle');
  const currencyOrderBox = document.getElementById('currencyOrderBox');
  if (currencyMultiToggle && currencyOrderBox) {
    currencyMultiToggle.addEventListener('change', () => {
      currencyOrderBox.classList.toggle('hidden', !currencyMultiToggle.checked);
    });
  }

  // ══════════ 택1형 옵션(그룹) 추가 — 수강 기간 설정 모드와 연동 ══════════
  // 직접 설정: "자유 입력형 옵션 추가" 버튼만
  // 옵션 설정: "+ 옵션 추가" 버튼 + 유형 드롭다운. 단, 기간형(기간 단위형/날짜 구간형) 옵션은
  //           하나만 가질 수 있어서, 이미 있으면 버튼이 "자유 입력형 옵션 추가"(즉시 추가)로 바뀐다.
  const choiceList = document.getElementById('choiceList');
  const choiceEmptyBox = document.getElementById('choiceEmptyBox');
  const addFreeChoiceBtn = document.getElementById('addFreeChoiceBtn');
  const optionAddMenuWrap = document.getElementById('optionAddMenuWrap');
  const optionAddMenuBtn = document.getElementById('optionAddMenuBtn');
  const optionAddMenuBtnLabel = document.getElementById('optionAddMenuBtnLabel');
  const optionAddMenu = document.getElementById('optionAddMenu');
  const choiceFreeOnlyAlert = document.getElementById('choiceFreeOnlyAlert');
  const choiceOptionModeAlert = document.getElementById('choiceOptionModeAlert');
  const choiceTemplateByType = {
    free: 'freeChoiceTemplate',
    preset: 'presetChoiceTemplate',
    range: 'rangeChoiceTemplate',
  };

  function getPeriodMode() {
    const selected = document.querySelector('[data-toggle-group="periodMode"] .toggle-btn.selected');
    return selected ? selected.dataset.value : 'direct';
  }

  function hasPeriodChoiceGroup() {
    return !!(choiceList && choiceList.querySelector('[data-choice-type="preset"], [data-choice-type="range"]'));
  }

  function addChoiceGroup(type) {
    const template = document.getElementById(choiceTemplateByType[type]);
    if (!template || !choiceList) return;
    if (choiceGroupCards().length >= MAX_OPTION_GROUPS) return;
    // 추가 전 기준으로 공개 옵션이 이미 최대면 새 옵션은 비공개로 추가 + 안내 토스트
    const shouldAddPrivate = publicCardCount(choiceGroupCards()) >= MAX_PUBLIC_CHOICE_GROUPS;
    choiceList.appendChild(template.content.cloneNode(true));
    choiceEmptyBox.classList.add('hidden');
    const newCard = choiceList.lastElementChild;
    if (shouldAddPrivate) {
      setCardVisibility(newCard, false);
      showOptionToast('optionAutoPrivateToast', `공개 옵션이 ${MAX_PUBLIC_CHOICE_GROUPS}개에 도달하여 비공개로 추가되었습니다.`);
    }
    // 디폴트: 옵션 카드당 옵션 아이템 1개가 추가된 상태로 생성 (기존 아이템 추가 로직 재사용)
    const addItemBtn = newCard && newCard.querySelector('[data-add-item]');
    if (addItemBtn) addItemBtn.click();
    // 첫 번째 옵션 아이템은 무조건 기본 선택 항목 ON (택1형만 — 추가 구매형 아이템엔 토글 없음)
    const firstItem = newCard.querySelector('.option-item-accordion');
    const defaultToggle = firstItem && defaultItemToggleOf(firstItem);
    if (defaultToggle) setDefaultItemToggle(defaultToggle, true);
    updateChoiceAddUI();
    updateOptionBadges();
    updateOptionAddButtons();
    newCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // 최대 개수 도달 시 옵션 추가 버튼 비활성 + 호버 툴팁
  function updateOptionAddButtons() {
    const tooltipText = '옵션 최대 개수에 도달했습니다. 기존 옵션을 삭제 후 다시 시도해 주세요.';
    const choiceMaxed = choiceGroupCards().length >= MAX_OPTION_GROUPS;
    [document.getElementById('addFreeChoiceBtn'), document.getElementById('optionAddMenuBtn')].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('disabled', choiceMaxed);
      if (choiceMaxed) btn.setAttribute('data-tooltip', tooltipText);
      else btn.removeAttribute('data-tooltip');
    });
    const addonMaxed = addonGroupCards().length >= MAX_OPTION_GROUPS;
    const addonBtn = document.getElementById('addAddonBtn');
    if (addonBtn) {
      addonBtn.classList.toggle('disabled', addonMaxed);
      if (addonMaxed) addonBtn.setAttribute('data-tooltip', tooltipText);
      else addonBtn.removeAttribute('data-tooltip');
    }
    // 그룹별 옵션 아이템 추가 버튼: 아이템 총 개수 상한 도달 시 비활성
    document.querySelectorAll('#choiceList .option-group-accordion, #addonList .option-group-accordion').forEach((group) => {
      const itemBtn = group.querySelector('[data-add-item]');
      if (!itemBtn) return;
      const itemMaxed = group.querySelectorAll('.option-item-accordion').length >= MAX_OPTION_ITEMS;
      itemBtn.classList.toggle('disabled', itemMaxed);
      if (itemMaxed) itemBtn.setAttribute('data-tooltip', '옵션 아이템 최대 개수에 도달했습니다. 기존 아이템을 삭제 후 다시 시도해 주세요.');
      else itemBtn.removeAttribute('data-tooltip');
    });
  }

  // 비활성(disabled 클래스) 상태의 옵션/아이템 추가 버튼 클릭 차단 (캡처 단계에서 기존 핸들러보다 먼저)
  document.addEventListener('click', (e) => {
    const blockedBtn = e.target.closest('#addFreeChoiceBtn, #optionAddMenuBtn, #addAddonBtn, [data-add-item]');
    if (blockedBtn && blockedBtn.classList.contains('disabled')) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);

  function closeOptionAddMenu() {
    if (optionAddMenu) optionAddMenu.classList.add('hidden');
  }

  // 수강 기간 모드/기간형 옵션 존재 여부에 따라 추가 버튼·안내 문구 갱신
  function updateChoiceAddUI() {
    const optionMode = getPeriodMode() === 'option';
    if (addFreeChoiceBtn) addFreeChoiceBtn.classList.toggle('hidden', optionMode);
    if (optionAddMenuWrap) optionAddMenuWrap.classList.toggle('hidden', !optionMode);
    if (choiceFreeOnlyAlert) choiceFreeOnlyAlert.classList.toggle('hidden', optionMode);
    if (choiceOptionModeAlert) choiceOptionModeAlert.classList.toggle('hidden', !optionMode);
    if (optionAddMenuBtnLabel) {
      optionAddMenuBtnLabel.textContent = hasPeriodChoiceGroup() ? '자유 입력형 옵션 추가' : '옵션 추가';
    }
    if (!optionMode) closeOptionAddMenu();
  }

  if (addFreeChoiceBtn) addFreeChoiceBtn.addEventListener('click', () => addChoiceGroup('free'));

  if (optionAddMenuBtn) {
    optionAddMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      // 기간형 옵션이 이미 있으면 드롭다운 없이 자유 입력형을 바로 추가
      if (hasPeriodChoiceGroup()) {
        addChoiceGroup('free');
        return;
      }
      optionAddMenu.classList.toggle('hidden');
    });
  }

  if (optionAddMenu) {
    optionAddMenu.querySelectorAll('[data-add-choice-type]').forEach((item) => {
      item.addEventListener('click', () => {
        addChoiceGroup(item.dataset.addChoiceType);
        closeOptionAddMenu();
      });
    });
    document.addEventListener('click', (e) => {
      if (!optionAddMenu.classList.contains('hidden') && !e.target.closest('#optionAddMenuWrap')) closeOptionAddMenu();
    });
  }

  // 수강 기간 모드 토글 변경 시 갱신
  document.querySelectorAll('[data-toggle-group="periodMode"] .toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => setTimeout(updateChoiceAddUI, 0));
  });

  // 옵션 그룹 삭제 후에도 버튼 상태 갱신 (기간형 옵션 삭제 → 다시 "옵션 추가" 드롭다운으로)
  document.addEventListener('click', (e) => {
    if (e.target.closest('.offer-delete-btn')) setTimeout(updateChoiceAddUI, 0);
  });

  // ══════════ 옵션 카드 헤더 동기화 (그룹/아이템 공통) ══════════
  // 이름 미입력 시 "-", 초과 시 축약(CSS ellipsis), 요약 정보(추가 금액/판매 수량/수강 기간) 미입력 시 "-"
  function optionFieldInput(scope, labelText) {
    for (const label of scope.querySelectorAll('.field-label')) {
      if (!label.textContent.trim().startsWith(labelText)) continue;
      const block = label.closest('.field-block');
      const input = block && block.querySelector('.text-field-input');
      if (input) return { input, block };
    }
    return null;
  }

  function updateOptionGroupHeader(group) {
    const nameInput = group.querySelector(':scope > .accordion-body > .field-block .text-field-input');
    const title = group.querySelector('.option-group-title');
    if (nameInput && title) title.textContent = nameInput.value.trim() || '-';
  }

  function updateOptionItemHeader(item) {
    const multiCurrency = !!document.getElementById('currencyMultiToggle')?.checked;

    const name = optionFieldInput(item, '옵션 아이템 이름');
    const title = item.querySelector('.offer-header-title');
    if (name && title) title.textContent = name.input.value.trim() || '-';

    // 추가 금액
    const priceVal = item.querySelector('.item-summary-price');
    if (priceVal) {
      const krw = optionFieldInput(item, 'KRW 추가 가격');
      const usd = optionFieldInput(item, 'USD 추가 가격');
      let text = '-';
      if (krw && krw.input.value.trim()) {
        text = `KRW ${krw.input.value.trim()}`;
        if (multiCurrency && usd && usd.input.value.trim()) text += `/USD ${usd.input.value.trim()}`;
      }
      priceVal.textContent = text;
    }

    // 판매 수량 (수량 무제한 체크 시 "무제한")
    const qtyVal = item.querySelector('.item-summary-qty');
    if (qtyVal) {
      const qty = optionFieldInput(item, '옵션 아이템 수량');
      const unlim = qty && qty.block.querySelector('.checkbox input[type="checkbox"]');
      qtyVal.textContent = unlim && unlim.checked ? '무제한' : (qty && qty.input.value.trim()) || '-';
    }

    // 수강 기간 (기간 단위형: 셀렉트 값 / 날짜 구간형: 시작일 - 종료일)
    const periodVal = item.querySelector('.item-summary-period');
    if (periodVal) {
      const periodSelect = item.querySelector('.select-field span');
      if (periodSelect) {
        periodVal.textContent = periodSelect.textContent.trim() || '-';
      } else {
        const start = optionFieldInput(item, '수강 기간 시작일');
        const end = optionFieldInput(item, '수강 기간 종료일');
        const startText = start && start.input.value.trim();
        const endText = end && end.input.value.trim();
        periodVal.textContent = startText ? `${startText} - ${endText || '-'}` : '-';
      }
    }
  }

  function syncOptionHeadersFrom(el) {
    const item = el.closest('.option-item-accordion');
    if (item) updateOptionItemHeader(item);
    const group = el.closest('.option-group-accordion');
    if (group) updateOptionGroupHeader(group);
  }

  // ── 옵션 이름 검증 (그룹/아이템 공통 statement) ──
  // 미입력(blur) / 최대 글자 수 초과 / 중복 — 그룹 이름은 모든 옵션 그룹 간, 아이템 이름은 같은 그룹 내에서 중복 검사
  function isOptionNameInput(input) {
    const field = input.closest('.text-field');
    return !!(field && field.querySelector('.text-field-count'));
  }

  function optionNameDuplicated(input) {
    const name = input.value.trim();
    if (!name) return false;
    const item = input.closest('.option-item-accordion');
    let peers;
    if (item) {
      // 같은 그룹 안의 다른 아이템들
      peers = item.closest('.option-item-list').querySelectorAll('.option-item-accordion');
      return Array.from(peers).some((p) => {
        if (p === item) return false;
        const peerInput = p.querySelector('.text-field-count') && p.querySelector('.accordion-body .text-field-input');
        return peerInput && peerInput.value.trim() === name;
      });
    }
    // 그룹 이름: 택1형 + 추가 구매형 전체 그룹 간
    const group = input.closest('.option-group-accordion');
    peers = document.querySelectorAll('#choiceList .option-group-accordion, #addonList .option-group-accordion');
    return Array.from(peers).some((p) => {
      if (p === group) return false;
      const peerInput = p.querySelector(':scope > .accordion-body > .field-block .text-field-input');
      return peerInput && peerInput.value.trim() === name;
    });
  }

  function validateOptionName(input, isBlur) {
    const len = input.value.length;
    if (len > 70) setFieldError(input, '최대 글자 수를 초과했습니다.');
    else if (optionNameDuplicated(input)) setFieldError(input, '다른 옵션에서 사용 중인 이름입니다.');
    else if (len === 0) setFieldError(input, isBlur ? '이름을 입력해 주세요.' : null);
    else setFieldError(input, null);
  }

  // ── 옵션 아이템 추가 가격/수량 검증: 미입력(blur) + 최대 999,999,999 초과 ──
  const OPTION_NUM_MAX = 999999999;

  function optionItemFieldKind(input) {
    const block = input.closest('.field-block');
    const label = block && block.querySelector('.field-label');
    const text = label ? label.textContent.trim() : '';
    if (text.startsWith('KRW 추가 가격')) return 'krw';
    if (text.startsWith('USD 추가 가격')) return 'usd';
    if (text.startsWith('옵션 아이템 수량')) return 'qty';
    return null;
  }

  function validateOptionItemField(input, kind, mode) {
    const raw = input.value.trim();
    if (!raw) {
      if (mode === 'blur') setFieldError(input, kind === 'qty' ? '판매 수량을 입력해 주세요.' : '가격을 입력해 주세요.');
      else if (mode === 'input') setFieldError(input, null);
      return;
    }
    const digits = raw.replace(/[^0-9]/g, '');
    const n = digits ? parseInt(digits, 10) : null;
    if (n !== null && n > OPTION_NUM_MAX) {
      if (kind === 'qty') setFieldError(input, '판매 수량은 최대 999,999,999까지 입력할 수 있습니다.');
      else if (kind === 'krw') setFieldError(input, '추가 가격은 최대 999,999,999원까지 입력할 수 있습니다.');
      else setFieldError(input, '추가 가격은 최대 $999,999,999까지 입력할 수 있습니다.');
      return;
    }
    setFieldError(input, null);
  }

  document.addEventListener('input', (e) => {
    if (!e.target.closest('#choiceList, #addonList')) return;
    // 글자 수 카운터 (옵션 이름/옵션 아이템 이름)
    const field = e.target.closest('.text-field');
    const count = field && field.querySelector('.text-field-count');
    if (count) {
      const len = e.target.value.length;
      count.textContent = `${len}/70`;
      count.classList.toggle('over', len > 70);
      validateOptionName(e.target, false);
    }
    // 아이템 추가 가격/수량: 입력 즉시 최대값 검사 (비면 에러 해제)
    if (e.target.matches('.text-field-input')) {
      const kind = optionItemFieldKind(e.target);
      if (kind) validateOptionItemField(e.target, kind, 'input');
    }
    syncOptionHeadersFrom(e.target);
  });

  document.addEventListener('focusout', (e) => {
    if (!e.target.closest('#choiceList, #addonList')) return;
    if (!e.target.matches('.text-field-input')) return;
    if (isOptionNameInput(e.target)) validateOptionName(e.target, true);
    const kind = optionItemFieldKind(e.target);
    if (kind && !e.target.disabled) validateOptionItemField(e.target, kind, 'blur');
  });

  document.addEventListener('change', (e) => {
    if (!e.target.closest('#choiceList, #addonList')) return;
    // 옵션 아이템 수량 무제한: 체크 시 수량 필드 비활성 + "무제한으로 판매합니다." (오퍼와 동일)
    if (e.target.matches('.checkbox input[type="checkbox"]')) {
      const block = e.target.closest('.field-block');
      const label = block && block.querySelector('.field-label');
      if (label && label.textContent.trim().startsWith('옵션 아이템 수량')) {
        const qtyInput = block.querySelector('.text-field-input');
        const unlimited = e.target.checked;
        qtyInput.disabled = unlimited;
        qtyInput.closest('.text-field').classList.toggle('disabled', unlimited);
        if (unlimited) {
          qtyInput.value = '';
          qtyInput.placeholder = '무제한으로 판매합니다.';
          setFieldError(qtyInput, null);
        } else {
          qtyInput.placeholder = '판매 수량을 입력해 주세요.';
        }
      }
    }
    syncOptionHeadersFrom(e.target);
  });

  // 화폐 설정 변경 시 모든 옵션 아이템 헤더의 추가 금액(USD 포함 여부) 갱신
  const currencyToggleForOptions = document.getElementById('currencyMultiToggle');
  if (currencyToggleForOptions) {
    currencyToggleForOptions.addEventListener('change', () => {
      document.querySelectorAll('#choiceList .option-item-accordion, #addonList .option-item-accordion').forEach(updateOptionItemHeader);
    });
  }

  // 옵션 아이템 추가 후처리: 그룹 내 공개 아이템이 최대를 넘으면 새 아이템을 비공개로 + 배지 갱신
  // (아이템을 실제로 추가하는 위임 핸들러가 실행된 다음 틱에 처리한다)
  document.addEventListener('click', (e) => {
    const addItemBtn = e.target.closest('[data-add-item]');
    if (!addItemBtn) return;
    const group = addItemBtn.closest('.option-group-accordion');
    if (!group) return;
    setTimeout(() => {
      const items = Array.from(group.querySelectorAll('.option-item-accordion'));
      if (publicCardCount(items) > MAX_PUBLIC_OPTION_ITEMS) {
        const newItem = items[items.length - 1];
        setCardVisibility(newItem, false);
        showOptionToast('optionAutoPrivateToast', `공개 옵션 아이템이 ${MAX_PUBLIC_OPTION_ITEMS}개에 도달하여 비공개로 추가되었습니다.`);
      }
      updateOptionBadges();
      updateOptionAddButtons();
    }, 0);
  });

  // ══════════ 옵션 그룹/아이템 드래그 앤 드롭 정렬 (오퍼와 동일, 각자 자신의 리스트 안에서만 이동) ══════════
  let draggedOptionCard = null;
  let draggedOptionList = null;

  document.addEventListener('mousedown', (e) => {
    const handle = e.target.closest('.offer-drag-handle');
    if (!handle) return;
    const card = handle.closest('.accordion');
    if (!card || card.closest('#offerList')) return; // 오퍼는 전용 로직에서 처리
    if (!card.closest('#choiceList, #addonList')) return;
    card.setAttribute('draggable', 'true');
  });

  document.addEventListener('dragstart', (e) => {
    const card = e.target.closest && e.target.closest('.accordion');
    if (!card || card.getAttribute('draggable') !== 'true') return;
    if (!card.closest('#choiceList, #addonList')) return;
    draggedOptionCard = card;
    draggedOptionList = card.parentElement;
    card.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', ''); } catch (err) { /* 무시 */ }
  });

  document.addEventListener('dragover', (e) => {
    if (!draggedOptionCard) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    // 같은 리스트 안의 형제 카드들 사이에서만 위치 이동
    const siblings = Array.from(draggedOptionList.children).filter(
      (el) => el !== draggedOptionCard && el.classList && el.classList.contains('accordion')
    );
    const target = siblings.find((el) => {
      const rect = el.getBoundingClientRect();
      return e.clientY < rect.top + rect.height / 2;
    });
    if (target) draggedOptionList.insertBefore(draggedOptionCard, target);
    else draggedOptionList.appendChild(draggedOptionCard);
  });

  document.addEventListener('dragend', () => {
    if (!draggedOptionCard) return;
    draggedOptionCard.classList.remove('dragging');
    draggedOptionCard.removeAttribute('draggable');
    draggedOptionCard = null;
    draggedOptionList = null;
  });

  // ══════════ 택1형 아이템 "기본 선택 항목" on/off 플로우 ══════════
  // 그룹 내에서 동시에 1개만 ON 유지. 다른 항목이 ON일 때 켜면 변경 확인 다이얼로그,
  // ON인 항목을 끄려고 하면 해제 불가 안내 다이얼로그(다른 항목을 ON으로 지정해야 자동 해제).
  const defaultItemChangeDialog = document.getElementById('defaultItemChangeDialog');
  const defaultItemLockedDialog = document.getElementById('defaultItemLockedDialog');
  let pendingDefaultChange = null; // { fromToggle, toToggle }

  function defaultItemToggleOf(item) {
    for (const sw of item.querySelectorAll('.accordion-body .switch')) {
      const label = sw.querySelector('.switch-label');
      if (label && label.textContent.startsWith('기본 선택 항목')) return sw.querySelector('input[type="checkbox"]');
    }
    return null;
  }

  function setDefaultItemToggle(toggle, isOn) {
    toggle.checked = isOn;
    const label = toggle.closest('.switch').querySelector('.switch-label');
    if (label) label.textContent = isOn ? '기본 선택 항목 ON' : '기본 선택 항목 OFF';
  }

  document.addEventListener('change', (e) => {
    if (!e.target.closest('#choiceList')) return;
    if (!e.target.matches('.switch input[type="checkbox"]')) return;
    const label = e.target.closest('.switch').querySelector('.switch-label');
    if (!label || !label.textContent.startsWith('기본 선택 항목')) return;

    const item = e.target.closest('.option-item-accordion');
    const group = item.closest('.option-group-accordion');

    if (e.target.checked) {
      const currentOn = Array.from(group.querySelectorAll('.option-item-accordion'))
        .map(defaultItemToggleOf)
        .find((toggle) => toggle && toggle !== e.target && toggle.checked);
      if (currentOn) {
        // 이미 ON인 항목이 있으면 일단 되돌리고 변경 확인 다이얼로그
        setDefaultItemToggle(e.target, false);
        pendingDefaultChange = { fromToggle: currentOn, toToggle: e.target };
        if (defaultItemChangeDialog) defaultItemChangeDialog.classList.remove('hidden');
      } else {
        setDefaultItemToggle(e.target, true);
      }
    } else {
      // 해제 불가: 되돌리고 안내 다이얼로그
      setDefaultItemToggle(e.target, true);
      if (defaultItemLockedDialog) defaultItemLockedDialog.classList.remove('hidden');
    }
  });

  const defaultItemChangeConfirmBtn = document.getElementById('defaultItemChangeConfirmBtn');
  const defaultItemChangeCancelBtn = document.getElementById('defaultItemChangeCancelBtn');
  const defaultItemLockedConfirmBtn = document.getElementById('defaultItemLockedConfirmBtn');

  if (defaultItemChangeConfirmBtn) {
    defaultItemChangeConfirmBtn.addEventListener('click', () => {
      if (pendingDefaultChange) {
        setDefaultItemToggle(pendingDefaultChange.fromToggle, false);
        setDefaultItemToggle(pendingDefaultChange.toToggle, true);
        pendingDefaultChange = null;
      }
      defaultItemChangeDialog.classList.add('hidden');
    });
  }

  if (defaultItemChangeCancelBtn) {
    defaultItemChangeCancelBtn.addEventListener('click', () => {
      pendingDefaultChange = null;
      defaultItemChangeDialog.classList.add('hidden');
    });
  }

  if (defaultItemLockedConfirmBtn) {
    defaultItemLockedConfirmBtn.addEventListener('click', () => {
      defaultItemLockedDialog.classList.add('hidden');
    });
  }

  // [기본 설정] "옵션 설정 이동" 버튼 → 옵션 탭의 택1형 옵션 탭으로 이동
  const goToOptionSettingsBtn = document.getElementById('goToOptionSettingsBtn');
  if (goToOptionSettingsBtn) {
    goToOptionSettingsBtn.addEventListener('click', () => {
      const optionHubTab = document.querySelector('.hub-tab[data-step="option"]');
      const choiceTab = document.querySelector('.option-tab[data-option-tab="choice"]');
      if (optionHubTab) optionHubTab.click();
      if (choiceTab) choiceTab.click();
    });
  }

  updateChoiceAddUI();

  // 옵션 아이템 추가 (택1형 그룹 내부) — 유형별 아이템 템플릿, 이벤트 위임
  const itemTemplateByType = {
    free: 'freeChoiceItemTemplate',
    preset: 'presetChoiceItemTemplate',
    range: 'rangeChoiceItemTemplate',
    addon: 'addonItemTemplate',
  };
  document.addEventListener('click', (e) => {
    const addItemBtn = e.target.closest('[data-add-item]');
    if (!addItemBtn) return;
    const templateId = itemTemplateByType[addItemBtn.dataset.addItem];
    const template = templateId && document.getElementById(templateId);
    if (!template) return;
    // 아이템 총 개수 상한 하드 가드 (버튼 비활성과 별개로 이중 방어)
    const ownerGroup = addItemBtn.closest('.option-group-accordion');
    if (ownerGroup && ownerGroup.querySelectorAll('.option-item-accordion').length >= MAX_OPTION_ITEMS) return;
    const itemList = addItemBtn.closest('.option-item-section').querySelector('.option-item-list');
    const clone = template.content.cloneNode(true);
    clone.querySelectorAll('[data-autofill-start]').forEach((input) => {
      if (!input.value) input.value = formatDate(new Date());
    });
    itemList.appendChild(clone);
    // 새로 추가된 아이템으로 스크롤 (버튼과 추가 위치가 멀 때 추가된 걸 인지할 수 있도록)
    itemList.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // (오퍼 추가/삭제 파생 로직은 정가 설정 블록 안의 "오퍼 카드" 모듈에서 처리)

  // 추가 구매형 옵션 추가
  const addAddonBtn = document.getElementById('addAddonBtn');
  const addonList = document.getElementById('addonList');
  const addonEmptyBox = document.getElementById('addonEmptyBox');
  const addonTemplate = document.getElementById('addonTemplate');
  if (addAddonBtn && addonList && addonTemplate) {
    addAddonBtn.addEventListener('click', () => {
      if (addonGroupCards().length >= MAX_OPTION_GROUPS) return;
      const shouldAddPrivate = publicCardCount(addonGroupCards()) >= MAX_PUBLIC_ADDON_GROUPS;
      addonList.appendChild(addonTemplate.content.cloneNode(true));
      addonEmptyBox.classList.add('hidden');
      const newCard = addonList.lastElementChild;
      if (shouldAddPrivate) {
        setCardVisibility(newCard, false);
        showOptionToast('optionAutoPrivateToast', `공개 옵션이 ${MAX_PUBLIC_ADDON_GROUPS}개에 도달하여 비공개로 추가되었습니다.`);
      }
      // 디폴트: 옵션 카드당 옵션 아이템 1개가 추가된 상태로 생성
      const addItemBtn = newCard && newCard.querySelector('[data-add-item]');
      if (addItemBtn) addItemBtn.click();
      updateOptionBadges();
      updateOptionAddButtons();
      newCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // 카드 삭제(택1형 옵션 그룹 / 옵션 아이템 / 추가 구매형) — 이벤트 위임
  // 오퍼 카드는 전용 확인 플로우가 처리한다 (#offerList 소속)
  // 옵션 카드도 사용자가 입력한 값이 있으면 확인 다이얼로그를 거치고, 없으면 바로 삭제한다
  let optionPendingDelete = null;

  function optionCardHasUserContent(card) {
    const typed = Array.from(card.querySelectorAll('.text-field-input')).some(
      (input) => !input.hasAttribute('data-autofill-start') && input.value.trim() !== ''
    );
    const checkedBoxes = Array.from(card.querySelectorAll('.checkbox input[type="checkbox"]')).some((c) => c.checked);
    return typed || checkedBoxes;
  }

  function removeCardWithEmptyBox(card) {
    const parentList = card.parentElement;
    card.remove();
    if (parentList && parentList.children.length === 0) {
      const emptyBox = parentList.parentElement.querySelector(':scope > .empty-box') || parentList.previousElementSibling;
      if (emptyBox && emptyBox.classList.contains('empty-box')) {
        emptyBox.classList.remove('hidden');
      }
    }
    updateOptionBadges();
    updateOptionAddButtons();
  }

  document.addEventListener('click', (e) => {
    const deleteBtn = e.target.closest('.offer-delete-btn');
    if (!deleteBtn) return;
    const card = deleteBtn.closest('.accordion');
    if (card.closest('#offerList')) return;
    const isOptionCard = !!card.closest('#choiceList, #addonList');
    if (isOptionCard && optionCardHasUserContent(card)) {
      optionPendingDelete = card;
      const dialog = document.getElementById('deleteConfirmDialog');
      if (dialog) {
        dialog.classList.remove('hidden');
        return;
      }
    }
    removeCardWithEmptyBox(card);
  });

  // 옵션 카드용 삭제 확인/취소 (오퍼 모듈과 다이얼로그를 공유하되 각자의 pending만 처리)
  document.addEventListener('click', (e) => {
    if (e.target.id === 'deleteConfirmBtn' && optionPendingDelete) {
      removeCardWithEmptyBox(optionPendingDelete);
      optionPendingDelete = null;
    }
    if (e.target.id === 'deleteCancelBtn') optionPendingDelete = null;
  });

  // ══════════ 날짜 선택 캘린더 ══════════
  const picker = document.getElementById('datePicker');
  const pickerTitle = document.getElementById('datePickerTitle');
  const pickerGrid = document.getElementById('datePickerGrid');
  const pickerCancel = document.getElementById('datePickerCancel');
  const pickerApply = document.getElementById('datePickerApply');

  let activeInput = null;
  let viewYear = 0;
  let viewMonth = 0; // 0-11
  let selectedDate = null; // Date | null
  let minDate = null; // Date | null — 종료일 필드일 때 시작일 이전 날짜 비활성화용
  let pairedEndInput = null; // 시작일 필드일 때, 적용 후 정합성 검증할 종료일 input

  function parseDate(str) {
    const m = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec((str || '').trim());
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(d.getTime()) ? null : d;
  }

  function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}.${m}.${d}`;
  }

  function isSameDay(a, b) {
    return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function findDatePair(input) {
    const row = input.closest('.field-row');
    if (!row) return { role: 'single' };
    const inputs = Array.from(row.querySelectorAll('.date-input'));
    if (inputs.length !== 2) return { role: 'single' };
    const idx = inputs.indexOf(input);
    return idx === 0
      ? { role: 'start', endInput: inputs[1] }
      : { role: 'end', startInput: inputs[0] };
  }

  function renderPicker() {
    pickerTitle.textContent = `${viewYear}년 ${viewMonth + 1}월`;
    pickerGrid.innerHTML = '';
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const today = new Date();

    for (let i = 0; i < firstWeekday; i++) {
      const empty = document.createElement('span');
      empty.className = 'date-picker-day empty';
      pickerGrid.appendChild(empty);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(viewYear, viewMonth, d);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'date-picker-day';
      btn.textContent = String(d);
      if (isSameDay(cellDate, today)) btn.classList.add('today');
      if (isSameDay(cellDate, selectedDate)) btn.classList.add('selected');
      if (minDate && cellDate < minDate) {
        btn.disabled = true;
      } else {
        btn.addEventListener('click', () => {
          selectedDate = cellDate;
          renderPicker();
        });
      }
      pickerGrid.appendChild(btn);
    }
    pickerApply.disabled = !selectedDate;
  }

  // 공용 팝오버 위치 계산: position: fixed 요소를 anchor 아래에 두되,
  // 아래쪽 공간이 부족하면 위로 뒤집는다. (뷰포트 기준 좌표, 문서 스크롤엔 영향 없음)
  function positionPopoverWithFlip(popoverEl, anchorRect) {
    const gap = 4;
    const margin = 16;

    // 실제 높이를 재기 위해 화면 밖에서 잠깐 보이게 함
    popoverEl.style.left = '-9999px';
    popoverEl.style.top = '0px';
    popoverEl.classList.remove('hidden');
    const popHeight = popoverEl.getBoundingClientRect().height;
    const popWidth = popoverEl.getBoundingClientRect().width;

    const viewportHeight = document.documentElement.clientHeight;
    const spaceBelow = viewportHeight - anchorRect.bottom;
    const spaceAbove = anchorRect.top;

    let top;
    if (spaceBelow >= popHeight + gap || spaceBelow >= spaceAbove) {
      top = anchorRect.bottom + gap;
    } else {
      top = anchorRect.top - popHeight - gap;
    }
    top = Math.max(margin, Math.min(top, viewportHeight - margin));

    let left = anchorRect.left;
    const maxLeft = document.documentElement.clientWidth - popWidth - margin;
    if (left > maxLeft) left = Math.max(margin, maxLeft);

    popoverEl.style.top = `${top}px`;
    popoverEl.style.left = `${left}px`;
  }

  function positionPicker(input) {
    const field = input.closest('.text-field');
    positionPopoverWithFlip(picker, field.getBoundingClientRect());
  }

  function closePicker() {
    // 날짜 필수 필드: 선택 없이 닫히면(취소/외부 클릭) 미선택 에러 표시
    if (activeInput && activeInput.hasAttribute('data-date-required') && !activeInput.value.trim() && !activeInput.disabled) {
      setFieldError(activeInput, activeInput.dataset.emptyMessage || true);
    }
    picker.classList.add('hidden');
    activeInput = null;
    minDate = null;
    pairedEndInput = null;
    document.removeEventListener('mousedown', handleOutsideClick, true);
  }

  function handleOutsideClick(e) {
    if (!picker.contains(e.target) && e.target !== activeInput) closePicker();
  }

  function openPicker(input) {
    activeInput = input;
    selectedDate = parseDate(input.value);
    const base = selectedDate || new Date();
    viewYear = base.getFullYear();
    viewMonth = base.getMonth();

    minDate = null;
    pairedEndInput = null;
    const pair = findDatePair(input);
    if (pair.role === 'end') {
      minDate = parseDate(pair.startInput.value);
    } else if (pair.role === 'start') {
      pairedEndInput = pair.endInput;
    }

    renderPicker();
    picker.classList.remove('hidden');
    positionPicker(input);
    document.addEventListener('mousedown', handleOutsideClick, true);
  }

  document.addEventListener('click', (e) => {
    const input = e.target.closest('.date-input');
    if (!input) return;
    if (activeInput === input && !picker.classList.contains('hidden')) return;
    openPicker(input);
  });

  document.querySelectorAll('.date-picker-nav').forEach((btn) => {
    btn.addEventListener('click', () => {
      viewMonth += btn.dataset.nav === 'prev' ? -1 : 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      renderPicker();
    });
  });

  pickerCancel.addEventListener('click', closePicker);

  pickerApply.addEventListener('click', () => {
    if (!activeInput || !selectedDate) return;
    activeInput.value = formatDate(selectedDate);
    activeInput.dispatchEvent(new Event('change', { bubbles: true }));
    if (activeInput.hasAttribute('data-date-required')) setFieldError(activeInput, null);
    // 시작일 변경으로 종료일이 시작일보다 앞서게 되면 종료일에 순서 에러 표시
    if (pairedEndInput) {
      const endDate = parseDate(pairedEndInput.value);
      if (endDate) {
        const invalid = endDate < selectedDate;
        if (pairedEndInput.hasAttribute('data-date-required')) {
          setFieldError(pairedEndInput, invalid ? '종료일은 시작일 이후로 설정해 주세요.' : null);
        } else {
          pairedEndInput.closest('.text-field').classList.toggle('error', invalid);
        }
      }
    }
    closePicker();
  });

  // ══════════ 드롭다운 선택 (LKA Select) ══════════
  const SELECT_OPTIONS = {
    period: ['30일', '60일', '90일', '120일', '150일'],
    installment: ['2개월', '3개월', '4개월', '5개월', '6개월', '7개월', '8개월', '9개월', '10개월', '11개월', '12개월'],
  };

  const selectDropdown = document.getElementById('selectDropdown');
  const selectDropdownList = document.getElementById('selectDropdownList');
  let activeSelectField = null;

  function closeSelectDropdown() {
    selectDropdown.classList.add('hidden');
    if (activeSelectField) activeSelectField.classList.remove('open');
    activeSelectField = null;
    document.removeEventListener('mousedown', handleSelectOutsideClick, true);
  }

  function handleSelectOutsideClick(e) {
    if (!selectDropdown.contains(e.target) && e.target !== activeSelectField && !activeSelectField.contains(e.target)) {
      closeSelectDropdown();
    }
  }

  function openSelectDropdown(field) {
    activeSelectField = field;
    field.classList.add('open');
    const options = SELECT_OPTIONS[field.dataset.selectType] || [];
    const currentValue = field.querySelector('span').textContent;

    selectDropdownList.innerHTML = '';
    options.forEach((opt) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'select-option-item' + (opt === currentValue ? ' selected' : '');
      item.innerHTML = '<svg class="ic"><use href="#check" /></svg><span>' + opt + '</span>';
      item.addEventListener('click', () => {
        field.querySelector('span').textContent = opt;
        field.dispatchEvent(new Event('change', { bubbles: true }));
        closeSelectDropdown();
      });
      selectDropdownList.appendChild(item);
    });

    const rect = field.getBoundingClientRect();
    selectDropdown.style.width = `${rect.width}px`;
    positionPopoverWithFlip(selectDropdown, rect);
    document.addEventListener('mousedown', handleSelectOutsideClick, true);
  }

  document.addEventListener('click', (e) => {
    const field = e.target.closest('.select-field');
    if (!field) return;
    if (activeSelectField === field) { closeSelectDropdown(); return; }
    openSelectDropdown(field);
  });

  // 팝오버는 스크롤로 닫지 않고, 필드 위치를 따라 다시 붙는다
  // (position: fixed라 필드의 뷰포트 좌표가 스크롤마다 바뀌므로 매번 재계산해야 함)
  window.addEventListener(
    'scroll',
    () => {
      if (activeInput) positionPicker(activeInput);
      if (activeSelectField) {
        const rect = activeSelectField.getBoundingClientRect();
        selectDropdown.style.width = `${rect.width}px`;
        positionPopoverWithFlip(selectDropdown, rect);
      }
    },
    true
  );

  // ══════════ 판매 설정 요약 패널 ══════════
  // 모든 탭에서 동일한 "판매 요약"(고정) + 활성 탭에 따라 가격 목록/옵션 목록(내부 스크롤) 표시.
  // 가이드: 목록에는 '공개'된 오퍼/옵션만 노출, 오퍼는 판매 기간 시작 순(동일 시 패널 내부 순서),
  //        옵션은 패널 내부 순서 그대로, 미입력 항목은 '-', 시간 설정 ON이면 HH:mm까지,
  //        멀티 화폐 checked면 KRW/USD 함께, unchecked면 KRW만 표시.
  const summaryEls = {
    paidType: document.getElementById('sumPaidType'),
    period: document.getElementById('sumPeriod'),
    qtyLimit: document.getElementById('sumQtyLimit'),
    operator: document.getElementById('sumOperator'),
    waitlist: document.getElementById('sumWaitlist'),
    salePeriod: document.getElementById('sumSalePeriod'),
    priceSection: document.getElementById('summaryPriceSection'),
    totalQtyRow: document.getElementById('summaryTotalQtyRow'),
    totalQty: document.getElementById('summaryTotalQty'),
    priceList: document.getElementById('summaryPriceList'),
    choiceSection: document.getElementById('summaryChoiceSection'),
    choiceList: document.getElementById('summaryChoiceList'),
    addonSection: document.getElementById('summaryAddonSection'),
    addonList: document.getElementById('summaryAddonList'),
  };

  function sumIsMulti() {
    const toggle = document.getElementById('currencyMultiToggle');
    return !!(toggle && toggle.checked);
  }

  function sumSelectedValue(groupKey) {
    const btn = document.querySelector(`[data-toggle-group="${groupKey}"] .toggle-btn.selected`);
    return btn ? btn.dataset.value : null;
  }

  function sumPriceText(krwInput, usdInput, fallbackZero) {
    const krw = krwInput && krwInput.value.trim();
    const usd = usdInput && usdInput.value.trim();
    if (!krw && !fallbackZero) return '-';
    let text = `KRW ${krw || '0'}`;
    if (sumIsMulti()) text += `/USD ${usd || '0'}`;
    return text;
  }

  // 시간 설정 ON이면 HH:mm 포함
  // 날짜와 시간은 NBSP로 묶어서, 줄바꿈이 생기면 "날짜 시간" 단위째 내려가게 한다
  function sumPeriodText(startDate, startTime, endDate, endTime, withTime, endUnlimited) {
    const start = startDate && startDate.value.trim();
    if (!start) return '-';
    const startText = withTime ? `${start} ${startTime.value}` : start;
    if (endUnlimited) return `${startText} - 종료일 없음`;
    const end = endDate && endDate.value.trim();
    if (!end) return `${startText} - -`;
    return `${startText} - ${withTime ? `${end} ${endTime.value}` : end}`;
  }

  function sumCardEl(name, priceText) {
    const card = document.createElement('div');
    card.className = 'summary-card';
    const head = document.createElement('div');
    head.className = 'summary-card-head';
    const nameEl = document.createElement('span');
    nameEl.className = 'summary-card-name';
    nameEl.textContent = name || '-';
    head.appendChild(nameEl);
    if (priceText !== null) {
      const priceEl = document.createElement('span');
      priceEl.className = 'summary-card-price';
      priceEl.textContent = priceText;
      head.appendChild(priceEl);
    }
    card.appendChild(head);
    return card;
  }

  function sumRowEl(label, value) {
    const row = document.createElement('div');
    row.className = 'summary-card-row';
    const labelEl = document.createElement('span');
    labelEl.className = 'summary-label';
    labelEl.textContent = label;
    const valueEl = document.createElement('span');
    valueEl.className = 'summary-value';
    valueEl.textContent = value;
    row.append(labelEl, valueEl);
    return row;
  }

  function renderSummary() {
    if (!summaryEls.paidType) return;
    const isFree = sumSelectedValue('paidType') === 'free';
    summaryEls.paidType.textContent = isFree ? '무료' : '유료';

    // 수강 기간: 무제한 / 기간 단위형 선택값(시작일 미표시) / 날짜 구간 / 옵션 설정
    let enrollText = '-';
    if (sumSelectedValue('periodMode') === 'option') {
      enrollText = '옵션 설정';
    } else {
      const periodType = sumSelectedValue('periodType');
      if (periodType === 'unlimited') enrollText = '무제한';
      else if (periodType === 'preset') {
        const span = document.querySelector('#step-basic [data-content-for="periodType"][data-content-value="preset"] .select-field span');
        enrollText = (span && span.textContent.trim()) || '-';
      } else if (periodType === 'range') {
        const dates = document.querySelectorAll('#step-basic [data-content-for="periodType"][data-content-value="range"] .date-input');
        const start = dates[0] && dates[0].value.trim();
        const end = dates[1] && dates[1].value.trim();
        enrollText = start ? `${start} - ${end || '-'}` : '-';
      }
    }
    summaryEls.period.textContent = enrollText;

    const qtyLimited = sumSelectedValue('qtyLimit') === 'limited';
    summaryEls.qtyLimit.textContent = qtyLimited ? '제한 있음' : '제한 없음';

    const operatorToggle = document.getElementById('operatorApprovalToggle');
    summaryEls.operator.textContent = operatorToggle && operatorToggle.checked ? '사용' : '사용하지 않음';

    const waitlistToggle = document.getElementById('baseWaitlistToggle');
    const waitlistRow = document.getElementById('baseWaitlistRow');
    const waitlistActive = waitlistToggle && waitlistToggle.checked && waitlistRow && !waitlistRow.classList.contains('hidden');
    summaryEls.waitlist.textContent = waitlistActive ? '사용' : '사용하지 않음';

    // 판매 기간 (정가 기준)
    const withTime = !!document.getElementById('baseTimeToggleCheckbox')?.checked;
    summaryEls.salePeriod.textContent = sumPeriodText(
      document.getElementById('baseStartDateInput'),
      document.getElementById('baseStartTimeInput'),
      document.getElementById('baseEndDateInput'),
      document.getElementById('baseEndTimeInput'),
      withTime,
      !!document.getElementById('baseEndUnlimCheckbox')?.checked
    );

    // ── 활성 탭에 따라 하단 목록 구성 ──
    const activeStep = document.querySelector('.hub-tab.active')?.dataset.step;
    const qtyMode = document.querySelector('input[name="qtyLimitMode"]:checked')?.value || 'separate';
    const separate = qtyLimited && qtyMode === 'separate';

    // 가격 목록 (가격 및 할인 탭)
    summaryEls.priceSection.classList.toggle('hidden', activeStep !== 'pricing');
    if (activeStep === 'pricing') {
      summaryEls.priceList.textContent = '';

      // 정가 카드 (무료 상품은 정가 0원 정책 → KRW 0으로 표시)
      const baseCard = sumCardEl(
        document.getElementById('baseNameInput')?.value.trim(),
        isFree
          ? (sumIsMulti() ? 'KRW 0/USD 0' : 'KRW 0')
          : sumPriceText(document.getElementById('baseKrwPriceInput'), document.getElementById('baseUsdPriceInput'), true)
      );
      baseCard.appendChild(sumRowEl('판매 기간', summaryEls.salePeriod.textContent));
      const baseQtyUnlim = !!document.getElementById('baseQtyUnlimCheckbox')?.checked;
      const baseQty = document.getElementById('baseQtyInput')?.value.trim();
      if (separate) baseCard.appendChild(sumRowEl('판매 수량', baseQtyUnlim ? '무제한' : baseQty || '-'));
      summaryEls.priceList.appendChild(baseCard);

      // 공개 오퍼 카드: 오퍼 카드 배열 순서 그대로 표시
      // 무료 상품은 오퍼 섹션 자체가 없으므로 요약에서도 오퍼를 제외한다
      const publicOffers = isFree
        ? []
        : Array.from(document.querySelectorAll('#offerList .offer-accordion'))
            .filter((card) => card.querySelector('.offer-visibility-toggle')?.checked)
            .map((card) => ({ card }));

      let qtySum = baseQty ? parseInt(baseQty.replace(/[^0-9]/g, ''), 10) : 0;
      let qtyHasUnlim = baseQtyUnlim;
      let qtyHasValue = !!baseQty;

      publicOffers.forEach(({ card }) => {
        const offerWithTime = !!card.querySelector('.offer-time-toggle')?.checked;
        const offerCard = sumCardEl(
          card.querySelector('.offer-name-input')?.value.trim(),
          sumPriceText(card.querySelector('.offer-krw-price'), card.querySelector('.offer-usd-price'), false)
        );
        offerCard.appendChild(sumRowEl('판매 기간', sumPeriodText(
          card.querySelector('.offer-start-date'),
          card.querySelector('.offer-start-time'),
          card.querySelector('.offer-end-date'),
          card.querySelector('.offer-end-time'),
          offerWithTime,
          !!card.querySelector('.offer-end-unlim')?.checked
        )));
        const offerQtyUnlim = !!card.querySelector('.offer-qty-unlim')?.checked;
        const offerQty = card.querySelector('.offer-qty-input')?.value.trim();
        if (separate) offerCard.appendChild(sumRowEl('판매 수량', offerQtyUnlim ? '무제한' : offerQty || '-'));
        if (offerQtyUnlim) qtyHasUnlim = true;
        else if (offerQty) { qtySum += parseInt(offerQty.replace(/[^0-9]/g, ''), 10); qtyHasValue = true; }
        summaryEls.priceList.appendChild(offerCard);
      });

      // 전체 판매 수량: 제한 있음일 때만 표시 (분리=합산 / 통합=전체 판매 수량 값)
      summaryEls.totalQtyRow.classList.toggle('hidden', !qtyLimited);
      if (qtyLimited) {
        if (qtyMode === 'unified') {
          summaryEls.totalQty.textContent = document.getElementById('totalQtyInput')?.value.trim() || '-';
        } else if (qtyHasUnlim) {
          summaryEls.totalQty.textContent = '무제한';
        } else {
          summaryEls.totalQty.textContent = qtyHasValue ? qtySum.toLocaleString('en-US') : '-';
        }
      }
    }

    // 옵션 목록 (옵션 탭) — 공개 옵션만, 패널 내부 순서 그대로
    const showOptions = activeStep === 'option';
    const choiceBadgeClass = { preset: 'badge-pink-subtle', range: 'badge-teal-subtle', free: 'badge-purple-subtle' };
    const choiceBadgeLabel = { preset: '기간 단위형', range: '날짜 구간형', free: '자유 입력형' };

    function buildOptionGroupCard(group, withBadge) {
      const nameInput = group.querySelector(':scope > .accordion-body > .field-block .text-field-input');
      const card = sumCardEl(nameInput?.value.trim(), null);
      if (withBadge) {
        const type = group.dataset.choiceType;
        const badge = document.createElement('span');
        badge.className = `badge ${choiceBadgeClass[type] || 'badge-info-subtle'}`;
        badge.textContent = choiceBadgeLabel[type] || '';
        card.querySelector('.summary-card-head').appendChild(badge);
      }
      const publicItems = Array.from(group.querySelectorAll('.option-item-accordion'))
        .filter((item) => item.querySelector(':scope > .accordion-header .switch input')?.checked);
      publicItems.forEach((item) => {
        const wrap = document.createElement('div');
        wrap.className = 'summary-item';
        const itemName = optionFieldInput(item, '옵션 아이템 이름');
        const nameEl = document.createElement('div');
        nameEl.className = 'summary-card-name';
        nameEl.textContent = (itemName && itemName.input.value.trim()) || '-';
        wrap.appendChild(nameEl);
        const krw = optionFieldInput(item, 'KRW 추가 가격');
        const usd = optionFieldInput(item, 'USD 추가 가격');
        wrap.appendChild(sumRowEl('추가 금액', sumPriceText(krw && krw.input, usd && usd.input, false)));
        // 수강 기간: 기간 단위형(셀렉트 값) / 날짜 구간형(시작-종료)만
        const type = group.dataset.choiceType;
        if (type === 'preset') {
          const span = item.querySelector('.select-field span');
          wrap.appendChild(sumRowEl('수강 기간', (span && span.textContent.trim()) || '-'));
        } else if (type === 'range') {
          const start = optionFieldInput(item, '수강 기간 시작일');
          const end = optionFieldInput(item, '수강 기간 종료일');
          const startVal = start && start.input.value.trim();
          wrap.appendChild(sumRowEl('수강 기간', startVal ? `${startVal} - ${(end && end.input.value.trim()) || '-'}` : '-'));
        }
        // 판매 수량 (추가 구매형 아이템에는 수량 필드가 없음)
        const qty = optionFieldInput(item, '옵션 아이템 수량');
        if (qty) {
          const unlim = qty.block.querySelector('.checkbox input[type="checkbox"]');
          wrap.appendChild(sumRowEl('판매 수량', unlim && unlim.checked ? '무제한' : qty.input.value.trim() || '-'));
        }
        card.appendChild(wrap);
      });
      return card;
    }

    const publicChoiceGroups = showOptions
      ? Array.from(document.querySelectorAll('#choiceList .option-group-accordion'))
          .filter((group) => group.querySelector(':scope > .accordion-header .switch input')?.checked)
      : [];
    summaryEls.choiceSection.classList.toggle('hidden', !showOptions || publicChoiceGroups.length === 0);
    if (showOptions) {
      summaryEls.choiceList.textContent = '';
      publicChoiceGroups.forEach((group) => summaryEls.choiceList.appendChild(buildOptionGroupCard(group, true)));
    }

    const publicAddonGroups = showOptions
      ? Array.from(document.querySelectorAll('#addonList .option-group-accordion'))
          .filter((group) => group.querySelector(':scope > .accordion-header .switch input')?.checked)
      : [];
    summaryEls.addonSection.classList.toggle('hidden', !showOptions || publicAddonGroups.length === 0);
    if (showOptions) {
      summaryEls.addonList.textContent = '';
      publicAddonGroups.forEach((group) => summaryEls.addonList.appendChild(buildOptionGroupCard(group, false)));
    }
  }

  // 모든 입력/조작 후 요약을 다시 그린다 (50ms 디바운스)
  let summaryRenderTimer = null;
  function scheduleSummaryRender() {
    clearTimeout(summaryRenderTimer);
    summaryRenderTimer = setTimeout(renderSummary, 50);
  }
  document.addEventListener('input', scheduleSummaryRender);
  document.addEventListener('change', scheduleSummaryRender);
  document.addEventListener('click', scheduleSummaryRender);
  renderSummary();
});
