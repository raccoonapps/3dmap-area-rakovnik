// Interiér kostela sv. Bartoloměje (Rakovník): zdroj souboru interior.glb.
//   node <jádro>/tools/models/build-model.mjs models/kostel-sv-bartolomeje/source/interior.mjs
//
// Zjednodušený model podle veřejných podkladů (model.json: interior.references, interior.points), ne zaměření:
// trojlodí o třech polích s lomenými arkádami, presbytář o třech polích s 5/8 závěrem (vnější obrys z vnějšího
// modelu), kruchta s varhanami u západní stěny, Rejskova kazatelna u severního pilíře, novogotický hlavní oltář,
// boční oltáře, lavice, cínová křtitelnice, náhrobníky pod kruchtou a fresky na severní stěně presbytáře.
// Střechy, věž, opěráky, štíty a fiály se převezmou z vnějšího modelu, aby stavba zvenku vypadala stejně.
//
// Souřadnice stavebnice: x východ, n sever, y výška od paty modelu (m). Pata = podlaha lodi.

const C = {
  plasterOut: [0.84, 0.77, 0.59], plasterIn: [0.88, 0.83, 0.7], ochre: [0.86, 0.68, 0.32], maroon: [0.5, 0.17, 0.14],
  sandstone: [0.77, 0.69, 0.54], paving: [0.73, 0.68, 0.59], blue: [0.16, 0.27, 0.52], star: [0.96, 0.82, 0.42],
  ribRed: [0.6, 0.21, 0.15], oak: [0.56, 0.39, 0.23], darkOak: [0.34, 0.21, 0.12], carpet: [0.55, 0.08, 0.09],
  white: [0.93, 0.9, 0.83], gold: [0.86, 0.67, 0.29], glass: [0.62, 0.68, 0.66], lead: [0.16, 0.16, 0.17],
  iron: [0.13, 0.13, 0.14], marbleRed: [0.58, 0.24, 0.2], marbleGrey: [0.56, 0.55, 0.52], pewter: [0.62, 0.63, 0.62],
  tin: [0.8, 0.81, 0.82], niche: [0.2, 0.25, 0.42], painting: [0.32, 0.24, 0.17], skin: [0.86, 0.74, 0.62],
  mantle: [0.22, 0.33, 0.62], stone: [0.83, 0.8, 0.74], brass: [0.78, 0.6, 0.27],
};
const STAINED = [[0.22, 0.36, 0.78], [0.78, 0.18, 0.16], [0.92, 0.72, 0.25], [0.3, 0.6, 0.35], [0.85, 0.82, 0.7]];

// Půdorys (vnější líce z vnějšího modelu kostel-sv-bartolomeje.glb)
const HALL = { west: -18.7, east: 2.05, south: -13.3, north: 10.0 };
const NAVE = { south: -6.5, north: 3.6, axis: -1.45 };
const BAYS = [-18.7, -11.75, -4.7, 2.05];
const PIER = 1.3;
const FLOOR_P = 0.45;                                    // podlaha presbytáře
const KRUCHTA = { x0: -18.7, x1: -14.9, y: 4.5 };

