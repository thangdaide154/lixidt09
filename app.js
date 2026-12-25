(() => {
  'use strict';

  const STORAGE_KEY = 'lixi_rowanto_9_v4';
  const MAX_DRAWS = 2;
  const ENVELOPE_COUNT = 9;
  const SEALS = ['PHÚC', 'LỘC', 'THỌ', 'AN', 'TẾT', 'PHÁT', 'TÀI', 'XUÂN', 'CÁT'];

  const DEFAULT_CONFIG = {
    title: 'Bốc Thăm Lì Xì',
    badge: 'ROWANTO LÌ XÌ KHAI XUÂN',
    higherSecondDraw: true,
    soundEnabled: true,
    prizes: [
      { label: '500.000đ', value: 500000, role: 'second', tier: 'jackpot', wish: 'ĐẠI CÁT ĐẠI LỢI! Lộc lớn gõ cửa, cả năm rực rỡ!' },
      { label: '200.000đ', value: 200000, role: 'second', tier: 'high', wish: 'Phát tài phát lộc, tiền vào như nước!' },
      { label: '100.000đ', value: 100000, role: 'auto', tier: 'high', wish: 'Vạn sự như ý, sức khỏe dồi dào!' },
      { label: '100.000đ', value: 100000, role: 'auto', tier: 'high', wish: 'Xuân sang đắc lộc, bình an trọn năm!' },
      { label: '50.000đ', value: 50000, role: 'auto', tier: 'normal', wish: 'Khai xuân hứng khởi, niềm vui ngập tràn!' },
      { label: '50.000đ', value: 50000, role: 'auto', tier: 'normal', wish: 'Gia đình hạnh phúc, công việc hanh thông!' },
      { label: '20.000đ', value: 20000, role: 'first', tier: 'normal', wish: 'Lộc nhỏ khởi đầu may mắn lớn!' },
      { label: '20.000đ', value: 20000, role: 'first', tier: 'normal', wish: 'Thêm lộc thêm vui, rạng rỡ cả năm!' },
      { label: '10.000đ', value: 10000, role: 'first', tier: 'normal', wish: 'Chúc mừng năm mới an khang thịnh vượng!' }
    ]
  };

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
        draws: [], // [{ envelopeId, prizeIndex, drawOrder, label, value, tier, wish }]
        submitted: false,
        record: null // { id, name, phone, officialDraw, createdAt }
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

  // --- Smart Prize Selection (Draw 2 is ALWAYS strictly higher than Draw 1) ---
  function pickPrizeForTurn(turnNumber) {
    const prizes = state.config.prizes.map((p, idx) => ({
      ...p,
      _idx: idx,
      value: Number(p.value) || 0,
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

      return candidates[Math.floor(Math.random() * candidates.length)];
    }

    // Turn 2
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

    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function getLatestDraw() {
    const draws = state.session.draws;
    return draws.length > 0 ? draws[draws.length - 1] : null;
  }

  // --- DOM Refs ---
  const el = {
    brandBadge: document.getElementById('brandBadge'),
    eventTitle: document.getElementById('eventTitle'),
    turnStatusText: document.getElementById('turnStatusText'),
    turnDots: document.getElementById('turnDots'),
    slot0: document.getElementById('slot0'),
    slot1: document.getElementById('slot1'),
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

  // --- Rendering ---
  function renderAll() {
    const { config, board, session } = state;
    sfx.enabled = config.soundEnabled !== false;

    el.brandBadge.textContent = config.badge;
    el.eventTitle.textContent = config.title;
    document.title = `${config.title} — ${config.badge}`;

    const used = session.draws.length;
    const remaining = Math.max(0, MAX_DRAWS - used);
    const latest = getLatestDraw();
    const d1 = session.draws[0];
    const d2 = session.draws[1];

    if (session.submitted && session.record) {
      el.turnStatusText.innerHTML = `Đã ghi nhận kết quả <strong>Lần ${session.record.officialDraw.drawOrder}</strong>`;
    } else if (remaining === 0) {
      el.turnStatusText.innerHTML = 'Xong 2 lượt! <strong>Nhập Tên & SĐT để ghi nhận</strong>';
    } else if (used === 1) {
      el.turnStatusText.innerHTML = 'Còn <strong>1 lượt</strong> — Bốc tiếp hoặc ghi nhận ngay!';
    } else {
      el.turnStatusText.innerHTML = `Còn <strong>${remaining} / ${MAX_DRAWS}</strong> lượt bốc`;
    }

    // Turn dots
    const dots = el.turnDots.querySelectorAll('.turn-dot');
    dots.forEach((dot, idx) => {
      dot.classList.remove('active', 'used');
      if (idx < used) dot.classList.add('used');
      else if (!session.submitted) dot.classList.add('active');
    });

    // Slot 0 (Lần 1)
    const s0Idx = el.slot0.querySelector('.slot-idx');
    const s0Val = el.slot0.querySelector('.slot-val');
    el.slot0.classList.remove('filled', 'previous-turn', 'official-won');
    if (d1) {
      el.slot0.classList.add('filled');
      s0Val.textContent = d1.label;
      if (d2) {
        el.slot0.classList.add('previous-turn');
        s0Idx.textContent = 'Lần 1';
      } else if (session.submitted) {
        el.slot0.classList.add('official-won');
        s0Idx.textContent = '✓ Ghi nhận (Lần 1)';
      } else {
        el.slot0.classList.add('official-won');
        s0Idx.textContent = 'Lần 1';
      }
    } else {
      s0Idx.textContent = 'Lần 1';
      s0Val.textContent = 'Chưa chọn';
    }

    // Slot 1 (Lần 2)
    const s1Idx = el.slot1.querySelector('.slot-idx');
    const s1Val = el.slot1.querySelector('.slot-val');
    el.slot1.classList.remove('filled', 'official-won');
    if (d2) {
      el.slot1.classList.add('filled', 'official-won');
      s1Idx.textContent = session.submitted ? '✓ Ghi nhận (Lần 2)' : 'Lần 2';
      s1Val.textContent = d2.label;
    } else {
      s1Idx.textContent = 'Lần 2';
      s1Val.textContent = session.submitted ? '—' : 'Chưa chọn';
    }

    // Render 3x3 Envelopes Grid
    const isLocked = used >= MAX_DRAWS || session.submitted;
    const activeOrder = latest ? latest.drawOrder : null;

    el.envelopesGrid.innerHTML = board
      .map((env) => {
        const num = String(env.id).padStart(2, '0');
        if (!env.opened) {
          const lockCls = isLocked ? ' locked' : '';
          return `
            <button type="button" class="envelope-card${lockCls}" data-id="${env.id}" ${isLocked ? 'disabled' : ''} aria-label="Mở phong bao số ${num}">
              <div class="envelope-inner">
                <div class="env-flap"></div>
                <span class="env-num">#${num}</span>
                <div class="env-seal">${escapeHtml(env.seal)}</div>
                <span class="env-cta">Mở bao</span>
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
              <span class="env-num">#${num}</span>
              <div class="opened-body">
                <span class="opened-turn">${turnTag}</span>
                <div class="opened-prize">${escapeHtml(env.prize.label)}</div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    // Claim CTA banner — available after Draw 1 OR Draw 2!
    if (latest && !session.submitted) {
      el.claimBanner.hidden = false;
      el.btnOpenClaimForm.textContent =
        used === 1
          ? `Ghi nhận ngay ${latest.label} (Nhập Tên & SĐT) →`
          : `Nhập Tên & SĐT để ghi nhận ${latest.label} →`;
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

    // Opening modal animation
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
      el.revealTurnTag.textContent = isSecond
        ? 'KẾT QUẢ LẦN 2 / 2'
        : 'KẾT QUẢ LẦN 1 / 2';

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
        el.btnRevealAction.textContent = 'Bốc tiếp lần 2 →';
        el.btnRevealClaimNow.textContent = `Dừng & Ghi nhận ${picked.label} ngay`;
        el.btnRevealClaimNow.hidden = false;
      } else {
        el.btnRevealAction.textContent = `Nhập Tên & SĐT ghi nhận ${picked.label} →`;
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

  // --- Customer Registration Form (Records Latest Draw: Lần 1 or Lần 2) ---
  function openClaimModal() {
    const latest = getLatestDraw();
    if (!latest || state.session.submitted) return;

    el.claimError.hidden = true;
    el.claimSummary.innerHTML = `
      <div class="claim-summary-title">Giải thưởng ghi nhận (Lần ${latest.drawOrder} • Bao #${String(latest.envelopeId).padStart(2, '0')})</div>
      <div class="claim-summary-prize">${escapeHtml(latest.label)}</div>
    `;
    el.btnSubmitClaim.textContent = `Xác nhận & Ghi nhận ${latest.label}`;
    el.claimModal.hidden = false;
    setTimeout(() => el.customerName.focus(), 180);
  }

  function handleClaimSubmit(e) {
    e.preventDefault();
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

    state.session.submitted = true;
    state.session.record = record;
    state.customers.unshift(record);

    el.customerName.value = '';
    el.customerPhone.value = '';
    el.claimModal.hidden = true;

    saveState();
    renderAll();
    sfx.playSaved();
    launchConfetti(95);
    showToast(`Đã ghi nhận ${latest.label} cho ${name}!`);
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

  // --- Canvas Visual FX ---
  const bgCanvas = document.getElementById('bgCanvas');
  const bgCtx = bgCanvas.getContext('2d');
  const fxCanvas = document.getElementById('fxCanvas');
  const fxCtx = fxCanvas.getContext('2d');
  let petals = [];
  let confetti = [];

  function resizeCanvases() {
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
  }

  function initPetals() {
    petals = Array.from({ length: 16 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 3 + Math.random() * 3.5,
      vx: -0.25 + Math.random() * 0.5,
      vy: 0.4 + Math.random() * 0.7,
      a: Math.random() * Math.PI * 2,
      s: (Math.random() - 0.5) * 0.03,
      c: Math.random() > 0.45 ? 'rgba(255, 214, 102, 0.42)' : 'rgba(255, 179, 198, 0.34)'
    }));
  }

  function launchConfetti(count) {
    const colors = ['#fff0b8', '#f3c969', '#ff4d4d', '#ffd166', '#ffffff'];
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
    bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    for (const p of petals) {
      p.x += p.vx + Math.sin(p.a) * 0.25;
      p.y += p.vy;
      p.a += p.s;
      if (p.y > bgCanvas.height + 12) {
        p.y = -12;
        p.x = Math.random() * bgCanvas.width;
      }
      bgCtx.save();
      bgCtx.translate(p.x, p.y);
      bgCtx.rotate(p.a);
      bgCtx.fillStyle = p.c;
      bgCtx.beginPath();
      bgCtx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
      bgCtx.fill();
      bgCtx.restore();
    }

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
  initPetals();
  window.addEventListener('resize', resizeCanvases);
  renderAll();
  loopCanvas();
})();
