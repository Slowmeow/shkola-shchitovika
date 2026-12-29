/* Наглядные примеры для формул, таблиц и памяток. */
(function(){
  'use strict';
  const S=window.SHK;
  S.hero=(key,title,copy)=>`<div class="guide-hero">${S.art(key)}<div><b>${S.esc(title)}</b><span>${S.esc(copy)}</span></div></div>`;
  S.formulaLab=f=>f.id!=='ohm'?`<div class="table-illustration">${S.art('formulas')}<div>${S.B.fx(f.f)}</div></div>`:`<div class="formula-lab"><output>${S.art('formulas')}<span data-relation>I = U / R</span></output>
  <div class="row">${['Ток I','U, В','R, Ом'].map((t,i)=>`<button type="button" class="btn" aria-pressed="${i===0}" data-quantity="${i}">${t}</button>`).join('')}</div>
  <p data-effect>При том же напряжении рост сопротивления уменьшает ток.</p></div>`;
  S.routeDemo=()=>`<div class="route-lab"><b>Как проходит скрытая линия</b><svg viewBox="0 0 320 144" role="img" aria-label="Трасса на стене между коробкой и розеткой">
  <rect x="34" y="12" width="252" height="118" fill="#fffcf4" stroke="#92afcf" stroke-width="2" rx="3"/>
  <rect x="53" y="43" width="58" height="87" fill="#aecbe0"/><path d="M66 130V54h34v76" fill="#e1edf2"/><circle cx="92" cy="90" r="3" fill="#476889"/>
  <path data-path d="M64 28H245V101" fill="none" stroke="#16815c" stroke-width="5" stroke-linejoin="round"/>
  <circle cx="64" cy="28" r="9" fill="#afc7dc" stroke="#537592" stroke-width="3"/><g transform="translate(245 101)"><rect x="-14" y="-14" width="28" height="28" rx="4" fill="white" stroke="#56758f" stroke-width="2"/><circle r="10" stroke="#8da8bb" stroke-width="1" fill="#e1edf2"/><path stroke="#425876" stroke-width="3" d="M-4 -1v3m8-3v3"/></g></svg>
  <div class="row"><button class="btn" data-route="0" aria-pressed="true">По осям</button><button class="btn" data-route="1" aria-pressed="false">По диагонали</button></div><p data-reason>Вертикальный участок над розеткой проще предвидеть при сверлении стены.</p></div>`;
  document.addEventListener('click',e=>{
    const b=e.target.closest('.formula-lab [data-quantity],.route-lab [data-route]');
    if(!b)return;
    const lab=b.closest('.formula-lab,.route-lab');
    lab.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    if(lab.classList.contains('formula-lab')){
      const i=Number(b.dataset.quantity);
      lab.querySelector('[data-relation]').textContent=['I = U / R','U = I × R','R = U / I'][i];
      lab.querySelector('[data-effect]').textContent=['При том же напряжении рост сопротивления уменьшает ток.','Для того же тока при большем сопротивлении нужно большее напряжение.','У резистора сопротивление равно отношению напряжения к току. Ток должен быть ненулевым.'][i];
    }else{
      const bad=b.dataset.route==='1',path=lab.querySelector('[data-path]');
      path.setAttribute('d',bad?'M64 28L245 101':'M64 28H245V101');path.setAttribute('stroke',bad?'#bc3d43':'#16815c');
      lab.querySelector('[data-reason]').textContent=bad?'Такой путь труднее предугадать. До сверления проверь фактическую трассу.':'Вертикальный участок над розеткой проще предвидеть при сверлении стены.';
    }
  });
})();
