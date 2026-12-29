/* Школа щитовика — офлайн-режим. VERSION и ASSETS обновляет tools/build.py */
const VERSION = '3113205972';
const CACHE = 'shk-' + VERSION;
const ASSETS = ["./", "index.html", "manifest.webmanifest", "js/ai.js", "js/app.js", "js/c-gost.js", "js/c-soft.js", "js/c-sym.js", "js/c00.js", "js/c01.js", "js/c02.js", "js/c03.js", "js/c04.js", "js/c05.js", "js/c06a.js", "js/c06b.js", "js/c07.js", "js/c08.js", "js/c09.js", "js/c10.js", "js/c11.js", "js/c12.js", "js/c13.js", "js/c14.js", "js/c15.js", "js/cards.js", "js/control.js", "js/core.js", "js/course-1.js", "js/course-2.js", "js/course-3.js", "js/course-4.js", "js/data-devices.js", "js/data-formulas.js", "js/data-glossary.js", "js/data-norms.js", "js/data-tables.js", "js/ed-core.js", "js/ed-draw.js", "js/ed-lib.js", "js/editor.js", "js/engine.js", "js/estimate-math.js", "js/estimate-read.js", "js/estimate.js", "js/exams-data.js", "js/exams.js", "js/field-abbr.js", "js/field-rules.js", "js/field-stages.js", "js/field.js", "js/games.js", "js/gear-data.js", "js/gear.js", "js/guide-practice.js", "js/guided-studio.js", "js/lesson-visuals.js", "js/media-data.js", "js/media.js", "js/mini-data.js", "js/mission-bench.js", "js/missions-base.js", "js/missions-device.js", "js/missions-field.js", "js/missions-soft.js", "js/missions.js", "js/onsite.js", "js/panel-guide.js", "js/photos.js", "js/product-data.js", "js/product-view.js", "js/products.js", "js/program.js", "js/projects.js", "js/reader.js", "js/render-panel.js", "js/repeat.js", "js/rpg.js", "js/series-papers.js", "js/sim-appliances.js", "js/sim-atlas.js", "js/sim-bench.js", "js/sim-circuit.js", "js/sim-conduit.js", "js/sim-ex-bas.js", "js/sim-ex-cab.js", "js/sim-ex-lab.js", "js/sim-ex-logic.js", "js/sim-ex-motor.js", "js/sim-ex-supply.js", "js/sim-exhibit.js", "js/sim-hands.js", "js/sim-job-ui.js", "js/sim-journey.js", "js/sim-labels.js", "js/sim-lessons.js", "js/sim-levels-basics.js", "js/sim-levels-industrial.js", "js/sim-levels-plans.js", "js/sim-levels-project.js", "js/sim-levels-standard.js", "js/sim-manual.js", "js/sim-papers.js", "js/sim-power.js", "js/sim-practicum.js", "js/sim-room.js", "js/sim-routing.js", "js/sim-scene.js", "js/sim-site-board.js", "js/sim-site-cases.js", "js/sim-site-net.js", "js/sim-site-room.js", "js/sim-site-view.js", "js/sim-site.js", "js/sim-station.js", "js/sim-study.js", "js/sim-world.js", "js/simulation.js", "js/studio.js", "js/study-data.js", "js/svg.js", "js/sync.js", "js/tts.js", "js/volume-cad.js", "js/volume-devices.js", "js/volume-export.js", "js/volume-scene.js", "js/volume-wires.js", "js/volume.js", "js/workshop.js", "img/1.webp", "img/2.webp", "img/3.webp", "img/4.webp", "img/5.webp", "img/pg-add.webp", "img/pg-checks.webp", "img/pg-controls.webp", "img/pg-del.webp", "img/pg-device.webp", "img/pg-drag.webp", "img/pg-edit.webp", "img/pg-export.webp", "img/pg-factory.webp", "img/pg-handoff.webp", "img/pg-mode.webp", "img/pg-moved.webp", "img/pg-occupied.webp", "img/pg-outdoor.webp", "img/pg-overview.webp", "img/pg-pins.webp", "img/pg-remove.webp", "img/pg-save.webp", "img/pg-scheme.webp", "img/pg-size.webp", "img/pg-solo.webp", "img/pg-tools.webp", "img/pg-top.webp", "img/pg-unwired.webp", "img/wiki-0.webp", "img/wiki-13.webp", "img/wiki-14.webp", "img/wiki-16.webp", "img/wiki-20.webp", "img/wiki-23.webp", "img/wiki-24.webp", "img/wiki-30.webp", "img/wiki-31.webp", "img/wiki-32.webp", "img/wiki-4.webp", "img/wiki-41.webp", "img/wiki-43.webp", "img/wiki-45.webp", "img/wiki-46.webp", "img/wiki-47.webp", "img/wiki-49.webp", "img/wiki-5.webp", "img/wiki-51.webp", "img/wiki-52.webp", "img/wiki-53.webp", "img/wiki-54.webp", "img/wiki-55.webp", "img/wiki-56.webp", "img/wiki-57.webp", "img/wiki-58.webp", "img/wiki-59.webp", "img/wiki-60.webp", "img/wiki-61.webp", "img/wiki-63.webp", "img/wiki-9.webp", "img/motion-circuit.gif", "img/motion-generator.gif", "img/motion-induction.gif", "img/motion-motor.gif", "img/motion-multiway.gif", "img/motion-phase.gif", "img/motion-power.gif", "img/motion-pulse.gif", "img/motion-relay.gif", "img/motion-sine.gif", "img/motion-finder.mp4", "img/motion-rcd.mp4", "img/motion-trix.mp4", "fonts/ps2p-cyr.woff2", "fonts/ps2p-lat.woff2", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-192.png", "icons/maskable-512.png", "icons/favicon.svg", "audio/panel-guide.mp3", "vendor/three-r160.min.js", "razbory/index.json", "anki/short/shk2-blanks.gif", "anki/short/shk2-blanks.png", "anki/short/shk2-breaking.gif", "anki/short/shk2-breaking.png", "anki/short/shk2-c16.gif", "anki/short/shk2-c16.png", "anki/short/shk2-cable.gif", "anki/short/shk2-cable.png", "anki/short/shk2-coil.gif", "anki/short/shk2-coil.png", "anki/short/shk2-combined.gif", "anki/short/shk2-combined.png", "anki/short/shk2-continuity.gif", "anki/short/shk2-continuity.png", "anki/short/shk2-core.gif", "anki/short/shk2-core.png", "anki/short/shk2-current.gif", "anki/short/shk2-current.png", "anki/short/shk2-curve.gif", "anki/short/shk2-curve.png", "anki/short/shk2-dark.gif", "anki/short/shk2-dark.png", "anki/short/shk2-direction.gif", "anki/short/shk2-direction.png", "anki/short/shk2-feed.gif", "anki/short/shk2-feed.png", "anki/short/shk2-flat.gif", "anki/short/shk2-flat.png", "anki/short/shk2-freight.gif", "anki/short/shk2-freight.png", "anki/short/shk2-handover.gif", "anki/short/shk2-handover.png", "anki/short/shk2-imbalance.gif", "anki/short/shk2-imbalance.png", "anki/short/shk2-insulation.gif", "anki/short/shk2-insulation.png", "anki/short/shk2-jacket.gif", "anki/short/shk2-jacket.png", "anki/short/shk2-labels.gif", "anki/short/shk2-labels.png", "anki/short/shk2-node.gif", "anki/short/shk2-node.png", "anki/short/shk2-origin.gif", "anki/short/shk2-origin.png", "anki/short/shk2-package.gif", "anki/short/shk2-package.png", "anki/short/shk2-packs.gif", "anki/short/shk2-packs.png", "anki/short/shk2-pairs.gif", "anki/short/shk2-pairs.png", "anki/short/shk2-poles.gif", "anki/short/shk2-poles.png", "anki/short/shk2-power.gif", "anki/short/shk2-power.png", "anki/short/shk2-redact.gif", "anki/short/shk2-redact.png", "anki/short/shk2-rescue.gif", "anki/short/shk2-rescue.png", "anki/short/shk2-reserve.gif", "anki/short/shk2-reserve.png", "anki/short/shk2-restart.gif", "anki/short/shk2-restart.png", "anki/short/shk2-retest.gif", "anki/short/shk2-retest.png", "anki/short/shk2-rows.gif", "anki/short/shk2-rows.png", "anki/short/shk2-screen.gif", "anki/short/shk2-screen.png", "anki/short/shk2-shell.gif", "anki/short/shk2-shell.png", "anki/short/shk2-six.gif", "anki/short/shk2-six.png", "anki/short/shk2-size.gif", "anki/short/shk2-size.png", "anki/short/shk2-skus.gif", "anki/short/shk2-skus.png", "anki/short/shk2-solid.gif", "anki/short/shk2-solid.png", "anki/short/shk2-space.gif", "anki/short/shk2-space.png", "anki/short/shk2-step.gif", "anki/short/shk2-step.png", "anki/short/shk2-strip.gif", "anki/short/shk2-strip.png", "anki/short/shk2-testkey.gif", "anki/short/shk2-testkey.png", "anki/short/shk2-trip.gif", "anki/short/shk2-trip.png", "anki/short/shk2-twoamps.gif", "anki/short/shk2-twoamps.png", "anki/short/shk2-typo.gif", "anki/short/shk2-typo.png", "anki/short/shk2-voltage.gif", "anki/short/shk2-voltage.png", "anki/media/shk-real-mcb-1p.webp", "anki/media/shk-real-busbars-n-pe.webp", "anki/media/shk-real-comb.webp", "anki/media/shk-real-board.webp"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((a) => new Request(a, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('shk-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  const path = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (!ASSETS.includes(path || './')) return;
  // Не сохраняем произвольные строки запроса в кэше приложения.
  const key = new URL(url.pathname,url.origin).href;
  e.respondWith((async()=>{
    const cache = await caches.open(CACHE);
    if(path==='razbory/index.json'){
      try{
        const r=await fetch(req);
        if(r.ok&&!r.redirected)await cache.put(key,r.clone());
        return r;
      }catch(err){
        const copy=await cache.match(key);
        if(copy)return copy;
        throw err;
      }
    }
    const hit=await cache.match(path===''?'index.html':key);
    return hit||fetch(req);
  })());
});
