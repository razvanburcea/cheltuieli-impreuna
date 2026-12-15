import { store } from './store.js';
import { syncFromSheet } from './sheets-api.js';
import { acknowledgeSavedConflict } from './conflict-ack-core.js';

export function installConflictAcknowledgement() {
  const modal=document.getElementById('modal-main');
  if(!modal)return;
  const install=()=>{
    if(!modal.classList.contains('open')||!modal.textContent.includes('Operații neconfirmate')||modal.querySelector('[data-ack-panel]'))return;
    const candidates=store.state.failedQueue.filter(f=>f.errorCode==='VERSION_CONFLICT'&&f.op?.type==='updateExpense');
    if(!candidates.length)return;
    const panel=document.createElement('section');panel.className='card';panel.dataset.ackPanel='true';
    const title=document.createElement('h3');title.textContent='Confirmă o editare deja salvată';panel.append(title);
    const note=document.createElement('p');note.textContent='Verificăm din nou rândul din Sheets. Numai dacă toate datele coincid, închidem avertizarea locală și păstrăm o copie de diagnostic. Nu retrimitem și nu modificăm tranzacția.';panel.append(note);
    for(const failed of candidates){
      const button=document.createElement('button');button.type='button';button.className='btn btn-secondary';button.textContent='Verifică și confirmă ca deja salvată';
      const status=document.createElement('p');status.setAttribute('role','status');
      button.addEventListener('click',async()=>{
        button.disabled=true;status.textContent='Citesc versiunea salvată, fără modificări…';
        try{
          const {webAppUrl,pin}=store.state.connection;
          await acknowledgeSavedConflict(store,failed,()=>syncFromSheet(webAppUrl,pin));
          status.textContent='Confirmat: editarea este deja salvată. Avertizarea locală a fost închisă, copia de diagnostic este păstrată. Nicio tranzacție modificată.';
          button.textContent='Deja salvată, confirmată';
        }catch(error){status.textContent=error.message||'Verificarea a eșuat. Editarea rămâne păstrată.';button.disabled=false;}
      });
      panel.append(button,status);
    }
    modal.querySelector('.modal-sheet')?.append(panel);
  };
  new MutationObserver(install).observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  install();
}var __failedDrop=(function(){var ID='data-drop-failed';function cmp(op){try{if(!op||op.type!=='saveCategories')return null;var q=op.categories||[];if(!q.length)return null;var cur=store.state.categories||[];var by={};for(var i=0;i<cur.length;i++)by[cur[i].id]=cur[i];var n=0;var ks=['name','budget','active','order','emoji','color','type','kind'];for(var j=0;j<q.length;j++){var x=q[j];var c=by[x.id];if(!c){n++;continue;}for(var k=0;k<ks.length;k++){if(String(x[ks[k]])!==String(c[ks[k]]))n++;}}return n;}catch(e){return null;}}function run(){var sheet=document.querySelector('#modal-main.open .modal-sheet');if(!sheet||sheet.textContent.indexOf('Operații neconfirmate')<0||sheet.querySelector('['+ID+']'))return;var list=store.state.failedQueue||[];if(!list.length)return;var btn=document.createElement('button');btn.type='button';btn.className='btn btn-secondary';btn.setAttribute(ID,'1');btn.textContent='Renunță la operația respinsă';btn.addEventListener('click',function(){var failed=list[0]||{};var when=failed.failedAt?new Date(failed.failedAt).toLocaleString('ro-RO'):'dată necunoscută';var op=failed.op||{};var diff=cmp(op);var facts=diff===null?'Operația nu e o listă de categorii, deci nu pot compara automat conținutul. Verifică în foaie că ceea ce voiai să schimbi este deja acolo.':'Comparația cu starea actuală arată '+diff+(diff===1?' diferență':' diferențe')+'.';if(sheet.querySelector('[data-drop-confirm]'))return;var box=document.createElement('div');box.className='card';box.setAttribute('data-drop-confirm','1');var p=document.createElement('p');p.textContent='Operația din '+when+' ('+(op.type||'tip necunoscut')+') a fost respinsă de server și nu a ajuns în foaie. '+facts+' Renunțarea șterge doar această cerere din acest telefon. Foaia și istoricul rămân neatinse.';var yes=document.createElement('button');yes.type='button';yes.className='btn btn-secondary';yes.textContent='Da, renunță la cerere';var no=document.createElement('button');no.type='button';no.className='btn btn-secondary';no.textContent='Nu, păstrează cererea';yes.addEventListener('click',function(){var i=list.indexOf(failed);if(i>=0)list.splice(i,1);try{if(store.persist)store.persist();if(store.emit)store.emit();}catch(e){}var cl=sheet.querySelector('[data-close-modal]');if(cl)cl.click();});no.addEventListener('click',function(){box.remove();});box.append(p,yes,no);sheet.appendChild(box);});var anchor=sheet.querySelector('[data-close-modal]');if(anchor&&anchor.parentNode===sheet)sheet.insertBefore(btn,anchor);else sheet.appendChild(btn);}new MutationObserver(run).observe(document.body,{childList:true,subtree:true});setInterval(run,1200);run();})();
