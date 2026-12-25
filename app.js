(() => {
  'use strict';

  const STORAGE_KEY = 'lixi_rowanto_9_v6';
  const MAX_DRAWS = 2;
  const ENVELOPE_COUNT = 9;
  const SEALS = ['PHÚC', 'LỘC', 'THỌ', 'AN', 'TẾT', 'PHÁT', 'TÀI', 'XUÂN', 'CÁT'];

  // Dán link Web App Google Apps Script (https://script.google.com/macros/s/.../exec) vào đây:
  const GOOGLE_SHEET_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbwWtNDSFhQ2g_D1L1gKH_d18Ne44Lf6Uv0576acwu-QCItOQq6G635XKk1MtxMACaqZYA/exec';

  const DEFAULT_CONFIG = {
    title: 'Bốc Thăm Lì Xì',
    badge: 'ROWANTO LÌ XÌ KHAI XUÂN',
    higherSecondDraw: true,
    soundEnabled: true,
    prizes: [
      { label: '125.000đ', value: 125000, weight: 20, role: 'second', tier: 'jackpot', wish: 'ĐẠI CÁT ĐẠI LỢI! Lộc lớn gõ cửa, cả năm rực rỡ!' },
      { label: '125.000đ', value: 125000, weight: 20, role: 'second', tier: 'jackpot', wish: 'CHÚC MỪNG ĐẠI LỘC! Vạn sự như ý, phát tài phát lộc!' },
      { label: '100.000đ', value: 100000, weight: 30, role: 'second', tier: 'high', wish: 'Phát tài phát lộc, công việc hanh thông, tiền vào như nước!' },
      { label: '100.000đ', value: 100000, weight: 30, role: 'second', tier: 'high', wish: 'Xuân sang đắc lộc, sức khỏe dồi dào, bình an trọn năm!' },
      { label: '75.000đ', value: 75000, weight: 12, role: 'first', tier: 'normal', wish: 'Lộc xuân hứng khởi, niềm vui ngập tràn!' },
      { label: '50.000đ', value: 50000, weight: 22, role: 'first', tier: 'normal', wish: 'Khai xuân đắc lộc, gia đình hạnh phúc, bình an!' },
      { label: '50.000đ', value: 50000, weight: 22, role: 'first', tier: 'normal', wish: 'Lộc đầu năm ấm áp, chúc bạn năm mới rạng rỡ!' },
      { label: '50.000đ', value: 50000, weight: 22, role: 'first', tier: 'normal', wish: 'Thêm lộc thêm vui, nụ cười luôn nở trên môi!' },
      { label: '50.000đ', value: 50000, weight: 22, role: 'first', tier: 'normal', wish: 'Chúc mừng năm mới an khang thịnh vượng!' }
    ]
  };

  // Live social-proof winners (matching 100k - 125k top prizes)
  const LIVE_WINNERS = [
    { name: 'Nguyễn Minh Anh', phone: '0912***458', amount: '125.000đ', time: 'Vừa xong' },
    { name: 'Trần Quốc Bảo', phone: '0983***719', amount: '100.000đ', time: '12 giây trước' },
    { name: 'Lê Thị Thu Hương', phone: '0904***231', amount: '125.000đ', time: '28 giây trước' },
    { name: 'Phạm Đức Mạnh', phone: '0978***602', amount: '100.000đ', time: 'Vừa xong' },
    { name: 'Võ Ngọc Linh', phone: '0936***845', amount: '125.000đ', time: '1 phút trước' },
    { name: 'Hoàng Gia Huy', phone: '0869***114', amount: '100.000đ', time: 'Vừa xong' },
    { name: 'Đỗ Thanh Tâm', phone: '0945***927', amount: '125.000đ', time: '40 giây trước' },
    { name: 'Bùi Khánh Vy', phone: '0387***530', amount: '100.000đ', time: 'Vừa xong' },
    { name: 'Đặng Tuấn Kiệt', phone: '0961***382', amount: '125.000đ', time: '1 phút trước' },
    { name: 'Ngô Phương Thảo', phone: '0918***764', amount: '100.000đ', time: 'Vừa xong' },
    { name: 'Vũ Quang Minh', phone: '0909***295', amount: '125.000đ', time: '35 giây trước' },
    { name: 'Dương Mỹ Duyên', phone: '0972***641', amount: '100.000đ', time: 'Vừa xong' }
  ];

  // --- Synthesized Web Audio FX ---
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    ensure() {
      if (!this.enabled) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    tone(freq, offset, duration, type = 'sine', vol = 0.11) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    playOpen() {
      [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, i * 0.1, 0.14, 'triangle', 0.09));
    }

    playWin(isBig) {
      if (isBig) {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((f, i) => this.tone(f, i * 0.09, i === 4 ? 0.55 : 0.2, 'triangle', 0.13));
      } else {
        [587.33, 783.99, 1046.5].forEach((f, i) => this.tone(f, i * 0.085, 0.26, 'sine', 0.11));
      }
    }

    playSaved() {
      [659.25, 880, 1174.66].forEach((f, i) => this.tone(f, i * 0.08, 0.25, 'sine', 0.1));
    }
  }

  const sfx = new SoundFX();

  // --- Utilities ---
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit'
      });
    } catch {
      return '';
    }
  }

  function tierLabel(tier, isSecondDraw) {
    if (tier === 'jackpot') return 'ĐẠI CÁT — GIẢI ĐẶC BIỆT';
    if (isSecondDraw) return 'PHÁT TÀI PHÁT LỘC';
    return 'LỘC ĐẦU XUÂN';
  }

  function tierIcon(tier) {
    switch (tier) {
      case 'jackpot': return '🏆';
      case 'high': return '💰';
      case 'fun': return '🎁';
      default: return '🧧';
    }
  }

  function buildEmptyBoard() {
    return Array.from({ length: ENVELOPE_COUNT }, (_, idx) => ({
      id: idx + 1,
      seal: SEALS[idx % SEALS.length],
      opened: false,
      drawOrder: null,
      prize: null
    }));
  }

  function createDefaultState() {
    return {
      config: {
        ...DEFAULT_CONFIG,
        prizes: DEFAULT_CONFIG.prizes.map((x) => ({ ...x }))
      },
      board: buildEmptyBoard(),
      session: {
        usedPrizeIndices: [],
        draws: [],
        submitted: false,
        record: null
      },
      customers: []
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.config || !Array.isArray(parsed.board) || parsed.board.length !== ENVELOPE_COUNT) {
        return createDefaultState();
      }
      return parsed;
    } catch {
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  let state = loadState();
  let isAnimating = false;

  function weightedRandomPick(items) {
    const totalWeight = items.reduce((sum, item) => sum + Math.max(1, Number(item.weight) || 1), 0);
    let r = Math.random() * totalWeight;
    for (const item of items) {
      r -= Math.max(1, Number(item.weight) || 1);
      if (r <= 0) return item;
    }
    return items[items.length - 1];
  }

  // --- Smart Weighted Prize Selection (Draw 1: mostly 50k; Draw 2: 100k & 125k, always > Draw 1) ---
  function pickPrizeForTurn(turnNumber) {
    const prizes = state.config.prizes.map((p, idx) => ({
      ...p,
      _idx: idx,
      value: Number(p.value) || 0,
      weight: Number(p.weight) || 10,
      role: p.role || 'auto'
    }));

    const usedSet = new Set(state.session.usedPrizeIndices || []);
    const available = prizes.filter((p) => !usedSet.has(p._idx));
    if (available.length === 0) return prizes[0];

    const enforceHigher = state.config.higherSecondDraw !== false;

    if (turnNumber === 1) {
      let candidates = available.filter((p) => p.role === 'first' || p.role === 'auto');
      if (candidates.length === 0) candidates = available.slice();

      if (enforceHigher) {
        const eligible = candidates.filter((c) =>
          available.some(
            (other) =>
              other._idx !== c._idx &&
              (other.role === 'second' || other.role === 'auto') &&
              other.value > c.value
          )
        );
        if (eligible.length > 0) {
          candidates = eligible;
        } else {
          const maxVal = Math.max(...available.map((p) => p.value));
          const belowMax = available.filter((p) => p.value < maxVal);
          if (belowMax.length > 0) candidates = belowMax;
        }
      }

      return weightedRandomPick(candidates);
    }

    const firstDraw = state.session.draws[0];
    let candidates = available.filter((p) => p.role === 'second' || p.role === 'auto');
    if (candidates.length === 0) candidates = available.slice();

    if (enforceHigher && firstDraw) {
      const strictlyHigherRole = candidates.filter((p) => p.value > firstDraw.value);
      if (strictlyHigherRole.length > 0) {
        candidates = strictlyHigherRole;
      } else {
        const strictlyHigherAny = available.filter((p) => p.value > firstDraw.value);
        if (strictlyHigherAny.length > 0) {
          candidates = strictlyHigherAny;
        }
      }
    }

    return weightedRandomPick(candidates);
  }

  function getLatestDraw() {
    const draws = state.session.draws;
    return draws.length > 0 ? draws[draws.length - 1] : null;
  }

  // --- DOM Refs ---
  const el = {
    brandBadge: document.getElementById('brandBadge'),
    eventTitle: document.getElementById('eventTitle'),
    envelopesGrid: document.getElementById('envelopesGrid'),
    claimBanner: document.getElementById('claimBanner'),
    btnOpenClaimForm: document.getElementById('btnOpenClaimForm'),
    receiptCard: document.getElementById('receiptCard'),
    receiptCustomerName: document.getElementById('receiptCustomerName'),
    receiptCustomerPhone: document.getElementById('receiptCustomerPhone'),
    receiptMainLabel: document.getElementById('receiptMainLabel'),
    receiptMainValue: document.getElementById('receiptMainValue'),
    receiptMeta: document.getElementById('receiptMeta'),
    btnNextCustomer: document.getElementById('btnNextCustomer'),
    // Live winner popup
    winnerPopup: document.getElementById('winnerPopup'),
    wpName: document.getElementById('wpName'),
    wpPhone: document.getElementById('wpPhone'),
    wpAmount: document.getElementById('wpAmount'),
    wpTime: document.getElementById('wpTime'),
    // Reveal modal
    revealModal: document.getElementById('revealModal'),
    openingEnvelope: document.getElementById('openingEnvelope'),
    revealCard: document.getElementById('revealCard'),
    revealTierBadge: document.getElementById('revealTierBadge'),
    revealTurnTag: document.getElementById('revealTurnTag'),
    revealUpgradePill: document.getElementById('revealUpgradePill'),
    revealIcon: document.getElementById('revealIcon'),
    revealPrizeTitle: document.getElementById('revealPrizeTitle'),
    revealWish: document.getElementById('revealWish'),
    revealMeta: document.getElementById('revealMeta'),
    btnRevealAction: document.getElementById('btnRevealAction'),
    btnRevealClaimNow: document.getElementById('btnRevealClaimNow'),
    // Claim modal
    claimModal: document.getElementById('claimModal'),
    claimSummary: document.getElementById('claimSummary'),
    claimForm: document.getElementById('claimForm'),
    customerName: document.getElementById('customerName'),
    customerPhone: document.getElementById('customerPhone'),
    claimError: document.getElementById('claimError'),
    btnSubmitClaim: document.getElementById('btnSubmitClaim'),
    toast: document.getElementById('toast')
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2500);
  }

  // --- Continuous Live Winner Popup Ticker (100k - 500k) ---
  let winnerIdx = Math.floor(Math.random() * LIVE_WINNERS.length);
  let winnerHideTimer = null;
  let winnerNextTimer = null;

  function scheduleNextWinnerPopup(delayMs) {
    clearTimeout(winnerNextTimer);
    winnerNextTimer = setTimeout(showNextWinnerPopup, delayMs);
  }

  function showNextWinnerPopup() {
    // Pause popup while reveal or claim modal is open
    if (!el.revealModal.hidden || !el.claimModal.hidden) {
      el.winnerPopup.classList.remove('show');
      scheduleNextWinnerPopup(2000);
      return;
    }

    const item = LIVE_WINNERS[winnerIdx % LIVE_WINNERS.length];
    winnerIdx += 1;

    el.wpName.textContent = item.name;
    el.wpPhone.textContent = `(${item.phone})`;
    el.wpAmount.textContent = item.amount;
    el.wpTime.textContent = item.time;

    el.winnerPopup.classList.add('show');

    clearTimeout(winnerHideTimer);
    winnerHideTimer = setTimeout(() => {
      el.winnerPopup.classList.remove('show');
      scheduleNextWinnerPopup(1600 + Math.floor(Math.random() * 1400));
    }, 3400);
  }

  // --- Rendering ---
  function renderAll() {
    const { config, board, session } = state;
    sfx.enabled = config.soundEnabled !== false;

    el.brandBadge.textContent = config.badge;
    el.eventTitle.textContent = config.title;
    document.title = `${config.title} — ${config.badge}`;

    const used = session.draws.length;
    const latest = getLatestDraw();

    // Render 3x3 ROWANTO Envelopes Grid with staggered animation delays
    const isLocked = used >= MAX_DRAWS || session.submitted;
    const activeOrder = latest ? latest.drawOrder : null;

    el.envelopesGrid.innerHTML = board
      .map((env, idx) => {
        const num = String(env.id).padStart(2, '0');
        const floatDelay = ((idx * 0.37) % 2.8).toFixed(2);
        const shimmerDelay = ((idx * 0.55) % 4.2).toFixed(2);

        if (!env.opened) {
          const lockCls = isLocked ? ' locked' : '';
          return `
            <button
              type="button"
              class="envelope-card${lockCls}"
              data-id="${env.id}"
              style="--env-delay: ${floatDelay}s; --shimmer-delay: ${shimmerDelay}s;"
              ${isLocked ? 'disabled' : ''}
              aria-label="Mở phong bao lì xì ROWANTO số ${num}"
            >
              <div class="envelope-inner">
                <div class="env-flap"></div>
                <div class="env-logo">
                  <span class="env-logo-mark">R</span>
                  <span class="env-logo-text">ROWANTO</span>
                </div>
                <div class="env-center">
                  <div class="env-seal">
                    <span class="env-seal-lixi">LÌ XÌ</span>
                    <span class="env-seal-sub">${escapeHtml(env.seal)}</span>
                  </div>
                </div>
                <div class="env-bottom">
                  <span class="env-blessing">✦ KHAI XUÂN ✦</span>
                  <span class="env-motif">BAO #${num}</span>
                </div>
              </div>
            </button>
          `;
        }

        const isCurrentOfficial = env.drawOrder === activeOrder;
        const isPrevious = env.drawOrder < activeOrder;
        const stateCls = isCurrentOfficial ? ' official-win' : isPrevious ? ' previous-turn' : '';
        const turnTag =
          isCurrentOfficial && (session.submitted || used >= MAX_DRAWS)
            ? '✓ Ghi nhận'
            : `Lần ${env.drawOrder}`;

        return `
          <div class="envelope-card opened${stateCls}" data-id="${env.id}" aria-label="Bao số ${num} đã mở: ${escapeHtml(env.prize.label)}">
            <div class="envelope-inner">
              <div class="env-flap"></div>
              <div class="env-logo">
                <span class="env-logo-mark">R</span>
                <span class="env-logo-text">ROWANTO</span>
              </div>
              <div class="opened-body">
                <span class="opened-turn">${turnTag}</span>
                <div class="opened-prize">${escapeHtml(env.prize.label)}</div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    // Claim CTA banner
    if (latest && !session.submitted) {
      el.claimBanner.hidden = false;
      el.btnOpenClaimForm.textContent = `NHẬN LÌ XÌ ${latest.label}`;
    } else {
      el.claimBanner.hidden = true;
    }

    // Completed Receipt Card
    if (session.submitted && session.record) {
      const rec = session.record;
      el.receiptCard.hidden = false;
      el.receiptCustomerName.textContent = rec.name;
      el.receiptCustomerPhone.textContent = rec.phone;
      el.receiptMainLabel.textContent = `Giải thưởng ghi nhận • Lần ${rec.officialDraw.drawOrder} (Bao #${String(rec.officialDraw.envelopeId).padStart(2, '0')})`;
      el.receiptMainValue.textContent = rec.officialDraw.label;
      el.receiptMeta.textContent = `Đã ghi nhận lúc ${formatDateTime(rec.createdAt)}`;
    } else {
      el.receiptCard.hidden = true;
    }
  }

  // --- Core Draw Flow ---
  function pickEnvelope(id) {
    if (isAnimating) return;
    if (state.session.submitted) {
      showToast('Bạn đã ghi nhận phần thưởng rồi!');
      return;
    }
    if (state.session.draws.length >= MAX_DRAWS) {
      openClaimModal();
      return;
    }

    const env = state.board.find((e) => e.id === id);
    if (!env || env.opened) return;

    isAnimating = true;
    el.winnerPopup.classList.remove('show');

    const turnNumber = state.session.draws.length + 1;
    const picked = pickPrizeForTurn(turnNumber);

    env.opened = true;
    env.drawOrder = turnNumber;
    env.prize = {
      label: picked.label,
      value: picked.value,
      tier: picked.tier || 'normal',
      wish: picked.wish || 'Chúc mừng năm mới vạn sự như ý!'
    };

    state.session.usedPrizeIndices.push(picked._idx);
    state.session.draws.push({
      envelopeId: env.id,
      prizeIndex: picked._idx,
      drawOrder: turnNumber,
      label: picked.label,
      value: picked.value,
      tier: picked.tier || 'normal',
      wish: picked.wish || 'Chúc mừng năm mới vạn sự như ý!'
    });

    saveState();
    renderAll();

    const isSecond = turnNumber === MAX_DRAWS;
    const isBig = isSecond || picked.tier === 'jackpot';
    const firstDraw = state.session.draws[0];

    el.revealModal.hidden = false;
    el.openingEnvelope.classList.remove('hidden');
    el.revealCard.classList.remove('visible', 'is-jackpot');

    el.openingEnvelope.style.animation = 'none';
    void el.openingEnvelope.offsetWidth;
    el.openingEnvelope.style.animation = '';

    sfx.playOpen();

    setTimeout(() => {
      el.openingEnvelope.classList.add('hidden');
      el.revealTierBadge.textContent = tierLabel(picked.tier, isSecond);
      el.revealTurnTag.textContent = isSecond ? 'KẾT QUẢ LẦN 2 / 2' : 'KẾT QUẢ LẦN 1 / 2';

      if (isSecond && firstDraw && picked.value > firstDraw.value) {
        el.revealUpgradePill.textContent = `⬆ Cao hơn lần 1 (${firstDraw.label} → ${picked.label})`;
        el.revealUpgradePill.hidden = false;
      } else {
        el.revealUpgradePill.hidden = true;
      }

      el.revealIcon.textContent = tierIcon(picked.tier);
      el.revealPrizeTitle.textContent = picked.label;
      el.revealWish.textContent = picked.wish;
      el.revealMeta.textContent = `Phong bao số #${String(env.id).padStart(2, '0')}`;

      if (!isSecond) {
        el.btnRevealAction.textContent = 'BỐC LẠI';
        el.btnRevealClaimNow.textContent = `NHẬN LÌ XÌ ${picked.label}`;
        el.btnRevealClaimNow.hidden = false;
      } else {
        el.btnRevealAction.textContent = `NHẬN LÌ XÌ ${picked.label}`;
        el.btnRevealClaimNow.hidden = true;
      }

      if (isBig) el.revealCard.classList.add('is-jackpot');
      el.revealCard.classList.add('visible');

      sfx.playWin(isBig);
      launchConfetti(isBig ? 130 : 65);
      isAnimating = false;
    }, 600);
  }

  function handleRevealAction() {
    if (isAnimating) return;
    el.revealModal.hidden = true;
    if (state.session.draws.length >= MAX_DRAWS && !state.session.submitted) {
      openClaimModal();
    }
  }

  function handleRevealClaimNow() {
    if (isAnimating) return;
    el.revealModal.hidden = true;
    openClaimModal();
  }

  // --- Customer Registration Form ---
  function openClaimModal() {
    const latest = getLatestDraw();
    if (!latest || state.session.submitted) return;

    el.winnerPopup.classList.remove('show');
    el.claimError.hidden = true;
    el.claimSummary.innerHTML = `
      <div class="claim-summary-title">Giải thưởng ghi nhận (Lần ${latest.drawOrder} • Bao #${String(latest.envelopeId).padStart(2, '0')})</div>
      <div class="claim-summary-prize">${escapeHtml(latest.label)}</div>
    `;
    el.btnSubmitClaim.textContent = `NHẬN LÌ XÌ ${latest.label}`;
    el.claimModal.hidden = false;
    setTimeout(() => el.customerName.focus(), 180);
  }

  async function sendToGoogleSheet(record, firstDraw) {
    const url = (GOOGLE_SHEET_WEBAPP_URL || '').trim();
    if (!url) return { sent: false, skipped: true };

    const payload = {
      name: record.name,
      phone: record.phone,
      prizeLabel: record.officialDraw.label,
      prizeValue: record.officialDraw.value,
      drawOrder: record.officialDraw.drawOrder,
      envelopeId: record.officialDraw.envelopeId,
      firstDrawLabel: firstDraw ? firstDraw.label : '',
      createdAt: record.createdAt
    };

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      return { sent: res.ok || res.type === 'opaque' };
    } catch {
      // Fallback no-cors in case of strict mobile browser redirect behavior
      try {
        await fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });
        return { sent: true };
      } catch {
        return { sent: false };
      }
    }
  }

  let isSubmittingClaim = false;

  async function handleClaimSubmit(e) {
    e.preventDefault();
    if (isSubmittingClaim) return;

    const name = el.customerName.value.trim();
    const rawPhone = el.customerPhone.value.trim();
    const cleanPhone = rawPhone.replace(/[\s.-]/g, '');

    if (name.length < 2) {
      el.claimError.textContent = 'Vui lòng nhập họ và tên khách hàng.';
      el.claimError.hidden = false;
      el.customerName.focus();
      return;
    }

    if (!/^(0|\+84)\d{8,10}$/.test(cleanPhone)) {
      el.claimError.textContent = 'Số điện thoại chưa hợp lệ (ví dụ: 0912345678).';
      el.claimError.hidden = false;
      el.customerPhone.focus();
      return;
    }

    const latest = getLatestDraw();
    if (!latest) return;

    el.claimError.hidden = true;
    isSubmittingClaim = true;
    const prevBtnText = el.btnSubmitClaim.textContent;
    el.btnSubmitClaim.disabled = true;
    el.btnSubmitClaim.textContent = 'Đang ghi nhận...';

    const firstDraw = state.session.draws[0] || null;
    const record = {
      id: Date.now(),
      name,
      phone: cleanPhone,
      officialDraw: {
        drawOrder: latest.drawOrder,
        envelopeId: latest.envelopeId,
        label: latest.label,
        value: latest.value,
        tier: latest.tier
      },
      createdAt: new Date().toISOString()
    };

    const sheetResult = await sendToGoogleSheet(record, firstDraw);

    state.session.submitted = true;
    state.session.record = record;
    state.customers.unshift(record);

    el.customerName.value = '';
    el.customerPhone.value = '';
    el.claimModal.hidden = true;
    el.btnSubmitClaim.disabled = false;
    el.btnSubmitClaim.textContent = prevBtnText;
    isSubmittingClaim = false;

    saveState();
    renderAll();
    sfx.playSaved();
    launchConfetti(95);
    if (!sheetResult.skipped && !sheetResult.sent) {
      showToast(`Đã lưu tạm ${latest.label} — vui lòng kiểm tra kết nối mạng!`);
    } else {
      showToast(`Đã ghi nhận ${latest.label} cho ${name}!`);
    }
  }

  function startNextCustomerBoard() {
    state.board = buildEmptyBoard();
    state.session = {
      usedPrizeIndices: [],
      draws: [],
      submitted: false,
      record: null
    };
    saveState();
    renderAll();
    showToast('Đã làm mới 9 phong bao cho lượt khách tiếp theo!');
  }

  // --- Festive Background Canvas: Peach Blossoms + Flying Swallows + Fireworks ---
  const bgCanvas = document.getElementById('bgCanvas');
  const bgCtx = bgCanvas.getContext('2d');
  const fxCanvas = document.getElementById('fxCanvas');
  const fxCtx = fxCanvas.getContext('2d');

  let blossoms = [];
  let swallows = [];
  let rockets = [];
  let sparks = [];
  let confetti = [];
  let frameTick = 0;

  function resizeCanvases() {
    const mobileW = Math.min(window.innerWidth, 430);
    bgCanvas.width = mobileW;
    bgCanvas.height = window.innerHeight;
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
  }

  function initFestiveScene() {
    const w = bgCanvas.width;
    const h = bgCanvas.height;

    // 1. Peach blossoms (full 5-petal flowers + drifting petals)
    blossoms = Array.from({ length: 24 }, (_, idx) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: idx % 3 === 0 ? 6.5 + Math.random() * 4.5 : 3.5 + Math.random() * 3,
      isFlower: idx % 3 === 0,
      vx: -0.35 + Math.random() * 0.7,
      vy: 0.45 + Math.random() * 0.75,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.025,
      alpha: 0.52 + Math.random() * 0.35
    }));

    // 2. Flying Tết swallows (chim én)
    swallows = Array.from({ length: 4 }, (_, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      return {
        x: dir === 1 ? -40 - idx * 85 : w + 40 + idx * 85,
        y: 65 + Math.random() * Math.min(220, h * 0.32),
        dir,
        speed: (0.9 + Math.random() * 0.7) * dir,
        scale: 0.65 + Math.random() * 0.4,
        wingPhase: Math.random() * Math.PI * 2,
        wingSpeed: 0.14 + Math.random() * 0.06,
        waveOffset: Math.random() * Math.PI * 2
      };
    });
  }

  function spawnFireworkRocket() {
    const w = bgCanvas.width;
    const h = bgCanvas.height;
    const palette = [
      ['#fff0b8', '#f3c969', '#ff9f1c'],
      ['#ff8fab', '#ff4d6d', '#fff0f3'],
      ['#ffe66d', '#ff6b6b', '#ffffff'],
      ['#ffd166', '#ffb703', '#fb8500']
    ];
    rockets.push({
      x: w * (0.14 + Math.random() * 0.72),
      y: h * (0.65 + Math.random() * 0.25),
      targetY: h * (0.12 + Math.random() * 0.32),
      vy: -(4.2 + Math.random() * 2.2),
      vx: (Math.random() - 0.5) * 0.8,
      colors: palette[Math.floor(Math.random() * palette.length)]
    });
  }

  function explodeFirework(x, y, colors) {
    const count = 24 + Math.floor(Math.random() * 14);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const speed = 1.2 + Math.random() * 2.8;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.015 + Math.random() * 0.012,
        r: 1.4 + Math.random() * 1.5
      });
    }
  }

  function drawPeachFlower(ctx, size) {
    // 5 soft pink petals
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 5);
      ctx.fillStyle = '#ff9ebb';
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.55, size * 0.38, size * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Golden center stamen
    ctx.fillStyle = '#ffe680';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSwallow(ctx, sw) {
    const flap = Math.sin(sw.wingPhase) * 9;
    ctx.save();
    ctx.translate(sw.x, sw.y);
    ctx.scale(sw.dir * sw.scale, sw.scale);

    // Body + forked tail
    ctx.fillStyle = 'rgba(255, 224, 146, 0.72)';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.quadraticCurveTo(2, -3.5, -9, -1);
    ctx.lineTo(-17, -5);
    ctx.lineTo(-12, 0.5);
    ctx.lineTo(-17, 5.5);
    ctx.lineTo(-8, 2.5);
    ctx.quadraticCurveTo(3, 4, 12, 0);
    ctx.closePath();
    ctx.fill();

    // Animated swept wings
    ctx.strokeStyle = 'rgba(255, 236, 179, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(3, -1);
    ctx.quadraticCurveTo(-2, -10 + flap, -10, -13 + flap * 1.25);
    ctx.moveTo(2, 1);
    ctx.quadraticCurveTo(-1, 7 - flap * 0.55, -7, 10 - flap * 0.7);
    ctx.stroke();

    ctx.restore();
  }

  function launchConfetti(count) {
    const colors = ['#fff0b8', '#f3c969', '#ff4d4d', '#ffd166', '#ff8fab', '#ffffff'];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.45;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 3.5 + Math.random() * 9.5;
      confetti.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 3.5,
        w: 5 + Math.random() * 5,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      });
    }
  }

  function loopCanvas() {
    frameTick += 1;
    const w = bgCanvas.width;
    const h = bgCanvas.height;

    bgCtx.clearRect(0, 0, w, h);

    // Periodically launch background fireworks
    if (frameTick === 25 || frameTick % 105 === 0) {
      spawnFireworkRocket();
    }

    // Update & draw firework rockets
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx;
      r.y += r.vy;

      bgCtx.save();
      bgCtx.fillStyle = r.colors[0];
      bgCtx.shadowColor = r.colors[0];
      bgCtx.shadowBlur = 8;
      bgCtx.beginPath();
      bgCtx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
      bgCtx.fill();

      // Tail glow
      bgCtx.strokeStyle = 'rgba(255, 224, 140, 0.45)';
      bgCtx.lineWidth = 1.6;
      bgCtx.beginPath();
      bgCtx.moveTo(r.x, r.y);
      bgCtx.lineTo(r.x - r.vx * 3, r.y - r.vy * 3.5);
      bgCtx.stroke();
      bgCtx.restore();

      if (r.y <= r.targetY) {
        explodeFirework(r.x, r.y, r.colors);
        rockets.splice(i, 1);
      }
    }

    // Update & draw firework burst sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.045;
      s.vx *= 0.98;
      s.life -= s.decay;

      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      bgCtx.save();
      bgCtx.globalAlpha = Math.max(0, s.life * 0.85);
      bgCtx.fillStyle = s.color;
      bgCtx.shadowColor = s.color;
      bgCtx.shadowBlur = 6;
      bgCtx.beginPath();
      bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      bgCtx.fill();
      bgCtx.restore();
    }

    // Update & draw flying swallows (chim én)
    for (const sw of swallows) {
      sw.x += sw.speed;
      sw.wingPhase += sw.wingSpeed;
      sw.y += Math.sin(frameTick * 0.03 + sw.waveOffset) * 0.45;

      if (sw.dir === 1 && sw.x > w + 55) {
        sw.x = -55;
        sw.y = 65 + Math.random() * Math.min(220, h * 0.34);
      } else if (sw.dir === -1 && sw.x < -55) {
        sw.x = w + 55;
        sw.y = 65 + Math.random() * Math.min(220, h * 0.34);
      }

      drawSwallow(bgCtx, sw);
    }

    // Update & draw peach blossoms & drifting petals (hoa đào)
    for (const p of blossoms) {
      p.x += p.vx + Math.sin(p.angle) * 0.35;
      p.y += p.vy;
      p.angle += p.spin;

      if (p.y > h + 16) {
        p.y = -16;
        p.x = Math.random() * w;
      }
      if (p.x < -16) p.x = w + 16;
      if (p.x > w + 16) p.x = -16;

      bgCtx.save();
      bgCtx.globalAlpha = p.alpha;
      bgCtx.translate(p.x, p.y);
      bgCtx.rotate(p.angle);
      if (p.isFlower) {
        drawPeachFlower(bgCtx, p.size);
      } else {
        bgCtx.fillStyle = '#ffb3c6';
        bgCtx.beginPath();
        bgCtx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
        bgCtx.fill();
      }
      bgCtx.restore();
    }

    // Celebration confetti (on envelope open)
    if (confetti.length > 0) {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.22;
        c.rot += c.vr;
        c.life -= 0.013;
        if (c.life <= 0 || c.y > fxCanvas.height + 20) {
          confetti.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, c.life);
        fxCtx.translate(c.x, c.y);
        fxCtx.rotate(c.rot);
        fxCtx.fillStyle = c.color;
        fxCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        fxCtx.restore();
      }
    } else {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    }

    requestAnimationFrame(loopCanvas);
  }

  // --- Events ---
  el.envelopesGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('button.envelope-card');
    if (!btn || btn.disabled) return;
    pickEnvelope(parseInt(btn.dataset.id, 10));
  });

  el.btnRevealAction.addEventListener('click', handleRevealAction);
  el.btnRevealClaimNow.addEventListener('click', handleRevealClaimNow);
  el.btnOpenClaimForm.addEventListener('click', openClaimModal);
  el.claimForm.addEventListener('submit', handleClaimSubmit);
  el.btnNextCustomer.addEventListener('click', startNextCustomerBoard);

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) target.hidden = true;
    });
  });

  el.claimModal.addEventListener('click', (e) => {
    if (e.target === el.claimModal) el.claimModal.hidden = true;
  });

  // --- Boot ---
  resizeCanvases();
  initFestiveScene();
  window.addEventListener('resize', () => {
    resizeCanvases();
    initFestiveScene();
  });
  renderAll();
  loopCanvas();
  scheduleNextWinnerPopup(1500);
})();
