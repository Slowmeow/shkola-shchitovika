/* Оптика материалов стенда. Цвет из описания опыта, механика и светящиеся табло отдельно. */
(function(){
  'use strict';
  const S=window.SHK;
  const surfaces=new Map();
  function finish(type,gloss,roughness,metalness,swatches){
    for(const c of swatches.split(' '))surfaces.set(parseInt(c,16),{type,gloss,roughness,metalness});
  }
  finish('nickel',0.96,0.28,0.59,'9caeb8 a9bbc3 92a6b0 71858d 9cadb5 a7bbc5 829399 9caeb6 889da7 9aa5a7 e0e7e5 5a707b d4dedf b9c6c8 afbdc0 d4dcde b3bfc1 d2d8d8 9ca8a9 89979b d0d9d9 d4dee0 cad3d4 f09d68 dde0dd 9ca5a6 939fa1 a4aaa9');
  finish('copper',0.88,0.34,0.51,'dbaa56 d89e4a cb9348 d29b48 cb9b4e d5aa60 bc8746 cd753e e79559 c16b37 c16b36 b66232 c16e39 c66c34 dd8440 d17c42 b06b3d c19a58 c39c5c 8d5e2a c99046 b99958 c9a760');
  finish('coating',0.44,0.455,0.14,'50687a 456071 40525c 506775 496070 394d5b 167f84 168781 13796f 107f79 087d79 087b74 247975 23787b 216d70 364b59 424e56 67767b 32908b 465964');
  finish('bakelite',0.51,0.34,0.04,'ecefe9 efece0 f5f4ed e6e7df e6e5d7 f5f3e8 ecefe8 e6e9e4 f0f0e9 dce3e2 f6f5ee f3f1e8 fcfcf8 f3f2e9 e7ebe6 dce1df d4d8d6 d5dad6 9dafb5 627884 546470 9ca9ad');
  finish('insulation',0.36,0.41,0.035,'f3cb43 f48238 268452 188446 248655 31854d f29a36 e89634 ffb52e ffb345 e09b35 f1ad37 ffce50 f6be41 e3bc75 246cc4 2868af 2362aa 2479c2 186bc3 23669a c94035 c43e31 c84538 cc4734 c34333 b53f30 b42720 e6a429 954a2b');
  finish('rubber',0.12,0.62,0.03,'303d48 303d46 232e32 1d2329 142331 3c4b54 253139 20323d 195055 36434b 202830 2a3d47 32383d 263440 1b252b 1d292f 12242f 203341 192932 20313c 14232a 12262e 151b20 0d1318 242931 16181d 36424b');
  finish('wood',0.085,0.76,0,'b48257 b9865b b17a52 fff9e9 fffcf1 fffcf0 e4c49c d9b991 f7f7f1');
  S.exhibitSurfaces=surfaces;
  S.finishExhibit=function(root){
    root.traverse(o=>{
      const mat=o.material;
      if(!mat?.isMeshStandardMaterial||mat.transparent||mat.map)return;
      const preset=surfaces.get(mat.color.getHex());
      if(!preset)return;
      mat.roughness=preset.roughness;mat.metalness=preset.metalness;
      mat.envMapIntensity=.86;
    });
  };
  // Небольшая процедурная карта освещения. Объекты и тени остаются в 3D.
  S.exhibitLight=function(T){
    const w=256,h=128,bytes=new Uint8Array(4*w*h);
    for(let i=0;i<h;i++){
      const lat=Math.PI*((i+.5)/h-.5),y=Math.sin(lat),r=Math.cos(lat);
      for(let j=0;j<w;j++){
        const a=2*Math.PI*((j+.5)/w-.5),x=r*Math.cos(a),z=r*Math.sin(a);
        const panel=y>.62&&Math.abs(z)<.47&&Math.abs(Math.abs(x)-.29)<.063;
        const window=x<-.54&&y>-.12&&y<.63&&Math.abs(z-.06)<.54&&Math.abs(z-.02)>.036&&Math.abs(y-.32)>.04;
        const left=x<-.15?1:0;
        const k=y<-.36?.083:y<.09?.135:.208;
        const v=panel?[1,.98,.85]:window?[.77,.91,1]:[k*.90,k,k*(1+left*.13)];
        for(let l=0;l<3;l++)bytes[(i*w+j)*4+l]=Math.round(255*v[l]);
        bytes[(i*w+j)*4+3]=255;
      }
    }
    const tex=new T.DataTexture(bytes,w,h);
    tex.mapping=T.EquirectangularReflectionMapping;
    tex.minFilter=tex.magFilter=T.LinearFilter;
    tex.needsUpdate=true;
    return tex;
  };
})();
