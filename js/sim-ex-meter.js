/* Манжеты, тумблеры и корпуса, изготовленные для стенда в Blender.
   На экраны накладывается показание из опыта. Снятое показание не выдаёт допуска. */
(function(){
  'use strict';
  const S=window.SHK;
  const models=new Map();
  // Загружать крупные сетки только в тех уроках, где есть такие приборы.
  const loads=new Map();
  const packages={
    cases:['housings','benchMoulds','VWMCgNVyrNyPgkKyUGkr171WmdMjzsPeWhUbN+vAm20asfxIHYn8A3BIli//n0/C'],
    bench:['ohm-forms','benchForms','RVdkHyfwX1kEeyrK/BLWBQXJVdYD7P3VndENX1K+j2THh55NmuHM8qCdKdL1Z5d9']
  };
  function ready(id){
    const key=id==='ohm'?'bench':
      ['resistivity','rcd-test','instruments','insulation'].includes(id)?'cases':'';
    if(!key)return Promise.resolve();
    const [file,field,checksum]=packages[key];
    if(S[field])return Promise.resolve();
    if(!loads.has(key)){
      const job=new Promise((resolve,reject)=>{
        const tag=document.createElement('script');
        tag.src='js/sim-ex-'+file+'.js?v='+encodeURIComponent(checksum.slice(0,12));
        if(location.protocol!=='file:')tag.integrity='sha384-'+checksum;
        tag.onload=()=>{tag.remove();if(S[field])resolve();else reject(new Error('Нет данных прибора'));};
        tag.onerror=()=>{tag.remove();reject(new Error('Не загружена геометрия прибора'));};
        document.head.append(tag);
      });
      loads.set(key,job.catch(e=>{loads.delete(key);throw e;}));
    }
    return loads.get(key);
  }
  function decode(text){
    const abc="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const bytes=new Uint8Array((text.length*3)>>2);
    let at=0,bits=0,v=0;
    for(let i=0;i<text.length&&text[i]!=='=';i++){
      const n=abc.indexOf(text[i]);if(n<0)throw new Error('Геометрия прибора');
      v=(v<<6)|n;bits+=6;
      if(bits>=8){bits-=8;bytes[at++]=(v>>bits)&255;}
    }
    const a=new DataView(bytes.buffer,0,at);
    let p=0;
    const u16=()=>{const v=a.getUint16(p,true);p+=2;return v;};
    const u32=()=>{const v=a.getUint32(p,true);p+=4;return v;};
    const count=u16(),out=[];
    for(let i=0;i<count;i++){
      const color=u32(),nv=u16(),ni=u32();
      if(nv<3||ni<3||ni>100000||ni%3)throw new Error('Размеры сетки прибора');
      const pos=new Float32Array(3*nv),nor=new Float32Array(3*nv),ind=new Uint16Array(ni);
      for(let j=0;j<pos.length;j++){pos[j]=a.getInt16(p,true)/128;p+=2;}
      for(let j=0;j<nor.length;j++){nor[j]=a.getInt8(p++)/127;}
      for(let j=0;j<ni;j++){ind[j]=u16();if(ind[j]>=nv)throw new Error('Вершина прибора');}
      out.push({color,pos,nor,ind});
    }
    if(p!==at)throw new Error('Пакет прибора');
    return out;
  }
  function body(b,parent,model){
    const T=b.T;
    if(!models.has(model))models.set(model,decode((model.startsWith('ohm-')?S.benchForms:S.benchMoulds)[model]));
    for(const {color,pos,nor,ind} of models.get(model)){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(pos,3));
      g.setAttribute('normal',new T.BufferAttribute(nor,3));
      g.setIndex(new T.BufferAttribute(ind,1));
      const metal=[0x9ca5a6,0xb99958,0xd1d4cf,0xadb6b7,0x99a3a9,0x78838b,0x78848c].includes(color);
      const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:metal?.31:.51,metalness:metal?.61:.05}));
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.name='bench.'+model;
      parent.add(mesh);
    }
  }
  const ivory=0xe6e5d7,dark=0x202830,red=0xb42720,black=0x1d2329;
  function collar(b,g,x,y,z,c){
    b.cyl(g,x,y,z+1,4.8,6,c,'z');
    b.cyl(g,x,y,z+6.6,6.1,8,c,'z');
    for(let i=0;i<3;i++)b.ring(g,x,y,z+9+i*2.35,3.8,.74,c);
    b.cyl(g,x,y,z+12,3.65,7.3,c,'z');
  }
  function leadPort(b,g,x,y,z,c){
    b.cyl(g,x,y,z-4,5.7,9,c,'z');
    b.ring(g,x,y,z-.5,5.66,.68,0x939fa1);
    b.cyl(g,x,y,z,4.6,2,0x16181d,'z');
  }
  function tester(b,g,kind){
    body(b,g,'test');
    b.label(g,kind==='saved'?'МОм':'TEST',0,-49,28.79,22,6.6,ivory,dark);
    b.label(g,'COM',-35,-76,28.24,21,6,ivory,dark);
    b.label(g,kind==='saved'?'Ω':'TEST',35,-76,28.24,16,6,ivory,dark);
    if(kind==='saved')return;
    // Отсоединённые щупы вложены в парковочные пазы. Здесь читают протокол.
    for(const s of [-1,1]){
      const c=s<0?black:red;
      collar(b,g,s*35,-60,32,c);
      const x=66+s*6,y=67;
      b.box(g,x,y-3,-2,11,45,14,0x515e64,3);
      b.cyl(g,x,y,0,4.9,42,c);
      b.cyl(g,x,85,0,6.2,4,c);
      b.cyl(g,x,47,0,5.6,15,0x1e2529);
      for(let j=0;j<3;j++)b.ring(g,x,87+j*1.94,0,3.5,.57,c,'y');
    }
    b.wire(g,[[-35,-60,47],[-34,-75,51],[-24,-92,47],[27,-98,38],[76,-83,21],[88,-11,-14],[85,65,-21],[74,96,-11],[60,96,0],[60,86,0]],2.63,black);
    b.wire(g,[[35,-60,47],[44,-63,53],[71,-62,45],[93,-42,27],[99,28,-1],[94,87,1],[82,103,0],[72,98,0],[72,86,0]],2.63,red);
  }
  function clamp(b,g,x,y,z){
    const p=new b.T.Group();p.position.set(x,y,z);g.add(p);
    body(b,p,'clamp');
    b.label(p,'A',.5,-52.5,20.44,12,6,ivory,dark);
  }
  function curved(b,parent,geometry,color){
    const material=new b.T.MeshStandardMaterial({color,roughness:.43,metalness:color===0xc16b37?.49:.08});
    const mesh=new b.T.Mesh(geometry,material);
    mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
    return mesh;
  }
  function jaw(b,g,hinge,x,r){
    // Разъём магнитопровода у вершины. Внизу обе половины сидят на оси.
    const T=b.T,ochre=0xe6a429,seat=0x32383d;
    for(const s of [-1,1]){
      const arc=new T.TorusGeometry(r,8.35,12,32,Math.PI-2.7/r);
      arc.rotateZ(s*Math.PI/2+1.35/r);
      curved(b,g,arc,ochre);
      const rib=new T.TorusGeometry(r-6.55,2.4,8,32,Math.PI-2.7/r);
      rib.rotateZ(s*Math.PI/2+1.35/r);
      curved(b,g,rib,seat);
      b.box(g,s*5.25,r-.6,0,9,16.9,17.2,ochre,1.58);
      b.box(g,s*.64,r-.5,0,1.1,14.95,15.92,0x59666e,.38);
      for(let j=0;j<3;j++){
        const a=s*(.88+j*.13);
        b.box(g,Math.sin(a)*r,Math.cos(a)*r,.2,1.6,17.14,10.4,0xd18c26,.6).rotation.z=-a;
      }
    }
    const y=64-Math.cos(1.02)*r,z=Math.sin(1.02)*r;
    b.box(hinge,x,y-2.2,z,32,21,21.8,ochre,4.7);
    b.box(hinge,x,37,r-2,49,22,27,seat,5.4);
    b.cyl(hinge,x,y,z+10,7,3,seat,'z');
    b.cyl(hinge,x,y,z+12,4.9,2,0xa4aaa9,'z');
    if(S.fastener)S.fastener(b,hinge,x,y,z+13,3.8,'motor');
  }
  function winding(b,g,x,copper){
    const T=b.T,pts=[];
    for(let i=0;i<=216;i++){
      const t=i/216,a=t*18*Math.PI;
      pts.push(new T.Vector3(x-44+88*t,-50*Math.cos(a),50*Math.sin(a)));
    }
    curved(b,g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),288,4.74,10,false),copper);
    for(const s of [-1,1]){
      const end=x+s*44,tap=s>0?x+53:x-53;
      b.wire(g,[[end,-50,0],[end,-54,-s*10],[end,-59,17],[end,-50,42],[tap,-41,67]],3.26,copper);
    }
  }
  function bridge(b,meter,base){
    body(b,meter,'bridge');
    for(const s of [-1,1]){
      collar(b,meter,s*24,-51,29,s<0?red:black);
      b.label(meter,s<0?'Ω':'COM',s*24,-65,25.39,17,6.3,ivory,dark);
    }
    b.box(base,-63,-41,65,233,18,11,0x3e4950,3.4);
    for(const x of [-169,-63,43]){
      leadPort(b,base,x,-41,75,x===-169?red:black);
      b.ring(base,x,-41,75.2,6.85,.89,0xc9a760);
    }
    collar(b,base,-169,-41,76,red);
    b.wire(base,[[-169,-41,91],[-164,-49,100],[-118,-53,108],[-5,-54,108],[79,-61,89],[109,-67,62],[113,-60,44]],2.72,red);
    // Вторая клемма переносится на конец следующего отрезка вместе со сменой отсчёта.
    const taps=[-63,43].map(x=>{
      const g=new b.T.Group();base.add(g);
      collar(b,g,x,-41,76,black);
      b.wire(g,[[x,-41,91],[x+9,-38,99],[x+26,-36,99],[99,-45,85],[149,-62,68],[161,-60,44]],2.76,black);
      return g;
    });
    b.motion(t=>{taps[0].visible=t<.5;taps[1].visible=t>=.5;});
  }
  function ohm(b){
    // Габариты и оси в Blender совпадают с настольным тренажёром.
    const source=b.part('Источник питания','Верхнее табло показывает напряжение, нижнее — ток в цепи. Сравни его с амперметром справа.',[-44,0,-15]);
    const load=b.part('Резистор','На корпусе указан номинал сопротивления. Рёбра радиатора увеличивают поверхность, с которой отводится тепло.',[0,48,36]);
    const meter=b.part('Амперметр','Источник и амперметр находятся в одном контуре. Сравни оба показания тока.',[50,-7,8]);
    const loop=b.part('Цепь','Красные провода идут к нагрузке и амперметру. Чёрный провод замыкает путь к источнику.',[0,-28,62]);
    body(b,source,'ohm-supply');body(b,load,'ohm-load');body(b,meter,'ohm-meter');body(b,loop,'ohm-loop');
    const axis=new b.T.Group(),knob=new b.T.Group();
    axis.position.set(-393*.35,(197-300)*.35,(115+20)*.35);
    knob.position.copy(axis.position).negate();axis.add(knob);source.add(axis);
    body(b,knob,'ohm-dial');
    axis.rotation.z=27*Math.PI/180;
    const screens=[];
    function face(p,s,x,z,y,w,h,mode){
      const o=b.label(p,s,(x*.35),((z-300)*.35),((115-y)*.35)+.10,w,h,mode===4?0x241709:ivory,mode===4?0xe4a451:0x101b20);
      if(!screens[mode])screens[mode]={o,w,h,label:s};
      return o;
    }
    face(source,'12,0 В',-304,430,-21.7,80,24.5,1);
    function change(p,x,z,y,w,h,mode,v1,v2){
      const a=face(p,v1,x,z,y,w,h,mode),c=face(p,v2,x,z,y,w,h,mode);
      b.motion(t=>{a.visible=t<.5;c.visible=!a.visible;});
    }
    change(source,-304,351,-21.7,80.1,24.5,2,'2,00 А','1,00 А');
    change(meter,207,160,-25.23,81.2,30.8,3,'2,00 А','1,00 А');
    change(load,206,448,-9.83,53.2,20.65,4,'6 Ом','12 Ом');
    function update(k,label){
      const f=screens[k];
      if(f.label===label)return;
      f.label=label;
      const map=f.o.material.map,canvas=map.image,ctx=canvas.getContext('2d');
      if(k<4)S.instrumentGlass.paint(canvas,ctx,S.instrumentGlass.scale('ohm',label,f.w,f.h));
      else{
        const {width:w,height:h}=canvas;
        ctx.fillStyle='#e4a451';ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#241709';ctx.textBaseline='middle';ctx.textAlign='center';
        ctx.font='bold '+Math.floor(h*.67)+'px Arial';ctx.fillText(label,w/2,h*.54,w*.96);
      }
      map.needsUpdate=true;
    }
    function adjust(u,r){
      if(!Number.isInteger(u)||!Number.isInteger(r)||u<1||u>4||r<1||r>4)throw new RangeError('Положение регулятора');
      const v=u*6,ohms=r*3,amps=v/ohms,to=(v,n)=>v.toFixed(n).replace('.',',');
      axis.rotation.z=(135-u*54)*Math.PI/180;
      const a=to(amps,2)+' А';
      update(1,to(v,1)+' В');update(2,a);update(3,a);update(4,ohms+' Ом');
      return {amps,power:v*amps,volts:v,ohms,shown:a};
    }
    b.experiment({adjust,axis});
    b.action('Сравнить с 12 Ом','При тех же 12 В сопротивление удвоилось. Амперметр показывает 12 В / 12 Ом = 1 А.');
  }
  S.trainingTools={ready,ohm,body,clamp,tester,winding,jaw,bridge};
})();
