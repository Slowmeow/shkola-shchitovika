/* Корпуса и механика приборов учебных стендов. Геометрию стекла,
   надписи, шкалы, цифровые показания и анимацию задаёт сам экспонат.
   Условные формы поясняют компоновку, а не идентифицируют модель. */
(function(){
  'use strict';
  const S=window.SHK, pi=Math.PI, both=[-1,1];
  const ivory=0xefece0, pearl=0xd5dad6, pewter=0x9ca8a9, steel=0x829399,
        silver=0xcad3d4, chrome=0xe0e7e5, nickel=0x5a707b, grey=0x627884,
        slate=0x394d5b, cover=0x283942, ink=0x14232a, rubber=0x232e32,
        amber=0xe09b35, brass=0xbc8746, teal=0x247975;
  const metal=new Set([steel,chrome,nickel,silver,brass]);
  const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i*2*pi/n,i);};

  function mould(b){
    const layers=new Map(),T=b.T;
    let host,stock;
    function on(object){
      host=object;
      if(!layers.has(host))layers.set(host,new Map());
      stock=layers.get(host);
    }
    function batch(c){
      if(!stock.has(c))stock.set(c,{xyz:[],tri:[]});
      return stock.get(c);
    }
    function end(c,a){
      const {xyz,tri}=batch(c),k=xyz.length/3;
      for(const v of a)xyz.push(...v);
      for(let j=2;j<a.length;j++)tri.push(k,k+j-1,k+j);
    }
    function band(c,a,d,flat=false){
      const n=a.length,{xyz,tri}=batch(c),k=xyz.length/3;
      if(flat){
        for(let i=0;i<n;i++)end(c,[a[i],a[(i+1)%n],d[(i+1)%n],d[i]]);
        return;
      }
      for(const v of a)xyz.push(...v);
      for(const v of d)xyz.push(...v);
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        tri.push(k+i,k+j,k+j+n,k+i,k+j+n,k+i+n);
      }
    }
    function rect(x,y,z,w,h,r){
      const pts=[];
      r=Math.min(w*.49,h*.49,r);
      for(let j=0;j<4;j++){
        const dx=(j===0||j===3?1:-1)*(w/2-r),dy=(j<2?1:-1)*(h/2-r);
        if(!r)pts.push([x+dx,y+dy,z]);
        else for(let i=0;i<=3;i++)pts.push([x+dx+r*Math.cos((3*j+i)*pi/6),
          y+dy+r*Math.sin((3*j+i)*pi/6),z]);
      }
      return pts;
    }
    // Наружная панель с фаской, утопленная накладка и рамка с пустым окном.
    function panel(c,x,y,z,w,h,d,r=0,lip=0){
      const a=rect(x,y,z-d,w,h,r),q=rect(x,y,z-lip,w,h,r);
      band(c,a,q,!r);end(c,a.reverse());
      if(!lip)return end(c,q);
      const f=rect(x,y,z,w-2*lip,h-2*lip,r ? Math.max(r-lip,.15) : 0);
      band(c,q,f,!r);end(c,f);
    }
    function frame(c,x,y,z,w,h,r,border,d,shade=cover){
      const outline=(k,hz)=>rect(x,y,hz,w-2*k,h-2*k,Math.max(.18,r-k));
      const q=outline(0,z-d*.44),f=outline(border*.26,z);
      const a=outline(border*.8,z),hole=outline(border,z-d*.44);
      band(shade,outline(0,z-d),q);band(c,q,f);band(c,f,a);band(shade,a,hole);
      band(shade,hole,outline(border,z-d));
    }
    function loop(x,y,z,r,n){
      const p=[];
      each(n,a=>p.push([x+r*Math.cos(a),y+r*Math.sin(a),z]));
      return p;
    }
    function turn(x,y,z,profile,n=32){
      const circle=([r,h])=>loop(x,y,z+h,r,n);
      let prev=circle(profile[0]);
      for(let j=1;j<profile.length;j++){
        const q=circle(profile[j]);
        band(profile[j][2],prev,q,n<=8);prev=q;
      }
    }
    function lip(x,y,z,r,w,h,c=steel,n=32){
      turn(x,y,z,[[r,-h],[r,-h*.31,c],[r-.22*w,0,c],[r-w*.76,0,c],
        [r-w,-h*.4,cover],[r-w,-h,cover]],n);
    }
    function screw(x,y,z,r=2.3){
      if(S.fastener)S.fastener(b,host,x,y,z,r,'bas');
      else{
        const a=loop(x,y,z-r*.18,r,12),q=loop(x,y,z+r*.56,r,12);
        band(steel,a,q);end(silver,q);panel(ink,x,y,z+r*.61,1.4*r,.31*r,.1);
      }
    }
    function corners(x,y,z,w,h,r){
      for(const s of both)for(const k of both)screw(x+s*w/2,y+k*h/2,z,r);
    }
    // Утопленные боковины между загибами передней и задней крышек.
    // Внешний размер и опорные плоскости равны старому сплошному корпусу.
    function shell(c,x,y,z,w,h,d,r){
      const gap=c===ivory?pewter:cover,back=z-d/2,front=z+d/2;
      const row=(distance,offset)=>rect(x,y,distance,w-offset*2,h-offset*2,r-offset);
      const rings=[[back,2.1,c],[back+1.91,0,c],[back+4.83,0,c],
        [back+5.52,.68,gap],[back+6.6,.68,gap],[back+7.13,.53,c],
        [front-8,.53,c],[front-7.5,.9,gap],[front-6.57,.9,gap],
        [front-5.8,0,c],[front-1.6,0,c],[front,1.58,c]];
      let a=row(...rings[0]);end(c,a.slice().reverse());
      for(const [hz,width,color] of rings.slice(1)){
        const q=row(hz,width);band(color,a,q);a=q;
      }
      end(c,a);
    }
    // Прямые вентиляционные щели в боковой стенке с теневой кромкой.
    function vents(x,y,z,n,pitch,width,s){
      for(let j=0;j<n;j++){
        const h=y+pitch*(j-(n-1)*.5),p=(u,v,q)=>[x+q*s,h+v,z-s*u];
        const w=width*.5,a=pitch*.18;
        end(ink,[p(-w,-a,.14),p(w,-a,.14),p(w,a,.14),p(-w,a,.14)]);
        end(nickel,[p(-w,-a,.17),p(w,-a,.17),p(w,-a*.5,.34),p(-w,-a*.5,.34)]);
      }
    }
    function grille(x,y,z,n,pitch,w,side=false){
      for(let j=0;j<n;j++){
        const d=pitch*(j-(n-1)*.5);
        if(side){
          panel(ink,x+d,y,z,pitch*.42,w,.8,.69);
          panel(slate,x+d-.34,y,z+.23,.55,w-1,.38);
        }else{
          panel(ink,x,y+d,z,w,pitch*.48,.86,.84);
          panel(steel,x,y+d-pitch*.19,z+.27,w-1,.57,.45);
        }
      }
    }
    // Верхнее кольцо и накатка следуют за осью исходной ручки.
    // Сама риска остаётся на прежней высоте и не дублируется.
    function grip(parent,r,back,top){
      on(parent);
      const teeth=r>22?36:24;
      const row=(height,shape)=>{
        const v=[];
        each(teeth,a=>{
          for(const [f,k] of [[0,0],[.22,1],[.6,1],[.83,0]]){
            const u=a+f*2*pi/teeth,d=r+.13+shape*k;
            v.push([d*Math.cos(u),d*Math.sin(u),height]);
          }
        });return v;
      };
      const a=row(back,.16),b=row(back+1.23,r*.068),c=row(top-1.6,r*.068),d=row(top-.54,.16);
      band(cover,a,b);band(rubber,b,c,true);band(cover,c,d);
      turn(0,0,top,[[r+.29,-.61],[r*.95,0,nickel],[r*.86,0,steel],[r*.832,-.57,cover],
        [r*.815,-1.23,cover]]);
    }
    function jack(x,y,z,r){
      lip(x,y,z,r,r*.18,1.96,nickel,6);
      lip(x,y,z+.65,r*.82,r*.13,2.1,silver,20);
    }
    function led(x,y,z,r){lip(x,y,z,r+2.6,1.47,1.4,steel,20);}
    function curve(points,r,c){
      const shape=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),
        points.length-1,r,6,false);
      const {xyz,tri}=batch(c),k=xyz.length/3,indices=shape.index.array;
      xyz.push(...shape.attributes.position.array);
      for(const i of indices)tri.push(k+i);
      shape.dispose();
    }
    function result(){
      for(const [g,palette] of layers)for(const [color,{xyz,tri}] of palette){
        const shape=new T.BufferGeometry();
        shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        shape.setIndex(tri);shape.computeVertexNormals();
        const bright=metal.has(color);
        const m=new T.MeshStandardMaterial({color,roughness:bright ? .38 : .55,metalness:bright ? .4 : .05});
        const o=new T.Mesh(shape,m);
        o.castShadow=o.receiveShadow=true;o.name='Механика панели';g.add(o);
      }
    }
    return {on,panel,shell,frame,turn,lip,screw,corners,vents,grille,grip,jack,led,curve,result};
  }

  function timer(t,{meter,timer,dial}){
    const {on,frame,panel,lip,grip,vents}=t;
    on(meter);
    t.shell(grey,116,0,-3,142,215,75,9.5);
    frame(pewter,116,0,43.84,136.8,209,5,1.82,1.7,slate);
    frame(slate,116,53,44.1,137,51,5,2.4,2.1,ink);
    panel(pewter,116,-55,43.78,122,.78,.62);
    panel(pewter,116,1,43.78,122,.78,.62);
    panel(nickel,116,86,44.2,68,1.35,1.2,.52);
    for(const s of both)vents(116+s*70.47,-31,-4,8,7.3,36,s);
    on(timer);
    // Распорка между лицевой панелью и съёмной ручкой.
    lip(76,-26,48.46,21,5.3,5.5,pewter);
    frame(nickel,139,-26,46.21,83,43,4,2.6,3.54,slate);
    grip(dial,17,-4.75,7.55);
  }

  function recorder(t,{body,display,controls,dial,three}){
    const {on,frame,panel,lip,grip,jack,vents,screw}=t;
    on(body);
    t.shell(0x50687a,0,0,-12,408,231,96,10);
    frame(nickel,0,0,45.9,399,222,5,1.77,1.8,slate);
    // Левый бок охлаждения, правый уже прорезан на исходном макете.
    vents(-203.47,18,-10,9,11,54,-1);
    panel(nickel,77,0,45.91,1.45,203,1);
    panel(chrome,78.5,0,45.83,.87,202,.84);
    for(const s of both){
      // Две накладки за пределами графика и подписи «Период».
      panel(rubber,157*s,-119,38.69,44,3.2,2,.73,.47);
    }
    on(display);
    frame(nickel,-60,3,54.1,261,173,6.6,4.52,6,cover);
    frame(ink,-60,3,55.23,251,163,3.7,3.4,2.9,slate);
    // Болты снаружи поля графика, вне траектории метки и сетки.
    for(const s of both)for(const k of both)screw(-60+s*126.1,3+k*81.6,53.35,1.73);
    on(controls);
    if(three){
      for(const [x,y] of [[137,76],[174,12],[100,12],[137,33]]){
        jack(x,y,48.1,11.3);
        lip(x,y,61.05,7.26,1.2,1.96,nickel,24);
      }
      frame(steel,135,-39,48.05,119,45,5,2.5,3.15,slate);
    }else{
      lip(134,3,50.77,34,4.4,5.9,slate,40);
      lip(134,3,52.61,32.28,1.93,2.6,steel,40);
      for(const x of [110,158]){
        jack(x,-65,48.8,16.9);
        lip(x,-65,60.76,11.45,1.56,2,slate,24);
      }
      grip(dial,29,-5.7,7.73);
    }
  }

  function analyser(t,{meter,dial}){
    const {on,frame,lip,screw,panel,vents,grip}=t;
    on(meter);
    t.shell(0xe89035,119,0,-5,153,190,78,10);
    // Накладки не входят в область двух синхронных дисплеев.
    frame(cover,119,0,40.5,141,171,8.5,2.8,4,ink);
    frame(amber,119,0,34.4,147,184,8,2.43,4.3,slate);
    for(const s of both){
      panel(cover,119+72*s,0,33.85,4,113,7.4,1.5,.67);
      for(const k of both)panel(rubber,119+s*64,k*89,34.33,15,7.4,6.45,2.6,1);
      screw(119+56*s,-66,40.2,2.81);
      vents(119+s*75.97,26,-6,8,7,34,s);
    }
    lip(119,-61,42,21,4.6,2.7,nickel);
    grip(dial,16,-4.76,7.57);
  }

  // Резистивный образец в разрезе. Одна винтовая намотка соединяет
  // две обоймы. Проходящей напрямую от вывода до вывода перемычки нет.
  function wirewound(t,{resistor:g,len,turns}){
    const {on,curve,panel,screw}=t;
    on(g);
    const offset=len/2-5,r=15.01,pts=[];
    for(let i=0;i<=turns*18;i++){
      const a=i/18*2*pi;
      pts.push([-offset+2*offset*i/(turns*18),r*Math.sin(a),r*Math.cos(a)]);
    }
    pts.unshift([-offset-3,0,r]);pts.push([offset+3,0,r]);
    curve(pts,1.12,0x93603d);
    for(const s of both){
      const x=s*len/2;
      panel(nickel,x,0,17.4,8.52,10,7,1.6,.47);
      screw(x,0,17.66,2.34);
      panel(pewter,x,-7,-13,15,12,23,2,1.23);
      panel(nickel,x,-10,-31.9,22,18,4,2.34,1.2);
      screw(x,-15,-31.9,1.76);
    }
    panel(slate,0,-33,15.93,86,24,4.7,3,1.27);
    for(const s of both)panel(steel,s*31,-33,12.69,3.8,14,47.73,1.4);
  }
  function bridge(t,{resistor,len}){
    const {on,panel,frame,screw,lip}=t;
    on(resistor);
    // Сзади гильза панельного индикатора доходит до общего щита.
    panel(slate,0,50,1.8,91.4,30.9,36.8,3,1.3);
    frame(nickel,0,50,6.8,103,39,4,4.56,8.1,cover);
    for(const s of both){
      screw(s*48.3,50,6,1.72);
      // Изолирующие стойки над общей панелью поддерживают края резистора.
      panel(pewter,s*len/2,0,-13,15,23,22.07,4,.85);
      lip(s*len/2,0,-31,10.6,4.5,4.7,nickel,20);
    }
  }

  function difference(t,{meter}){
    const {on,panel,frame,corners,vents}=t;
    on(meter);
    frame(nickel,127,-64,4.84,119,49,5,3,3.68,cover);
    corners(127,-64,4.19,110,40,1.57);
    for(const s of both){
      vents(127+s*61,-64,-27,4,6,30,s);
      panel(rubber,127+s*44,-89.2,-4,18,2.6,44,1,.43);
    }
    for(const x of [121,138])panel(cover,x,-39,-48,11,5,7,1.2,.44);
  }

  function relay(t,{screen,g}){
    const {on,frame,panel,led,screw}=t;
    // Штатные клеммы и модульный корпус сохраняются.
    on(screen);
    frame(pewter,0,0,7.9,125.3,87,4,1.82,1.49,steel);
    panel(steel,0,-9,7.76,110,.75,.49);
    led(52,-23,9.43,5);
    on(g);
    // Две независимые двери и крепления ручек.
    for(const [cy,h] of [[37,126],[-65,68]]){
      frame(pewter,0,cy,50.64,124,h-6,5,1.55,2.16,nickel);
      for(const s of both){
        panel(nickel,-48,cy+s*h*.245,54.74,9,6.2,5.3,1,.51);
        screw(-48,cy+s*h*.239,58.74,1.23);
      }
      panel(pewter,62,cy-h*.3,50.4,5.8,14,9,1.51,.64);
    }
    panel(slate,0,-28.3,44,121,4.5,5,.65);
    frame(steel,6,64,54.27,96,33,3.8,1.69,3.9,slate);
  }

  function energy(t,{body,cover:glass,plate,terminal}){
    const {on,frame,panel,lip,corners,screw,led,vents}=t;
    on(body);
    t.shell(ivory,0,0,-14,212,223,56,10.5);
    frame(steel,0,0,14.4,207,218,8,3.54,5.2,nickel);
    corners(0,29,20.33,169,126,2.47);
    for(const s of both){
      // Задняя часть и сменные накладки опираются на общие направляющие.
      panel(pewter,97*s,22,22.2,8.1,150,9.9,1.7,.54);
      for(const y of [81,-6,-72])panel(nickel,101*s,y,15.2,7.4,18,12,2,.62);
      vents(105.47*s,16,-16,8,8.2,22,s);
    }
    for(const x of [-69,-23,23,69]){
      panel(brass,x,-77,34.31,26,47,1.15,2,.46);
      for(const y of [-88,-66])lip(x,y,35.65,10.8,2.25,1.93,steel,20);
    }
    on(glass);
    frame(pewter,0,57,44.76,198,97,5,1.6,1.83,nickel);
    frame(steel,0,69,46.1,188,62,4.9,2.13,2.38,nickel);
    for(const x of [-83,83])lip(x,23,45.38,8.9,2.18,1.84,pewter,24);
    on(plate);
    panel(pewter,-30,-20,44.91,1.51,30,.83);
    led(-64,-20,46.66,8);
    lip(-64,-20,45.75,15.63,2.93,1.83,pewter);
    on(terminal);
    frame(steel,0,-79,53.72,199,57,5,1.9,2.65,nickel);
    for(const s of both){
      lip(84*s,-77,54.4,11.35,3.4,2.1,pewter);
      panel(nickel,s*92,-95,54.34,8.46,3.6,1.4,.84,.57);
    }
    // Отбортовка вокруг существующего рифления крышки.
    frame(pewter,0,-79,54.36,122,35,3,1.79,1.57,nickel);
  }

  function ammeter(t,{meter,dial,pointer}){
    const {on,frame,lip,screw,panel,grip,vents,jack}=t;
    on(meter);
    t.shell(slate,-99,-10,0,148,148,72,8);
    frame(nickel,-99,-10,36.64,142,142,6,2.1,2.7,cover);
    panel(ink,-99,-24.3,36.58,121,1,.96);
    for(const s of both){
      screw(-99+60*s,46,36.1,2.47);
      screw(-99+60*s,-71,36.1,2.47);
      vents(-99+73.47*s,-29,0,6,7,32,s);
    }
    for(const x of [-135,-62]){
      jack(x,-50,37.78,19.5);
      lip(x,-50,47.51,13.8,2.4,1.56,cover,24);
      lip(x,-50,54.35,9.43,2.6,5.1,silver,20);
    }
    on(dial);
    lip(97,-70,38.35,22.35,4.7,6.6,nickel);
    frame(nickel,97,75,47.76,99,30,4.2,1.32,5.6,slate);
    grip(pointer,19,-13.6,-.19);
  }

  function leak(t,{base}){
    const {on,frame,corners,vents,panel}=t;
    on(base);
    frame(nickel,37,59,23.08,122,73,4,2.5,3.8,ink);
    corners(37,59,22.77,111,61,1.95);
    panel(cover,37,30,22.86,76,1.27,1.3);
    for(const s of both)vents(37+64*s,57,-4,7,6.27,27,s);
  }

  function appliance(t,{g,i}){
    const {on,panel,frame,led,grille}=t;
    on(g);
    if(i===0){
      panel(nickel,0,38,16.31,46.6,1.71,2,.56);
      grille(0,30,16.12,3,4,33);
      panel(pewter,0,3.9,37.13,106,1.65,2.4,.46);
      grille(0,-18,38.74,16,5.7,4.7,true);
      led(39,-4,39.6,4);
    }else{
      frame(pewter,0,-12,30.36,84,66,3,1.43,1.68,nickel);
      panel(cover,0,25,26.26,84,2,2);
      panel(steel,0,-39,30.45,69,1.35,1.1);
      led(28,35,39.32,4);
      if(i===1){
        frame(nickel,0,14,30.51,68,11,3.2,1.47,1.88,ink);
        for(const x of [-28,28])panel(nickel,x,16,34.49,4.3,4.3,5,1.1,.66);
      }else{
        frame(steel,-7,36,32.2,29.4,21.5,3,2.44,2.48,ink);
        for(const y of [-24,10])panel(nickel,-34,y,34.73,7.23,6,5.5,1,.48);
      }
    }
  }

  function drive(t,{p,guts}){
    const {on,panel,frame,lip,screw,grille}=t;
    // Глубокий корпус соединяет две прежде разнесённые панели.
    // Боковины уходят вместе с лицевой частью. Сзади видны конденсаторы.
    on(guts);
    for(const s of both){
      panel(nickel,48*s,-74,24,4.4,23,11,1.55,.64);
      lip(s*21,20,47.44,8.5,2.79,4.85,steel,24);
      for(const x of [8,22,36])lip(s*x,-64,28,6.49,1.83,6.76,brass,18);
    }
    panel(cover,0,-64,24.34,87,19,4.71,2.6,.6);
    on(p);
    for(const s of both){
      panel(pearl,50.2*s,11,52,5.2,145,35.6,1.46,.63);
      panel(steel,48*s,11,46.8,1.58,142,27.3,.44);
      const x=52.8*s;
      // Рёбра отлиты на боковинах, торцы видны при повороте прибора.
      for(let j=0;j<7;j++)panel(nickel,x,-48+6*j,43,1.05,2.35,20,.43);
    }
    panel(pearl,0,83,48,98,5.3,30.3,1.8,.66);
    panel(pearl,0,-62,48,98,5.3,26.3,1.8,.66);
    frame(pewter,0,11,62.35,101.5,148,5.1,1.6,2.1,nickel);
    frame(slate,0,35,67.82,93.64,82.64,3.51,2.2,2.84,ink);
    for(const x of [-26,0,26]){
      lip(x,15,68.78,11.3,2.2,2.2,nickel,24);
      lip(x,15,71.16,9.24,1.04,2.5,cover,24);
    }
    for(const x of [-43,43])screw(x,-56,62.11,2.45);
    panel(nickel,0,-10.51,62.45,94,.88,1.1);
    for(let i=0;i<5;i++){
      panel(ink,0,-19-i*8,64.14,72,2.16,.65,.74);
      panel(pewter,0,-20.47-i*8,64.45,71.6,1.1,.96,.46);
    }
  }

  function pressure(t,{pipe,sense}){
    const {on,panel,frame,lip,screw}=t;
    on(pipe);
    // Табло имеет собственный корпус и заднюю опору над приводом.
    panel(slate,-88,87,-8.71,135,61,17,4.68,1.18);
    frame(nickel,-88,87,-2.62,136.4,62.65,3,1.68,1.44,cover);
    panel(nickel,-135,53,-16,23,21,6,1.36,.71);
    panel(steel,-135,47,-12,28,2.38,14,.71,.44);
    // Металлический завальцованный обод манометра. Циферблат и ход
    // стрелки целиком остаются в штатной подвижной группе.
    lip(34,106,15.92,39.55,3.22,5.4,nickel,48);
    lip(34,106,15.87,34.36,1.72,2.1,steel,44);
    on(sense);
    frame(nickel,0,27,18.33,32,26,3.2,1.72,1.9,cover);
    for(const x of [-10.2,10.2])screw(x,27,18.32,1.81);
    panel(steel,0,6,12.7,23,4,25.4,1.8,.56);
  }

  function ratio(t,{meter,shell}){
    const {on,panel,frame,corners,vents,screw}=t;
    on(meter);
    t.shell(ivory,109,-9,-10,150,194,61,7);
    frame(pewter,109,-9,20.88,143,188,5.4,1.69,2,nickel);
    frame(slate,109,-5,25.46,133.7,154.6,4.61,1.8,2.3,ink);
    panel(nickel,109,-5,25.5,119,1.34,.9);
    corners(109,-9,20.21,122,173,2.72);
    for(const s of both){
      vents(109+s*74.47,-17,-11,11,8.2,30,s);
      panel(cover,107+s*19,87,-4,10,2.15,10,1.7,.45);
    }
    on(shell);
    panel(steel,-84,84,27.4,121,1.19,.92);
    for(const s of both){
      panel(cover,-84+32*s,106,-3,13,3.52,12,1.5,.57);
      panel(steel,-84+60*s,78,27.45,1.17,44,.94);
      screw(-84+58*s,-93,30.44,3.74);
      panel(nickel,-84+s*42,-80,18,8.4,13.5,36,2.6,.65);
    }
  }

  function trio(t,{meter,amp}){
    const {on,frame,panel,lip,corners,led,vents}=t;
    on(amp);
    frame(pewter,-7,4,32.13,125,120,5,1.98,2.7,nickel);
    lip(-7,6,37.34,58.4,5.32,4.14,steel,56);
    lip(-7,6,38.52,54.8,2.8,2.96,ink,56);
    lip(-7,-17,46.6,6.18,1.42,2.1,nickel,20);
    corners(-7,4,31.61,109,105,2.56);
    on(meter);
    frame(pewter,139,8,23.34,115,146,6,1.61,1.92,nickel);
    frame(slate,139,19,27.73,108,90,4.1,1.59,2.18,cover);
    led(175,-4,30.9,5);
    panel(nickel,139,8,27.81,91,.83,1.04);
    for(let i=0;i<4;i++){
      const x=101+25*i;
      lip(x,-46,30.83,9.44,2.48,2.71,steel,20);
      if(i<3)panel(pewter,x+12.5,-46,30.68,1.52,26,2.7,.54);
    }
    for(const s of both)vents(139+60.5*s,29,-12,7,8.2,28,s);
  }

  function clock(t,{clock}){
    const {on,frame,lip,screw,panel,vents}=t;
    on(clock);
    frame(pewter,0,0,22.43,100,139,5.2,1.85,1.8,nickel);
    lip(0,17,29.3,46.21,4.43,3.54,steel,52);
    lip(0,17,30.11,43.2,2.48,2.56,ink,52);
    lip(0,17,35.22,4.32,1.04,1.63,silver,20);
    for(const s of both){
      screw(41*s,57,22.12,2.35);
      screw(41*s,-24,22.12,2.35);
      vents(52.5*s,-31,-18,5,7,33,s);
    }
    panel(nickel,0,-29,22.55,87,.8,1.07);
  }

  function resistance(t,{meter,dial}){
    const {on,frame,panel,lip,corners,vents,jack,grip}=t;
    on(meter);
    frame(nickel,0,0,56.84,156,132,5,1.74,2.17,slate);
    frame(cover,0,21,59.15,146,75,4.28,1.91,2.75,ink);
    corners(0,0,56.61,145,120,2.14);
    for(const s of both)vents(86*s,5,-4,9,7.85,55,s);
    for(const x of [-54,-23]){
      jack(x,-42,58.54,15.2);
      lip(x,-42,65.2,7.84,2.37,1.64,nickel,20);
      // Латунный контакт окружает свободный вход, щупов в этом опыте нет.
      lip(x,-42,65.95,5.41,2.34,1.6,brass,24);
      panel(ink,x,-42,65.63,6.64,6.64,.52,3.31);
    }
    lip(40,-41,58.27,22.53,4.18,2.58,steel);
    for(let i=0;i<15;i++){
      const a=i/14*pi*1.52-.26*pi;
      panel(i===7?teal:nickel,40+25*Math.cos(a),-41+25*Math.sin(a),56.98,2.4,2.4,.69,1.14);
    }
    for(const side of both)panel(rubber,58*side,-75,36,26,8,83,3.8,1);
    panel(teal,0,-18,57.1,136,2,1.7);
    grip(dial,19,-6.11,7.64);
  }

  function corridor(t,{pir,timer}){
    const {on,frame,panel,screw,led,lip}=t;
    on(timer);
    frame(pewter,91,24,-.03,159,138,4.31,1.68,1.8,nickel);
    panel(nickel,91,66,-.16,132,.78,.62);
    // Распорка за дорожками. Вся геометрия ниже уровня двух импульсов.
    frame(pewter,91,-15,.52,150,60,3.52,1.16,1.24,steel);
    for(const s of both){
      screw(91+s*74,83,-.27,1.74);
      screw(91+s*74,-39,-.27,1.74);
    }
    on(pir);
    frame(pewter,-49,68,-26.44,42,59.2,7.54,1.42,2.33,nickel);
    lip(-49,63,-25.15,20.7,1.59,3.1,steel,36);
    led(-49,90,-24.83,3.5);
    // Грани отлиты на вытянутой линзе. На экваторе исходная линза
    // радиусом 20 имеет глубину 13, кольца повторяют этот профиль.
    for(const j of [-2,-1,0,1,2]){
      const r=Math.sqrt(400-25*j*j);
      const points=[];
      for(let i=0;i<=24;i++){
        const angle=i*pi/24;
        points.push([-49+r*Math.cos(angle),63+j*5,-26+.65*r*Math.sin(angle)]);
      }
      t.curve(points,.47,steel);
    }
  }

  // Серебристые кромки, откидные ножки, колодки индикаторов, рифление
  // и рукоятки сведены в пакеты по подвижной детали и материалу.
  function voltloss(t,{gauge,drum}){
    const {on,frame,shell,panel,corners,vents,lip,grille,turn}=t;
    on(gauge);
    shell(cover,108,-14,-8,144,153,80,10);
    frame(pewter,108,-14,33.48,139,149,8,2,2);
    panel(slate,108,-14,32.4,134,144,2.4,6,.47);
    corners(108,-14,32.36,122,132,2.5);
    for(const s of both){
      vents(108+71.67*s,6,-7,11,5.3,52,s);
      panel(rubber,108+47*s,-93,22,25,11,63,3.8,1.3);
      panel(nickel,108+47*s,-89,21,24,7,61,3,1);
    }
    frame(nickel,108,0,35.81,134,48,4.6,2.41,3,ink);
    for(const x of [68,146]){
      turn(x,-65,33,[[12,-2],[12,0,nickel],[10,1.5,silver],[8.6,1.5,nickel],[8.35,-1,ink]],32);
      lip(x,-65,35.54,8.48,1.47,1.3,ink);
    }
    grille(107,-65,33,5,3.72,30);
    on(drum);frame(nickel,-83,5,57.8,86,32,3.2,1.72,3,ink);
  }
  function testerHead(t,{tool,knob}){
    const {on,panel,shell,frame,turn,grip,lip,screw}=t;
    on(tool);
    shell(amber,0,0,0,154,88,48,11);
    panel(cover,0,0,25.9,141,77,5,7,1.8);
    frame(nickel,0,0,26.8,140,75,7,1.2,2);
    frame(ink,-22,13,28.3,86,35,3.5,2.68,3.1);
    for(const s of both){
      for(const end of both)panel(rubber,68*s,27*end,22,12,24,44,4,1.32);
      for(let j=0;j<4;j++)panel(nickel,73*s,-10+j*6,7,9,2,22,1);
      const x=-29+18*s;
      turn(x,-20,26,[[11,-1],[11,1.2,nickel],[10,2,s===1?0xc34333:rubber],[7,2.8,s===1?0xc34333:rubber],
        [6.8,1,cover],[4.4,1,brass],[3.75,.34,brass],[3.6,.2,rubber]],24);
      panel(ink,x,-20,26.32,7.36,7.36,.41,3.64);
      screw(62*s,-31,26.16,1.91);
    }
    turn(12,-19,26,[[12,-1.7],[12,.6,rubber],[11,1.91,nickel],[10,1.91,pewter],[9,0,rubber]],28);
    panel(amber,12,-19,29.3,18,18,4,8.9,1.5);
    const x=42;
    lip(x,3,27.08,19.7,2.1,1.83,nickel);
    for(let i=0;i<11;i++){
      const a=i*pi*.15-pi*.25;
      panel(i===6?amber:pearl,x+21*Math.cos(a),3+21*Math.sin(a),26.2,1.91,1.91,.54,.89);
    }
    grip(knob,16.3,-4.8,6.11);
  }
  function demand(t,{meter,dial,handle,g}){
    const {on,frame,lip,shell,panel,vents,corners,grip,screw}=t;
    on(meter);
    shell(cover,96,3,-4,169,174,79,10);
    frame(nickel,96,3,36.8,165,170,7,1.98,3.4);
    corners(96,3,35.8,151,154,2.66);
    frame(steel,96,56,39.3,146,46,5.4,2.27,4.1,ink);
    for(const s of both){
      vents(96+84.06*s,3,-3,13,6.1,56,s);
      panel(rubber,96+58*s,-86,28,30,9,61,3.1,1.5);
    }
    for(let i=0;i<=10;i++)panel(pearl,29+13.4*i,11,36,1.7,i%5?2.1:4.7,.58);
    frame(steel,96,21,39.38,144,19,3.7,2,3.98,ink);
    on(dial);
    lip(64,-32,37,33.4,2.59,2,nickel,48);
    for(let i=0;i<=11;i++){
      const a=.34-i*2/11;
      panel(i===0||i===11?amber:pearl,64-36*Math.sin(a),-32+36*Math.cos(a),37.9,2.63,2.63,1.97,1.3);
    }
    frame(nickel,137,-32,39.2,80.8,42,4,1.96,3.8,ink);
    grip(handle,25,-10,-1.1);
    on(g);
    frame(nickel,-41,-13,46.6,78,101,5,2.6,3.94,ink);
    for(let i=0;i<5;i++){
      const x=-67+33*i;
      lip(x,51,43.98,10.3,1.67,1.64,nickel,20);
      panel(pearl,x,56,43.7,1.6,6,.54,.48);
    }
    for(const x of [-65,65])for(const y of [-68,68])screw(x,y,36.1,1.83);
    lip(42,-17,50.7,35,3.2,4.1,nickel,40);
    lip(42,-17,54.1,27.5,4.7,3.4,pewter,40);
    for(const x of [-67,67])panel(rubber,x,-73,19,24,10,57,3,1.3);
  }

  function rack(t,{bank}){
    const {on,frame,shell,corners,panel,vents,lip}=t;on(bank);
    shell(cover,0,0,-29,358,221,47,9);
    frame(nickel,0,0,-4,351,213,6,2.1,3);
    corners(0,0,-4.43,335,196,2.68);
    for(const side of both){
      panel(nickel,side*55.5,0,-4.25,2.4,199,2.4,.74);
      vents(side*178.64,0,-27,20,7.3,25,side);
      panel(rubber,side*145,-112,-6,32,9,47,4,1.34);
    }
    for(const x of [-111,0,111]){
      frame(nickel,x,-84,1.73,101,39,4,2.9,8,ink);
      frame(nickel,x,88,-3.04,81,29,3.8,1.1,2.5);
      for(const y of [-43,1,45]){
        frame(nickel,x,y,2,101,43,3.5,2,7.62,ink);
        for(const s of both){
          const a=x+s*22;
          lip(a,y,2.21,6.6,2.1,1.2,steel,20);
          lip(a,y,2.04,4.27,1.42,.84,brass,16);
          panel(slate,x+s*41,y,2.32,3.8,26,1.7,.64);
        }
      }
    }
  }
  function drawer(t,{g}){
    const {on,frame,panel,screw,grille}=t;
    on(g);
    frame(pewter,0,0,16.98,89,35,3.4,1.27,2);
    for(const y of [-11,11]){
      panel(cover,34,y,24.2,8.2,6,10,1.5,1.44);
      screw(-20,y,16.13,1.6);
    }
    panel(slate,34,0,30,7.45,28,8,2.31,1.65);
    grille(34,0,30.23,5,3.42,4.8);
    for(const x of [-22,22]){
      panel(cover,x,0,-15,14,14,3.9,6.8);
      panel(brass,x,0,-17.2,6.02,6.02,4,2.92);
    }
  }

  const profiles={wirewound,rack,drawer,voltloss,testerHead,demand,timer,recorder,analyser,bridge,difference,relay,energy,
    ammeter,leak,appliance,drive,pressure,ratio,trio,clock,resistance,corridor};
  S.finishPanel=function(b,kind,parts){
    const t=mould(b);profiles[kind](t,parts);t.result();
  };
})();
