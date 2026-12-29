// Из корня проекта после сборки и запуска python -m http.server 8783 --bind 127.0.0.1
// node tools/test-cad.cjs ../../outputs/Factory.shkcad
// Для отдельной сверки заголовка с каталогом без браузера добавь --check-pack.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const file = path.resolve(process.argv[2] || '../../outputs/Factory.shkcad');

function readCatalog() {
  const { edLib: lib } = require('./load-app.cjs')(undefined, ['core', 'ed-lib']);
  const pack = fs.readFileSync(file);
  assert.equal(pack.toString('ascii', 0, 8), 'SHKCAD1\n', 'Нужна библиотека SHKCAD1');
  let offset = 12 + pack.readUInt32LE(8);
  const heads = JSON.parse(pack.toString('utf8', 12, offset));
  assert.ok(Array.isArray(heads) && heads.length, 'Пустая библиотека');
  const keys = new Set();
  for (const h of heads) {
    assert.match(h.key, /^[\w.-]+:[1-4]$/);
    assert.ok(!keys.has(h.key), 'Дубль ' + h.key);
    keys.add(h.key);
    const [sid, pole] = h.key.split(':'), poles = Number(pole), spec = lib.byId(sid);
    assert.ok(spec && spec.poles.includes(poles), 'Нет в каталоге ' + h.key);
    const width = lib.widthOf(spec, poles);
    assert.ok(h.size.length === 3 && h.size.every(v => Number.isFinite(v) && v > 0), h.key + ' габариты');
    // У реальных модульных аппаратов рабочий шаг 17,5–18 мм. Проверяем
    // заявленное число мест, включая АВДТ в 1 модуль и аппараты на 1,5 модуля.
    assert.ok(h.size[0] >= width * 17.5 - 1 && h.size[0] <= width * 18 + 1,
      h.key + ' ширина ' + h.size[0] + ' мм для ' + width + ' мод.');
    assert.ok([h.count, h.tri, h.bytes].every(n => Number.isSafeInteger(n) && n > 0), h.key);
    assert.equal(pack.readUInt16LE(offset), 0x8b1f, 'Нет блока gzip ' + h.key);
    const bytes = 12 * h.count + 3 * h.tri * (h.count < 65536 ? 2 : 4);
    offset += h.bytes;
    assert.equal(pack.readUInt32LE(offset - 4), bytes, 'Размер геометрии ' + h.key);
  }
  assert.equal(offset, pack.length, 'Длина библиотеки не совпала с каталогом');
  console.log('Моделей в каталоге', heads.length, '· серий', new Set(heads.map(h => h.key.split(':')[0])).size,
    '· треугольников', heads.reduce((sum, h) => sum + h.tri, 0));
  return heads;
}

