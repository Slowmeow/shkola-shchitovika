/* Экспорт собранных групп volume-scene в glTF 2.0. Никаких внешних файлов. */
(function () {
  'use strict';
  const mm = .001;
  const padding = n => (4 - n % 4) % 4;
  const words = (...values) => {
    const bytes = new Uint8Array(4 * values.length), view = new DataView(bytes.buffer);
    values.forEach((value, i) => view.setUint32(i * 4, value, true));
    return bytes;
  };
  const names = { case: 'Корпус', device: 'Аппарат', wire: 'Провод', bus: 'Шина', comb: 'Гребёнка', feed: 'Кабель' };

  window.SHK.volumeGLB = async function (model) {
    const scene = { nodes: [] };
    const doc = {
      asset: { version: '2.0', generator: 'Школа щитовика' },
      scenes: [scene], scene: 0, nodes: [], meshes: [], materials: [],
      accessors: [], bufferViews: []
    };
    const bin = [], materials = new Map(), pages = new Map();
    let length = 0;
    function bufferView(data, target) {
      const byteLength = data.byteLength ?? data.size;
      const view = { buffer: 0, byteOffset: length, byteLength, target };
      bin.push(data);
      const pad = padding(byteLength);
      if (pad) bin.push(new Uint8Array(pad));
      length += byteLength + pad;
      return doc.bufferViews.push(view) - 1;
    }
    function attribute(array, width, bounds) {
      const index = width === 1;
      const componentType = index ? (array.BYTES_PER_ELEMENT === 2 ? 5123 : 5125) : 5126;
      return doc.accessors.push({
        bufferView: bufferView(array, index ? 34963 : 34962), componentType,
        type: index ? 'SCALAR' : 'VEC' + width, count: array.length / width, ...bounds
      }) - 1;
    }

    // У всех аппаратов общий атлас надписей. В копию попадают лишь области
    // видимых табличек, в том числе при экспорте одного выбранного аппарата.
    function labels(map, uv) {
      const source = map.image, { width, height } = source;
      if (!pages.has(map)) {
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Не удалось подготовить надписи для GLB.');
        pages.set(map, { canvas, ctx, seen: new Set(), index: pages.size });
      }
      const { ctx, seen } = pages.get(map);
      // Каждая табличка в volume-scene — PlaneGeometry с четырьмя вершинами.
      for (let i = 0; i < uv.length; i += 8) {
        const x = Math.round(uv[i] * width), y = Math.round(uv[i + 1] * height);
        const w = Math.round(uv[i + 2] * width) - x, h = Math.round(uv[i + 5] * height) - y;
        const key = y * width + x;
        if (seen.has(key)) continue;
        seen.add(key);
        ctx.drawImage(source, x, y, w, h, x, y, w, h);
      }
    }
    function material(m) {
      if (materials.has(m)) return materials.get(m);
      const pbr = {
        baseColorFactor: [...m.color.toArray(), m.opacity],
        metallicFactor: m.metalness ?? 0, roughnessFactor: m.roughness ?? 1
      };
      const mat = { name: m.name || (m.map ? 'Маркировка' : m.metalness > .23 ? 'Металл' : 'Изоляция'),
        pbrMetallicRoughness: pbr };
      if (m.map) {
        pbr.baseColorTexture = { index: pages.get(m.map).index };
        mat.extensions = { KHR_materials_unlit: {} };
        doc.extensionsUsed = ['KHR_materials_unlit'];
      }
      if (m.transparent) mat.alphaMode = 'BLEND';
      if (m.side === 2) mat.doubleSided = true;
      const id = doc.materials.push(mat) - 1;
      materials.set(m, id);
      return id;
    }

    // В volume-scene геометрия уже приведена к общим координатам щита.
    // Переносим точку вращения Blender в центр каждой детали, сохраняя её положение.
    function bounds(a) {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < a.length; i += 3) {
        for (let j = 0; j < 3; j++) {
          min[j] = Math.min(min[j], a[i + j]);
          max[j] = Math.max(max[j], a[i + j]);
        }
      }
      return { min, max };
    }
    const translated = mesh => {
      const arr = mesh.geometry.attributes.position.array, pos = mesh.position.toArray();
      if (pos.every(v => !v)) return arr;
      return arr.map((v, i) => v + pos[i % 3]);
    };
    function primitive(mesh, center) {
      const { attributes: a, index } = mesh.geometry;
      const xyz = new Float32Array(a.position.array.length), coords = translated(mesh);
      for (let i = 0; i < xyz.length; i++) xyz[i] = (coords[i] - center[i % 3]) * mm;
      const attributes = { POSITION: attribute(xyz, 3, bounds(xyz)) };
      if (a.normal) attributes.NORMAL = attribute(a.normal.array, 3);
      if (a.color) attributes.COLOR_0 = attribute(a.color.array, a.color.itemSize);
      if (mesh.material.map) {
        // CanvasTexture загружена в WebGL с flipY. В glTF начало UV сверху.
        const uv = new Float32Array(a.uv.array);
        for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i];
        labels(mesh.material.map, uv);
        attributes.TEXCOORD_0 = attribute(uv, 2);
      }
      const result = { attributes, material: material(mesh.material) };
      if (index) result.indices = attribute(index.array, 1);
      return result;
    }
    for (const group of model.groups) {
      if (!group.visible || !model.root.visible) continue;
      const items = group.children.filter(m => m.visible && m.isMesh && m.material.visible && m.geometry.attributes.position.count);
      if (!items.length) continue;
      const { kind, id } = group.userData;
      const name = group.name || [names[kind] || kind, id].join(' ');
      const boxes = items.map(m => bounds(translated(m)));
      const center = [0, 1, 2].map(j =>
        (Math.min(...boxes.map(b => b.min[j])) + Math.max(...boxes.map(b => b.max[j]))) / 2);
      const translation = group.position.toArray().map((p, i) => (p + center[i]) * mm);
      const primitives = items.map(m => primitive(m, center));
      const mesh = doc.meshes.push({ name, primitives }) - 1;
      scene.nodes.push(doc.nodes.push({ name, mesh, translation, extras: { kind, id } }) - 1);
    }
    if (!scene.nodes.length) throw new Error('В модели нет видимых деталей.');
    if (pages.size) {
      doc.textures = []; doc.images = [];
      const images = await Promise.all(Array.from(pages.values(), ({ canvas }) =>
        new Promise((resolve, reject) => canvas.toBlob(png => {
          if (png) resolve(png);
          else reject(new Error('Не удалось сохранить маркировку в PNG.'));
        }, 'image/png'))));
      for (const png of images) {
        const source = doc.images.push({ mimeType: 'image/png', bufferView: bufferView(png) }) - 1;
        doc.textures.push({ source });
      }
    }
    doc.buffers = [{ byteLength: length }];
    const json = new TextEncoder().encode(JSON.stringify(doc));
    const spaces = new Uint8Array(padding(json.length)).fill(32);
    const jsonSize = json.length + spaces.length;
    const header = words(0x46546c67, 2, 28 + jsonSize + length, jsonSize, 0x4e4f534a);
    return new Blob([header, json, spaces, words(length, 0x004e4942), ...bin], { type: 'model/gltf-binary' });
  };
})();