export default async function build(kit, { dir }) {
  const { Mesh, wall, archBand, wallPanel, vault, ribs, stars, floor, stairs, paving, bakeSky, readGlb, split, hash, openingOutline, earcut } = kit;

  const shell = new Mesh(), vaults = new Mesh(), detail = new Mesh(), floors = new Mesh(), outside = new Mesh();
  const props = {}, prop = (name) => (props[name] ||= new Mesh());
  const parts = [], walk = {}, walkOut = new Mesh(), collide = [], glass = [];
  const addWalk = (name, mesh) => { (walk[name] ||= new Mesh()).add(mesh); };
  const solid = (name, mesh) => collide.push({ name, mesh });

  // ------------------------------------------------------------------------------------------- vnější díly
  const exterior = await readGlb(`${dir}/kostel-sv-bartolomeje.glb`);
  const kept = { slate: new Mesh(), stone: new Mesh(), plaster: new Mesh(), dark: new Mesh(), gold: new Mesh() };
  for (const { material, mesh } of exterior) {
    if (material === 'slate' || material === 'towerRoof') kept.slate.add(mesh);
    else if (material === 'gold') kept.gold.add(mesh);
    else if (material === 'wall') kept.plaster.add(split(mesh, (...t) => Math.min(...t.map(p => p[2])) >= 10.7)[0]);   // štíty nad okapy
    else if (material === 'ashlar') {
      // bez desky portálu (otvor je teď skutečný)
      kept.stone.add(split(mesh, (...t) => !t.every(p => Math.abs(p[0] + 19.73) < 0.06 && p[2] < 6.1 && p[1] > -3.3 && p[1] < 0.4))[0]);
    } else if (material === 'dark') {
      // okna ve zdech jsou teď otvory se sklem; zůstanou okna věže a lucerny sanktusníku
      kept.dark.add(split(mesh, (...t) => t.some(p => p[2] > 15.2) || t.every(p => p[1] > 10.9 && p[0] > 3))[0]);
    }
  }

  // ------------------------------------------------------------------------------------------- zdi
  const frames = {};
  const stripes = (i, y) => (Math.floor(y / 0.5) % 2 ? C.maroon : C.ochre);
  const windowsOf = {};
  function addWall(id, options, windowList = []) {
    const openings = [...(options.openings || []), ...windowList];
    frames[id] = wall(shell, { inner: C.plasterIn, outer: C.plasterOut, reveal: C.plasterIn, ...options, openings });
    windowsOf[id] = windowList;
    return frames[id];
  }
  const aisleWindow = (s, w, ys, yc) => ({ s, w, y0: 3.0, ys, yc });
  // jižní loď (vnější líc n −14,3), okna podle vnějšího modelu
  addWall('south', { a: [-19.9, -13.8], b: [3.05, -13.8], t: 1.0, y0: -1.5, y1: 10.8 },
    [-15.6, -8.4, -1.3].map(x => aisleWindow(x + 19.9, 1.8, 7.8, 9.15)));
  // severní loď (vnější líc n 11,0), zevnitř zleva = jih
  addWall('north', { a: [3.5, 10.5], b: [-19.5, 10.5], t: 1.0, y0: -1.5, y1: 10.8 },
    [-2.25, -8.45, -15.45].map(x => aisleWindow(3.5 - x, 1.6, 7.6, 8.8)));
  // západní stěna: jižní, střední (portál a velké okno) a severní část
  addWall('westS', { a: [-19.3, -7.5], b: [-19.3, HALL.south], t: 1.2, y0: -1.5, y1: 10.8 });
  const portal = { s: 4.6 - NAVE.axis, w: 2.4, y0: -1.5, ys: 3.0, yc: 4.8 };
  addWall('westM', { a: [-19.2, 4.6], b: [-19.2, -7.5], t: 1.0, y0: -1.5, y1: 15.7, openings: [portal] },
    [{ s: 4.6 - NAVE.axis, w: 3.0, y0: 7.0, ys: 12.0, yc: 14.25 }]);
  addWall('westN', { a: [-19.1, HALL.north], b: [-19.1, 4.6], t: 0.8, y0: -1.5, y1: 10.8 });
  // východní stěna lodí s vítězným obloukem
  addWall('eastS', { a: [2.55, HALL.south], b: [2.55, -7.5], t: 1.0, y0: -1.5, y1: 10.8 });
  const triumph = { s: NAVE.axis + 7.5, w: 8.0, y0: -1.5, ys: 8.0, yc: 12.6 };
  addWall('eastM', { a: [2.55, -7.5], b: [2.55, 4.6], t: 1.0, y0: -1.5, y1: 15.7, outer: C.plasterIn, reveal: stripes, revealStep: 0.5, openings: [triumph] });
  addWall('eastN', { a: [2.775, 4.6], b: [2.775, HALL.north], t: 1.45, y0: -1.5, y1: 10.8 });
  // arkády (lomené oblouky v pruzích okrová / tmavě červená)
  const arcadeOpenings = (origin, sign) => [
    [-18.05, -12.4], [-11.1, -5.35], [-4.05, 1.4],
  ].map(([x0, x1]) => ({ s: sign * ((x0 + x1) / 2 - origin), w: x1 - x0, y0: 0, ys: 5.8, yc: 8.6 }));
  const southArcade = arcadeOpenings(HALL.west, 1), northArcade = arcadeOpenings(HALL.east, -1);
  addWall('arcadeS', { a: [HALL.west, -7.0], b: [HALL.east, -7.0], t: 1.0, y0: 0, y1: 15.7, outer: C.plasterIn, reveal: stripes, revealStep: 0.5, openings: southArcade });
  addWall('arcadeN', { a: [HALL.east, 4.1], b: [HALL.west, 4.1], t: 1.0, y0: 0, y1: 15.7, outer: C.plasterIn, reveal: stripes, revealStep: 0.5, openings: northArcade });
  for (const [id, list] of [['arcadeS', southArcade], ['arcadeN', northArcade], ['eastM', [triumph]]]) {
    for (const opening of list) for (const side of [1, -1]) archBand(detail, frames[id], { ...opening, y0: Math.max(0, opening.y0) }, side, 0.38, [C.ochre, C.maroon]);
  }

  // presbytář: osa zdí 0,6 m uvnitř vnějšího obrysu, závěr podle vnějšího modelu
  const outerP = [[2.55, -7.5], [18.0, -7.5], [20.6, -5.4], [21.8, -1.45], [20.6, 2.5], [18.0, 4.6], [3.05, 4.6]];
  const centerP = offsetLine(outerP, 0.6), innerP = offsetLine(outerP, 1.2);
  const presbyteryWindows = {
    0: [[7.55, 1.8, 12.0, 13.35], [11.45, 1.8, 12.0, 13.35], [13.3, 1.6, 11.8, 13.0], [16.3, 1.6, 11.8, 13.0]],
    5: [[16.3, 1.6, 11.8, 13.0], [13.3, 1.6, 11.8, 13.0]],
  };
  for (let i = 0; i < centerP.length - 1; i++) {
    const a = centerP[i], b = centerP[i + 1];
    const extA = i ? cornerExtension(centerP[i - 1], a, b, 0.6) : 0, extB = i < centerP.length - 2 ? cornerExtension(a, b, centerP[i + 2], 0.6) : 0;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, un = (b[1] - a[1]) / L;
    const A = [a[0] - ux * extA, a[1] - un * extA], B = [b[0] + ux * extB, b[1] + un * extB];
    let list = [];
    if (presbyteryWindows[i]) {
      list = presbyteryWindows[i].map(([x, w, ys, yc]) => ({ s: Math.abs(x - A[0]), w, y0: 4.5, ys, yc }));
    } else if (i >= 1 && i <= 4) {
      list = [{ s: extA + L / 2, w: 1.3, y0: 4.5, ys: 11.6, yc: 12.85 }];
    }
    addWall(`presbytery${i}`, { a: A, b: B, t: 1.2, y0: -1.5, y1: 15.0 }, list);
  }
  // pás mezi okapem presbytáře (15,0) a lodi (15,7) nad prvními dvěma poli
  shell.box(3.05, 10.7, -7.5, -6.9, 14.9, 15.7, C.plasterOut).box(3.5, 10.7, 4.0, 4.6, 14.9, 15.7, C.plasterOut);

  // okna: sklo (každé okno vlastní uzel, prohlížeč z něj dělá paprsky slunce), olověné pruty a kamenný středový sloupek
  let windowCount = 0;
  for (const [id, list] of Object.entries(windowsOf)) {
    const frame = frames[id], stained = id.startsWith('presbytery') || id === 'westM';
    for (const opening of list) {
      const pane = new Mesh(), side = -0.35;              // sklo blíž vnějšímu líci
      const outline = openingOutline({ ...opening, steps: 10 });
      const index = earcut(outline.flat());
      for (let k = 0; k < index.length; k += 3) {
        const [p, q, r] = [index[k], index[k + 1], index[k + 2]].map(j => outline[j]);
        pane.tri(frame.P(p[0], p[1], side, 0.02), frame.P(q[0], q[1], side, 0.02), frame.P(r[0], r[1], side, 0.02), stained ? [0.42, 0.45, 0.55] : C.glass);
      }
      // barevná nebo čirá okénka v mřížce (jen celá uvnitř obrysu)
      const cw = 0.36, ch = 0.48;
      for (let s = opening.s - opening.w / 2; s < opening.s + opening.w / 2 - 1e-6; s += cw) {
        for (let y = opening.y0; y < opening.yc; y += ch) {
          const corners = [[s, y], [s + cw, y], [s + cw, y + ch], [s, y + ch]];
          if (!corners.every(c => inside(outline, c))) continue;
          const k = hash(windowCount, Math.round(s * 10), Math.round(y * 10));
          const color = stained ? STAINED[Math.floor(k * STAINED.length)] : C.glass.map(v => v * (0.9 + 0.12 * k));
          const g = 0.025;
          pane.quad(...[[s + g, y + g], [s + cw - g, y + g], [s + cw - g, y + ch - g], [s + g, y + ch - g]].map(([u, v]) => frame.P(u, v, side, 0)), color);
          pane.quad(...[[s + g, y + ch - g], [s + cw - g, y + ch - g], [s + cw - g, y + g], [s + g, y + g]].map(([u, v]) => frame.P(u, v, side, 0)), color);
        }
      }
      glass.push({ name: `glass-${id}-${windowCount++}`, mesh: pane });
      // olověné pruty a středový sloupek
      if (opening.w >= 1.5) {
        const m0 = frame.P(opening.s - 0.06, opening.y0, side, 0.03), m1 = frame.P(opening.s + 0.06, opening.y0, side, 0.03);
        const m2 = frame.P(opening.s + 0.06, opening.ys + (opening.yc - opening.ys) * 0.55, side, 0.03), m3 = frame.P(opening.s - 0.06, opening.ys + (opening.yc - opening.ys) * 0.55, side, 0.03);
        detail.quad(m0, m1, m2, m3, C.sandstone).quad(m3, m2, m1, m0, C.sandstone);
      }
    }
  }

  // ------------------------------------------------------------------------------------------- klenby
  const samples = [];
  const blueVault = (i, a, t) => C.blue.map(v => v * (0.93 + 0.1 * hash(i, Math.round(a * 10), Math.round(t * 10))));
  const vaultRibs = [];
  const bay = (x0, x1, n0, n1, h) => {
    const ring = [[x0, n0], [x1, n0], [x1, n1], [x0, n1]];
    vaultRibs.push(...vault(vaults, ring, [(x0 + x1) / 2, (n0 + n1) / 2], { ...h, color: blueVault, divisions: 8, samples }));
  };
  for (let i = 0; i < 3; i++) {
    bay(BAYS[i], BAYS[i + 1], NAVE.south, NAVE.north, { hs: 9.6, hc: 15.0, hw: 14.4 });
    bay(BAYS[i], BAYS[i + 1], HALL.south, -7.5, { hs: 5.6, hc: 9.9, hw: 9.4 });
    bay(BAYS[i], BAYS[i + 1], 4.6, HALL.north, { hs: 5.6, hc: 9.9, hw: 9.4 });
  }
  const apseStart = innerP[1][0];
  const pBays = [3.05, 3.05 + (apseStart - 3.05) / 3, 3.05 + 2 * (apseStart - 3.05) / 3, apseStart];
  for (let i = 0; i < 3; i++) bay(pBays[i], pBays[i + 1], innerP[0][1], innerP.at(-1)[1], { hs: 9.0, hc: 14.4, hw: 13.6 });
  const apse = [innerP[1], innerP[2], innerP[3], innerP[4], innerP[5]];
  const apseRing = [...apse, [apseStart, innerP.at(-1)[1]]].filter((p, i, all) => i === 0 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.05);
  vaultRibs.push(...vault(vaults, apseRing, [apseStart + 1.4, NAVE.axis], { hs: 9.0, hc: 14.4, hw: 13.6, color: blueVault, divisions: 8, samples }));
  ribs(detail, vaultRibs, { w: 0.24, d: 0.15, colors: [C.ribRed, C.ochre] });
  stars(detail, samples.filter(([, , , i, p, q]) => p >= 2 && hash(i, p, q, samples.length) < 0.42).map(([x, n, y]) => [x, n, y]), C.star, 0.1);

  // ------------------------------------------------------------------------------------------- podlahy
  const rect = (x0, x1, n0, n1) => [[x0, n0], [x1, n0], [x1, n1], [x0, n1]];
  paving(floors, HALL.west, HALL.east, HALL.south, HALL.north, 0.003, 0.6, C.paving);
  addWalk('walk-hall', floor(rect(HALL.west, HALL.east + 1.0, HALL.south, HALL.north), 0));
  addWalk('walk-hall', floor(rect(-19.75, HALL.west, -2.65, -0.25), 0));                     // práh portálu
  paving(floors, -19.7, HALL.west, -2.65, -0.25, 0.003, 0.6, C.sandstone);
  // pod triumfálním obloukem na šířku lodi: užší dlažba by u ostění nechala prosvítat terén
  const archS = Math.min(innerP[0][1], NAVE.south), archN = Math.max(innerP.at(-1)[1], NAVE.north);
  paving(floors, HALL.east, 3.55, archS, archN, 0.003, 0.5, C.paving);
  addWalk('walk-hall', floor(rect(HALL.east, 3.6, innerP[0][1], innerP.at(-1)[1]), 0));
  // stupně do presbytáře a podlaha presbytáře
  for (const [k, x0] of [[1, 3.55], [2, 4.05]]) {
    floors.box(x0, x0 + 0.5, archS, archN, -0.2, 0.15 * k, C.sandstone);
    addWalk('walk-hall', floor(rect(x0, x0 + 0.5, innerP[0][1], innerP.at(-1)[1]), 0.15 * k));
  }
  const presbyteryFloor = [[4.55, innerP[0][1]], ...innerP.slice(1, -1), [4.55, innerP.at(-1)[1]]];
  floors.prism(ccw(presbyteryFloor), -0.2, FLOOR_P, C.paving);
  addWalk('walk-hall', floor(presbyteryFloor, FLOOR_P));
  paving(floors, 4.55, apseStart, innerP[0][1], innerP.at(-1)[1], FLOOR_P + 0.003, 0.5, C.paving);
  // koberec uličkou lodi až k oltáři
  floors.box(-14.6, 3.55, -2.25, -0.65, 0, 0.012, C.carpet);
  floors.box(4.55, 16.4, -2.25, -0.65, FLOOR_P, FLOOR_P + 0.012, C.carpet);
  // podium hlavního oltáře
  const podium = [[16.4, -4.2], [apseStart + 1.2, -4.2], [apseStart + 1.2, 1.3], [16.4, 1.3]];
  floors.prism(podium, FLOOR_P - 0.1, FLOOR_P + 0.15, C.sandstone);
  addWalk('walk-hall', floor(podium, FLOOR_P + 0.15));

  // venkovní stupně před portálem (nad terénem se kreslí, pod ním zmizí; chůze bere vyšší z obou)
  const apron = rect(-22.2, -19.7, -3.85, 0.95);
  outside.prism(apron, -1.6, 0, C.sandstone);
  walkOut.add(floor(apron, 0));
  for (let k = 1; k <= 4; k++) {
    const x0 = -22.2 - 0.42 * k, n0 = -3.85 - 0.42 * k, n1 = 0.95 + 0.42 * k, y = -0.25 * k;
    for (const ring of [rect(x0, x0 + 0.42, n0, n1), rect(x0 + 0.42, -19.7, n0, n0 + 0.42), rect(x0 + 0.42, -19.7, n1 - 0.42, n1)]) {
      outside.prism(ring, -1.6, y, C.sandstone);
      walkOut.add(floor(ring, y));
    }
  }

  // ------------------------------------------------------------------------------------------- dveře
  const leaf = new Mesh().box(0, 2.4, -0.045, 0.045, 0, 3.0, C.darkOak);
  for (let k = 0; k < 6; k++) leaf.box(0.05 + k * 0.39, 0.06 + k * 0.39 + 0.012, -0.055, 0.055, 0.05, 2.95, C.oak);
  for (const y of [0.5, 1.5, 2.5]) leaf.box(0.05, 2.35, -0.06, 0.06, y, y + 0.06, C.iron);
  leaf.box(2.05, 2.2, -0.11, -0.06, 1.15, 1.3, C.iron);       // klika uvnitř
  parts.push({ name: 'door-west', translation: [HALL.west - 0.06, NAVE.axis - 1.2, 0], rotation: Math.PI / 2, mesh: leaf, material: 'wood', extras: { swing: -95, name: 'Západní portál' } });
  // tympanon (pevná dřevěná výplň oblouku nad křídlem)
  const tympanum = openingOutline({ s: portal.s, w: portal.w, y0: portal.ys, ys: portal.ys, yc: portal.yc, steps: 8 });
  const tIndex = earcut(tympanum.flat());
  for (let k = 0; k < tIndex.length; k += 3) {
    const [p, q, r] = [tIndex[k], tIndex[k + 1], tIndex[k + 2]].map(j => tympanum[j]);
    detail.tri(frames.westM.P(p[0], p[1], 0), frames.westM.P(q[0], q[1], 0), frames.westM.P(r[0], r[1], 0), C.darkOak);
  }
  archBand(detail, frames.westM, { ...portal, y0: 0 }, -1, 0.32, [C.sandstone, [0.7, 0.62, 0.48]]);   // ostění portálu zvenku

  // ------------------------------------------------------------------------------------------- kruchta
  const kr = prop('prop-kruchta');
  kr.box(KRUCHTA.x0, KRUCHTA.x1, NAVE.south, HALL.north, KRUCHTA.y - 0.35, KRUCHTA.y, C.plasterIn);
  paving(kr, KRUCHTA.x0, KRUCHTA.x1, NAVE.south, HALL.north, KRUCHTA.y + 0.003, 0.4, C.oak, 0.08);
  addWalk('walk-kruchta', floor(rect(KRUCHTA.x0, KRUCHTA.x1, NAVE.south, HALL.north), KRUCHTA.y));
  // zábradlí s kružbou
  kr.box(KRUCHTA.x1 - 0.18, KRUCHTA.x1, NAVE.south, 8.6, KRUCHTA.y, KRUCHTA.y + 1.05, C.plasterIn);
  kr.box(KRUCHTA.x1 - 0.22, KRUCHTA.x1 + 0.04, NAVE.south, 8.6, KRUCHTA.y + 1.05, KRUCHTA.y + 1.12, C.sandstone);
  for (let n = NAVE.south + 0.3; n < 8.4; n += 0.9) {
    kr.box(KRUCHTA.x1, KRUCHTA.x1 + 0.02, n, n + 0.62, KRUCHTA.y + 0.2, KRUCHTA.y + 0.9, C.ochre);
    kr.box(KRUCHTA.x1 + 0.02, KRUCHTA.x1 + 0.03, n + 0.08, n + 0.54, KRUCHTA.y + 0.28, KRUCHTA.y + 0.82, C.maroon);
  }
  kr.box(KRUCHTA.x1 - 0.05, KRUCHTA.x1 + 0.05, NAVE.south, HALL.north, KRUCHTA.y - 0.6, KRUCHTA.y - 0.35, C.ochre);
  solid('collide-kruchta-parapet', new Mesh().box(KRUCHTA.x1 - 0.2, KRUCHTA.x1 + 0.04, NAVE.south, 8.6, KRUCHTA.y, KRUCHTA.y + 1.1, C.stone));
  for (const n of [-4.2, 1.3, 7.3]) {
    kr.pier(KRUCHTA.x1 - 0.1, n, 0.24, 8, 0, KRUCHTA.y - 0.6, C.sandstone);
    kr.pier(KRUCHTA.x1 - 0.1, n, 0.34, 8, 0, 0.35, C.sandstone);
    kr.pier(KRUCHTA.x1 - 0.1, n, 0.32, 8, KRUCHTA.y - 0.85, KRUCHTA.y - 0.6, C.sandstone);
    solid(`collide-kruchta-column-${n}`, new Mesh().pier(KRUCHTA.x1 - 0.1, n, 0.34, 8, 0, KRUCHTA.y - 0.6, C.stone));
  }
  // schodiště podél severní stěny (stoupá na západ)
  const flight = stairs({ x: -8.4, n: 9.35, heading: Math.PI, w: 1.1, count: 26, rise: KRUCHTA.y / 26, run: 6.5 / 26, color: C.oak });
  prop('prop-stairs').add(flight.steps);
  addWalk('walk-stairs', flight.walk);
  prop('prop-stairs').box(-14.9, -8.9, 8.74, 8.8, 0, 0.06, C.darkOak);
  for (let k = 0; k <= 12; k++) {
    const x = -8.9 - k * 0.5, top = (8.4 + x) / -6.5 * KRUCHTA.y + 0.95;
    prop('prop-stairs').box(x - 0.025, x + 0.025, 8.745, 8.795, Math.max(0, (8.4 + x) / -6.5 * KRUCHTA.y), top, C.darkOak);
  }
  railing(prop('prop-stairs'), [-8.9, 8.77, 0.9], [-14.9, 8.77, KRUCHTA.y + 0.95]);
  solid('collide-kruchta-rail', new Mesh().box(-14.9, -8.9, 8.7, 8.82, 0, KRUCHTA.y + 1.0, C.stone));

  // varhany (1896, Em. Š. Petr, op. 94, dva manuály): dvě věže skříně kolem západního okna a nízká střední část
  const organ = prop('prop-organ');
  for (const [n0, n1] of [[-5.9, -3.3], [0.4, 3.0]]) {
    organ.box(KRUCHTA.x0, KRUCHTA.x0 + 1.3, n0, n1, KRUCHTA.y, 10.2, C.darkOak);
    organ.prism(ccw([[KRUCHTA.x0, n0], [KRUCHTA.x0 + 1.3, n0], [KRUCHTA.x0 + 1.3, n1], [KRUCHTA.x0, n1]]), 10.2, 10.35, C.gold);
    kit.pyramid(organ, ccw([[KRUCHTA.x0 + 0.2, n0 + 0.2], [KRUCHTA.x0 + 1.1, n0 + 0.2], [KRUCHTA.x0 + 1.1, n1 - 0.2], [KRUCHTA.x0 + 0.2, n1 - 0.2]]), 10.35, [KRUCHTA.x0 + 0.65, (n0 + n1) / 2, 11.6], C.darkOak);
    // píšťaly prospektu (cín), nejdelší uprostřed
    const count = 9;
    for (let k = 0; k < count; k++) {
      const n = n0 + 0.2 + (k + 0.5) * (n1 - n0 - 0.4) / count, len = 3.2 - Math.abs(k - (count - 1) / 2) * 0.32;
      organ.pier(KRUCHTA.x0 + 1.38, n, 0.1, 8, 5.6, 5.6 + len, C.tin);
      organ.pier(KRUCHTA.x0 + 1.38, n, 0.05, 8, 5.25, 5.6, C.tin);
    }
    solid(`collide-organ-${n0}`, new Mesh().box(KRUCHTA.x0, KRUCHTA.x0 + 1.5, n0, n1, KRUCHTA.y, 10.2, C.stone));
  }
  organ.box(KRUCHTA.x0, KRUCHTA.x0 + 0.9, -3.3, 0.4, KRUCHTA.y, 6.6, C.darkOak);
  for (let k = 0; k < 11; k++) organ.pier(KRUCHTA.x0 + 0.98, -3.1 + k * 0.33, 0.07, 6, 5.0, 6.4 - Math.abs(k - 5) * 0.08, C.tin);
  // hrací stůl a lavice varhaníka (sedí čelem na západ)
  organ.box(-17.3, -16.7, -2.1, -0.8, KRUCHTA.y, KRUCHTA.y + 1.15, C.darkOak);
  organ.box(-16.72, -16.5, -2.0, -0.9, KRUCHTA.y + 0.75, KRUCHTA.y + 0.8, C.white);         // klaviatura
  organ.box(-16.74, -16.56, -2.0, -0.9, KRUCHTA.y + 0.86, KRUCHTA.y + 0.91, C.white);
  organ.box(-16.2, -15.85, -2.0, -0.9, KRUCHTA.y + 0.42, KRUCHTA.y + 0.48, C.oak);
  organ.box(-16.18, -15.87, -1.98, -1.9, KRUCHTA.y, KRUCHTA.y + 0.42, C.oak).box(-16.18, -15.87, -1.0, -0.92, KRUCHTA.y, KRUCHTA.y + 0.42, C.oak);
  solid('collide-organ-console', new Mesh().box(-17.3, -16.5, -2.1, -0.8, KRUCHTA.y, KRUCHTA.y + 1.15, C.stone));
  parts.push({ name: 'seat-organ', translation: [-16.02, NAVE.axis, KRUCHTA.y + 0.45], rotation: -Math.PI / 2, extras: { kind: 'organ' } });

  // ------------------------------------------------------------------------------------------- kazatelna
  // Matěj Rejsek, 1504 (zdroje se liší o rok), z jednoho pískovcového bloku ve tvaru kalichu; stříška Mocker 1885
  const pulpit = prop('prop-pulpit'), px = -4.7, pn = 2.85, basket = 2.3;
  pulpit.pier(px, pn, 0.28, 8, 0, 1.5, C.sandstone);
  for (let k = 0; k < 4; k++) pulpit.pier(px, pn, 0.28 + 0.12 * (k + 1), 8, 1.5 + k * 0.17, 1.5 + (k + 1) * 0.17, C.sandstone);
  pulpit.pier(px, pn, 0.74, 8, 2.18, basket, C.sandstone);
  const sides = octagon(px, pn, 0.74);
  for (let i = 0; i < 8; i++) {
    const a = sides[i], b = sides[(i + 1) % 8];
    if (i === 7) continue;                                // vstup od schodů (východní strana)
    const frame = wall(pulpit, { a, b, t: 0.12, y0: basket, y1: basket + 1.05, inner: C.sandstone, innerSide: 'left' });
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    wallPanel(pulpit, frame, 0.08, L - 0.08, basket + 0.18, basket + 0.88, -1, [0.7, 0.61, 0.46], 0.01);
    wallPanel(pulpit, frame, 0.14, L - 0.14, basket + 0.26, basket + 0.8, -1, C.sandstone, 0.02);
    const guard = new Mesh();
    wall(guard, { a, b, t: 0.14, y0: basket, y1: basket + 1.05, inner: C.stone });
    solid(`collide-pulpit-side-${i}`, guard);
  }
  addWalk('walk-pulpit', floor(octagon(px, pn, 0.66), basket));
  solid('collide-pulpit-stem', new Mesh().pier(px, pn, 0.36, 8, 0, 1.9, C.stone));
  pulpit.pier(px, pn, 0.95, 8, 5.4, 5.62, C.darkOak);
  kit.pyramid(pulpit, octagon(px, pn, 0.85), 5.62, [px, pn, 7.4], C.darkOak);
  pulpit.pier(px, pn, 0.04, 6, 7.4, 7.9, C.gold);
  pulpit.box(px - 0.1, px + 0.1, 3.5, 3.6, basket + 1.0, 5.4, C.darkOak);                      // zadní deska ke stříšce
  const pulpitStairs = stairs({ x: -1.9, n: pn, heading: Math.PI, w: 0.8, count: 13, rise: basket / 13, run: 2.13 / 13, color: C.sandstone });
  pulpit.add(pulpitStairs.steps);
  addWalk('walk-pulpit', pulpitStairs.walk);
  for (const side of [-1, 1]) {
    railing(pulpit, [-2.2, pn + side * 0.42, 0.95], [-4.0, pn + side * 0.42, basket + 0.95]);
    solid(`collide-pulpit-rail-${side > 0 ? 'n' : 's'}`, new Mesh().box(-4.0, -2.25, pn + side * 0.42 - 0.06, pn + side * 0.42 + 0.06, 0, basket + 1.0, C.stone));
  }

  // ------------------------------------------------------------------------------------------- lavice (nové dubové, 2023)
  const pews = prop('prop-pews');
  let seatCount = 0;
  for (let row = 0; row < 14; row++) {
    const xf = -2.6 - row * 0.88;
    for (const [n0, n1] of [[-5.9, -2.4], [-0.5, 2.2]]) {
      pews.box(xf - 0.44, xf, n0, n1, 0.42, 0.47, C.oak);                       // sedák
      pews.box(xf - 0.5, xf - 0.44, n0, n1, 0.47, 0.98, C.oak);                 // opěradlo
      pews.box(xf - 0.52, xf - 0.42, n0, n1, 0.98, 1.02, C.darkOak);
      for (const n of [n0, n1 - 0.06]) pews.box(xf - 0.52, xf + 0.02, n, n + 0.06, 0, 1.05, C.darkOak);   // bočnice
      pews.box(xf + 0.12, xf + 0.3, n0 + 0.06, n1 - 0.06, 0.1, 0.18, C.darkOak);          // klekátko
      solid(`collide-pew-${row}-${n0 < 0 && n1 < 0 ? 's' : 'n'}`, new Mesh().box(xf - 0.52, xf + 0.3, n0, n1, 0, 1.05, C.stone));
      for (const n of [n0 + 0.7, n1 - 0.7]) {
        parts.push({ name: `seat-pew-${++seatCount}`, translation: [xf - 0.22, n, 0.45], rotation: Math.PI / 2, extras: { kind: 'pew' } });
      }
    }
  }

  // ------------------------------------------------------------------------------------------- hlavní oltář
  // novogotický, 1875 (Josef Heidelberk), asi 12 m vysoký a 3,3 m široký, se třemi věžičkami
  const altar = new Mesh(), ay = FLOOR_P + 0.15, ax = apseStart + 0.4, an = NAVE.axis;
  altar.box(ax - 1.3, ax - 0.4, an - 1.2, an + 1.2, ay, ay + 1.0, C.white);                 // menza
  altar.box(ax - 1.31, ax - 1.29, an - 1.0, an + 1.0, ay + 0.15, ay + 0.85, C.gold);
  altar.box(ax - 0.4, ax + 0.4, an - 1.65, an + 1.65, ay, ay + 1.9, C.white);                 // predela
  altar.box(ax - 0.42, ax - 0.38, an - 1.4, an + 1.4, ay + 1.1, ay + 1.7, C.gold);
  altar.box(ax - 0.2, ax + 0.4, an - 1.65, an + 1.65, ay + 1.9, ay + 6.4, C.white);           // retabulum
  for (const [n, w, h] of [[an, 0.9, 4.0], [an - 1.05, 0.6, 3.2], [an + 1.05, 0.6, 3.2]]) {
    altar.box(ax - 0.22, ax - 0.2, n - w / 2, n + w / 2, ay + 2.1, ay + 2.1 + h, C.niche);  // nika
    altar.box(ax - 0.5, ax - 0.25, n - 0.16, n + 0.16, ay + 2.15, ay + 2.15 + h * 0.62, C.white);   // socha
    altar.pier(ax - 0.37, n, 0.1, 8, ay + 2.15 + h * 0.62, ay + 2.37 + h * 0.62, C.skin);
    altar.box(ax - 0.24, ax - 0.2, n - w / 2 - 0.06, n + w / 2 + 0.06, ay + 2.1 + h, ay + 2.2 + h, C.gold);
  }
  for (const [n, top, r] of [[an, 12.0, 0.42], [an - 1.25, 9.6, 0.3], [an + 1.25, 9.6, 0.3]]) {
    altar.pier(ax + 0.1, n, r, 8, ay + 6.4, top - 2.4, C.white);
    altar.pier(ax + 0.1, n, r + 0.04, 8, top - 2.4, top - 2.25, C.gold);
    kit.pyramid(altar, octagon(ax + 0.1, n, r), top - 2.25, [ax + 0.1, n, top - 0.25], C.white);
    altar.pier(ax + 0.1, n, 0.04, 6, top - 0.25, top, C.gold);
    altar.box(ax + 0.08, ax + 0.12, n - 0.18, n + 0.18, top - 0.15, top - 0.1, C.gold);
  }
  for (const n of [an - 1.62, an + 1.62]) kit.pyramid(altar, octagon(ax + 0.1, n, 0.12), ay + 6.4, [ax + 0.1, n, ay + 7.6], C.gold);
  altar.box(ax - 0.75, ax - 0.45, an - 0.2, an + 0.2, ay + 1.0, ay + 1.55, C.gold);           // svatostánek
  for (const n of [an - 0.9, an - 0.55, an + 0.55, an + 0.9]) altar.pier(ax - 0.62, n, 0.03, 6, ay + 1.0, ay + 1.45, C.white);
  parts.push({ name: 'altar-main', mesh: altar, material: 'plaster' });
  const candleLights = [];
  for (const n of [an - 0.9, an - 0.55, an + 0.55, an + 0.9]) candleLights.push([ax - 0.62, n, ay + 1.52, 'candle', [1, 0.66, 0.34], 0.55, 4.5]);
  candleLights.push([ax - 2.0, an + 1.9, ay + 1.9, 'candle', [1, 0.18, 0.12], 0.35, 3.5]);       // věčné světlo
  detail.pier(ax - 2.0, an + 1.9, 0.09, 8, ay + 1.8, ay + 1.95, C.marbleRed);
  detail.box(ax - 2.01, ax - 1.99, an + 1.89, an + 1.91, ay + 1.95, 11.5, C.brass);

  // boční oltáře (barokní): sv. Jana Nepomuckého v severní lodi, sv. Vojtěcha v jižní
  for (const [n0, n1] of [[5.6, 9.0], [-12.1, -8.7]]) {
    const side = new Mesh(), x1 = HALL.east, nm = (n0 + n1) / 2;
    side.box(x1 - 0.9, x1, n0 + 0.5, n1 - 0.5, 0, 1.05, C.marbleGrey);
    side.box(x1 - 0.35, x1, n0, n1, 1.0, 5.4, C.marbleRed);
    side.box(x1 - 0.37, x1 - 0.35, nm - 0.8, nm + 0.8, 1.6, 4.4, C.gold);
    side.box(x1 - 0.39, x1 - 0.37, nm - 0.7, nm + 0.7, 1.7, 4.3, C.painting);
    for (const n of [n0 + 0.25, n1 - 0.25]) {
      side.pier(x1 - 0.55, n, 0.16, 10, 1.0, 4.9, C.marbleRed);
      side.pier(x1 - 0.55, n, 0.2, 10, 4.9, 5.1, C.gold);
    }
    side.box(x1 - 0.7, x1, n0, n1, 5.1, 5.35, C.gold);
    kit.pyramid(side, ccw([[x1 - 0.5, nm - 0.6], [x1, nm - 0.6], [x1, nm + 0.6], [x1 - 0.5, nm + 0.6]]), 5.35, [x1 - 0.25, nm, 6.6], C.gold);
    parts.push({ name: `altar-side-${n0 > 0 ? 'n' : 's'}`, mesh: side, material: 'plaster' });
    for (const n of [nm - 0.5, nm + 0.5]) {
      detail.pier(x1 - 0.7, n, 0.03, 6, 1.0, 1.35, C.white);
      candleLights.push([x1 - 0.7, n, 1.42, 'candle', [1, 0.66, 0.34], 0.4, 3.5]);
    }
  }

  // ------------------------------------------------------------------------------------------- další vybavení
  // cínová křtitelnice (konvář Jan z Rakovníka; datace podle zdrojů 1490–1591)
  const font = prop('prop-font'), fx = -16.2, fn = -10.6;
  font.pier(fx, fn, 0.5, 8, 0, 0.25, C.sandstone);
  for (let k = 0; k < 3; k++) {
    const a = k * 2 * Math.PI / 3;
    font.pier(fx + 0.28 * Math.cos(a), fn + 0.28 * Math.sin(a), 0.06, 6, 0.25, 0.72, C.pewter);
  }
  font.pier(fx, fn, 0.42, 12, 0.72, 0.8, C.pewter).pier(fx, fn, 0.55, 12, 0.8, 1.12, C.pewter).pier(fx, fn, 0.58, 12, 1.12, 1.18, C.pewter);
  kit.pyramid(font, octagon(fx, fn, 0.5), 1.18, [fx, fn, 1.7], C.pewter);
  font.pier(fx, fn, 0.05, 6, 1.7, 1.85, C.gold);
  solid('collide-font', new Mesh().pier(fx, fn, 0.6, 8, 0, 1.2, C.stone));

  // pieta a stojan na svíčky (jižní loď)
  const pieta = prop('prop-pieta'), sx = -10.2;
  pieta.box(sx - 0.55, sx + 0.55, HALL.south, HALL.south + 0.75, 0, 1.15, C.sandstone);
  pieta.box(sx - 0.38, sx + 0.38, HALL.south + 0.1, HALL.south + 0.62, 1.15, 1.75, C.stone);
  pieta.box(sx - 0.3, sx + 0.3, HALL.south + 0.15, HALL.south + 0.45, 1.75, 2.35, C.stone);
  pieta.pier(sx, HALL.south + 0.32, 0.13, 8, 2.35, 2.62, C.stone);
  pieta.box(sx - 0.55, sx + 0.45, HALL.south + 0.45, HALL.south + 0.7, 1.5, 1.68, C.stone);    // tělo Krista na klíně
  solid('collide-pieta', new Mesh().box(sx - 0.55, sx + 0.55, HALL.south, HALL.south + 0.75, 0, 2.4, C.stone));
  const votive = prop('prop-votive'), vn = HALL.south + 1.55;
  votive.box(sx - 0.7, sx + 0.7, vn - 0.25, vn + 0.25, 0.88, 0.92, C.iron);
  votive.box(sx - 0.66, sx + 0.66, vn - 0.21, vn + 0.21, 0.92, 0.94, [0.3, 0.3, 0.3]);
  for (const [u, v] of [[-0.65, -0.2], [0.65, -0.2], [-0.65, 0.2], [0.65, 0.2]]) votive.box(sx + u - 0.02, sx + u + 0.02, vn + v - 0.02, vn + v + 0.02, 0, 0.88, C.iron);
  votive.box(sx + 0.75, sx + 0.95, vn - 0.15, vn + 0.15, 0, 0.75, C.iron);                   // pokladnička
  solid('collide-votive', new Mesh().box(sx - 0.72, sx + 0.97, vn - 0.27, vn + 0.27, 0, 0.95, C.stone));
  parts.push({ name: 'candles-votive', translation: [sx, vn, 0.94], extras: { slots: 12 } });

  // Panna Maria na konzole jižního pilíře (čelem do lodi)
  const madonna = prop('prop-madonna'), mx = -11.75, mn = NAVE.south;
  madonna.box(mx - 0.3, mx + 0.3, mn, mn + 0.35, 2.7, 2.95, C.gold);
  madonna.box(mx - 0.2, mx + 0.2, mn + 0.05, mn + 0.3, 2.95, 4.05, C.mantle);
  madonna.box(mx - 0.14, mx + 0.14, mn + 0.08, mn + 0.28, 4.05, 4.25, C.white);
  madonna.pier(mx, mn + 0.18, 0.1, 8, 4.25, 4.48, C.skin);
  madonna.pier(mx, mn + 0.18, 0.15, 10, 4.5, 4.55, C.gold);

  // chórové lavice v presbytáři
  for (const [n0, n1, desk] of [[innerP[0][1], innerP[0][1] + 0.55, [innerP[0][1] + 0.75, innerP[0][1] + 1.0]], [innerP.at(-1)[1] - 0.55, innerP.at(-1)[1], [innerP.at(-1)[1] - 1.0, innerP.at(-1)[1] - 0.75]]]) {
    const stalls = prop(`prop-stalls-${n0 > 0 ? 'n' : 's'}`), back = n0 < 0 ? [n0, n0 + 0.12] : [n1 - 0.12, n1];
    stalls.box(5.0, 10.0, ...back, FLOOR_P, FLOOR_P + 2.4, C.darkOak);
    stalls.box(5.0, 10.0, n0, n1, FLOOR_P + 0.42, FLOOR_P + 0.48, C.oak);
    for (let x = 5.0; x <= 10.0; x += 0.62) stalls.box(x, x + 0.05, n0, n1, FLOOR_P, FLOOR_P + 1.0, C.darkOak);
    stalls.box(5.0, 10.0, ...desk, FLOOR_P, FLOOR_P + 1.05, C.oak);
    stalls.box(4.95, 10.05, ...back, FLOOR_P + 2.4, FLOOR_P + 2.55, C.gold);
    solid(`collide-stalls-${n0 > 0 ? 'n' : 's'}`, new Mesh().box(5.0, 10.0, Math.min(n0, desk[0]), Math.max(n1, desk[1]), FLOOR_P, FLOOR_P + 1.1, C.stone));
  }

  // fresky na severní stěně presbytáře: osm výjevů ve dvou řadách (výjevy jen naznačené barevnými poli)
  const northWall = frames.presbytery5, frescoColors = [[0.62, 0.42, 0.3], [0.55, 0.5, 0.38], [0.48, 0.3, 0.24], [0.5, 0.52, 0.42], [0.66, 0.52, 0.36]];
  for (let row = 0; row < 2; row++) for (let k = 0; k < 4; k++) {
    const x0 = 4.3 + k * 1.55, x1 = x0 + 1.45, y0 = FLOOR_P + 2.7 + row * 2.3, y1 = y0 + 2.1;
    const s0 = sAlong(northWall, x1), s1 = sAlong(northWall, x0);
    wallPanel(detail, northWall, s0, s1, y0, y1, 1, [0.55, 0.36, 0.24], 0.01);
    for (let m = 0; m < 5; m++) {
      const u0 = s0 + 0.08 + hash(row, k, m) * 0.9, v0 = y0 + 0.1 + hash(k, row, m, 2) * 1.4;
      wallPanel(detail, northWall, u0, Math.min(s1 - 0.08, u0 + 0.22 + hash(m, k) * 0.3), v0, Math.min(y1 - 0.08, v0 + 0.4 + hash(m, row) * 0.5), 1, frescoColors[(row * 4 + k + m) % 5], 0.015);
    }
  }

  // náhrobníky pod kruchtou (Johanka Rejsková 1591 – červený mramor; Libertinové 1730)
  wallPanel(detail, frames.westS, -7.5 - -9.0, -7.5 - -10.0, 0.25, 2.25, 1, C.marbleRed, 0.03);
  wallPanel(detail, frames.westN, HALL.north - 7.5, HALL.north - 6.5, 0.25, 2.25, 1, C.marbleGrey, 0.03);

  // křížová cesta: 14 obrazů na stěnách bočních lodí
  for (const [id, xs, toS] of [['south', [-17.8, -14.65, -11.5, -8.35, -5.2, -2.05, 1.1], x => x + 19.9], ['north', [1.4, -0.1, -1.6, -3.1, -4.6, -6.1, -7.6], x => 3.5 - x]]) {
    for (const x of xs) {
      const s = toS(x);
      wallPanel(detail, frames[id], s - 0.3, s + 0.3, 1.95, 2.75, 1, C.darkOak, 0.03);
      wallPanel(detail, frames[id], s - 0.24, s + 0.24, 2.02, 2.68, 1, C.gold, 0.04);
      wallPanel(detail, frames[id], s - 0.2, s + 0.2, 2.06, 2.64, 1, C.painting, 0.05);
    }
  }

  // ------------------------------------------------------------------------------------------- světla
  const lights = [];
  const chandelier = (x, n, y, top) => {
    const ch = prop('prop-chandeliers');
    ch.pier(x, n, 0.03, 6, y + 0.4, top, C.iron);                                   // tyč (tenčí by se zdálky rozpadla na čárky)
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, a1 = (k + 1) * Math.PI / 6, r = 0.85;
      const p = [x + r * Math.cos(a), n + r * Math.sin(a)], q = [x + r * Math.cos(a1), n + r * Math.sin(a1)];
      wall(ch, { a: p, b: q, t: 0.05, y0: y, y1: y + 0.07, inner: C.brass });
      ch.pier(p[0], p[1], 0.025, 6, y + 0.06, y + 0.22, C.white);
      ch.pier(x + (p[0] - x) * 0.5, n + (p[1] - n) * 0.5, 0.02, 4, y, y + 0.4, C.brass);
    }
    ch.pier(x, n, 0.12, 8, y - 0.2, y + 0.4, C.brass);
    lights.push([x, n, y + 0.3, 'chandelier', [1, 0.8, 0.55], 1.5, 13]);
  };
  for (let i = 0; i < 3; i++) chandelier((BAYS[i] + BAYS[i + 1]) / 2, NAVE.axis, 7.2, 14.8);
  chandelier((pBays[1] + pBays[2]) / 2, NAVE.axis, 7.6, 14.3);
  for (let i = 0; i < 3; i++) for (const n of [(HALL.south - 7.5) / 2, (4.6 + HALL.north) / 2]) {
    const x = (BAYS[i] + BAYS[i + 1]) / 2;
    prop('prop-chandeliers').pier(x, n, 0.18, 10, 5.6, 5.75, C.brass).pier(x, n, 0.025, 6, 5.75, 9.5, C.iron);
    lights.push([x, n, 5.5, 'lamp', [1, 0.86, 0.68], 0.9, 9]);
  }
  for (const light of [...lights, ...candleLights]) {
    const [x, n, y, kind, color, intensity, range] = light;
    parts.push({ name: `light-${kind}-${parts.length}`, translation: [x, n, y], extras: { kind, color, intensity, range } });
  }

  // ------------------------------------------------------------------------------------------- body s příběhem
  const info = {
    kostel: [-17.0, NAVE.axis, 0], kazatelna: [-3.6, 1.7, 0], fresky: [7.2, innerP.at(-1)[1] - 1.3, FLOOR_P],
    oltar: [15.6, NAVE.axis, FLOOR_P], varhany: [-15.6, 0.2, KRUCHTA.y], krtitelnice: [-15.0, -10.6, 0], nahrobky: [-17.6, -9.5, 0],
  };
  for (const [id, at] of Object.entries(info)) parts.push({ name: `info-${id}`, translation: at });

  // ------------------------------------------------------------------------------------------- světlo oblohy a zápis
  const exteriorSolids = [kept.slate, kept.stone, kept.plaster];
  const drawn = [shell, vaults, detail, floors, outside, ...Object.values(props)];
  const blockers = [shell, vaults, floors, outside, ...exteriorSolids, ...Object.values(props)];
  const altars = parts.filter(p => p.name.startsWith('altar-')).map(p => p.mesh);
  bakeSky([...drawn, ...altars], [...blockers, ...altars], { voxel: 0.45, rays: 36 });

  parts.push(
    { name: 'shell', mesh: shell, material: 'plaster' },
    { name: 'vaults', mesh: vaults, material: 'vault' },
    { name: 'details', mesh: detail, material: 'detail' },
    { name: 'floors', mesh: floors, material: 'stone' },
    { name: 'steps-outside', mesh: outside, material: 'stone' },
    { name: 'roofs', mesh: kept.slate, material: 'slate' },
    { name: 'ashlar', mesh: kept.stone, material: 'stone' },
    { name: 'gables', mesh: kept.plaster, material: 'plaster' },
    { name: 'tower-openings', mesh: kept.dark, material: 'dark' },
    { name: 'crosses', mesh: kept.gold, material: 'gold' },
    ...Object.entries(props).map(([name, mesh]) => ({ name, mesh, material: name === 'prop-organ' || name === 'prop-chandeliers' ? 'metal' : 'wood',
      ...(name === 'prop-chandeliers' ? { extras: { shadow: false } } : {}) })),
    ...glass.map(({ name, mesh }) => ({ name, mesh, material: 'glass' })),
    ...Object.entries(walk).map(([name, mesh]) => ({ name, mesh, material: 'stone' })),
    { name: 'walk-outside', mesh: walkOut, material: 'stone', extras: { outside: true } },
    ...collide.map(({ name, mesh }) => ({ name: name.replace(/\./g, '_'), mesh, material: 'stone' })),
  );
  const materials = {
    plaster: { roughness: 0.93 }, vault: { roughness: 0.95 }, detail: { roughness: 0.85, doubleSided: true },
    stone: { roughness: 0.9 }, slate: { roughness: 0.75, doubleSided: true }, dark: { roughness: 0.4 },
    gold: { roughness: 0.35, metallic: 0.85 }, wood: { roughness: 0.72 }, metal: { roughness: 0.45, metallic: 0.6 },
    glass: { roughness: 0.15, doubleSided: true },
  };
  return { file: 'interior.glb', parts, materials };
}

