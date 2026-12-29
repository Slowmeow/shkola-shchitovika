// node tools/test-backup.cjs (Node 22+). Только искусственные данные, без сети и браузера.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const fixtures = require('./load-app.cjs')();
const copy = x => JSON.parse(JSON.stringify(x));

function runtime(memory = new Map()) {
  const localStorage = {
    getItem: k => memory.get(k) ?? null,
    setItem: (k,v) => memory.set(k, String(v))
  };
  const ctx = {
    localStorage, TextEncoder, TextDecoder, URL, Blob, btoa, atob, CompressionStream, DecompressionStream,
    addEventListener() {}, document: { addEventListener() {}, querySelector: () => null },
    setTimeout, clearTimeout, console
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const file of ['core','tts']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js',file+'.js'),'utf8'), ctx);
  }
  ctx.SHK.store.load();
  return ctx;
}

async function backups() {
  const source = runtime().SHK;
  const { store, codec } = source;
  const cases = fixtures.projects.filter(p=>p.cfg).concat(fixtures.photoPanels);
  store.markDone('danger');
  store.setQuiz('danger',2,3);
  store.setGame('wire',90);
  store.data.xp['lab:1']=[20,200];
  store.data.xp['mission:danger:1']=[5,201];
  store.data.profile.nick='Пример';
  for (const p of cases) {
    const cfg = fixtures.engine.normalize(p.cfg);
    store.saveProject({id:p.id,name:p.id,cfg});
  }
  const cfg = fixtures.engine.defaultCfg();
  cfg.lines[0].name='Длинная подпись '.repeat(40);
  cfg.prices = { 'Автомат учебный': {code:'A-1',price:'12.50'}, 'Кабель': {code:'B-1',price:'1e2'} };
  cfg.railPlan = {key:'план',slots:[[0,1],[1,3]]};
  store.data.draft = {cfg,id:null,updated:300};
  const snapshot = store.exportObj();
  const json = JSON.stringify(snapshot);
  const code = await codec.encode(snapshot);
  assert(code.startsWith('SHK1z.'));
  const legacyCode = 'SHK1j.' + Buffer.from(json).toString('base64url');
  assert.equal(await fixtures.codec.encode(JSON.parse(json)),legacyCode);
  assert.deepEqual(copy(await fixtures.codec.decode(legacyCode)),JSON.parse(json));
  assert.deepEqual(copy(await codec.decode(code.replace(/.{80}/g,'$&\n'))),JSON.parse(json));
  for (const s of [json,code,legacyCode,JSON.stringify(store.data),JSON.stringify({kind:'progress',v:1,data:store.data})]) {
    const target = runtime().SHK.store;
    assert.equal(await target.restore(s),true);
    assert.equal(await target.restore(s),false);
    target.load();
    for (const k of ['done','quiz','games','xp','projects','draft','act']) {
      assert.deepEqual(copy(target.data[k]),copy(store.data[k]),k);
    }
    assert.equal(target.data.profile.nick,'Пример');
  }
  const target = runtime();
  const t = target.SHK.store;
  const draftCopy = runtime().SHK.store;
  draftCopy.data.draft={cfg:{name:'Ранний вариант',lines:[]},id:null,updated:200};
  assert.equal(await draftCopy.restore(json),true);
  assert.equal(draftCopy.data.draft.updated,300);
  assert.deepEqual(copy(draftCopy.data.draft.cfg),copy(cfg));
  t.setQuiz('danger',3,3);
  t.setGame('wire',95);
  t.markDone('ohm');
  t.data.profile.nick='Локальный профиль';
  t.data.draft={cfg:{name:'Мой черновик',lines:[]},id:null,updated:400};
  let changes=0;
  target.SHK.bus.on('change',()=>changes++);
  assert.equal(await t.restore(code),true);
  assert.equal(changes,1);
  assert.equal(t.data.quiz.danger.s,3);
  assert.equal(t.data.games.wire,95);
  assert.equal(t.data.profile.nick,'Локальный профиль');
  assert(t.data.done.ohm && t.data.done.danger);
  assert.equal(t.data.draft.cfg.name,'Мой черновик');
  assert.equal(await t.restore(code),false);
  const old = JSON.stringify(t.data), saved = target.localStorage.getItem('shk:v1');
  for(const s of [
    '', 'SHK1j.A', '[1,2]', '{}', '{"app":"другая программа","done":{}}',
    '{"done":{"ohm":20},"v":3}', '{"done":{"ohm":20},"kind":"question"}',
    '{"done":{"power":10},"quiz":{"ohm":{"s":2,"t":1}}}',
    '{"games":{"wire":101}}','{"projects":{"p":{"id":"p","cfg":{"lines":false}}}}',
    '{"done":{},"draft":{"cfg":{"lines":[{"len":"ошибка"}]}}}',
    JSON.stringify({done:{},draft:{cfg:{lines:Array(257).fill({kind:'light'})}}})
  ]) await assert.rejects(t.restore(s));
  // Проверка порога как в JSON-файле, так и в декодированном тексте переноса.
  const big=JSON.stringify({done:{power:1},padding:'я'.repeat(codec.maxBytes / 2)});
  await assert.rejects(t.restore(big),/5 МБ/);
  await assert.rejects(codec.encode(JSON.parse(big)),/5 МБ/);
  const bigCode='SHK1z.'+zlib.deflateRawSync(big).toString('base64url');
  await assert.rejects(t.restore(bigCode),/5 МБ/);
  target.localStorage.setItem=()=>{throw new Error('Нет места');};
  await assert.rejects(t.restore('{"done":{"power":10}}'),/не сохранена/);
  assert.equal(changes,1);
  assert.equal(JSON.stringify(t.data),old);
  assert.equal(target.localStorage.getItem('shk:v1'),saved);
  console.log('Копии JSON, SHK1j и SHK1z, версионность, повтор, лимит 5 МиБ и отказ записи проверены. Проектов', cases.length);
}

