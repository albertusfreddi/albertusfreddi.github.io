(() => {
  'use strict';
  const lanes = [
    {id:'queue',title:'Antrean',states:['todo','backlog']},
    {id:'doing',title:'Dikerjakan',states:['in_progress','in_review']},
    {id:'blocked',title:'Terhambat',states:['blocked']},
    {id:'done',title:'Selesai',states:['done']}
  ];
  const el = (tag, cls, text) => {
    const item=document.createElement(tag);
    if(cls)item.className=cls;
    if(text)item.textContent=text;
    return item;
  };
  window.createOfficeWorkflow = (host, api) => {
    host.innerHTML=`<header class="wf-header"><div><h2>Ruang kerja</h2><p data-wf-state role="status">Menghubungkan ke Paperclip…</p></div><button type="button" class="wf-primary" data-compose>＋ Beri tugas</button></header>
      <ol class="wf-route" aria-label="Alur penugasan"><li>Kantor <small>Beri tugas</small></li><li>Paperclip <small>Tetapkan agen</small></li><li>Codex atau AGY <small>Kerjakan tiket</small></li><li>Kantor <small>Periksa hasil</small></li></ol>
      <form class="wf-form" hidden><label>Tugas untuk agen<textarea required maxlength="3000" rows="3" placeholder="Apa hasil yang Anda butuhkan?"></textarea></label><label>Penanggung jawab<select required></select></label><button class="wf-primary" type="submit">Kirim ke Paperclip</button></form>
      <p data-wf-reply role="status"></p><div class="wf-tools"><h3>Papan tugas</h3><label>Cari tiket <input type="search" placeholder="Nomor, agen, atau judul"></label></div><div class="wf-lanes"></div>`;
    const find=s=>host.querySelector(s), form=find('form'),field=find('textarea'),pick=find('select'),query=find('input');
    const more=new Set(), board=find('.wf-lanes');
    let tickets=[], workers=[], generation=0, loading=false, enabled=false,sending=false;
    const report=text=>{find('[data-wf-reply]').textContent=text;};
    const render=()=>{
      const term=query.value.trim().toLowerCase();
      const focused=document.activeElement?.dataset.openThread;
      board.replaceChildren();
      for (const lane of lanes) {
        const rows=tickets.filter(t=>lane.states.includes(t.status) && (!term || [t.code,t.name,t.worker?.name,t.worker?.engine].join(' ').toLowerCase().includes(term)));
        rows.sort((a,b)=>String(b.updated||'').localeCompare(String(a.updated||'')));
        const col=el('section','wf-lane wf-'+lane.id);
        const title=el('h4','',lane.title);title.append(el('span','wf-count',String(rows.length)));col.append(title);
        for (const t of (more.has(lane.id)||term ? rows : rows.slice(0,4))) {
          const card=el('button','wf-ticket');card.type='button';card.dataset.openThread=t.id;
          const head=el('span','wf-ticket-head');head.append(el('span','wf-code',t.code));
          if(t.priority==='urgent')head.append(el('span','wf-urgent','Mendesak'));
          const name=String(t.name||'').replace(/^(?:\[[^\]]+\]\s*)+/,'')||t.name;
          card.append(head,el('strong','',name));
          const owner=el('span','wf-owner',t.worker?.name || 'Belum ditugaskan');
          if(t.worker?.engine)owner.append(el('small','',t.worker.engine));
          card.append(owner);
          if (t.status === 'in_review') card.append(el('small','wf-run','Menunggu tinjauan'));
          else if (t.run?.status && lane.id !== 'done') {
            const label={running:'Sedang menjalankan',queued:'Menunggu eksekusi',failed:'Eksekusi gagal',cancelled:'Eksekusi dibatalkan',succeeded:'Eksekusi terakhir berhasil'}[t.run.status];
            if(label)card.append(el('small','wf-run',label+(t.run.engine?' · '+t.run.engine:'')));
          }
          col.append(card);
        }
        if(!rows.length)col.append(el('p','wf-empty',term?'Tidak ada yang cocok.':'Belum ada tiket.'));
        if(rows.length>4 && !term){
          const btn=el('button','wf-more',more.has(lane.id)?'Ringkas':'Lihat '+(rows.length-4)+' lainnya');btn.type='button';
          btn.onclick=()=>{more.has(lane.id)?more.delete(lane.id):more.add(lane.id);render();};col.append(btn);
        }
        board.append(col);
      }
      if(focused) [...board.querySelectorAll('[data-open-thread]')].find(b=>b.dataset.openThread===focused)?.focus({preventScroll:true});
    };
    const poll=async()=>{
      if(!enabled || loading)return;
      loading=true;const gen=generation;
      try{
        const res=await api('/api/paperclip/dispatch',{method:'POST',body:JSON.stringify({sektor:'diskusi',command:'workflow'})});
        if(gen!==generation)return;
        if(!res.ok || !Array.isArray(res.tickets))throw Error(res.message||'Papan gagal dimuat.');
        tickets=res.tickets;workers=res.workers||[];
        const last=pick.value || 'CBA-CEO';
        const choices=workers.filter(a=>a.engine && ['idle','running'].includes(a.status)).sort((a,b)=>a.name.localeCompare(b.name));
        pick.replaceChildren(...choices.map(a=>new Option(a.name+' · '+a.engine,a.name)));
        if(choices.some(a=>a.name===last))pick.value=last;
        const running=workers.filter(a=>a.status==='running').length;
        find('[data-wf-state]').textContent='Paperclip terhubung · '+running+' agen berjalan · '+new Date().toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'})+' WIB';
        render();
      }catch(err){if(gen===generation)find('[data-wf-state]').textContent='Pembaruan gagal. '+(err.message||'Periksa koneksi HQ.');}
      finally{if(gen===generation)loading=false;}
    };
    const compose=()=>{form.hidden=false;field.focus();};
    find('[data-compose]').onclick=()=>{if(form.hidden)compose();else form.hidden=true;};
    query.oninput=render;
    form.onsubmit=async event=>{
      event.preventDefault(); if(!enabled || sending || !pick.value || !field.value.trim())return;
      const gen=generation;
      sending=true;form.querySelector('button').disabled=true;
      try{
        const res=await api('/api/paperclip/dispatch',{method:'POST',body:JSON.stringify({sektor:pick.value,command:field.value.trim()})});
        if(gen!==generation)return;
        if(!res.ok || !res.issue_id)throw Error(res.message||'Periksa daftar tiket sebelum mengirim ulang.');
        field.value='';form.hidden=true;report(res.identifier+' diterima oleh '+res.agent_name+'.');
        await poll();
        if(gen!==generation)return;
        host.dispatchEvent(new CustomEvent('kantor-buka-tiket',{bubbles:true,detail:res.issue_id}));
      }catch(err){if(gen===generation)report(err.message||'Periksa daftar tiket sebelum mengirim ulang.');}
      finally{if(gen===generation){sending=false;form.querySelector('button').disabled=false;}}
    };
    return {show(version){enabled=version>=2;host.hidden=!enabled;if(enabled)void poll();},poll,compose,
      reset(){generation++;enabled=false;loading=false;sending=false;host.hidden=true;form.hidden=true;form.reset();form.querySelector('button').disabled=false;
        tickets=[];workers=[];pick.replaceChildren();query.value='';board.replaceChildren();more.clear();report('');find('[data-wf-state]').textContent='Menghubungkan ke Paperclip…';}};
  };
})();