// Выполняется в изолированном контексте Chrome. В Node возвращаются только счётчики и ошибки.
async function exercise(input, heads) {
  const S = window.SHK, K = S.edCore, L = S.edLib, T = window.THREE;
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  check(S.cad?.load && S.volumeModel && S.volumeGLB && T, 'Пересобери index.html с поддержкой CAD и GLB');
  const devices = heads.map(({ key }, i) => {
    const [sid, p] = key.split(':'), poles = Number(p);
    const spec = L.byId(sid), d = L.make(sid, { poles });
    check(spec?.poles.includes(poles) && d?.type === spec.kind && d.w === L.widthOf(spec, poles),
      key + ' не совпадает с каталогом страницы');
    return { ...d, id: 'CAD' + (i + 1), row: 0, x: 1 };
  });
  function project(list) {
    const P = K.blank(list.length, 12);
    P.buses = [];
    P.devs = list.map((d, row) => ({ ...d, row }));
    K.sync(P);
    return P;
  }
  const session = await S.cad.load(project(devices), await input.files[0].arrayBuffer());
  check(session.items instanceof Map && session.items.size === heads.length, 'Загружена неполная библиотека');
  const failed = [], passed = [];
  let negatives = 0, bytes = 0, triangles = 0, images = 0;
  function inspectMesh(device, head) {
    const meshes = device.children.filter(m => m.isMesh && m.visible && m.material.visible);
    let faces = 0;
    for (const { geometry: g } of meshes) {
      const count = g.attributes.position.count;
      check(count > 0 && g.index?.count > 0 && g.index.count % 3 === 0, 'Пустая сетка');
      for (const [name, a] of Object.entries(g.attributes)) {
        check(a.count === count && a.array.every(Number.isFinite), 'Некорректный атрибут ' + name);
      }
      check(g.index.array.every(i => i < count), 'Индекс за пределами сетки');
      faces += g.index.count / 3;
    }
    check(faces >= head.tri && meshes.some(m => m.geometry.index.count === head.tri * 3 &&
      m.geometry.attributes.position.count === head.count), 'Нет сетки из библиотеки');
    const size = new T.Box3().setFromObject(device).getSize(new T.Vector3());
    check(size.toArray().every(v => Number.isFinite(v) && v > 0), 'Пустые габариты');
    check(Math.abs(size.x - head.size[0]) <= Math.max(1.5, .04 * head.size[0]), 'Неверная ширина в сцене ' + size.x);
    return meshes;
  }
  async function inspectExport(model, meshes, id) {
    const blob = await S.volumeGLB(model);
    check(blob.type === 'model/gltf-binary' && blob.size > 28, 'Пустой GLB');
    const buf = await blob.arrayBuffer(), view = new DataView(buf);
    const u32 = offset => view.getUint32(offset, true);
    check(u32(0) === 0x46546c67 && u32(4) === 2 && u32(8) === buf.byteLength, 'Заголовок GLB');
    const jsonLength = u32(12), bin = 28 + jsonLength;
    check(u32(16) === 0x4e4f534a && u32(bin - 4) === 0x004e4942 && bin + u32(bin - 8) === buf.byteLength,
      'Размер или порядок блоков GLB');
    const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLength)));
    check(doc.nodes.length === 1 && doc.nodes[0].extras.id === id, 'В отдельный GLB попал другой объект');
    const node = doc.nodes[0], parts = doc.meshes[node.mesh].primitives;
    check(parts.length === meshes.length, 'Потеряны части аппарата');
    for (const image of doc.images || []) {
      const png = doc.bufferViews[image.bufferView], start = bin + (png.byteOffset || 0);
      check(image.mimeType === 'image/png' && png.byteLength > 32 && start + png.byteLength <= buf.byteLength &&
        view.getUint32(start) === 0x89504e47 && view.getUint32(start + 4) === 0x0d0a1a0a, 'Маркировка не встроена в GLB');
      images++;
    }
    for (const [i, part] of parts.entries()) {
      const g = meshes[i].geometry, a = doc.accessors[part.attributes.POSITION], idx = doc.accessors[part.indices];
      const mat = doc.materials[part.material]?.pbrMetallicRoughness;
      check(mat, 'Потерян материал');
      if (meshes[i].material.map) {
        const texture = doc.textures?.[mat.baseColorTexture?.index];
        check(doc.images?.[texture?.source] && Number.isInteger(part.attributes.TEXCOORD_0), 'Нет текстуры маркировки');
      } else if (g.attributes.color) check(Number.isInteger(part.attributes.COLOR_0), 'Нет цвета вершин');
      check(a.componentType === 5126 && a.type === 'VEC3' && a.count === g.attributes.position.count, 'Вершины GLB');
      check(idx.count === g.index.count && [5123, 5125].includes(idx.componentType), 'Индексы GLB');
      const start = a => bin + (doc.bufferViews[a.bufferView].byteOffset || 0) + (a.byteOffset || 0);
      const points = new Float32Array(buf, start(a), a.count * 3);
      const indices = new (idx.componentType === 5123 ? Uint16Array : Uint32Array)(buf, start(idx), idx.count);
      check(indices.every((value, j) => value === g.index.array[j]), 'Топология GLB');
      const shift = meshes[i].position.clone().add(meshes[i].parent.position).toArray();
      for (let j = 0; j < points.length; j++) {
        const mm = (points[j] + node.translation[j % 3]) * 1000;
        if (!(Math.abs(mm - g.attributes.position.array[j] - shift[j % 3]) < .001)) throw new Error('Искажены координаты или масштаб GLB');
      }
      triangles += idx.count / 3;
    }
    bytes += blob.size;
  }
  for (const [i, head] of heads.entries()) {
    const d = devices[i];
    let model;
    try {
      check(session.items.has(head.key), 'Модель не загружена');
      model = S.volumeModel(project([d]), T, session);
      const device = model.devices[0];
      check(model.devices.length === 1 && device.userData.id === d.id && device.userData.cad?.key === head.key,
        'Нет соответствующего заводского корпуса');
      for (const group of model.groups) group.visible = group === device;
      const meshes = inspectMesh(device, head);
      await inspectExport(model, meshes, d.id);
      passed.push(head.key);
    } catch (e) { failed.push(head.key + ' — ' + e.message); }
    finally { model?.dispose(); }
  }
  // Тот же артикул с неподходящей шириной или типом, отсутствующая полюсность
  // и аппарат без модели должны оставаться на учебной геометрии.
  const probes = [];
  for (const d of devices) {
    probes.push({ ...d, id: d.id + '-width', w: d.w + 1 });
    probes.push({ ...d, id: d.id + '-type', type: d.type === 'mcb' ? 'sw' : 'mcb' });
    const absent = [1, 2, 3, 4].find(n => !session.items.has(d.sid + ':' + n));
    if (absent) probes.push({ ...d, id: d.id + '-poles', poles: absent });
  }
  const unsupported = L.list().find(s => s.kind === 'mcb' && !session.items.has(s.id + ':' + s.poles[0]));
  if (unsupported) probes.push({ ...L.make(unsupported.id), id: 'NoCAD', x: 0 });
  for (let i = 0; i < probes.length; i += 8) {
    const batch = probes.slice(i, i + 8);
    const model = S.volumeModel(project(batch), T, session);
    try {
      for (const d of batch) {
        const group = model.devices.find(o => o.userData.id === d.id);
        if (!group || group.userData.cad) failed.push(d.sid + ':' + d.poles + ' ' + d.id + ' — неверная подстановка');
        else negatives++;
      }
    } finally { model.dispose(); }
  }
  // Два одинаковых автомата на одной рейке делят сетку, но не координаты.
  const index = devices.findIndex(d => d.type === 'mcb' && d.w === 1);
  if (index >= 0) {
    const d = devices[index], P = project([d]);
    P.devs.push({ ...d, id: 'Copy', x: d.x + 1 });
    const model = S.volumeModel(P, T, session);
    try {
      const [a, b] = model.devices.map(o => o.children.find(m =>
        m.geometry.attributes.position.count === heads[index].count && m.geometry.index.count === heads[index].tri * 3));
      check(a && b && a.geometry === b.geometry, 'Два экземпляра серии не делят геометрию');
      check(Math.abs(b.position.x - a.position.x - K.G.MOD) < .001, 'Одинаковые аппараты наложились друг на друга');
    } finally { model.dispose(); }
  }
  return { passed, failed, negatives, bytes, triangles, images };
}

(async () => {
  const heads = readCatalog();
  if (process.argv.includes('--check-pack')) return;
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:8783/index.html#builder.3d');
    await page.locator('.vol-render canvas').waitFor();
    await page.locator('[data-vclose]').click();
    const input = await page.evaluateHandle(() =>
      document.body.appendChild(Object.assign(document.createElement('input'), { type: 'file', hidden: true })));
    await input.asElement().setInputFiles(file);
    const result = await input.evaluate(exercise, heads);
    console.log('GLB', result.passed.length, '/', heads.length, '· треугольников', result.triangles,
      '· байт', result.bytes, '· PNG', result.images, '· неподходящих аппаратов', result.negatives);
    console.log(result.passed.join(' '));
    assert.deepEqual([...errors, ...result.failed], []);
    assert.equal(result.passed.length, heads.length);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
