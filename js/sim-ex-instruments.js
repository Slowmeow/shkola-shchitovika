/* Стекло и индикация учебных приборов. Значения остаются в исходном опыте.
   Выбираем шкалу по отведённому для неё окну. Резисторы и формулы не светятся. */
(function(){
  'use strict';
  const S=window.SHK;
  // Число позиций, десятичные знаки. На жидких кристаллах остаётся слабый
  // рисунок неактивных сегментов. Прочерк означает отсутствие измерения.
  const scales={
    ohm:{80:'V3',80.1:'A3',81.2:'A3'}, resistivity:{82:'L3'}, power:{124:'A3',71:'B2'},
    ac:{99:'A2'}, cosfi:{123:'A4',126:'T2'}, three:{106:'V3'},
    unbalance:{85:'L3'}, rcd:{100:'A2'}, rn:{101:'V3'}, meter:{172:'L7'},
    'calc-current':{124:'A5',90:'V1'}, phases:{85:'A1'}, 'calc-load':{132:'A3',69:'T3'}, vdrop:{123:'A4'}, testing:{77:'L3'}, leak:{105:'A1'}, vfd:{79:'L2'}, vru:{108:'L3'},
    instruments:{72:'L2'}, insulation:{94:'L3'}, 'rcd-test':{94:'L3'},
    'sym-rare':{90:'L5'}, 'g-mcb':{88:'B2'}, 'g-cables':{130:'A3'},
    'soft-logic':{135:'A4'}, 'gd-pump':{120:'L1',79:'L3'}
  };
  const lookup=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgcde','abc','abcdefg','abcdfg'];
  const shapes=[
    [[6,4],[12,0],[57,0],[63,4],[56,12],[13,12]],
    [[65,6],[69,11],[69,55],[62,62],[56,56],[56,17]],
    [[62,67],[69,74],[69,118],[65,124],[56,113],[56,75]],
    [[6,126],[13,118],[56,118],[63,126],[57,130],[12,130]],
    [[7,67],[13,75],[13,113],[4,124],[0,118],[0,74]],
    [[4,6],[13,17],[13,56],[7,62],[0,55],[0,11]],
    [[8,64],[14,59],[55,59],[61,64],[55,71],[14,71]]
  ];
  function scale(id,txt,w,h){
    const tag=scales[id]?.[w];
    if(!tag)return null;
    const match=String(txt).trim().match(/^(cos φ )?([\d,.:]+|—)\s*(мс|мин|бар|Гц|мА|А|В|Ом|кОм|МОм|ч|кВт)?$/u);
    if(!match)return null;
    if(!match[3]&&!match[1]&&!['soft-logic','sym-rare','power','meter','calc-load'].includes(id))return null;
    const n=+tag[1],prefix=match[1]?.trim()||'',unit=match[3]||'';
    const value=match[2]==='—'?'-'.repeat(n):match[2].replace(',','.');
    if(value.replace(/[.:]/g,'').length>n)return null;
    return {n,value,unit,prefix,theme:tag[0],w,h};
  }
  function paint(canvas,ctx,d){
    if(!d||!ctx.createLinearGradient)return false;
    const {value,n,unit,prefix,theme}=d, led=theme!=='L', warm=theme==='V'||theme==='B';
    const h=224,w=Math.round(h*d.w/d.h);
    canvas.width=w;canvas.height=h;
    const ink=led?(warm?'#ffe5a1':theme==='T'?'#caf1ff':'#a3ffe2'):'#132728';
    const glow=warm?'#ff9b27':theme==='T'?'#2bbcff':'#35ffca';
    const shade=led?'rgba(147,201,218,.066)':'rgba(24,56,48,.065)';
    const bg=ctx.createLinearGradient(.2*w,0,.24*w,h);
    (led?['#060d12','#102329','#11272a','#09151b']:['#7c9585','#bad1ba','#ceddc0','#adc2a6'])
      .forEach((col,i)=>bg.addColorStop([0,.31,.74,1][i],col));
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    const grad=ctx.createLinearGradient(0,0,0,h);
    [[0,'rgba(0,5,8,.95)'],[.065,'rgba(0,5,8,.17)'],[.135,'rgba(0,5,8,0)'],[.90,'rgba(0,5,8,0)'],[1,'rgba(0,5,8,.45)']]
      .forEach(([p,c])=>grad.addColorStop(p,c));
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    // Вся шкала остаётся на месте, когда значение переходит с двух цифр на три.
    const cells=value.padStart(n+(value.match(/[.:]/g)||[]).length,' ');
    const cell=92;
    const row=Array.from(cells).reduce((a,c)=>a+(c===':'?34:c==='.'?21:cell),-9);
    const font=(size)=>'600 '+size+'px Arial, sans-serif';
    function space(txt,sz){ctx.font=font(sz);return txt?Math.ceil(ctx.measureText(txt).width)+25:0;}
    const fs=unit.length===3?58:64,lp=space(prefix,65),rp=space(unit,fs);
    const total=row+lp+rp;
    const fit=Math.min(h*.70/130,w*.89/total);
    ctx.save();ctx.translate((w-total*fit)*.5,(h-130*fit)*.5);ctx.scale(fit,fit);
    ctx.textBaseline='alphabetic';ctx.textAlign='left';
    const exponent=(s,x,y,sz)=>{
      if(!s)return;
      ctx.save();ctx.fillStyle=ink;ctx.font=font(sz);
      if(led){ctx.shadowBlur=6;ctx.shadowColor=glow;}
      ctx.fillText(s,x,y);ctx.restore();
    };
    exponent(prefix,0,92,65);exponent(unit,lp+row+17,115,fs);
    function path(points){
      ctx.beginPath();for(let i=0;i<points.length;i++){
        const [x,y]=points[i];if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();ctx.fill();
    }
    function number(lit){
      let x=lp;
      for(const token of cells){
        if(token==='.'||token===':'){
          ctx.fillStyle=lit?ink:shade;
          for(const y of token===':'?[42,93]:[121]){
            ctx.beginPath();ctx.arc(x+(token===':'?11:1),y,token===':'?8.2:9.2,0,Math.PI*2);ctx.fill();
          }
          x+=token===':'?34:21;continue;
        }
        ctx.save();ctx.translate(x+9,0);ctx.transform(1,0,-.061,1,0,0);
        const mask=token==='-'?'g':token===' '?'':lookup[Number(token)];
        for(let i=0;i<shapes.length;i++)if(!lit||mask.includes('abcdefg'[i]))path(shapes[i]);
        ctx.restore();x+=cell;
      }
    }
    ctx.fillStyle=shade;number(false);
    ctx.fillStyle=ink;
    if(led){ctx.shadowColor=glow;ctx.shadowBlur=12;number(true);ctx.shadowBlur=3;}
    else{ctx.shadowBlur=2;ctx.shadowOffsetY=2;ctx.shadowColor='rgba(12,26,20,.36)';}
    number(true);
    ctx.restore();
    const reflection=ctx.createLinearGradient(w*.07,0,w*.8,h);
    reflection.addColorStop(0,'rgba(229,247,255,.055)');
    reflection.addColorStop(.57,'rgba(239,252,255,.012)');
    reflection.addColorStop(.575,'rgba(242,252,255,.045)');
    reflection.addColorStop(1,'rgba(179,202,223,0)');
    ctx.fillStyle=reflection;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='rgba(1,8,14,.62)';ctx.lineWidth=7;ctx.strokeRect(0,0,w,h);
    ctx.strokeStyle='rgba(244,251,255,.16)';ctx.lineWidth=1.6;ctx.strokeRect(5,5,w-10,h-10);
    return true;
  }
  // Профиль рамки. Световой проём меньше плоскости табло по 0,7 % его высоты.
  function bezel(T,screen,d){
    if(!d)return;
    const w=d.w,h=d.h,step=5;
    const v=[],uv=[],indices=[];
    const layers=[[-.009,0],[-.009,.020],[.010,.041],[.043,.056],[.062,.056],[.092,.029],[.092,-.088]];
    const count=4*(step+1);
    for(let i=0;i<layers.length;i++){
      const [edge,z]=layers[i],r=.051*h+edge*h*.72;
      for(let corner=0;corner<4;corner++){
        const sx=corner===0||corner===3?1:-1,sy=corner<2?1:-1;
        for(let q=0;q<=step;q++){
          const a=(corner+q/step)*Math.PI/2;
          const x=sx*(w/2+edge*h-r)+Math.cos(a)*r;
          const y=sy*(h/2+edge*h-r)+Math.sin(a)*r;
          const idx=v.length/3, prev=idx-count;
          v.push(x,y,z*h);uv.push(x/w+.5,y/h+.5);
          if(i){
            const after=(idx+1)%count?idx+1:idx+1-count;
            indices.push(prev,idx,after,prev,after,after-count);
          }
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    const frame=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x202c32,metalness:.22,roughness:.36}));
    frame.receiveShadow=true;frame.castShadow=true;frame.name='Ободок';
    screen.userData.reading=true;screen.add(frame);
  }
  S.instrumentGlass={scale,paint,bezel};
})();
