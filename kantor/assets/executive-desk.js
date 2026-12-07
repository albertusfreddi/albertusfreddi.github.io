(() => {
  'use strict';
  window.createExecutiveDesk = (root, api, context, redraw) => {
    const panel = root.querySelector('[data-executive]');
    panel.innerHTML = `<details class="desk-command"><summary>Meja eksekutif <span data-live>Memeriksa aktivitas AI…</span></summary>
      <section><h4>AI sedang apa?</h4><p data-agents></p><p data-office></p>
      <button class="desk-back" type="button" data-op="pause">Jeda siklus kantor</button>
      <form data-verify hidden><label>Kode Authenticator untuk kontrol kantor <input type="password" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" required></label> <button>Verifikasi dan terapkan</button></form>
      </section><form data-command><h4>Perintah eksekutif Anda</h4><label><span data-scope></span><textarea rows="2" maxlength="3000" required placeholder="Contoh: siapkan bukti uji dan laporkan hambatannya."></textarea></label>
      <button class="desk-back" type="submit">Kirim perintah</button>
      <button class="desk-back" type="button" data-op="fast">Minta diprioritaskan</button></form>
      <section><h4>Riwayat antrean HQ</h4><ul data-history></ul></section>
      <p role="status" data-reply></p></details>`;
    const q = selector => panel.querySelector(selector);
    const post = (path, body) => api(path,{method:'POST',body:JSON.stringify(body)});
    let session = 0, polling = false, busy = false, desiredPause = null, pauseState, lastScope;
    const form = q('[data-command]'), verify = q('[data-verify]'), field = form.querySelector('textarea');
    const say = msg => { q('[data-reply]').textContent = msg; };
    const open = () => { q('details').open = true; panel.scrollIntoView({block:'start'}); };
    const sync = () => {
      const c = context();
      if (c.name !== lastScope) {
        field.value = '';
        say('');
        lastScope = c.name;
      }
      q('[data-scope]').textContent = 'Tujuan: ' + c.name;
      const paused = pauseState ?? c.paused;
      q('[data-office]').textContent = paused === undefined ? 'Status jeda kantor belum tersedia.' : paused ? 'Siklus kantor dijeda.' : 'Siklus kantor diizinkan berjalan.';
      q('[data-op="pause"]').textContent = paused ? 'Lanjutkan siklus kantor' : 'Jeda siklus kantor';
      q('[data-op="pause"]').disabled = typeof paused !== 'boolean' || busy;
    };
    const poll = async () => {
      if (panel.hidden || polling) return;
      const id = session;
      polling = true;
      try {
        const [pc,queue] = await Promise.allSettled([api('/api/paperclip/status'),api('/api/queue')]);
        if (id !== session) return;
        const status = pc.value;
        const live = status?.ok && status.online && status.agents_available !== false && Number.isInteger(status.running_agents);
        q('[data-live]').textContent = live ? status.running_agents + ' agen aktif · ' + new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'}) + ' WIB' : 'Aktivitas belum terbaca';
        const agents = (status?.agents || []).filter(a => a.status === 'running');
        q('[data-agents]').textContent = !live ? 'HQ belum menerima status agen.' : !status.running_agents ? 'Saat dicek, tidak ada agen Paperclip yang sedang bekerja.' : agents.map(agent => {
          const tasks = (status.open_issues || []).filter(t => t.assigneeAgentId === agent.id && t.status === 'in_progress');
          return agent.name + ' — ' + (tasks.map(t=>t.title).join(', ') || 'rincian tugas belum tersedia');
        }).join(' · ') || 'Agen aktif, rincian tugas belum tersedia.';
        const items = queue.value?.items;
        const commands = Array.isArray(items) ? items.filter(i=>i.sumber === 'dasbor' || i.sumber === 'terminal' || i.sumber === 'telegram').slice(0,6) : [];
        const list = q('[data-history]');
        list.replaceChildren();
        for(const i of commands) {
          const li = document.createElement('li');
          li.textContent = '#' + i.id + ' · ' + ({baru:'Dalam antrean',dikerjakan:'Sedang dikerjakan',selesai:'Selesai'}[i.status] || i.status || 'Belum diketahui') + ' · ' + (i.teks || '').replace(/^\[dari dasbor HQ[^\]]*\]\s*/,'');
          list.append(li);
        }
        if (!commands.length) list.textContent = Array.isArray(items) ? 'Belum ada perintah pemilik dalam 50 entri terakhir.' : 'Riwayat belum bisa dibaca.';
      } finally { if (id === session) polling = false; }
    };
    const run = async fn => {
      if (busy) return;
      const id = session;
      busy = true;
      panel.querySelectorAll('button').forEach(b=>b.disabled=true);
      try { await fn(() => id === session); }
      catch { if (id === session) say('Konfirmasi dari HQ belum diterima. Periksa riwayat sebelum mencoba lagi.'); }
      finally { if (id === session) {busy=false; panel.querySelectorAll('button').forEach(b=>b.disabled=false);sync();} }
    };
    const command = (mode, line, name, extra='') => run(async current => {
      const body = mode === 'done' ? 'Pemilik menandai langkah ini selesai: ' + line.next + '. Catat konfirmasi pemilik. Jangan ulangi langkah ini.'
        : mode === 'fast' ? 'Prioritaskan ' + (line?.next || 'pekerjaan terpenting kantor') + '. Laporkan hasil atau hambatan pertama. ' + extra : extra;
      if (mode !== 'done') {
        const target = line?.ticket ? 'balas:'+line.ticket : context().sector;
        const response = await post('/api/paperclip/dispatch',{sektor:target,command:body});
        if (!current()) return;
        if (!response.ok) {say(response.message || 'Periksa tiket sebelum mengirim ulang.');return;}
        field.value='';
        say(response.message);
        root.dispatchEvent(new CustomEvent('kantor-buka-tiket',{bubbles:true,detail:line?.ticket || response.issue_id}));
        return;
      }
      const r = await post('/api/command',{command:'['+name+'] '+body,sumber:'dasbor',ref:(line?.task_ref || 'executive:grup')+':'+mode});
      if (!current()) return;
      if (!r.ok || !r.result?.queue_id) {say(r.message || 'Perintah belum diterima.');return;}
      if (mode === 'done') {line.done_receipt=r.result.queue_id;redraw();}
      if (mode !== 'done') field.value='';
      say((mode==='done'?'Konfirmasi selesai tercatat':'Perintah diterima dalam antrean')+' #'+r.result.queue_id+'.');
      await poll();
    });
    root.addEventListener('click',event=>{
      if (!event.target.closest('[data-owner-done]')) return;
      const {line,name}=context();
      if (!line?.task_ref || line.who === 'AI' || line.done_receipt) return;
      open(); void command('done',line,name);
    });
    form.addEventListener('submit',e=>{
      e.preventDefault(); const {line,name}=context();
      if (field.value.trim()) void command('extra',line,name,field.value.trim());
    });
    const pause = async (value,current) => {
      const r = await post('/api/office/toggle',{jeda:value,sumber:'dasbor'});
      if (!current()) return;
      if (r.brankas_terkunci) {desiredPause=value; verify.hidden=false;verify.querySelector('input').focus();say('HQ meminta verifikasi untuk mengubah siklus seluruh kantor.');return;}
      if (!r.ok || r.jeda!==value) {say(r.message || 'Status jeda belum terkonfirmasi.');return;}
      pauseState=value;desiredPause=null;verify.hidden=true;
      say(value?'Siklus kantor dijeda. Sesi yang sudah berjalan dapat menyelesaikan pekerjaannya.':'Siklus kantor dilanjutkan.');
    };
    panel.addEventListener('click',e=>{
      const op=e.target.closest('[data-op]')?.dataset.op;
      if (op==='fast') {const {line,name}=context();void command('fast',line,name,field.value.trim());}
      if (op==='pause') void run(current=>pause(!(pauseState ?? context().paused),current));
    });
    verify.addEventListener('submit',e=>{
      e.preventDefault();
      void run(async current=>{
        const input=verify.querySelector('input');
        const code=input.value;input.value='';
        const r=await post('/api/brankas/buka',{kode:code});
        if (!current()) return;
        if (!r.ok) {say(r.message || 'Verifikasi gagal.');return;}
        if (desiredPause!==null) await pause(desiredPause,current);
      });
    });
    return {open,sync,poll,show(){panel.hidden=false;sync();void poll();},
      update(){pauseState=undefined;sync();},
      reset(){session++;polling=false;busy=false;pauseState=undefined;desiredPause=null;lastScope=null;panel.hidden=true;q('details').open=false;verify.hidden=true;verify.reset();form.reset();q('[data-history]').replaceChildren();q('[data-agents]').textContent='';q('[data-live]').textContent='Memeriksa aktivitas AI…';say('');panel.querySelectorAll('button').forEach(b=>b.disabled=false);}
    };
  };
})();
