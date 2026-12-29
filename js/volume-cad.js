/* Локальная библиотека геометрии. Для сцены читаются только серии проекта.
   Внутри SHKCAD1 хранится JSON-оглавление и независимые gzip-блоки.
   Один блок содержит вершины xyz (сотые мм), нормали, цвет и индексы. */
(function(){
  'use strict';
  const S=window.SHK;
  const maxBytes=80*1024*1024, keyOf=d=>d.sid+':'+d.poles;
  const invalid=()=>{throw new Error('Проверь формат и целостность библиотеки .shkcad.');};
  const empty=()=>({items:new Map(),count:0});
  async function unpack(raw,row){
    const large=row.key.startsWith("part-");
    const len=row.count*12+row.tri*3*(row.count<65536?2:4);
    const dst=new Uint8Array(len);
    const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    let pos=0;
    for(;;){
      const {value,done}=await stream.read();if(done)break;
      if(value.length>dst.byteLength-pos){await stream.cancel();invalid();}
      dst.set(value,pos);pos+=value.length;
    }
    if(pos!==len)invalid();
    const idx=row.count<65536?new Uint16Array(dst.buffer,row.count*12):new Uint32Array(dst.buffer,row.count*12);
    for(const i of idx)if(i>=row.count)invalid();
    const a=new Int16Array(dst.buffer,0,row.count*6);
    for(let i=0;i<a.length;i+=6){
      const factor=large?10:50;
      if(Math.abs(a[i])>row.size[0]*factor+4||Math.abs(a[i+1])>(large?row.size[1]*10+4:12000)||a[i+2]<-1||a[i+2]>(large?row.size[2]*20+4:13000))invalid();
    }
    return {row,idx,dst};
  }
  async function load(P,bytes){
    if(!bytes)return empty();
    if(!(bytes instanceof ArrayBuffer)||bytes.byteLength<16||bytes.byteLength>maxBytes)invalid();
    const dec=new TextDecoder(),len=new DataView(bytes).getUint32(8,true);
    if(dec.decode(new Uint8Array(bytes,0,8))!=='SHKCAD1\n'||len>120000||len+12>bytes.byteLength)invalid();
    const rows=JSON.parse(dec.decode(new Uint8Array(bytes,12,len)));
    if(!Array.isArray(rows)||!rows.length||rows.length>300)invalid();
    const set=new Set(P.devs.map(keyOf)),known=new Set(),pending=[],items=new Map();
    let offset=12+len, vertices=0;
    for(const row of rows){
      const {key,count,tri,size,bytes:length}=row;
      const large=typeof key==='string' && /^part-[a-f0-9]{12}:1$/.test(key);
      if(typeof key!=='string'||!/^[a-z0-9.-]{1,48}:[1-4]$/.test(key)||known.has(key)||
         ![count,tri,length].every(x=>Number.isSafeInteger(x)&&x>0)||count>(large?620000:250000)||tri>(large?500000:300000)||
         !Array.isArray(size)||size.length!==3||!size.every(x=>Number.isFinite(x)&&x>=3&&x<=(large?1580:185))||
         offset+length>bytes.byteLength)invalid();
      known.add(key);vertices+=count+tri;
      if(vertices>16500000)invalid();
      if(set.has(key))pending.push([new Uint8Array(bytes,offset,length),{key,count,tri,size}]);
      offset+=length;
    }
    if(offset!==bytes.byteLength)invalid();
    for(let i=0;i<pending.length;i+=4){
      await Promise.all(pending.slice(i,i+4).map(async ([raw,row])=>items.set(row.key,await unpack(raw,row))));
    }
    return {items,count:rows.length};
  }
  // Никаких запросов к серверу. Локальный файл остаётся в этом профиле браузера.
  function library(value){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('shk-cad',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('library');
      req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Библиотека занята'));
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('library',value===undefined?'readonly':'readwrite'),os=tx.objectStore('library');
        const op=value===undefined?os.get('cabinet'):value===null?os.delete('cabinet'):os.put(value,'cabinet');
        tx.oncomplete=()=>{db.close();resolve(op.result);};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    });
  }
  let memory;
  async function start(P){
    if(memory===undefined){
      if(S.embeddedCad){
        const bin=atob(S.embeddedCad);S.embeddedCad='';
        const arr=new Uint8Array(bin.length);
        for(let i=0;i<bin.length;++i)arr[i]=bin.charCodeAt(i);
        memory=arr.buffer;
      }else memory=await library().catch(()=>null)||null;
    }
    return load(P,memory);
  }
  async function install(P,file){
    if(file&&(!file.size||file.size>maxBytes))invalid();
    const data=file?await file.arrayBuffer():null;
    const session=await load(P,data);
    await library(data).catch(()=>{session.temporary=true;});
    memory=data;
    return session;
  }
  function geometry(T,source,span){
    const {row,idx,dst}=source;
    const pos=new Float32Array(row.count*3),norm=new Float32Array(pos.length),rgb=new Float32Array(pos.length);
    const coords=new Int16Array(dst.buffer,0,row.count*6),signed=new Int8Array(dst.buffer),gamma=new Float32Array(256);
    for(let i=0;i<256;i++)gamma[i]=T.ColorManagement.toWorkingColorSpace(new T.Color(i/255,0,0),T.SRGBColorSpace).r;
    const sx=Math.min(1,span/row.size[0]);
    const step=row.key.startsWith("part-") ? .05 : .01;
    for(let i=0;i<row.count;i++){
      const l=i*3;
      for(let j=0;j<3;j++){
        pos[l+j]=coords[i*6+j]*step*(j?1:sx);
        norm[l+j]=signed[i*12+6+j]/127;
        rgb[l+j]=gamma[dst[i*12+9+j]];
      }
      const mag=Math.hypot(norm[l],norm[l+1],norm[l+2]);
      if(mag<.01)norm[l+2]=1;
      else for(let j=0;j<3;j++)norm[l+j]/=mag;
    }
    const geo=new T.BufferGeometry();
    for(const [key,arr] of [['position',pos],['normal',norm],['color',rgb]])geo.setAttribute(key,new T.BufferAttribute(arr,3));
    geo.setIndex(new T.BufferAttribute(idx,1));geo.computeBoundingBox();geo.computeBoundingSphere();
    return geo;
  }
  function attach(d,A,o,X,Y,w,h){
    const key=keyOf(d),entry=A.session?.items?.get(key);
    if(!entry)return false;
    const K=S.edCore,s=K.spec(d),size=entry.row.size;
    if(!s||s.kind!==d.type||!s.poles.includes(d.poles)||Math.abs(S.edLib.widthOf(s,d.poles)-d.w)>.001||
      Math.abs(size[0]/(w+.5)-1)>.075||Math.abs(size[1]-h)>22||size[2]<30||size[2]>105)return false;
    const {T,box,text}=A;
    if(!A.shared.has(key))A.shared.set(key,geometry(T,entry,w+.32));
    const geo=A.shared.get(key),z0=10;
    const av=d.sid==='ekf-av6',dva=d.sid==='ekf-dva6',vd=d.sid==='ekf-vd100n';
    const short=av||vd,wireZ=short?34:dva||d.sid==='ekf-dv'?30:33;
    const half=short?39:dva||d.sid==='ekf-dv'?40.5:Math.min(size[1]/2,h/2);
    A.ports.set(d.id,{top:{y:Y-half,z:wireZ},bot:{y:Y+half,z:wireZ}});
    o.userData.cad={key,size,approx:av,fit:size[0]>w+.32};
    A.parts.push({o,geo,X,Y,z0});
    // Маркировка проекта нанесена отдельно. Поверхность корпуса берём из STEP.
    const brand=S.edLib.BRANDS[s.brand]?.name||'',rating=(d.curve||'')+(d.In||'')+(d.In&&!d.curve?' А':'');
    const ink='#19252e',blue='#155486';
    const label=(x,y,z,txt,width,height,color=ink,weight=700)=>{
      if(!txt)return;
      return text(o,X+x,Y+y,z+z0,width,height,String(txt),color,weight);
    };
    const plate=(x,y,z,ww,hh,col,depth=.34)=>box(o,X+x,Y+y,z+z0-depth/2,ww,hh,depth,col,.17);
    // Подпись группы крепится на нижнем уступе. Числа номиналов берутся из проекта.
    const crest=(a,b)=>{
      let z=0;const xyz=geo.attributes.position.array;
      for(let i=1;i<xyz.length;i+=3)if(xyz[i]>=a&&xyz[i]<=b)z=Math.max(z,xyz[i+1]);
      return z;
    };
    const main=['mcb','rcd','rcbo','sw','spd','fuse'].includes(d.type);
    const tagW=w-1.6;
    if(main){
      const y=d.brand==='iek'&&['iek-m06n','iek-va4729'].includes(d.sid)?13.6:-13.55;
      const base=av?66.74:vd?66.2:dva?67.52:Math.max(size[2]-5,crest(-y-7,-y+7))+.2;
      const hw=Math.min(50,w-1.7),ih=14.9;
      const front=base+.22;
      const thick=av||dva?2.45:1.75;
      plate(0,y,front,hw,ih,'#f3f4ed',thick);
      const bw=Math.min(9.3,hw*.56),lh=y-4.5;
      if(d.brand==='iek')plate(-hw/2+bw/2+1,lh,front+.09,bw+.65,3.8,'#ffc822',.11);
      label(-hw/2+bw/2+1,lh,front+.21,brand,bw,3.4,d.brand==='ekf'?blue:d.brand==='se'?'#10643e':ink,850);
      if(hw>23)label(hw*.17,lh,front+.18,K.faceOf(d),hw*.54,2.7);
      const code=rating||d.cls||K.faceOf(d);
      label(0,y-.06,front+.18,code,Math.min(hw-1.5,code.length*3.35),5.45,ink,840);
      const note=d.ma?[d.ma+' мА',d.rt].filter(Boolean).join(' · '):hw<23?K.faceOf(d):K.artOf(d)||K.faceOf(d);
      label(0,y+4.76,front+.16,note,Math.min(hw-1.4,String(note).length*1.72),2.65,ink,600);
      if(dva)label(8.8,8.85,70.08,'T',3.3,4.35);
      if(vd)label(-w/2+8.05,8.35,67.75,'T',2.45,3.04,'#f3f5f7',850);
      if(av||dva||vd){
        const trim=av||dva?'#183857':'#295984';
        plate(0,y-2.66,front+.10,hw-.9,.24,trim,.17);
        if(av||dva){
          const sy=-3.12,sx=hw>24?-7.7:0;
          const depth=dva?67.84:66.76;
          plate(sx,sy,depth,10.2,3.75,ink,.55);
          plate(sx,sy,depth+.08,9.7,3.26,'#edece8',.15);
          label(sx,sy,depth+.23,String(s.icu*1000),8.65,2.95);
          if(hw>24)label(6.6,sy,depth+.27,'AVERES',12.15,2.45,trim,800);
        }
        // Клеммы подписаны по принятому в проекте порядку сверху и снизу.
        const terminal=K.termNames(d);
        for(const [side,sign] of [['top',-1],['bot',1]]){
          const terms=terminal[side];
          terms.forEach((value,i)=>{
            if(!value)return;
            const tx=w*((i+.5)/terms.length-.5)+5.42;
            const number=/^N/.test(value)?'N':String(2*i+(sign<0?1:2));
            label(tx,sign*(dva?32.46:31.7),dva?50.05:vd?49.0:45.36,number,2.8,2.58);
          });
        }
      }
    }
    if(w>12&&h>72){
      const z=av?48.85:vd?49.1:dva?50.05:Math.max(42,Math.min(59,crest(25,36)+.3));
      const y=Math.min(26.55,half-12);
      plate(0,-y,z,Math.min(tagW,5+d.id.length*2.7),4.6,'#fbfcf6',av?4.7:1.9);
      label(0,-y,z+.15,d.id,Math.min(tagW-1,3*d.id.length),3.12);
      if(d.label){
        plate(0,y,z,tagW,4.65,'#fbf8e9',av?4:1.9);
        label(0,y,z+.13,d.label,Math.min(tagW-.6,d.label.length*2.24),3.34);
      }
    }
    return true;
  }
  S.cad={empty,load,start,install,attach,geometry};
})();
