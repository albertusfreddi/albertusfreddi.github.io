(() => {
  'use strict';
  window.createTicketDiscussion = (root, api) => {
    const host = root.querySelector('[data-discussion]');
    host.innerHTML = `<details class="desk-command"><summary>Percakapan Paperclip</summary>
      <label>Pilih tiket <select aria-label="Pilih tiket Paperclip"></select></label>
      <p data-phase></p><section data-result-panel hidden><h4>Laporan agen</h4><p data-result-text></p></section><p data-eta></p><details data-instructions><summary>Perintah awal</summary><p></p></details>
      <ol data-thread aria-label="Pesan dalam tiket"></ol>
      <form><label>Balas di tiket ini<textarea rows="2" required maxlength="3000"></textarea></label>
      <button type="submit" class="desk-back">Kirim balasan</button></form>
      <button type="button" class="desk-back" data-reload>Muat ulang percakapan</button><p data-message role="status"></p></details>`;
    const el = s => host.querySelector(s);
    const drawer=el('details'), pick=el('select'), field=el('textarea'), send=el('[type=submit]');
    let session=0, revision=0, ready=false, sending=false, wanted='', listing=0, names=new Map(), estimates=new Map();
    const drafts=new Map();
    const request=(mode,text)=>api('/api/paperclip/dispatch',{method:'POST',body:JSON.stringify({sektor:mode,command:text})});
    const note=text=>{el('[data-message]').textContent=text;};
    const clearThread=()=>{el('[data-thread]').replaceChildren();el('[data-instructions] p').textContent='';el('[data-phase]').textContent='';el('[data-eta]').textContent='';el('[data-result-text]').textContent='';el('[data-result-panel]').hidden=true;};
    const phases={todo:'Menunggu agen',backlog:'Dalam antrean',in_progress:'Sedang dikerjakan',in_review:'Sedang ditinjau',blocked:'Terhambat',done:'Selesai',cancelled:'Dibatalkan'};
    async function read() {
      const id=pick.value, version=++revision;
      if (!id || !ready) return;
      try {
        const res=await request('diskusi',id);
        if(version!==revision || id!==pick.value) return;
        if(!res.ok) throw Error(res.message || 'Percakapan gagal dimuat.');
        el('[data-phase]').textContent=res.identifier+' · '+(phases[res.status] || res.status);
        el('[data-eta]').textContent = res.status === 'done' ? 'Pekerjaan ditutup.' : (estimates.get(id) || (res.status === 'blocked' ? 'Estimasi menunggu hambatan di tiket terselesaikan.' : 'Agen belum memberikan estimasi selesai.'));
        el('[data-instructions] p').textContent=res.description || 'Belum ada perintah awal.';
        const last = [...(res.comments || [])].reverse().find(c=>c.agent && c.text);
        el('[data-result-panel]').hidden=res.status!=='done';
        el('[data-result-text]').textContent=last?.text || 'Tiket ditutup. Laporan agen belum tersedia.';
        const list=el('[data-thread]');list.replaceChildren();
        for (const msg of res.comments || []) {
          const li=document.createElement('li'), by=document.createElement('strong'), body=document.createElement('p');
          const when=new Date(msg.time);
          by.textContent=(names.get(msg.agent) || (msg.agent?'Agen':msg.author==='system'?'Sistem':'Pengguna'))+
            (Number.isFinite(+when)?' · '+when.toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB':'');
          body.textContent=msg.text;li.append(by,body);list.append(li);
        }
        if (!list.childElementCount) list.textContent='Belum ada balasan.';
      } catch(err) {if(version===revision) note(err.message || 'Koneksi Paperclip terputus.');}
    }
    async function poll() {
      if (!ready || !drawer.open) return;
      const turn=++listing, old=pick.value;
      try{
        const res=await request('diskusi','daftar');
        if(turn!==listing || !drawer.open)return;
        if(!res.ok || !Array.isArray(res.tickets))throw Error(res.message || 'Daftar tiket belum tersedia.');
        pick.replaceChildren(...res.tickets.map(t=>new Option(t.code+' · '+(phases[t.status]||t.status)+' · '+t.name,t.id)));
        const choose=wanted || old;
        if(choose && [...pick.options].some(o=>o.value===choose))pick.value=choose;
        wanted='';
        if(old!==pick.value){clearThread();field.value=drafts.get(pick.value)||'';}
        send.disabled=!pick.value || sending;
        if(pick.value)await read();else{clearThread();note('Belum ada tiket.');}
      }catch(err){if(turn===listing)note(err.message || 'Daftar tiket gagal dimuat.');}
    }
    drawer.addEventListener('toggle',()=>{if(drawer.open)void poll();});
    pick.addEventListener('change',()=>{listing++;clearThread();note('');field.value=drafts.get(pick.value)||'';void read();});
    field.addEventListener('input',()=>drafts.set(pick.value,field.value));
    el('[data-reload]').addEventListener('click',()=>void poll());
    function openTicket(id) {
      if (!ready || !id) return;
      wanted=id;drawer.open=true;host.scrollIntoView({block:'start'});void poll();
    }
    root.addEventListener('kantor-buka-tiket',e=>openTicket(e.detail));
    root.addEventListener('click',e=>{
      const b=e.target.closest('[data-open-thread]');if(!b || !ready)return;
      openTicket(b.dataset.openThread);
    });
    el('form').addEventListener('submit',async e=>{
      e.preventDefault();const id=pick.value,text=field.value.trim(),g=session;
      if(!ready || !id || !text || sending)return;
      sending=true;send.disabled=true;pick.disabled=true;field.readOnly=true;
      try{
        const res=await request('balas:'+id,text);
        if(g!==session)return;
        if(!res.ok || !res.comment_id)throw Error(res.message || 'Paperclip belum mengonfirmasi balasan.');
        drafts.delete(id);field.value='';note(res.message);await read();
      }catch(err){if(g===session)note(err.message || 'Periksa percakapan sebelum mengirim ulang.');}
      finally{if(g===session){sending=false;send.disabled=false;pick.disabled=false;field.readOnly=false;}}
    });
    return {poll,agents(data){names=new Map((data?.agents || []).map(a=>[a.id,a.name]));},
      show(protocol,lines){estimates=new Map(Object.values(lines || {}).filter(l=>l.ticket && l.eta).map(l=>[l.ticket,l.eta]));ready=protocol===1;host.hidden=!ready;},
      reset(){session++;revision++;listing++;ready=false;sending=false;wanted='';host.hidden=true;drawer.open=false;clearThread();pick.replaceChildren();field.value='';field.readOnly=false;pick.disabled=false;send.disabled=false;drafts.clear();names.clear();note('');}
    };
  };
})();