// Имитация только интерфейса озвучки. Браузер и сервисы голосов не запускаются.
function speech() {
  const memory = new Map([['shk:ttsVoice','remote']]);
  const online={name:'Online Natural',voiceURI:'remote',lang:'ru-RU',localService:false};
  const local={name:'Устройство',voiceURI:'local',lang:'ru-RU',localService:true};
  const spoken=[];
  function play(voices) {
    const ctx = runtime(memory);
    const nodes = new Map();
    const node=selector=>{
      if(!nodes.has(selector)) nodes.set(selector,{
        textContent:'', classList:{add(){},remove(){}},querySelector:()=>null,
        addEventListener(k,f){this[k]=f;},setAttribute(){}
      });
      return nodes.get(selector);
    };
    ctx.SHK.sheet=(title,html,{mount})=>mount({querySelector:node});
    ctx.speechSynthesis={getVoices:()=>voices,speak:u=>spoken.push(u.voice?.voiceURI),cancel(){}};
    ctx.SpeechSynthesisUtterance=class {};
    ctx.SHK.tts.open('Урок',['Текст урока.'],'test',true);
    return node;
  }
  play([online,local]);
  assert.deepEqual(spoken,['local']);
  const node=play([online]);
  assert.deepEqual(spoken,['local']);
  assert(node('[data-tts-try]').disabled);
  assert.match(node('#ttsPrivacy').textContent,/сетевой/);
  const sel=node('#ttsVoice');
  sel.value=JSON.stringify([online.voiceURI,online.name,online.lang,false]);
  sel.change();
  assert.equal(spoken.length,1);
  node('[data-tts-play]').click();
  assert.equal(spoken.at(-1),'remote');
  play([online,local]);
  assert.deepEqual(spoken,['local','remote','remote']);
  play([{...online,voiceURI:'other'}]);
  assert.equal(spoken.length,3);
  console.log('Выбор голоса проверен с имитацией Web Speech API.');
}
backups().then(speech).catch(err=>{console.error(err);process.exitCode=1;});
