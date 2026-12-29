/* Мастерская, прихожая и двор. Размеры декораций условные, координаты в метрах.
   Состояния и путь к нагрузке поступают из схемы, а не из подписей на стене. */
(function(){
  'use strict';
  window.SHK.simRoom=function(T){
    const root=new T.Group(),V=T.Vector3,pi=Math.PI,half=pi/2;
    const points={panel:[0,1.52,.092]},views={
      home:{eye:[-.34,1.604,3.731],target:[.151,1.47,.07]},
      homeMobile:{eye:[-1.95,1.39,3.91],target:[-.91,1.54,.012]},
      wide:{eye:[.36,1.58,4.14],target:[.6,1.47,.07]},
      yard:{eye:[5.31,1.6,3.54],target:[4.1,1.42,.32]}
    };
    const fixtures=[],routes=[],textures=[],materials=[];
    const obstacles=[];
    let bench=null;
    function move(state){
      if(state&&!bench)bench=window.SHK.simAppliances?.(T,root,views,points,obstacles);
      bench?.update(state);
    }
    const occluders=[],ray=new T.Ray(),hitPoint=new V();
    function block(x,y,z,w,h,d){
      occluders.push(new T.Box3().setFromCenterAndSize(new V(x,y,z),new V(w,h,d)));
    }
    function visible(id,camera){
      if(bench?.owns(id)&&!bench.root.visible)return false;
      const target=points[id];if(!target)return true;
      camera.getWorldPosition(ray.origin);
      ray.direction.set(...target).sub(ray.origin);
      const distance=ray.direction.length()-.005;ray.direction.normalize();
      for(const b of occluders)if(ray.intersectBox(b,hitPoint)&&hitPoint.distanceTo(ray.origin)<distance)return false;
      return true;
    }
    let seed=3415;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const tint=(c,f)=>new T.Color(c).multiplyScalar(f);
    const oak=0xb77848,ash=0xe0b17a,walnut=0x6a4432,ivory=0xf5f2e8,coal=0x243137,
      steel=0xa7b0b0,brass=0xc6904b,sea=0x325951,clay=0xbf5e38,rubber=0x1e2526;
    function canvas(size,paint){
      const a=document.createElement('canvas');a.width=a.height=size;
      paint(a.getContext('2d'),size);
      const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
      t.wrapS=t.wrapT=T.RepeatWrapping;textures.push(t);return t;
    }
    function material(cls,options){
      const m=new cls(options);materials.push(m);return m;
    }
    function surface(map){
      return material(T.MeshLambertMaterial,{vertexColors:true,map:map||null});
    }
    const matte=surface();
    const grain=surface(canvas(256,(g,w)=>{
      g.fillStyle='#fffbf6';g.fillRect(0,0,w,w);
      for(let i=0;i<510;i++){
        const y=w*rand(),x=w*rand(),dy=rand()*6-3;
        g.strokeStyle='rgba(76,38,19,'+(.03+rand()*.16)+')';
        g.lineWidth=.25+rand()*.84;
        g.beginPath();g.moveTo(x-200,y);g.bezierCurveTo(x,y+dy,x+20,y+dy,x+220,y);g.stroke();
      }
    }));
    const plaster=surface(canvas(256,(g,w)=>{
      const img=g.createImageData(w,w);
      for(let i=0;i<img.data.length;i+=4){
        const c=234+rand()*21;img.data.set([c,c,c,255],i);
      }
      g.putImageData(img,0,0);
    }));
    const peg=surface(canvas(64,(g,w)=>{
      g.fillStyle='#f6ede6';g.fillRect(0,0,w,w);
      for(const [dy,c] of [[2,'#fff'],[0,'#1c2432'],[3,'#493f39']]){
        g.beginPath();g.arc(w/2,w/2+dy,6,0,pi*2);g.fillStyle=c;g.fill();
      }
    }));
    const soft=canvas(128,(g,w)=>{
      const a=g.createRadialGradient(w/2,w/2,1,w/2,w/2,w/2);
      for(const [s,v] of [[0,1],[.3,.77],[.6,.33],[1,0]])a.addColorStop(s,'rgba(255,255,255,'+v+')');
      g.fillStyle=a;g.fillRect(0,0,w,w);
    });
    const contactMap=canvas(128,(g,w)=>{
      const img=g.createImageData(w,w);
      for(let y=0;y<w;y++)for(let x=0;x<w;x++){
        const d=Math.min(x,y,w-1-x,w-1-y)/24;
        img.data.set([255,255,255,Math.round(255*Math.min(1,d*d))],(y*w+x)*4);
      }
      g.putImageData(img,0,0);
    });
    const occlusion=material(T.MeshBasicMaterial,{map:contactMap,transparent:true,opacity:.22,vertexColors:true,depthWrite:false});
    const shadow=material(T.MeshBasicMaterial,{map:soft,transparent:true,opacity:.43,vertexColors:true,depthWrite:false});
    // Координаты мелких предметов запекаются один раз. В кадре остаётся одна
    // сетка на материал и зону, а подвижные рычаги и лампы независимы.
    const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),round=new T.CylinderGeometry(1,1,1,12),
      tube=new T.CylinderGeometry(1,1,1,8),orb=new T.SphereGeometry(1,14,9),leaf=new T.IcosahedronGeometry(1);
    const bins=new Map(),normal=new T.Matrix3(),matrix=new T.Matrix4(),p=new V(),n=new V(),q=new T.Quaternion(),e=new T.Euler();
    const up=new V(0,1,0),c=new T.Color(),origin=[0,0,0];
    function shape(geo,x,y,z,w,h,d,color,mat=matte,rot=origin,id=''){
      let bin=bins.get(mat);
      if(!bin)bins.set(mat,bin=new Map());
      let data=bin.get(id);
      if(!data)bin.set(id,data={pos:[],norm:[],col:[],uv:[],idx:[]});
      if(rot.isQuaternion)q.copy(rot);else q.setFromEuler(e.set(...rot));
      matrix.makeRotationFromQuaternion(q).scale(p.set(w,h,d)).setPosition(x,y,z);
      normal.getNormalMatrix(matrix);
      const {position,normal:ns,uv}=geo.attributes,offset=data.pos.length/3;
      c.set(color);
      for(let i=0;i<position.count;i++){
        p.fromBufferAttribute(position,i).applyMatrix4(matrix);
        n.fromBufferAttribute(ns,i).applyNormalMatrix(normal);
        data.pos.push(p.x,p.y,p.z);data.norm.push(n.x,n.y,n.z);data.col.push(c.r,c.g,c.b);
        if(mat.map){
          let u=uv.getX(i),v=uv.getY(i);
          if(mat===peg||mat===plaster){
            const r=mat===peg?22:1.55;
            u=(Math.abs(n.x)>.5?p.z:p.x)*r;v=(Math.abs(n.y)>.5?p.z:p.y)*r;
          }else if(mat===grain){
            u*=Math.max(w,h,d)*.78;v*=.55;
          }
          data.uv.push(u,v);
        }
      }
      const arr=geo.index?.array;
      if(arr)for(let i=0;i<arr.length;i++)data.idx.push(offset+arr[i]);
      else for(let i=0;i<position.count;i++)data.idx.push(offset+i);
    }
    function add(geo,mat,id){
      const m=new T.Mesh(geo,mat);root.add(m);
      if(id)m.userData.simId=id;else m.raycast=()=>{};
      return m;
    }
    function flush(){
      for(const [mat,byId] of bins)for(const [id,b] of byId){
        const g=new T.BufferGeometry();
        const attr=(name,arr,size=3)=>g.setAttribute(name,new T.Float32BufferAttribute(arr,size));
        attr('position',b.pos);attr('normal',b.norm);attr('color',b.col);
        if(mat.map)attr('uv',b.uv,2);
        g.setIndex(b.idx);g.computeBoundingSphere();add(g,mat,id);
      }
      bins.clear();
    }
    function box(...a){shape(cube,...a);}
    function ball(...a){shape(orb,...a);}
    function wood(x,y,z,w,h,d,color=oak,angle=0){box(x,y,z,w,h,d,color,grain,[0,0,angle]);}
    function rod(a,b,r,color,id='',geo=tube){
      const dir=new V(...b).sub(new V(...a)),len=dir.length();
      if(len<.00001)return;
      const turn=new T.Quaternion().setFromUnitVectors(up,dir.normalize());
      shape(geo,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,color,matte,turn,id);
    }
    function disc(x,y,z,r,h,color,rot=origin,id=''){shape(round,x,y,z,r,h,r,color,matte,rot,id);}
    function occlude(x,y,z,w,h,floor=false){
      shape(plane,x,y,z,w,h,1,0x0d1523,occlusion,floor?[-half,0,0]:origin);
    }
    function shade(x,y,z,w,h,floor=false){
      shape(plane,x,y,z,w,h,1,0x151514,shadow,floor?[-half,0,0]:origin);
    }
    function bolt(x,y,z,id){
      disc(x,y,z,.0049,.0024,steel,[half,0,0],id);
      for(const angle of [.37,half+.37])box(x,y,z+.0013,.006,.0011,.0003,coal,matte,[0,0,angle],id);
    }
    root.add(new T.HemisphereLight(0xdbe7ff,0xb7b9b6,1.09));
    const key=new T.DirectionalLight(0xfff0d7,1.41),fill=new T.DirectionalLight(0xc9e2ff,.53);
    key.position.set(-3.6,4.16,4);fill.position.set(1,-.28,.55);root.add(key,fill);

    // Высокий потолок, два широких проёма и выход на террасу.
    box(-.43,1.5,-.06,7.16,3,.12,0xd7d8d1,plaster);
    box(-.43,1.5,4.66,7.16,3,.12,0xe2dfce,plaster);
    box(-.43,3.07,2.3,7.16,.14,4.68,0xdedbcf,plaster);
    box(-.43,-.034,2.3,7.16,.056,4.64,walnut);
    for(let i=0;i<26;i++){
      const dz=4.6/26,z=(i+.5)*dz;
      let x=-4;
      for(let j=0;j<4&&x<3.149;j++){
        const d=Math.min(j===0?.85+rand()*1.7:2.7+rand(),3.15-x);
        wood(x+d/2,-.01,z,d-.003,.02,dz-.0025,tint(0xbf926a,.81+rand()*.32));
        x+=d;
      }
    }
    for(const z of [.066,1.55,3.05,4.53])wood(-.44,2.936,z,7.19,.13,.115,oak);
    for(const z of [.022,4.578]){
      for(let i=0;i<44;i++)wood(-3.92+i*.1625,.478,z,.955,.159,.036,tint(0x436862,.91+rand()*.1),half);
      wood(-.43,.965,z,7.16,.06,.085,0x33564f);
      if(z<1){
        occlude(-.43,.938,.041,10.5,.143);
        occlude(-.43,.036,.041,10.5,.355);
        occlude(-.43,2.978,.002,10.5,.527);
        occlude(-.43,3.015,.002,10.5,.924);
        occlude(-.43,.002,.033,10.5,.443,true);
        occlude(-.43,.002,.018,10.5,.984,true);
      }wood(-.43,.053,z,7.16,.1,.08,0x2a403f);
      wood(-.43,.999,z,7.16,.014,.078,ash);
    }
    for(const x of [.83,3.13]){
      block(x,2.8,2.3,.14,.4,4.6);wood(x,2.75,2.3,.138,.294,4.6,0x98633e);
      wood(x,2.6,2.3,.16,.03,4.6,ash);
      for(const z of [.15,4.4]){
        block(x,1.305,z,.14,2.61,.28);
        occlude(x+.071,1.38,.001,.429,4.291);
        occlude(x+.034,1.38,.001,.284,4.291);
        occlude(x+.045,.51,.041,.315,1.721);
        occlude(x+.063,.003,z,.447,.864,true);wood(x,1.305,z,2.61,.14,.28,oak,half);wood(x,.07,z,.17,.14,.31,coal);
        wood(x,2.545,z,.173,.1,.31,0xc08651);
      }
    }
    box(-4.06,.53,2.3,.12,1.06,4.6,0xd6d7ce,plaster);box(-4.06,2.79,2.3,.12,.43,4.6,0xe6e5d5,plaster);
    for(const z of [.59,4.01])box(-4.06,1.75,z,.12,1.67,1.18,0xe6e5d5,plaster);
    wood(-3.966,1.045,2.3,.29,.068,2.47,ash);
    for(const y of [1.12,2.11,2.55])box(-4,y,2.3,.096,.064,2.3,ivory);
    for(const z of [1.19,1.93,2.67,3.41])box(-4,1.825,z,.091,1.49,.067,ivory);
    for(const x of [-3.9,-1.7,.74,2.91]){
      shade(x,.001,.1,3.14,.4,true);shade(x,.001,4.5,3.14,.4,true);
      shade(x,.035,.063,3,.2);shade(x,2.995,.126,3,.6);
    }
    flush();


    // Верстак. Слои рассеянной контактной тени не требуют карты теней на GPU.
    function plant(x,y,z,s=1){
      shade(x,y+.002,z,.57*s,.45*s,true);
      shape(new T.CylinderGeometry(.13,.095,.21,18),x,y+.105*s,z,s,s,s,clay);
      disc(x,y+.198*s,z,.143*s,.052*s,0xcc744b);disc(x,y+.224*s,z,.126*s,.005*s,walnut);
      for(let i=0;i<15;i++){
        const a=i*2.39,b=.85+rand()*.3,t=.318+rand()*.23;
        const u=Math.sin(a)*s*b,v=Math.cos(a)*s*b;
        rod([x,y+.2*s,z],[x+.12*u,y+t*s,z+.12*v],.004*s,sea);
        const angle=Math.atan2(u,v);
        shape(leaf,x+.157*u,y+(t+.022)*s,z+.157*v,.08*s,.021*s,.125*s,tint(0x538158,.69+rand()*.57),matte,[0,angle,0]);
      }
    }
    function drawer(x,y,z,w,h,color){
      wood(x,y,z,w,h,.036,color);box(x,y,z+.021,.122,.03,.01,coal);
      rod([x-.056,y,z+.04],[x+.056,y,z+.04],.009,brass);
      for(const dx of [-.047,.047])rod([x+dx,y,z+.022],[x+dx,y,z+.04],.007,brass);
    }
    function pegboard(){
      const x=-1.829,y=1.604;
      shade(x+.035,y-.043,.003,2.52,1.42);
      occlude(x+.069,y-.075,.002,2.812,1.534);
      occlude(x+.019,y-.019,.002,2.841,1.563);
      wood(x,y,.031,2.155,1.05,.059,0x714832);
      for(const dx of [-.999,1.033])occlude(x+dx,y,.078,.14,1.368);
      for(const dy of [-.472,.463])occlude(x,y+dy,.078,2.633,.131);
      box(x,y,.067,2.08,.981,.017,0x29615d,peg);
      for(const dy of [-.505,.505])wood(x,y+dy,.077,2.158,.048,.038,ash);
      for(const dx of [-1.052,1.052])wood(x+dx,y,.077,1.01,.047,.038,ash,half);
      // Молоток, киянка и угольник.
      for(const [u,height,head] of [[-2.551,.61,steel],[-2.25,.48,ash]]){
        shade(u+.018,1.611,.077,.156,height*1.5);
        occlude(u+.04,1.875,.079,.311,.175);
        occlude(u+.035,1.916-height/2,.079,.095,height*1.39);
        wood(u,1.938-height/2,.132,height,.045,.045,0xd18d4e,half);
        disc(u,1.892-height,.132,.029,.037,walnut);
        box(u,1.905,.132,.223,.122,.099,head);
        box(u,1.917,.187,.041,.045,.015,head===steel?coal:walnut);
        for(const dx of [-.052,.052])rod([u+dx,1.836,.08],[u+dx,1.836,.19],.008,brass);
      }
      occlude(-1.956,1.635,.079,.074,.79);
      occlude(-1.765,1.916,.079,.484,.098);
      occlude(-1.341,1.587,.079,.104,.783);
      occlude(-.981,1.547,.079,.206,.704);
      occlude(-1.725,1.554,.079,.487,.117);
      occlude(-2.256,1.131,.079,1.292,.117);
      wood(-1.973,1.675,.113,.615,.054,.037,0xb46337,half);
      box(-1.803,1.941,.108,.352,.062,.025,steel);
      for(let i=0;i<17;i++)box(-1.944+.018*i,1.965,.122,.002,i%5?.011:.022,.001,rubber);
      for(let i=0;i<4;i++){
        const u=-1.852+.084*i;
        shade(u+.012,1.55,.078,.104,.57);
        rod([u,1.335,.148],[u,1.59,.148],.008,steel);
        box(u,1.338,.148,.014+.005*i,.034,.018,steel);
        disc(u,1.69,.148,.025,.191,i%2?0xd98939:0xb74f30);
        disc(u,1.608,.148,.028,.03,coal);disc(u,1.788,.148,.026,.008,brass);
      }
      wood(-1.722,1.584,.178,.41,.057,.032,ash);
      // Ножовка и струбцины.
      wood(-1.371,1.631,.114,.571,.047,.038,oak,half);
      for(const y of [1.907,1.66]){
        box(-1.302,y,.123,.212,.049,.043,coal);
        if(y<1.8){
          disc(-1.221,y,.123,.016,.25,steel);disc(-1.221,y-.152,.123,.028,.114,clay);
        }
      }
      box(-1.008,1.571,.135,.142,.54,.014,steel,matte,[0,0,-.045]);
      for(let i=0;i<22;i++)box(-1.089+.0011*i,1.32+.022*i,.134,.016,.016,.013,steel,matte,[0,0,.8]);
      for(const y of [1.845,1.988])wood(-.974,y,.135,.215,.041,.045,oak,.095);
      wood(-1.056,1.912,.135,.044,.159,.044,oak);
      wood(-.881,1.922,.135,.043,.157,.046,oak,-.223);
      box(-1.008,1.861,.16,.135,.058,.021,walnut);
      for(const dx of [-.042,.042])bolt(-1.008+dx,1.86,.172);
      for(let i=0;i<7;i++){
        const u=-2.683+i*.146;
        disc(u,1.251,.139,.043,.112,i%3?steel:brass);
        disc(u,1.311,.139,.044,.017,coal);
      }
      wood(-2.307,1.175,.178,1.021,.04,.196,ash);
    }
    occlude(-1.868,.003,.502,3.447,1.622,true);occlude(-1.843,.003,.551,3.011,1.122,true);
    occlude(-1.883,.597,.042,3.21,1.188);
    shade(-1.877,.002,.491,3.83,1.82,true);shade(-1.899,.4,.042,3.59,1.7);
    for(const x of [-2.939,-.895])for(const z of [.138,.725]){
      wood(x,.424,z,.841,.101,.105,oak,half);box(x,.033,z,.109,.064,.112,coal);
      shade(x,.001,z,.42,.31,true);
    }
    for(let i=0;i<4;i++)wood(-1.915,.857,.125+.201*i,2.364,.086,.2,tint(ash,.87+rand()*.2));
    wood(-1.915,.774,.76,2.124,.081,.045,oak);wood(-1.915,.2,.447,2.014,.045,.584,oak);
    box(-1.347,.52,.423,.71,.605,.593,walnut);
    for(let i=0;i<3;i++)drawer(-1.347,.318+.2*i,.734,.694,.192,0xac713d);
    for(let i=0;i<2;i++){
      const y=.302+.168*i,x=-2.41+i*.017;
      box(x,y,.45,.706,.149,.46,i?0xbc6835:sea);box(x,y+.048,.45,.714,.012,.474,coal);
      box(x,y+.01,.69,.172,.07,.022,coal);box(x,y+.01,.704,.131,.042,.01,steel);
      for(const dx of [-.236,.236])box(x+dx,y+.047,.705,.052,.061,.022,steel);
    }
    pegboard();plant(-2.857,.901,.235,.714);
    // Тиски с воротком, рубанок, карандаш и лист с рабочим чертежом.
    occlude(-.952,.902,.736,.371,.329,true);
    shade(-.983,.901,.741,.49,.5,true);
    disc(-.99,.936,.713,.118,.068,0x295a68);
    box(-.99,1,.769,.142,.1,.325,sea);
    for(const z of [.731,.884]){
      box(-.99,1.049,z,.205,.135,.075,0x306575);box(-.99,1.114,z,.211,.028,.082,steel);
    }
    disc(-.99,1,.968,.036,.089,coal,[half,0,0]);
    rod([-.92,.864,1.002],[-1.058,1.135,1.002],.011,steel);
    for(const [x,y] of [[-.92,.864],[-1.058,1.135]])ball(x,y,1.002,.021,.021,.021,brass);
    wood(-2.431,.927,.539,.344,.048,.093,walnut);wood(-2.465,.967,.539,.165,.044,.085,oak);
    box(-2.455,1.006,.539,.019,.105,.073,steel,matte,[0,0,.64]);
    ball(-2.304,.998,.539,.037,.048,.037,walnut);shade(-2.412,.901,.54,.57,.29,true);
    box(-1.755,.904,.453,.535,.007,.385,ivory);
    for(let i=0;i<3;i++){
      for(const z of [.393,.51])box(-1.883+.139*i,.909,z,.091,.002,.003,0x5c7170);
      for(const dx of [-.045,.045])box(-1.883+.139*i+dx,.909,.452,.003,.002,.12,0x5c7170);
    }
    rod([-1.638,.919,.554],[-1.458,.919,.493],.006,clay);
    const sx=-2.147,sz=1.381;
    shade(sx,.003,sz,.942,.761,true);
    for(let i=0;i<4;i++){
      const a=i*half+.512,b=Math.cos(a),d=Math.sin(a);
      rod([sx+.209*b,.01,sz+.209*d],[sx+.116*b,.592,sz+.116*d],.024,coal);
    }
    shape(new T.TorusGeometry(.181,.012,6,24),sx,.183,sz,1,1,1,brass,matte,[half,0,0]);
    disc(sx,.613,sz,.195,.065,0xc58448);disc(sx,.647,sz,.185,.004,ash);
    for(let i=0;i<5;i++){
      const a=.12+i*.02;
      box(-3.646+i*.107,1.011,.388+i*.057,.127,2.05,.064,i%2?oak:ash,grain,[-a,0,.035]);
    }
    // Навесные полки и материал на задней стене.
    for(let j=0;j<4;j++){
      const y=.48+j*.5;
      wood(-2.1,y,4.345,3.41,.054,.45,ash);
      for(let i=0;i<5;i++){
        const x=-3.37+i*.62;
        if(j===3&&i%2)continue;
        box(x,y+.19,4.36,.497,.315,.38,[sea,0x9c663d,0xc3996c,0x728a7c][(j+i)%4]);
        box(x,y+.31,4.359,.51,.055,.403,walnut);box(x,y+.21,4.166,.149,.049,.01,ivory);
      }
    }
    for(const x of [-3.76,-.44])for(const z of [4.131,4.534])box(x,1.04,z,.044,2.08,.044,coal);
    flush();


    // Прихожая с часами и вешалкой.
    const clockFace=material(T.MeshLambertMaterial,{vertexColors:true,map:canvas(256,(g,w)=>{
      g.fillStyle='#fffcf0';g.fillRect(0,0,w,w);g.translate(w/2,w/2);
      g.fillStyle='#293e3b';g.textAlign='center';g.textBaseline='middle';g.font='600 25px Arial';
      for(let i=1;i<=12;i++){
        const a=i*pi/6;g.fillText(i,Math.sin(a)*97,-Math.cos(a)*97);
      }
      for(let i=0;i<60;i++){g.rotate(pi/30);g.fillRect(-1,-121,2,i%5?4:9);}
    })});
    const cx=2.094,cy=1.955;
    shade(cx+.025,cy-.024,.003,.794,.848);
    const rim=new T.CylinderGeometry(1,1,1,48);
    shape(rim,cx,cy,.048,.193,.072,.193,coal,matte,[half,0,0]);
    shape(new T.CircleGeometry(.177,48),cx,cy,.088,1,1,1,ivory,clockFace);
    rod([cx,cy,.09],[cx-.077,cy+.044,.09],.007,coal);
    rod([cx,cy,.093],[cx+.112,cy+.068,.093],.005,coal);
    rod([cx,cy,.097],[cx+.032,cy-.126,.097],.003,clay);
    disc(cx,cy,.098,.012,.008,brass,[half,0,0]);
    occlude(cx+.038,1.526,.002,1.539,.172);
    occlude(1.756,1.012,.003,.507,.617);
    occlude(2.428,1.168,.003,.672,.983);
    occlude(cx+.052,.004,.279,1.856,.892,true);
    occlude(cx+.031,.445,.042,1.897,.22);
    wood(cx,1.572,.036,1.171,.108,.056,oak);
    for(let i=0;i<5;i++){
      const x=1.665+i*.217;
      rod([x,1.558,.067],[x,1.596,.145],.011,brass);ball(x,1.596,.145,.019,.019,.019,coal);
    }
    for(const [x,color] of [[1.665,clay],[2.315,0x354148]]){
      const bag=x<2;
      if(bag){
        for(const a of [-1,1])rod([x,1.575,.134],[x+.117*a,1.266,.183],.014,walnut);
        box(x,1.079,.166,.305,.371,.086,0xd29951);box(x,1.212,.215,.298,.128,.045,color);
        box(x,1.143,.244,.034,.099,.009,walnut);
      }else{
        shape(new T.CylinderGeometry(.065,.181,.819,14),x,1.158,.155,1,1,.48,color);
        for(const a of [-1,1]){
          rod([x+.065*a,1.47,.16],[x+.194*a,.952,.17],.068,color,undefined,round);
          rod([x,1.562,.156],[x+.14*a,.759,.175],.023,0x48535e);
        }
      }
    }
    shade(cx,.001,.256,2,.866,true);shade(cx,.216,.054,1.94,.76);
    wood(cx,.475,.278,1.309,.065,.445,ash);
    for(const x of [1.525,2.638])for(const z of [.124,.429])box(x,.23,z,.053,.46,.066,coal);
    for(let i=0;i<5;i++)wood(cx,.138,.119+i*.081,1.117,.027,.059,oak);
    plant(2.566,.509,.221,.728);
    for(const x of [1.8,1.942]){
      ball(x,.221,.336,.062,.069,.156,walnut);disc(x,.267,.265,.068,.186,0x7d5036);
      disc(x,.361,.265,.071,.016,coal);
    }
    // Деревянная дверь в глубине прихожей.
    wood(1.97,1.13,4.505,1.314,2.26,.084,oak);
    for(const dx of [-.271,.271])for(const y of [.584,1.581])wood(1.97+dx,y,4.446,.444,.83,.052,0xb87f48);
    box(2.461,1.025,4.404,.075,.195,.054,coal);rod([2.462,1.046,4.355],[2.318,1.046,4.355],.018,brass);
    box(1.935,.006,3.717,1.51,.012,.758,sea);
    for(const z of [3.397,4.035])box(1.935,.013,z,1.5,.004,.021,ash);
    flush();

    // Терраса и сад. Декорации за окном рисуются отдельным общим пакетом.
    box(3.783,1.411,-.085,1.309,2.822,.15,0x383c3c);
    for(let i=0;i<23;i++)wood(3.785,.0615+i*.123,-.028,1.308,.119,.054,tint(0xa56643,.77+rand()*.3));
    wood(4.427,1.423,-.009,.096,2.846,.104,0x584336);
    box(3.767,2.85,.342,1.78,.127,1.085,coal);
    for(let i=0;i<22;i++)wood(4.116,-.024,(i+.5)*4.6/22,1.925,.048,4.6/22-.004,tint(0xad8459,.79+rand()*.39));
    box(4.111,-.133,2.3,1.931,.211,4.59,0x604635);
    box(6,-.243,2,47,.125,45,0x6a8a47,plaster);
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)
      box(5.411+i*.724,-.161,1.003+j*.853,.696,.085,.809,tint(0xa6a08b,.85+rand()*.3),plaster);
    for(const z of [.283,4.23]){
      for(let i=0;i<2;i++)wood(5.711,.048,z+i*.42,2.014,.337,.057,0x885738);
      for(const x of [4.726,6.693])wood(x,.044,z+.21,.066,.358,.503,oak);
      for(let i=0;i<7;i++){
        const x=4.881+i*.27;
        shape(leaf,x,.292,z+.179,.218,.2+rand()*.28,.243,tint(0x567838,.71+rand()*.66));
        for(let j=0;j<4;j++)shape(leaf,x+rand()*.194,.426+rand()*.196,z+.212+.088*rand(),.05,.043,.041,j%2?ivory:0xe98e36);
      }
    }
    function pine(x,z,s){
      disc(x,1.17*s,z,.099*s,2.543*s,walnut);
      const green=tint(0x335649,.81+rand()*.52);
      for(let i=0;i<4;i++){
        const y=(1.15+.625*i)*s,r=(1.09-.172*i)*s;
        shape(new T.ConeGeometry(r,1.684*s,8),x,y,z,1,1,1,tint(green,1+.12*i),matte,[0,i*.8,0]);
      }
    }
    for(let i=0;i<31;i++){
      const a=i*2*pi/31,r=8.5+rand()*2.9;
      pine(Math.cos(a)*r+2,2+Math.sin(a)*r,1+rand()*1.14);
    }
    for(let i=0;i<55;i++){
      const z=4.8-i*.167;
      wood(8.43,.723,z,.043,1.947,.147,tint(0x87674e,.81+rand()*.31));
      wood(4.6+i*.167,.578,-2.841,.147,1.522,.042,tint(0xa57951,.8+rand()*.28));
    }
    for(const y of [.443,1.252]){
      wood(8.395,y,.223,.071,.097,9.384,walnut);wood(9.113,y,-2.81,9.247,.097,.099,oak);
    }
    for(const [x,z] of [[7.483,4.281],[6.152,-1.774],[-5.65,1.11]]){
      rod([x,-.15,z],[x+.292,3.8,z],.108,0xe2ddd1);
      for(let i=0;i<24;i++){
        const a=i*2.39,y=1.2+rand()*2.891;
        const u=x+.217+Math.sin(a)*.95,v=z+Math.cos(a)*.96;
        if(i%2)rod([x+.187,y-.885,z],[u,y+.579,v],.028,walnut);
        shape(leaf,u,y+.733,v,.632,.82,.795,tint(0x789348,.61+rand()*.82));
      }
    }
    flush();


    // Чёрная оболочка и крепёж. Одна геометрия на участок, без сборки новых
    // мешей при переключениях. Дуга по углу скругляет и оболочку, и подсветку.
    const clip=0x9ca3a4,wireRadius=.0084,live=0xffad32,current=0x52dfda,danger=0xfa554b;
    const strapProfile=new T.Shape();
    strapProfile.moveTo(-.0115,-.023);
    strapProfile.lineTo(-.0115,0);
    strapProfile.absarc(0,0,.0115,pi,0,true);
    strapProfile.lineTo(.0115,-.009);strapProfile.lineTo(.023,-.01);
    strapProfile.lineTo(.023,-.023);strapProfile.lineTo(.0081,-.023);
    strapProfile.lineTo(.0081,0);strapProfile.absarc(0,0,.0081,0,pi,false);
    strapProfile.lineTo(-.0081,-.023);strapProfile.closePath();
    const strap=new T.ExtrudeGeometry(strapProfile,{depth:.012,steps:1,curveSegments:5,
      bevelSize:.0004,bevelThickness:.0005,bevelSegments:1}).translate(0,0,-.006);
    function saddle(p,d,id){
      const out=p.y>2.936?new V(0,-1,0):new V(0,0,1);
      const axis=out.clone().cross(d),spin=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(axis,out,d));
      const u=p.clone().addScaledVector(axis,.0165).addScaledVector(out,-.0091);
      shape(strap,p.x,p.y,p.z,1,1,1,0x939b9c,matte,spin,id);
      const cap=new T.Quaternion().setFromUnitVectors(up,out);
      shape(round,u.x,u.y,u.z,.004,.002,.004,0xc0c7ca,matte,cap,id);
      u.addScaledVector(out,.0011);
      shape(cube,u.x,u.y,u.z,.005,.0004,.001,coal,matte,spin,id);
      shape(cube,u.x,u.y,u.z,.001,.0004,.005,coal,matte,spin,id);
    }
    function jacket(points){
      const sides=16,verts=[],normals=[],colors=[],indices=[];
      const normal=new V(),a=new V(0,0,1),b=new V(),t=new V(),sun=key.position.clone().normalize();
      for(let j=0;j<points.length;j++){
        const p=points[j];
        t.subVectors(points[j+1]||p,points[j-1]||p).normalize();
        if(Math.abs(a.dot(t))>.995)a.set(0,1,0);
        b.crossVectors(t,a).normalize();
        a.crossVectors(b,t).normalize();
        for(let i=0;i<sides;i++){
          const angle=2*pi*i/sides;
          normal.copy(a).multiplyScalar(Math.cos(angle)).addScaledVector(b,Math.sin(angle));
          const radius=wireRadius;
          verts.push(p.x+normal.x*radius,p.y+normal.y*radius,p.z+normal.z*radius);
          normals.push(normal.x,normal.y,normal.z);
          const f=.006+.022*Math.pow(Math.max(0,normal.dot(sun)),4);
          colors.push(f,f*1.18,f*1.37);
          if(!j)continue;
          const k=j*sides+i,l=j*sides+(i+1)%sides;
          indices.push(k-sides,l-sides,k,k,l-sides,l);
        }
      }
      const g=new T.BufferGeometry();
      for(const [name,arr] of [['position',verts],['normal',normals],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3));
      g.setIndex(indices);return g;
    }
    function path(nodes,id){
      const src=nodes.map(p=>new V(...p)),smooth=[src[0]];
      for(let i=1;i<src.length-1;i++){
        const a=src[i-1],p=src[i],b=src[i+1];
        const d=Math.min(.072,p.distanceTo(a)*.38,p.distanceTo(b)*.38);
        const first=p.clone().lerp(a,d/p.distanceTo(a)),last=p.clone().lerp(b,d/p.distanceTo(b));
        smooth.push(...new T.QuadraticBezierCurve3(first,p,last).getPoints(4));
      }
      smooth.push(src.at(-1));
      const mat=material(T.MeshPhongMaterial,{vertexColors:true,specular:0x555f69,shininess:47});
      // Кабель и его крепёж открывают узел линии, переключается только клавиша.
      const junction='J'+id.slice(1);
      const mesh=add(jacket(smooth),mat,junction);
      mesh.name='Кабель '+id;mesh.userData.section=id;
      for(let i=1;i<nodes.length;i++){
        const a=nodes[i-1],b=nodes[i];
        if(a[2]<.036&&b[2]<.036){
          const w=Math.abs(a[0]-b[0]),h=Math.abs(a[1]-b[1]);
          if(w>.133||h>.133){
            const x=(a[0]+b[0])/2+.015,y=(a[1]+b[1])/2-.019;
            occlude(x,y,.002,w*1.24+.029,h*1.24+.029);
          }
        }
        const va=src[i-1],vb=src[i],len=va.distanceTo(vb);
        const count=Math.floor(len/.32);
        for(let j=0;j<count;j++){
          const p=va.clone().lerp(vb,(j+.5)/count);
          if((p.z<.04||p.y>2.936)&&Math.abs(p.x-.83)>.09&&Math.abs(p.x-3.13)>.09)
            saddle(p,vb.clone().sub(va).normalize(),junction);
        }
      }
      routes.push({id,mat});
    }
    function pin(x,y,z,id){
      const mark=add(new T.TorusGeometry(.0265,.005,7,24),
        material(T.MeshBasicMaterial,{color:live}),id);
      mark.position.set(x,y,z);return mark;
    }
    function lamp(i,x,y,z,id){
      const reflector=material(T.MeshLambertMaterial,{color:0xbec5bd,emissive:0x000000});
      let bulb,lightY=y-.182,lightZ=z;
      if(i===0){
        // Подвесной эмалированный светильник с завальцованным краем.
        disc(x,2.969,z,.086,.061,coal,origin,id);

        disc(x,y+.195,z,.053,.166,coal,origin,id);
        disc(x,y+.24,z,.057,.024,brass,origin,id);
        const sk=[0,.052,.075,.09,.116,.153,.207,.251,.26].map((r,k)=>new T.Vector2(r,[.151,.151,.133,.107,.079,.047,.021,.006,0][k])).reverse();
        shape(new T.LatheGeometry(sk,40),x,y,z,1,1,1,sea,matte,origin,id);
        shape(new T.TorusGeometry(.255,.009,8,36),x,y,z,1,1,1,brass,matte,[half,0,0],id);
        bulb=add(new T.SphereGeometry(1,32,9,0,2*pi,half,half),reflector,id);bulb.scale.set(.247,.081,.247);
        lightZ=z+.017;
      }else if(i===1){
        disc(x,2.97,z,.105,.06,coal,origin,id);
        disc(x,y+.194,z,.016,.063,brass,origin,id);
        disc(x,y+.146,z,.073,.051,coal,origin,id);
        bulb=add(new T.SphereGeometry(.158,28,18),reflector,id);
        shape(new T.TorusGeometry(.157,.005,8,32),x,y,z,1,1,1,brass,matte,[half,0,0],id);
        lightY=y-.211;
      }else{
        box(x,y,.052,.237,.399,.102,coal,matte,origin,id);
        for(const dy of [-.163,.163])box(x,y+dy,.141,.247,.067,.138,coal,matte,origin,id);
        for(const dx of [-.106,.106])box(x+dx,y,.191,.018,.336,.02,coal,matte,origin,id);
        for(const dy of [-.047,.047])box(x,y+dy,.191,.223,.009,.017,coal,matte,origin,id);
        bulb=add(new T.BoxGeometry(.204,.285,.109),reflector,id);lightZ=.396;
      }
      bulb.position.set(x,y,z);
      const light=new T.PointLight(0xffcb82,0,i===0?3.68:3.26,1.67);
      light.position.set(x,lightY,lightZ);root.add(light);
      const halo=new T.Sprite(material(T.SpriteMaterial,{map:soft,color:0xffcc75,opacity:.39,depthWrite:false,blending:T.AdditiveBlending}));
      halo.position.set(x,y-(i===0?.049:0),z+(i===0?.284:i===1?.219:.117));
      halo.scale.setScalar(i===0?1.64:1.101);halo.raycast=()=>{};root.add(halo);
      return {reflector,light,halo};
    }
    function housing(w,h,d,r){
      const shape=new T.Shape(),a=w/2-r,b=h/2-r;
      const bevel=Math.min(.002,r*.44,d*.22);
      for(let j=0;j<4;j++)shape.absarc(j===1||j===2?-a:a,j>1?-b:b,r-bevel,j*half,(j+1)*half,false);
      shape.closePath();
      return new T.ExtrudeGeometry(shape,{curveSegments:3,steps:1,depth:d-2*bevel,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel})
        .translate(0,0,bevel-d/2);
    }
    const baseJ=housing(.133,.133,.046,.017),sealJ=housing(.133,.133,.004,.014),coverJ=housing(.14,.14,.012,.017);
    const baseS=housing(.109,.116,.041,.015),sealS=housing(.085,.091,.006,.008),coverS=housing(.114,.122,.021,.015);
    const keyS=housing(.077,.084,.013,.008);
    function contact(i,x,sy,jy){
      const S='S'+(i+1),H='H'+(i+1),J='J'+(i+1);
      const L=[[-1.765,2.191,.873],[2.051,2.42,.819],[3.768,2.071,.133]][i];
      points[S]=[x,sy,.076];points[J]=[x,jy,.061];points[H]=L.slice();
      views[S]={eye:[x-.194,sy+.074,.434],target:points[S]};
      views[J]={eye:[x-.074,jy-.093,.652],target:points[J]};
      views[H]={eye:[L[0]+.087,L[1]-.291,L[2]+1.13],target:L};
      path([[x,jy,.023],[x,sy,.023]],S);
      // Коробка, уплотнения, крышка на четырёх винтах.
      occlude(x+.031,jy-.041,.004,.201,.194);occlude(x+.023,jy-.026,.004,.181,.173);
      occlude(x+.033,sy-.037,.004,.152,.168);occlude(x+.017,sy-.023,.004,.172,.181);
      shade(x+.011,jy-.016,.002,.259,.259);
      const sockets=i===0?[[-.066,0],[.066,.024],[.066,-.029],[0,-.066],[.036,-.066]]:
        i===1?[[-.066,.024],[-.066,-.029],[.066,0],[.066,-.029],[0,-.066]]:
          [[-.066,0],[.066,0],[0,-.066]];
      for(const [a,b] of sockets){
        disc(x+a,jy+b,.023,.013,.036,0x899691,[0,0,b===-.066?0:half],J);
      }
      shape(baseJ,x,jy,.023,1,1,1,0x94a2a3,matte,origin,J);
      shape(sealJ,x,jy,.047,1,1,1,coal,matte,origin,J);
      shape(coverJ,x,jy,.055,1,1,1,0xd1d7d2,matte,origin,J);
      box(x,jy,.061,.099,.098,.002,0xbec5c1,matte,origin,J);
      for(const a of [-.055,.055])for(const b of [-.055,.055])bolt(x+a,jy+b,.062,J);
      // Поверхностный выключатель, вращается только клавиша.
      shade(x+.009,sy-.018,.002,.223,.217);
      disc(x,sy+.056,.023,.016,.034,clip,origin,S);
      shape(baseS,x,sy,.021,1,1,1,0x404f51,matte,origin,S);
      shape(coverS,x,sy,.047,1,1,1,ivory,matte,origin,S);
      shape(sealS,x,sy,.057,1,1,1,rubber,matte,origin,S);
      for(const a of [-.05,.05])bolt(x+a,sy,.058,S);
      const rocker=new T.Group();rocker.position.set(x,sy,.065);root.add(rocker);
      const front=add(keyS,material(T.MeshPhongMaterial,{color:0xf9f6ec,specular:0x474131,shininess:24}),S);
      const bar=add(new T.BoxGeometry(.006,.013,.0011),material(T.MeshLambertMaterial,{color:sea}),S);
      const circle=add(new T.TorusGeometry(.0052,.0014,6,16),bar.material,S);
      bar.position.set(0,.023,.0068);circle.position.set(0,-.023,.0068);
      rocker.add(front,bar,circle);
      const [lx,ly,lz]=L;
      if(i<2){
        const dx=(i?-1:1)*.059;
        path([[x,jy,.023],[lx+dx,jy,.023],[lx+dx*.32,jy+.011,.023],[lx,jy+.059,.023],[lx,2.806,.023],[lx,2.835,.037],[lx,2.849,.066],[lx,2.849,.121],[lx,2.862,.158],[lx,2.94,.163],[lx,2.967,.179],[lx,2.977,.202],[lx,2.977,lz],[lx,ly+.157,lz]],H);
      }else path([[x,jy,.023],[lx-.074,jy,.023],[lx-.022,jy-.014,.023],[lx,jy-.058,.023],[lx,ly,.023]],H);
      const hit=material(T.MeshBasicMaterial,{colorWrite:false,depthWrite:false,transparent:true});
      // Увеличенная цель остаётся прозрачной при подлёте, срабатывает на касание.
      for(const ref of [S,H,J]){
        const d=ref===H?.419:ref===S?.215:.205;
        const proxy=add(new T.BoxGeometry(d,d,ref===H?.218:.042),hit,ref);proxy.position.set(...points[ref]);
      }
      const entry=pin(x,sy+.067,.07,S),fault=pin(x+.038,jy+.033,.072,J);
      fault.material.color.setHex(danger);
      fixtures.push({rocker,entry,fault,...lamp(i,lx,ly,lz,H)});
    }
    disc(0,1.651,.023,.014,.026,clip,origin,'panel');
    occlude(.052,1.455,.001,.219,.391);occlude(.034,1.477,.001,.276,.373);
    shade(.053,1.446,.001,.402,.534);
    contact(0,-.48,1.223,2.38);contact(1,1.229,1.223,2.38);contact(2,2.879,1.223,2.351);
    path([[-.48,2.404,.023],[1.229,2.404,.023]],'J2');
    path([[-.48,2.351,.023],[2.879,2.351,.023]],'J3');
    flush();
    function update({lamps=[],switches=[],highlight=[],energy='normal',lines=[],feedAt={},appliances=null}={}){
      move(appliances);
      const ids=new Set(highlight),tones={};
      const mode=energy==='danger'||energy==='flow';
      for(let i=0;i<fixtures.length;i++){
        const {light,halo,reflector,rocker,entry,fault}=fixtures[i],lit=!!lamps[i];
        rocker.rotation.x=switches[i]?-.214:.214;
        light.intensity=lit?[2.795,1.713,1.201][i]:0;halo.visible=lit;
        reflector.emissive.setHex(lit?0xffdda1:0x000000);
        reflector.color.setHex(lit?0x996c24:0xbac1bc);
        const S='S'+(i+1),H='H'+(i+1),J='J'+(i+1);
        if(ids.has(S)||ids.has(H))ids.add(J);
        // Питание до клавиши не зависит от того, замкнута ли она. За ней
        // ищем все реальные нагрузки, в том числе из других помещений.
        const h=lines.find(l=>l.id===H),loads=lines.filter(l=>l.switchId===S&&!l.unknown);
        const fed=feedAt[S]===true;
        const flow=loads.some(l=>l.on),valid=h&&!h.unknown;
        const broken=valid&&(!h.pe||(h.phase&&!h.neutral));
        const sourceFault=loads.some(l=>l.phase&&!l.neutral);
        if(energy==='flow'){
          tones[H]=valid&&(h.on?current:h.phase?live:0);
          tones[S]=flow?current:fed?live:0;
          tones[J]=(flow||(valid&&h.on))?current:(fed||tones[H])?live:0;
        }else if(energy==='danger'){
          tones[H]=broken?danger:valid&&h.phase?live:0;
          tones[S]=sourceFault?danger:fed?live:0;
          tones[J]=broken||sourceFault?danger:fed||tones[H]?live:0;
        }
        entry.visible=energy==='danger'&&fed;
        fault.visible=energy==='danger'&&broken;
      }
      for(const {id,mat} of routes){
        mat.emissive.setHex(mode?(tones[id]||0):ids.has(id)?0xd77806:0);
      }
    }
    function dispose(){
      bench?.dispose();bench=null;
      const shapes=new Set();
      root.traverse(m=>{if(m.isMesh)shapes.add(m.geometry);});
      for(const geo of shapes)geo.dispose();
      for(const mat of materials)mat.dispose();
      for(const t of textures){t.dispose();t.image.width=t.image.height=1;}
      root.removeFromParent();
    }
    update();return {root,points,views,update,dispose,visible,obstacles,move,step:time=>bench?.step(time)??false};
  };
})();