/** Madlo: šikmá tyč mezi body [x, n, y]. */
function railing(mesh, a, b) {
  const steps = 12;
  for (let k = 0; k < steps; k++) {
    const p = a.map((v, i) => v + (b[i] - v) * k / steps), q = a.map((v, i) => v + (b[i] - v) * (k + 1) / steps);
    mesh.box(Math.min(p[0], q[0]), Math.max(p[0], q[0]) + 0.001, p[1] - 0.03, p[1] + 0.03, Math.min(p[2], q[2]), Math.min(p[2], q[2]) + 0.05, C.darkOak);
  }
}

/** Pravidelný osmiúhelník proti směru hodin (strany rovnoběžné s osami). */
function octagon(x, n, r) {
  return Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(Math.PI / 8 + i * Math.PI / 4), n + r * Math.sin(Math.PI / 8 + i * Math.PI / 4)]);
}

function ccw(ring) {
  const area = ring.reduce((sum, p, i) => sum + p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1], 0);
  return area >= 0 ? ring : ring.slice().reverse();
}

function inside(ring, [x, y]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Lomená čára posunutá doleva (dovnitř stavby obcházené proti směru hodin) o d, s ostrými rohy. */
function offsetLine(points, d) {
  const normal = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
  return points.map((p, i) => {
    const prev = points[i - 1], next = points[i + 1];
    if (!prev) { const m = normal(p, next); return [p[0] + m[0] * d, p[1] + m[1] * d]; }
    if (!next) { const m = normal(prev, p); return [p[0] + m[0] * d, p[1] + m[1] * d]; }
    const m0 = normal(prev, p), m1 = normal(p, next), m = [m0[0] + m1[0], m0[1] + m1[1]];
    const scale = d / (1 + m0[0] * m1[0] + m0[1] * m1[1]);
    return [p[0] + m[0] * scale, p[1] + m[1] * scale];
  });
}

/** Prodloužení úseku zdi v rohu, aby vnější líce na sebe navázaly. */
function cornerExtension(a, b, c, half) {
  const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
  const turn = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
  return half * Math.tan(turn / 2);
}

/** Poloha s na zdi pro souřadnici x (zeď vede vodorovně po x). */
function sAlong(frame, x) {
  return (x - frame.P(0, 0, 0)[0]) * Math.sign(frame.ux || 1);
}
