(() => {
  'use strict';

  const UNITS = [
    { id: 'izzistack', title: 'Izzistack', ceo: 'IZZI-CEO', teamCount: 8, segment: 'SaaS Kasir & ERP UMKM', tagline: 'Kasir gratis · 1% transaksi Duitku & donasi sukarela', keywords: ['izzistack', 'izzi-', 'izzi_', 'tenant', 'kasir'] },
    { id: 'bittybe', title: 'Bittybe', ceo: 'BTB-CEO', teamCount: 7, segment: 'Aplikasi Sosial 18+', tagline: 'Komunitas & matching aman · fitur premium & top-up', keywords: ['bittybe', 'btb-', 'e12-bittybe'] },
    { id: 'kiddosia', title: 'Kiddosia', ceo: 'KID-CEO', teamCount: 6, segment: 'Mainan Edukasi D2C', tagline: 'Bundel edukasi anak · katalog & jualan WhatsApp', keywords: ['kiddosia', 'kid-', 'oto-k1', 'metricool'] },
    { id: 'freelance', title: 'Freelance & AI', ceo: 'FRL-CEO', teamCount: 5, segment: 'Jasa Software & AI', tagline: 'Audit, prototipe & retainer proyek untuk klien', keywords: ['freelance', 'frl-', 'worker-f1', 'brief'] },
    { id: 'affiliate', title: 'Affiliate & Digital', ceo: 'AFF-CEO', teamCount: 5, segment: 'Produk Digital & Mitra', tagline: 'Template & produk unduhan + komisi mitra', keywords: ['affiliate', 'aff-', 'produk digital'] },
    { id: 'youtube', title: 'YouTube & Media', ceo: 'YT-CEO', teamCount: 8, segment: 'Lumen Fidei & Sosmed', tagline: 'Seri Katolik Lumen Fidei & 5 akun sosmed', keywords: ['youtube', 'yt-', 'lumen fidei', 'lost ledger'] },
    { id: 'kids_music', title: 'Kids Music Studio', ceo: 'CBA-CEO', teamCount: 4, segment: 'Lagu & Animasi Anak', tagline: 'Animasi Roblox 3D + lagu anak (ID & EN)', keywords: ['kids-music', 'kids_music', 'kids music', 'suno', 'bloxtunes'] },
    { id: 'clipping', title: 'ClipForge & Clipping', ceo: 'CLIP-CEO', teamCount: 4, segment: 'AI Viral Clipping & Produk', tagline: '@ViralPodcastClipsFOMO (Whop/ContentRewards) + produk ClipForge AI', keywords: ['clipforge', 'clipping', 'viralpodcast', 'whop', 'contentrewards', 'hardscope', 'aspire', 'buffer'] },
    { id: 'grup', title: 'Holding & Keamanan', ceo: 'CBA-CEO', teamCount: 2, segment: 'PT Connect Base Asia', tagline: 'Keuangan grup, Duitku Holding, hukum & keamanan AI', keywords: ['grp-', 'cyber', 'keamanan', 'model-review', 'grup', 'holding'] },
  ];

  const UNIT_MAP = Object.fromEntries(UNITS.map((u) => [u.id, u]));

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function detectUnit(text, fallback = 'grup') {
    const raw = String(text || '').trim();
    const low = raw.toLowerCase();
    // 1. Check explicit [TAG] prefix first so [GRP-...] or [KIDS-MUSIC-...] is never misclassified by body text
    const tm = raw.match(/^\[([A-Za-z0-9_-]+)\]/);
    if (tm) {
      const t = tm[1].toLowerCase();
      if (t.startsWith('kids-music') || t.startsWith('kids_music')) return 'kids_music';
      if (t.startsWith('clip') || t.includes('clipforge') || t.includes('buffer')) return 'clipping';
      if (t.startsWith('grp-') || t.startsWith('cyber') || t.startsWith('keamanan') || t.startsWith('model-')) return 'grup';
      if (t.startsWith('izzi')) return 'izzistack';
      if (t.startsWith('btb') || t.includes('bittybe')) return 'bittybe';
      if (t.startsWith('kid') || t.startsWith('oto-k1') || t.includes('metricool')) return 'kiddosia';
      if (t.startsWith('frl') || t.includes('worker-f1')) return 'freelance';
      if (t.startsWith('aff')) return 'affiliate';
      if (t.startsWith('yt-') || t.includes('lumen')) return 'youtube';
    }
    // 2. Fallback: check kids_music before youtube so "YouTube Anak" stays in Kids Music Studio
    const priorityOrder = ['clipping', 'kids_music', 'izzistack', 'bittybe', 'kiddosia', 'freelance', 'affiliate', 'youtube'];
    for (const id of priorityOrder) {
      const u = UNIT_MAP[id];
      if (u && u.keywords.some((k) => low.includes(k))) return id;
    }
    return fallback;
  }

  function formatInlineCode(escapedText) {
    // Render backticked items or Windows paths/commands neatly as subtle pills
    return escapedText
      .replace(/`([^`]+)`/g, '<code class="cba-code">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function splitIntoShortParagraphs(text) {
    const clean = String(text || '').trim();
    if (!clean) return [];
    const out = [];
    const blocks = clean.split(/\r?\n+/).map((b) => b.trim()).filter(Boolean);
    for (const block of blocks) {
      if (block.length <= 105) {
        out.push(block);
        continue;
      }
      // Put each sentence on its own airy paragraph so the Founder never sees a dense wall of text
      const sentences = block.split(/(?<=[.!?])\s+(?=[A-Z0-9(\["'•`])/).map((s) => s.trim()).filter(Boolean);
      if (sentences.length <= 1) {
        const semi = block.split(/;\s+/).map((s) => s.trim()).filter(Boolean);
        semi.forEach((s) => out.push(s));
      } else {
        for (const s of sentences) out.push(s);
      }
    }
    return out;
  }

  function extractNumberedSteps(body) {
    // Matches (1) ... (2) ... (3) ...
    const matches = [...body.matchAll(/\((\d+)\)\s*([\s\S]*?)(?=\(\d+\)|Rekomendasi:|Yang perlu Anda lakukan:|Catatan:|CATATAN PENUNDAAN:|Dampak sekarang:|$)/g)];
    if (matches.length < 2) return { before: body, steps: [], after: '' };
    const firstIdx = matches[0].index;
    const lastMatch = matches[matches.length - 1];
    const endIdx = lastMatch.index + lastMatch[0].length;
    const before = body.slice(0, firstIdx).replace(/(Langkah|Yang perlu Anda lakukan|mohon putuskan \d+ hal ringkas[^:]*|Dari [^:]+):\s*$/i, '').trim();
    const steps = matches.map((m) => m[2].trim().replace(/[;,.\s]+$/, '') + '.');
    const after = body.slice(endIdx).trim();
    return { before, steps, after };
  }

  function parseGate(g) {
    const rawParts = [g.title, g.description, g.detail].map((x) => String(x || '').trim()).filter(Boolean);
    const fullRaw = rawParts.join('\n');

    // Extract leading [TAG-WITH-HYPHENS]
    let working = fullRaw;
    let tag = g.tag || '';
    const tagMatch = working.match(/^\[([A-Za-z0-9_-]+)\]\s*/);
    if (tagMatch) {
      tag = tag || tagMatch[1];
      working = working.slice(tagMatch[0].length).trim();
    }

    // Check optional secondary tag like [DITUNDA ...]
    let statusTag = '';
    const subTag = working.match(/^\[(DITUNDA[^\]]*)\]\s*/i);
    if (subTag) {
      statusTag = subTag[1];
      working = working.slice(subTag[0].length).trim();
    }

    // Split clean 1-line title vs body at first " | " or ": " (outside URLs/paths)
    let rawTitle = working;
    let body = '';
    const pipeIdx = working.indexOf(' | ');
    const colonMatch = working.match(/^([^:\n]{12,155}):\s+([\s\S]+)$/);
    if (pipeIdx > 8 && pipeIdx < 170) {
      rawTitle = working.slice(0, pipeIdx).trim();
      body = working.slice(pipeIdx + 3).trim();
    } else if (colonMatch) {
      rawTitle = colonMatch[1].trim();
      body = colonMatch[2].trim();
    } else if (rawParts.length > 1) {
      rawTitle = rawParts[0].replace(/^\[[A-Za-z0-9_-]+\]\s*/, '').trim();
      body = rawParts.slice(1).join('\n').trim();
    }

    // Detect priority / category from parenthetical ALL-CAPS tags in rawTitle
    let priorityLabel = 'Perlu Izin Anda';
    let priorityTone = 'amber';
    if (statusTag || /DITUNDA|TIDAK MENDESAK|RENDAH/i.test(rawTitle)) {
      priorityLabel = statusTag ? 'Ditunda' : 'Santai / Nanti';
      priorityTone = 'muted';
    } else if (/KRUSIAL|PEMBAYARAN|KEAMANAN/i.test(rawTitle)) {
      priorityLabel = /KEAMANAN/i.test(rawTitle) ? 'Keamanan' : 'Prioritas Tinggi';
      priorityTone = /KEAMANAN/i.test(rawTitle) ? 'rose' : 'amber';
    }

    // Clean parenthetical ALL-CAPS metadata noise out of title
    const cleanTitle = rawTitle
      .replace(/\s*\((?:[A-Z0-9\s,&/:_-]{4,}|KRUSIAL:[^)]+|PEMBAYARAN[^)]*|KEAMANAN[^)]*|YOUTUBE[^)]*|CADANGAN[^)]*|PERLU[^)]*)\)\s*$/g, '')
      .replace(/\s*\([A-Z0-9\s,&/_-]{3,}\)/g, '')
      .trim();

    // Extract Rekomendasi & Catatan callouts
    let recommendation = '';
    let ownerAction = '';
    let mainBody = body;

    const recMatch = mainBody.match(/Rekomendasi:\s*([\s\S]*?)(?=\n|$|Dampak sekarang:|CATATAN PENUNDAAN:)/i);
    if (recMatch) {
      recommendation = recMatch[1].trim();
      mainBody = (mainBody.slice(0, recMatch.index) + ' ' + mainBody.slice(recMatch.index + recMatch[0].length)).trim();
    }

    const actMatch = mainBody.match(/(?:Yang perlu Anda lakukan|Langkah)\s*(?:\([^)]*\))?:\s*([\s\S]*?)(?=Rekomendasi:|$)/i);
    if (actMatch && !/\(1\)/.test(actMatch[1])) {
      ownerAction = actMatch[1].trim();
      mainBody = (mainBody.slice(0, actMatch.index) + ' ' + mainBody.slice(actMatch.index + actMatch[0].length)).trim();
    }

    const { before, steps, after } = extractNumberedSteps(mainBody);
    const summaryParagraphs = [
      ...splitIntoShortParagraphs(before),
      ...splitIntoShortParagraphs(after),
    ];

    const unitId = detectUnit(`[${tag}] ${rawTitle} ${body}`, 'grup');
    const unit = UNIT_MAP[unitId] || UNIT_MAP.grup;

    return {
      id: g.id,
      tag: tag || g.id,
      rawTitle: g.title || cleanTitle,
      cleanTitle: cleanTitle || rawTitle,
      unitId,
      unitLabel: unit.title,
      ceo: unit.ceo,
      priorityLabel,
      priorityTone,
      summaryParagraphs,
      steps,
      ownerAction,
      recommendation,
      isDeferred: priorityTone === 'muted',
    };
  }

  function formatReadableHtml(raw) {
    const txt = String(raw || '').trim();
    if (!txt) return '';
    const { before, steps, after } = extractNumberedSteps(txt);
    const parts = [];
    for (const p of splitIntoShortParagraphs(before)) {
      parts.push(`<p class="cba-p">${formatInlineCode(esc(p))}</p>`);
    }
    if (steps.length) {
      parts.push(`<ol class="cba-ol">${steps.map((s) => `<li>${formatInlineCode(esc(s))}</li>`).join('')}</ol>`);
    }
    for (const p of splitIntoShortParagraphs(after)) {
      parts.push(`<p class="cba-p">${formatInlineCode(esc(p))}</p>`);
    }
    return parts.join('');
  }

  function renderDecisionCard(rawGate, opts = {}) {
    const p = parseGate(rawGate);
    const toneClass = p.priorityTone === 'rose' ? 'badge-rose' : p.priorityTone === 'muted' ? 'badge-muted' : 'badge-amber';
    const compact = Boolean(opts.compact);

    return `
      <article class="card cba-dec-card ${p.priorityTone === 'rose' ? 'is-rose' : p.priorityTone === 'muted' ? 'is-muted' : 'is-amber'}" data-gate-card="${esc(p.id)}" data-unit="${esc(p.unitId)}">
        <header class="cba-dec-head">
          <div class="cba-dec-badges">
            <span class="cba-unit-pill">${esc(p.unitLabel)}</span>
            <span class="badge ${toneClass}">${esc(p.priorityLabel)}</span>
            <span class="cba-tag-mono">${esc(p.tag)}</span>
          </div>
          <h4 class="cba-dec-title">${esc(p.cleanTitle)}</h4>
        </header>

        <div class="cba-dec-body">
          ${p.summaryParagraphs.length ? `
            <div class="cba-dec-sec">
              <div class="cba-sec-lbl">Ringkasan situasi</div>
              ${p.summaryParagraphs.map((para) => `<p class="cba-p">${formatInlineCode(esc(para))}</p>`).join('')}
            </div>
          ` : ''}

          ${p.steps.length ? `
            <div class="cba-dec-sec">
              <div class="cba-sec-lbl">Poin &amp; langkah yang perlu Anda ketahui</div>
              <ol class="cba-ol">
                ${p.steps.map((s) => `<li>${formatInlineCode(esc(s))}</li>`).join('')}
              </ol>
            </div>
          ` : ''}

          ${p.ownerAction ? `
            <div class="cba-dec-sec">
              <div class="cba-sec-lbl">Yang perlu dilakukan</div>
              ${splitIntoShortParagraphs(p.ownerAction).map((para) => `<p class="cba-p">${formatInlineCode(esc(para))}</p>`).join('')}
            </div>
          ` : ''}

          ${p.recommendation ? `
            <div class="cba-dec-rec">
              <div class="cba-sec-lbl">Saran tim AI (${esc(p.ceo)})</div>
              ${splitIntoShortParagraphs(p.recommendation).map((para) => `<p class="cba-p">${formatInlineCode(esc(para))}</p>`).join('')}
            </div>
          ` : ''}
        </div>

        <div class="cba-dec-reply">
          <label class="cba-reply-lbl">
            <span>Jawaban, arahan, atau masukan Anda untuk tim AI</span>
            <textarea class="cba-answer-input" data-gate-reason rows="${compact ? 2 : 2}" placeholder="Contoh: Setuju jalankan sandbox dulu, tapi tunda rilis publik sampai minggu depan…"></textarea>
          </label>
          <div class="cba-dec-actions">
            <button type="button" class="btn btn-sm btn-emerald" data-gate-id="${esc(p.id)}" data-gate-title="${esc(p.rawTitle)}" data-gate-action="approved">✓ Setujui &amp; Jalankan</button>
            <button type="button" class="btn btn-sm btn-primary" data-gate-id="${esc(p.id)}" data-gate-title="${esc(p.rawTitle)}" data-gate-action="answer">💬 Kirim Masukan / Jawaban</button>
            <button type="button" class="btn btn-sm btn-rose" data-gate-id="${esc(p.id)}" data-gate-title="${esc(p.rawTitle)}" data-gate-action="rejected">✕ Tunda / Tolak</button>
          </div>
          <div class="cba-otp-box" data-gate-otp-box hidden>
            <span class="cba-otp-msg">HQ meminta kode OTP 6-digit (Authenticator) untuk membuka brankas keputusan:</span>
            <div class="cba-otp-row">
              <input type="password" inputmode="numeric" maxlength="6" class="input input-sm mono" data-gate-otp-input placeholder="000000">
              <button type="button" class="btn btn-sm btn-primary" data-gate-otp-confirm>Verifikasi &amp; Kirim</button>
            </div>
          </div>
          <div class="cba-dec-status" data-gate-status role="status"></div>
        </div>
      </article>
    `;
  }

  function bindDecisionContainer(container, apiFetch, opts = {}) {
    if (!container || container._cbaDecisionBound) return;
    container._cbaDecisionBound = true;
    const toast = opts.toast || (() => {});
    const onDone = opts.onDone || (() => {});

    async function submitDecision(card, gateId, title, action, reason) {
      const statusEl = card.querySelector('[data-gate-status]');
      const otpBox = card.querySelector('[data-gate-otp-box]');
      const buttons = [...card.querySelectorAll('button[data-gate-action]')];
      if (action === 'answer' && !reason) {
        if (statusEl) statusEl.textContent = 'Tulis dulu jawaban atau arahan Anda di kotak atas sebelum menekan Kirim Masukan.';
        card.querySelector('[data-gate-reason]')?.focus();
        return;
      }
      buttons.forEach((b) => { b.disabled = true; });
      if (statusEl) statusEl.textContent = 'Mengirim keputusan Anda ke HQ & tim AI…';
      try {
        const res = await apiFetch('/api/gates/action', {
          method: 'POST',
          body: JSON.stringify({
            gate_id: gateId,
            title,
            action,
            reason: reason || (action === 'approved' ? 'Disetujui Pemilik melalui Command Center.' : 'Ditunda/ditolak Pemilik melalui Command Center.'),
          }),
        });
        if (res?.brankas_terkunci) {
          card._pendingDecision = { gateId, title, action, reason };
          if (otpBox) {
            otpBox.hidden = false;
            otpBox.querySelector('[data-gate-otp-input]')?.focus();
          }
          if (statusEl) statusEl.textContent = 'Masukkan kode OTP 6-digit untuk mengonfirmasi keputusan ini.';
          buttons.forEach((b) => { b.disabled = false; });
          return;
        }
        if (res?.ok) {
          const msg = res.message || `Keputusan berhasil dikirim ke HQ (#${res.queue_id || '-'}).`;
          if (statusEl) statusEl.textContent = msg;
          toast(msg);
          card.style.opacity = '0.55';
          setTimeout(() => onDone(res), 350);
        } else {
          if (statusEl) statusEl.textContent = res?.message || 'HQ belum bisa memproses keputusan ini.';
          buttons.forEach((b) => { b.disabled = false; });
        }
      } catch (err) {
        if (statusEl) statusEl.textContent = `Gagal terhubung ke HQ: ${err.message}`;
        buttons.forEach((b) => { b.disabled = false; });
      }
    }

    container.addEventListener('click', async (e) => {
      const actBtn = e.target.closest('button[data-gate-action]');
      if (actBtn) {
        const card = actBtn.closest('[data-gate-card]');
        if (!card) return;
        const reason = (card.querySelector('[data-gate-reason]')?.value || '').trim();
        await submitDecision(card, actBtn.dataset.gateId, actBtn.dataset.gateTitle, actBtn.dataset.gateAction, reason);
        return;
      }
      const otpBtn = e.target.closest('[data-gate-otp-confirm]');
      if (otpBtn) {
        const card = otpBtn.closest('[data-gate-card]');
        const input = card?.querySelector('[data-gate-otp-input]');
        const statusEl = card?.querySelector('[data-gate-status]');
        const code = (input?.value || '').trim();
        if (!/^\d{6}$/.test(code)) {
          if (statusEl) statusEl.textContent = 'Kode OTP harus 6 digit angka.';
          return;
        }
        otpBtn.disabled = true;
        try {
          const r = await apiFetch('/api/brankas/buka', { method: 'POST', body: JSON.stringify({ kode: code }) });
          if (!r?.ok) {
            if (statusEl) statusEl.textContent = r?.message || 'Kode OTP salah atau kedaluwarsa.';
            otpBtn.disabled = false;
            return;
          }
          if (input) input.value = '';
          const otpBox = card.querySelector('[data-gate-otp-box]');
          if (otpBox) otpBox.hidden = true;
          otpBtn.disabled = false;
          const pending = card._pendingDecision;
          if (pending) {
            card._pendingDecision = null;
            await submitDecision(card, pending.gateId, pending.title, pending.action, pending.reason);
          }
        } catch (err) {
          if (statusEl) statusEl.textContent = `Verifikasi OTP gagal: ${err.message}`;
          otpBtn.disabled = false;
        }
      }
    });
  }

  window.CBAHumanizer = {
    UNITS,
    UNIT_MAP,
    esc,
    detectUnit,
    parseGate,
    splitIntoShortParagraphs,
    formatReadableHtml,
    renderDecisionCard,
    bindDecisionContainer,
  };
})();
