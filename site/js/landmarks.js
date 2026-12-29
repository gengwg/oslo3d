import * as THREE from 'three';
import { Builder, ll, G } from './util.js';
import * as T from './tex.js';

export function buildLandmarks(scene, city) {
  const stone = new THREE.MeshStandardMaterial({ color: 0xe4dccb, vertexColors: true, roughness: .8, emissive: 0xffd2a0, emissiveIntensity: 0 }), stone0 = new THREE.MeshStandardMaterial({ color: 0x5a5550, roughness: .8 });
  const L = { stone, solid: city.solid = [], lanterns: [], open: [] }; // open: discs kept free of trees and parked cars
  // floodlit at night in its own colours
  stone.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); }; city.night.push([stone, .5]);
  const flat = (b, mat) => city.layer(b, mat);
  const pv = new Builder(), lawn = new Builder(), soil = new Builder(), glow = (color, k = 1, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, emissive: o.e ?? 0xffc875, emissiveIntensity: 0, roughness: .2, metalness: .3, ...o.m }); city.night.push([m, k]); return m; };
  const circle = (x, z, r, n = 48) => { const p = []; for (let i = 0; i < n; i++) p.push(x + Math.cos(i / n * 6.283) * r, z + Math.sin(i / n * 6.283) * r); return p; };
  // local frame at x,z turned by a: u to the right, v to the front
  const frame = (x, z, a) => {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u + s * v, z - s * u + c * v], g = new THREE.Group(); g.position.set(x, G(x, z), z); g.rotation.y = a; scene.add(g);
    const f = { at, a, g, solid: (u, v, r) => city.solid.push([...at(u, v), r]), face: (u, v, U, V) => { const p = at(u, v), q = at(U, V); return [p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1])]; } };
    f.mesh = (b, m, cast = true) => { const o = new THREE.Mesh(b.isBufferGeometry ? b : b.build(), m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
    f.put = (parts, u, v, ry = 0, rad = 0) => { const q = new THREE.Group(); parts.forEach((p, i) => { const m = new THREE.Mesh(p, stone); m.castShadow = m.receiveShadow = true; q.add(m); }); q.position.set(u, 0, v); q.rotation.y = ry; g.add(q); if (rad) f.solid(u, v, rad); return q; };
    f.sign = (text, u, y, v, w, h, o = {}) => { const t = T.label(text, { w: o.vertical ? 1024 : 1024, h: Math.round(1024 * (o.vertical ? w / h : h / w)), ...o }), mt = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .6 }); city.night.push([mt, .6]); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .14), [stone0, stone0, stone0, stone0, mt, o.back === false ? stone0 : mt]); m.position.set(u, y, v); m.rotation.y = o.ry || 0; m.castShadow = true; g.add(m); return m; };
    f.letters = (text, u, y, v, w, h, color = '#d3201a', ry = 0, font = 'Georgia,serif') => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = color; c.font = `400 230px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 512, 134, 1000); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .25, alphaTest: .4 }), q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(u, y, v); q.rotation.y = ry; g.add(q); return q; };
    f.rect = (u, v, w, d) => [at(u - w / 2, v - d / 2), at(u + w / 2, v - d / 2), at(u + w / 2, v + d / 2), at(u - w / 2, v + d / 2)].flat();
    f.pave = (u, v, w, d, c = 0xe4e1da) => pv.poly(f.rect(u, v, w, d), 0, 2.4, c); f.grass = (u, v, w, d) => lawn.poly(f.rect(u, v, w, d), 0, 9, 0xe6ecd2);
    f.wall = (u0, v0, u1, v1, h, c, cap = 0x4b5052) => { const b = new Builder(), l = Math.hypot(u1 - u0, v1 - v0), a2 = Math.atan2(u1 - u0, v1 - v0); b.box((u0 + u1) / 2, h / 2, (v0 + v1) / 2, .45, h, l, c, a2); b.box((u0 + u1) / 2, h + .16, (v0 + v1) / 2, .95, .32, l + .3, cap, a2); f.mesh(b, stone); for (let q = 1; q < l; q += 3) f.solid(u0 + (u1 - u0) * q / l, v0 + (v1 - v0) * q / l, 1.2); };
    return f;
  };
  const gable = (b, u, v, w, d, y, rise, col) => { for (const k of [1, -1]) b.quad([u + k * (w / 2 + .5), y, v + k * d / 2], [u + k * (w / 2 + .5), y, v - k * d / 2], [u, y + rise, v - k * d / 2], [u, y + rise, v + k * d / 2], undefined, col); }; // ridge along v
  const BRICK = 0xbb8462, BRICK2 = 0xa8714f, WHITE = 0xf3efe4, COPPER = 0x6fae98, GRAN = 0x8d8783, BRONZE = 0x55695f, GOLD = 0xd9ac3a, rad = d => d * Math.PI / 180, GLS = 0x2b3a44;
  const V3 = (...a) => new THREE.Vector3(...a), pole = (b, a, c, r0, r1, col, n = 8) => { const A = V3(...a), C = V3(...c), d = C.clone().sub(A); b.geo(new THREE.CylinderGeometry(r1, r0, d.length(), n), new THREE.Matrix4().compose(A.add(C).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1)), col); };
  const ball = (b, x, y, z, sx, sy, sz, col) => b.geo(new THREE.SphereGeometry(1, 14, 10), new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z), col);
  const spire = (b, u, y, v, w, h, col, n = 4) => b.geo(new THREE.ConeGeometry(w / (n === 4 ? Math.SQRT2 : 2), h, n), new THREE.Matrix4().makeRotationY(n === 4 ? Math.PI / 4 : 0).setPosition(u, y + h / 2, v), col);
  const helm = (b, u, y, v, r, col) => { b.cyl(u, y + r * .5, v, r, r * 1.05, r, col, 12); ball(b, u, y + r * 1.2, v, r * 1.02, r * .75, r * 1.02, col); b.cyl(u, y + r * 2.4, v, r * .42, r * .42, r * 1.1, col, 10); ball(b, u, y + r * 3.1, v, r * .5, r * .42, r * .5, col); b.cyl(u, y + r * 4, v, r * .1, .03, r * 1.6, col, 8); ball(b, u, y + r * 4.8, v, r * .1, r * .1, r * .1, GOLD); };
  const front = (x, z) => Math.atan2(x, z); // angle that turns a frame's front to this direction
  const merlons = (b, u0, v0, u1, v1, y, th, col, gap = 1.7) => { const l = Math.hypot(u1 - u0, v1 - v0), a = Math.atan2(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / gap)); for (let i = 0; i < n; i++) { const t = (i + .5) / n; b.box(u0 + (u1 - u0) * t, y + .4, v0 + (v1 - v0) * t, th, .8, gap * .55, col, a); } };
  // a spot r metres from x,z with nothing built in between, as near as possible to direction a
  const clearView = (x, z, r, a, up, stop = 6) => { for (let i = 0; i < 48; i++) { const t = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .13, X = x + Math.sin(t) * r, Z = z + Math.cos(t) * r; let ok = !city.wetAt(X, Z) && !city.nearDeck(X, Z, 1.5); for (let d = 0; ok && d < r - stop; d += 3) if (d < 40 && city.nearDeck(X - Math.sin(t) * d, Z - Math.cos(t) * d, 0) || city.blocked(X - Math.sin(t) * d, Z - Math.cos(t) * d)) ok = false; if (ok) return [X, Z, t + Math.PI, up]; } return [x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI, up]; };
  const person = (b, u, y, v, s, col, ry = 0) => { ball(b, u, y + 1.62 * s, v, .11 * s, .14 * s, .12 * s, col); b.cyl(u, y + 1.15 * s, v, .17 * s, .21 * s, .72 * s, col, 10); b.cyl(u, y + .42 * s, v, .26 * s, .17 * s, .84 * s, col, 10); };

//LM
  const both = stone.clone(); both.side = THREE.DoubleSide; both.onBeforeCompile = stone.onBeforeCompile; city.night.push([both, .5]);
  const hipf = (b, u0, u1, v0, v1, y, h, ins, col, top = col) => { const a = [[u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0]], t = [[u0 + ins, y + h, v1 - ins], [u1 - ins, y + h, v1 - ins], [u1 - ins, y + h, v0 + ins], [u0 + ins, y + h, v0 + ins]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(a[i], a[j], t[j], t[i], undefined, col); } b.quad(t[0], t[1], t[2], t[3], undefined, top); };
  const arch = (b, u, y, v, w, h, ry = 0, col = GLS, d = .16) => { b.box(u, y + (h - w / 2) / 2, v, w, h - w / 2, d, col, ry); b.geo(new THREE.CylinderGeometry(w / 2, w / 2, d, 18), new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(u, y + h - w / 2, v), col); };
  const row = (n, a, c, f) => { for (let i = 0; i < n; i++) f(n > 1 ? a + (c - a) * i / (n - 1) : (a + c) / 2, i); };
  const dome = (b, u, y, v, r, h, col, n = 24) => b.geo(new THREE.SphereGeometry(1, n, 10, 0, 6.2832, 0, Math.PI / 2), new THREE.Matrix4().makeScale(r, h, r).setPosition(u, y, v), col);
  const bank = (x, z, dx, dz, tx, tz, up, on = 5) => { const l = Math.hypot(dx, dz); let d = 0; while (d < 600 && !city.wetAt(x + dx / l * d, z + dz / l * d)) d += 2; while (d < 900 && city.wetAt(x + dx / l * d, z + dz / l * d)) d += 2; d += on; const X = x + dx / l * d, Z = z + dz / l * d; return [X, Z, Math.atan2(tx - X, tz - Z), up]; };

  { // Opera House: sloping white marble roof rising from the fjord, flat stage tower behind
    const [x, z] = L.opera = [759.5, 673.8], f = frame(x, z, front(.5, -.87)), b = new Builder(), r2 = new Builder(), W = 0xf2f0eb, AL = 0xd8dadd, GL = 0x9fb6c3;
    // sloping roof: from water level at front edge to ridge at back; two planes meeting the stage tower
    b.quad([-75, .5, 60], [75, .5, 60], [60, 25, -30], [-60, 25, -30], undefined, W); // main slope faces SW to the fjord
    b.quad([-75, .5, 60], [-60, 25, -30], [-60, 25, -55], [-75, .5, 15], undefined, W); // west fold
    b.quad([75, .5, 60], [75, .5, 15], [60, 25, -55], [60, 25, -30], undefined, W); // east fold
    b.box(0, 14, -42, 70, 28, 26, AL); // stage tower ~30 m
    b.box(0, 28.4, -42, 72, 1, 28, W);
    b.box(0, 10, 20, 90, 20, 18, GL); // glazed foyer facing the city
    b.box(0, 20.4, 20, 92, .8, 20, W);
    for (const k of [-1, 1]) f.solid(k * 35, -42, 12); f.solid(0, -42, 12); f.solid(0, 20, 8);
    f.mesh(b, stone); f.mesh(r2, both); f.pave(0, 75, 160, 40, 0xe8e6e0);
    L.operaView = clearView(x, z, 115, .6, .22, 8); L.open.push([x, z, 60]);
    // "She Lies" sculpture floating east of the building
    const g = frame(x + 90, z + 30, 0), q = new Builder(); q.box(0, .4, 0, 16, .8, 14, 0x8a8a86);
    q.tri([-4, .8, -4], [5, .8, 3], [1, 12, -1], 0xc8ccd0); q.tri([5, .8, 3], [7, .8, -3], [1, 12, -1], 0xb0b8c0); q.tri([-4, .8, -4], [1, 12, -1], [-2, .8, 4], 0xd0d4d8);
    g.mesh(q, stone); }

  { // MUNCH: leaning tower on a low glass podium
    const [x, z] = L.munch = [854.4, 806.1], f = frame(x, z, front(.3, -.95)), b = new Builder(), POD = 0x8e9a96, TWR = 0x7a8682, GL = 0x4a5455, CROWN = 0xa0aca6;
    b.box(0, 6, 0, 70, 12, 45, GL); // glass podium
    b.box(0, 12.3, 0, 72, .6, 47, POD);
    b.box(0, 30, -2, 40, 36, 30, TWR); // tower body
    // leaning top section: tilted slab shifted south (toward the water)
    b.quad([-20, 48, -17], [20, 48, -17], [24, 60, 5], [-16, 60, 5], undefined, TWR);
    b.quad([-20, 48, 13], [-16, 60, 5], [24, 60, 5], [20, 48, 13], undefined, TWR);
    b.quad([-20, 48, -17], [-16, 60, 5], [-16, 60, 5], [-20, 48, 13], undefined, TWR); // west face
    b.quad([20, 48, -17], [20, 48, 13], [24, 60, 5], [24, 60, 5], undefined, TWR); // east face
    b.quad([-16, 60, 5], [24, 60, 5], [24, 60.5, 5], [-16, 60.5, 5], undefined, CROWN); // crown edge
    // vertical rib texture on the tower
    for (let u = -18; u <= 18; u += 3) b.box(u, 30, 13.2, .3, 36, .15, POD);
    f.mesh(b, stone); for (const u of [-15, 0, 15]) f.solid(u, -2, 8);
    L.munchView = clearView(x, z, 79, .7, .22, 8); L.open.push([x, z, 42]); }

  { // Deichman library: cantilevered top floor with folded roof
    const [x, z] = L.deichman = [689.2, 474.8], f = frame(x, z, front(-.4, -.9)), b = new Builder(), PALE = 0xdcd9d2, DK = 0x5e6a6e;
    b.box(0, 9, 0, 55, 18, 50, PALE); // lower four floors
    // cantilevered top two floors projecting SW toward the Opera
    b.box(-5, 24, 5, 60, 10, 55, PALE);
    b.box(-5, 29.4, 5, 62, .8, 57, 0xc8c4bc);
    // folded roof planes
    b.tri([-30, 29.8, -22], [25, 29.8, -22], [0, 34, 5], PALE);
    b.tri([25, 29.8, -22], [25, 29.8, 32], [0, 34, 5], PALE);
    b.tri([25, 29.8, 32], [-30, 29.8, 32], [0, 34, 5], PALE);
    b.tri([-30, 29.8, 32], [-30, 29.8, -22], [0, 34, 5], PALE);
    // recessed glazing on ground floor
    for (let u = -20; u <= 20; u += 8) b.box(u, 3, 25.2, 5, 6, .2, DK);
    f.mesh(b, stone); f.solid(0, 0, 10); f.solid(-5, 5, 12);
    L.deichmanView = clearView(x, z, 70, .6, .22, 8); L.open.push([x, z, 35]); }

  { // Barcode: 6 thin slabs of varied height and material in an E-W row
    const [x, z] = L.barcode = [1084.9, 580.4], b = new Builder();
    const slabs = [ // [offsetX, width, depth, height, colour]
      [-160, 22, 65, 85, 0xb7a88f],  // DnB pixel facade
      [-95, 24, 70, 72, 0xcfc9be],
      [-25, 20, 60, 95, 0x7c8b96],
      [40, 25, 75, 68, 0x4b5158],
      [110, 22, 62, 88, 0xcfc9be],
      [175, 24, 68, 78, 0x7c8b96],
    ];
    for (const [dx, w, d, h, c] of slabs) {
      b.box(dx, h / 2, 0, w, h, d, c);
      b.box(dx, h + .5, 0, w + 1, 1, d + 1, 0xd8d4cc); // parapet
      city.solid.push([x + dx, z, Math.max(w, d) * .55]);
    }
    const f = frame(x, z, 0); f.mesh(b, stone);
    L.barcodeView = clearView(x, z, 182, .5, .22, 8); L.open.push([x, z, 60]); }

  { // Oslo Central Station: long low hall + red-brick Ostbanehallen
    const [x, z] = L.station = [697.6, 233.5], f = frame(x, z, 0), b = new Builder(), HALL = 0xb9bdc1, OST = 0xd9c9a3, OSTB = 0x9c5b4a;
    b.box(0, 8, -40, 60, 16, 120, HALL); // main hall
    // curved roof
    for (let i = 0; i < 12; i++) { const a0 = Math.PI * i / 12, a1 = Math.PI * (i + 1) / 12; b.quad([-32 * Math.cos(a0), 16 + 6 * Math.sin(a0), -100], [32 * Math.cos(a0), 16 + 6 * Math.sin(a0), -100], [32 * Math.cos(a1), 16 + 6 * Math.sin(a1), -100], [-32 * Math.cos(a1), 16 + 6 * Math.sin(a1), -100], undefined, 0xa8adb2); }
    b.box(0, 8, 40, 60, 16, 20, HALL); // south entrance
    // Ostbanehallen at SW corner
    b.box(-35, 10, 30, 20, 20, 40, OST);
    hipf(b, -45, -25, 10, 50, 20, 4, 3, OSTB);
    for (let v = 14; v <= 46; v += 6) arch(b, -45.1, 1, v, 2.5, 5, Math.PI / 2);
    f.mesh(b, stone); for (let v = -90; v <= 40; v += 20) f.solid(0, v, 10);
    L.stationView = clearView(x, z, 160, .4, .22, 8); L.open.push([x, z, 60]);
    // tiger statue on Jernbanetorget
    const g = frame(x - 50, z + 20, front(-1, 0)), q = new Builder(); q.box(0, .6, 0, 4, 1.2, 3, 0x8a8580);
    ball(q, 0, 2.2, 0, 1.6, .8, .7, BRONZE); ball(q, .9, 2.6, 0, .7, .6, .5, BRONZE); ball(q, 1.3, 2.4, .2, .3, .3, .3, BRONZE);
    for (const s of [-1, 1]) { q.box(s * .6, 1.4, -.2, .2, .8, .2, BRONZE); q.box(s * .6, 1.4, .3, .2, .8, .2, BRONZE); }
    g.mesh(q, stone); }

  { // City Hall: twin brick towers on a U-shaped base
    const [x, z] = L.cityhall = [-362.7, 122.3], f = frame(x, z, front(0, -1)), b = new Builder(), BR = 0x7e3b2e;
    b.box(0, 7.5, 0, 100, 15, 70, BR); // main block
    b.box(0, 15.5, 0, 102, 1, 72, 0x6e3328); // cornice
    // twin towers
    for (const [u, h] of [[-30, 66], [30, 63]]) {
      b.box(u, h / 2, 0, 22, h, 22, BR);
      b.box(u, h + .5, 0, 24, 1, 24, 0x6e3328); // cap
      b.box(u, h + 1.5, 0, 20, 1, 20, 0x5a2e22);
      // clock face
      b.geo(new THREE.CylinderGeometry(3, 3, .3, 24), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(u, h - 6, 11.2), 0xc8b888);
      // vertical slit windows
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) b.box(u - 6 + j * 5, 20 + i * 8, 11.15, 1.2, 5, .1, 0x4a2018);
    }
    // arched entrance on north side
    arch(b, 0, 0, 35.2, 6, 10, 0, 0x4a2018);
    for (const u of [-30, 30]) f.solid(u, 0, 14); f.solid(0, 0, 20);
    f.mesh(b, stone);
    L.cityhallView = clearView(x, z, 92, .5, .22, 8); L.open.push([x, z, 52]); }

  { // Nobel Peace Center: pale rendered hall with pitched slate roof
    const [x, z] = L.nobel = [-569.2, 100.1], f = frame(x, z, front(1, 0)), b = new Builder(), CRM = 0xe3d9c0, SL = 0x5a6068;
    b.box(0, 6, 0, 30, 12, 70, CRM);
    hipf(b, -15, 15, -35, 35, 12, 6, 5, SL);
    // arched windows along the long south face
    for (let v = -28; v <= 28; v += 7) arch(b, 15.1, 2, v, 2.5, 5, Math.PI / 2, 0x6a6050);
    // small modern entrance canopy
    b.box(0, 3, 36, 8, .3, 6, 0xc8c0a8);
    f.mesh(b, stone); f.solid(0, 0, 16);
    L.nobelView = [-534, 96, -1.455, .2]; L.open.push([x, z, 28]); }

  { // Akershus Fortress: walled plateau with Renaissance castle
    const [x, z] = L.akershus = [-217.6, 689.4], f = frame(x, z, front(.3, .95)), b = new Builder(), ST = 0x8a8577, PL = 0xd5ccb8, RF = 0x8c4a3c;
    // ramparts: rough ring of walls
    const ring = [[-180, -120], [-100, -140], [0, -130], [100, -110], [160, -60], [170, 20], [140, 100], [60, 130], [-40, 140], [-140, 110], [-180, 40]];
    for (let i = 0; i < ring.length; i++) { const [u0, v0] = ring[i], [u1, v1] = ring[(i + 1) % ring.length], w = Math.hypot(u1 - u0, v1 - v0), a = Math.atan2(u1 - u0, v1 - v0);
      b.box((u0 + u1) / 2, 6, (v0 + v1) / 2, 4, 12, w + 2, ST, a);
      b.box((u0 + u1) / 2, 12.5, (v0 + v1) / 2, 5, 1, w + 3, 0x7a7568, a);
      merlons(b, u0, v0, u1, v1, 13, 1.2, ST);
      for (let t = 0; t < w; t += 8) f.solid(u0 + (u1 - u0) * t / w, v0 + (v1 - v0) * t / w, 3); }
    // central castle: four wings around a courtyard
    for (const [u, v, w, d] of [[0, -30, 50, 20], [0, 30, 50, 20], [-30, 0, 20, 50], [30, 0, 20, 50]]) {
      b.box(u, 10, v, w, 20, d, PL);
      hipf(b, u - w / 2, u + w / 2, v - d / 2, v + d / 2, 20, 6, 4, RF); }
    // two round medieval towers
    for (const [u, v] of [[-40, -35], [35, 30]]) {
      b.cyl(u, 12, v, 7, 6, 24, ST, 16);
      b.geo(new THREE.ConeGeometry(7.5, 8, 16), new THREE.Matrix4().setPosition(u, 28, v), RF);
      f.solid(u, v, 8); }
    // gatehouse on west approach
    b.box(-170, 8, 0, 12, 16, 14, ST); hipf(b, -176, -164, -7, 7, 16, 4, 3, RF);
    f.mesh(b, stone);
    L.akershusView = clearView(x, z, 228, .6, .22, 8); L.open.push([x, z, 60]); }

  { // Oslo Cathedral: cruciform brick church with tall west tower and copper spire
    const [x, z] = L.cathedral = [385.1, 89.0], f = frame(x, z, front(-1, 0)), b = new Builder(), BR = 0x8e4b3a, BRD = 0x6e3a2e, CU = 0x4e7d6e;
    b.box(0, 10, 0, 35, 20, 50, BR); // nave
    hipf(b, -17.5, 17.5, -25, 25, 20, 6, 5, 0x3a3530);
    b.box(0, 10, -20, 20, 20, 15, BR); // transept
    // west tower: darker upper section + verdigris spire
    b.box(0, 20, 30, 12, 40, 12, BR);
    b.box(0, 44, 30, 12, 8, 12, BRD); // darker 1850 addition
    b.box(0, 48.5, 30, 13, 1, 13, 0x5a3025);
    b.cyl(0, 52, 30, 5, 5, 6, BRD, 8); // drum
    b.geo(new THREE.ConeGeometry(5.5, 14, 8), new THREE.Matrix4().setPosition(0, 62, 30), CU); // copper spire
    b.cyl(0, 70, 30, .08, .03, 3, GOLD, 6);
    arch(b, 0, 0, 36.2, 4, 7, 0, 0x3a2018); // west door
    for (const k of [-1, 1]) for (let v = -15; v <= 15; v += 10) arch(b, k * 17.6, 4, v, 2, 6, Math.PI / 2);
    f.mesh(b, stone); f.solid(0, 30, 8); f.solid(0, 0, 12);
    L.cathedralView = clearView(x, z, 66, .5, .22, 8); L.open.push([x, z, 31]); }

  { // Stortinget: curved yellow-brick chamber facing Karl Johans gate
    const [x, z] = L.storting = [0, -11.1], f = frame(x, z, front(0, -1)), b = new Builder(), YB = 0xc9a75e, GR = 0x7a7a72, SL = 0x55585c;
    b.box(0, 12.5, 10, 70, 25, 40, YB); // main block
    b.box(0, 25.5, 10, 72, 1, 42, GR); // cornice
    hipf(b, -36, 36, -10, 30, 26, 5, 6, SL);
    // semicircular chamber bulging north
    b.geo(new THREE.CylinderGeometry(18, 18, 22, 24, 1, false, Math.PI, Math.PI), new THREE.Matrix4().setPosition(0, 11, -12), YB);
    b.geo(new THREE.CylinderGeometry(18.5, 18.5, 1, 24, 1, false, Math.PI, Math.PI), new THREE.Matrix4().setPosition(0, 22.5, -12), GR);
    dome(b, 0, 23, -12, 17, 8, SL, 24);
    // arcaded base on the north front
    for (let u = -14; u <= 14; u += 4.6) arch(b, u, 0, -30.2, 3, 6, 0, 0x5a4a30);
    // granite base
    b.box(0, 1, 10, 72, 2, 42, GR);
    // two lion statues flanking the stairs
    for (const k of [-1, 1]) { b.box(k * 16, .8, -28, 2, 1.6, 3, GR); ball(b, k * 16, 2.2, -28, .8, .6, 1.2, 0x8a8070); ball(b, k * 16, 2.8, -27, .5, .5, .5, 0x8a8070); }
    f.mesh(b, stone); f.solid(0, 10, 16); f.solid(0, -12, 18);
    L.stortingView = clearView(x, z, 70, .5, .22, 8); L.open.push([x, z, 35]); }

  { // Nationaltheatret: palazzo block with rusticated base and columned portico
    const [x, z] = L.theatre = [-323.7, -166.8], f = frame(x, z, front(0, -1)), b = new Builder(), BASE = 0x8c8a83, UP = 0xdccfb0, RF = 0x4e4a45;
    b.box(0, 4, 0, 70, 8, 45, BASE); // rusticated ground floor
    b.box(0, 14, 0, 70, 12, 45, UP); // upper floors
    b.box(0, 20.5, 0, 72, 1, 47, 0xc8b898); // cornice
    hipf(b, -36, 36, -23, 23, 21, 5, 6, RF);
    // central portico with triangular pediment
    for (const u of [-6, -2, 2, 6]) b.cyl(u, 10, 23.5, .7, .6, 16, 0xe8dcc0, 12);
    b.box(0, 18.5, 23.5, 18, 1.5, 3, UP);
    b.tri([-9, 19.2, 25], [9, 19.2, 25], [0, 24, 25], UP);
    // Ibsen and Bjornson statues
    for (const k of [-1, 1]) { b.box(k * 14, .8, 26, 1.5, 1.6, 1.5, BASE); person(b, k * 14, 1.6, 26, 1.8, BRONZE); }
    f.mesh(b, stone); f.solid(0, 0, 16);
    L.theatreView = clearView(x, z, 66, .5, .22, 8); L.open.push([x, z, 31]); }

  { // Royal Palace: three-storey pale yellow block with central risalit and colonnaded wings
    const [x, z] = L.palace = [-693.1, -455.9], f = frame(x, z, front(1, 0)), b = new Builder(), YEL = 0xe0d3a8, WH = 0xf0ede4, RF = 0x6e6a63;
    b.box(0, 9, 0, 30, 18, 100, YEL); // main corps de logis
    b.box(0, 19, 0, 32, 1, 102, WH); // cornice
    b.box(0, 19.8, 0, 30, .6, 100, RF); // flat roof
    // central projecting risalit with pediment
    b.box(16, 10, 0, 4, 20, 24, YEL);
    b.box(16.5, 20.5, 0, 5, 1, 26, WH);
    b.tri([18.2, 21, -12], [18.2, 21, 12], [18.2, 26, 0], YEL);
    for (const u of [-8, -3, 3, 8]) b.cyl(17, 9, u, .6, .5, 16, WH, 12);
    // lower colonnaded side wings
    for (const k of [-1, 1]) {
      b.box(5, 5, k * 58, 20, 10, 18, YEL);
      b.box(5, 10.5, k * 58, 22, 1, 20, WH);
      b.box(5, 11.2, k * 58, 20, .5, 18, RF);
      for (let v = k * 52; v <= k * 64; v += 3) b.cyl(15.5, 5, v, .4, .35, 10, WH, 10);
    }
    // window rows on main facade
    for (let fl = 0; fl < 3; fl++) for (let v = -44; v <= 44; v += 5) b.box(15.15, 3 + fl * 5.5, v, .1, 3.5, 2, WH);
    f.mesh(b, stone); for (let v = -40; v <= 40; v += 20) f.solid(10, v, 10);
    L.palaceView = clearView(x, z, 92, .4, .22, 8); L.open.push([x, z, 52]);
    // equestrian statue of Karl Johan on Slottsplassen
    const g = frame(x + 50, z, front(1, 0)), q = new Builder(); q.box(0, 2, 0, 3, 4, 5, 0x8a8070);
    ball(q, 0, 5.5, 0, .6, .8, 1.4, BRONZE); ball(q, 0, 6.8, .6, .5, .5, .5, BRONZE); // horse body+head
    for (const s of [-1, 1]) { q.box(s * .3, 4.4, -.4, .15, 1.2, .15, BRONZE); q.box(s * .3, 4.4, .5, .15, 1.2, .15, BRONZE); }
    person(q, 0, 6, -.2, 1.4, BRONZE); g.mesh(q, stone); }

  { // National Museum: grey slate block with glowing Light Hall on the roof
    const [x, z] = L.national = [-636.2, -33.4], f = frame(x, z, front(0, 1)), b = new Builder(), SL = 0x6e7570, LH = 0xdde3e1;
    b.box(0, 12.5, 0, 140, 25, 70, SL);
    b.box(0, 25.5, 0, 142, 1, 72, 0x5a6058); // cornice
    // deep-set vertical window slots
    for (let u = -60; u <= 60; u += 8) b.box(u, 12, 35.2, 1.5, 16, .3, 0x4a5048);
    // Light Hall on the roof
    const lmat = glow(LH, 1.2, { e: 0xdde8e0 });
    b.box(0, 33, -5, 90, 15, 30, LH);
    b.box(0, 40.8, -5, 92, .6, 32, 0xc8d0cc); // rim
    // vertical fins on the Light Hall
    for (let u = -43; u <= 43; u += 4) b.box(u, 33, 10.2, .2, 15, .15, 0xc0c8c4);
    f.mesh(b, stone);
    // Light Hall gets its own glowing mesh
    const lb = new Builder(); lb.box(0, 33, -5, 89, 14.5, 29, LH); f.mesh(lb, lmat);
    for (let u = -50; u <= 50; u += 25) f.solid(u, 0, 10);
    L.nationalView = clearView(x, z, 97, .5, .22, 8); L.open.push([x, z, 56]); }

  { // Vigeland Park: the Monolith on its stepped plateau, bridge, park axis
    const [x, z] = L.monolith = [-1997.9, -1590.0], f = frame(x, z, front(1, 0)), b = new Builder(), GR = 0xb9b4ab;
    // stepped circular platform (three flights of steps)
    for (let i = 0; i < 6; i++) b.cyl(0, i * .4, 0, 14 - i * 1.5, 14 - i * 1.5, .4, GR, 32);
    // the Monolith: slightly tapering column
    b.cyl(0, 10.5, 0, 2.5, 1.8, 17, GR, 16);
    // suggested figure groups around the base
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; b.box(Math.sin(a) * 6, 1.5, Math.cos(a) * 6, 1.5, 3, 1.5, 0xa8a29a); }
    // surrounding 36 figure groups as low blocks
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832; b.box(Math.sin(a) * 20, .8, Math.cos(a) * 20, 1.2, 1.6, 1.2, 0xa8a29a); }
    f.mesh(b, stone); f.solid(0, 0, 5);
    L.monolithView = clearView(x, z, 60, .4, .22, 8); L.open.push([x, z, 30]);
    // bridge to the east
    const g = frame(x + 120, z, front(1, 0)), q = new Builder(); q.box(0, .8, 0, 100, 1.6, 6, GR);
    for (let u = -45; u <= 45; u += 9) for (const s of [-1, 1]) { q.box(u, 2.2, s * 3.2, .4, 1.2, .4, GR); person(q, u, 2.8, s * 3.2, 1.2, BRONZE); }
    g.mesh(q, stone); }

  { // Aker Brygge: mix of mid-rise blocks + old industrial halls along the quay
    const [x, z] = L.akerbrygge = [-881.7, 311.3], b = new Builder(), f = frame(x, z, 0);
    const blocks = [
      [-30, -40, 25, 20, 28, 0x9b5b45], [10, -30, 20, 22, 32, 0xc8a96b],
      [-20, 10, 22, 18, 24, 0x7e93a0], [15, 20, 18, 20, 30, 0x9b5b45],
      [-40, 50, 28, 16, 22, 0xc8a96b], [5, 55, 20, 22, 26, 0x7e93a0],
      [-15, -70, 30, 14, 18, 0x9b5b45], [20, -60, 16, 18, 35, 0xc8a96b],
    ];
    for (const [u, v, w, d, h, c] of blocks) { b.box(u, h / 2, v, w, h, d, c); b.box(u, h + .3, v, w + 1, .6, d + 1, 0xd0ccc4); city.solid.push([x + u, z + v, Math.max(w, d) * .5]); }
    // old gabled industrial hall
    b.box(-50, 4, -10, 12, 8, 30, 0x9b5b45); hipf(b, -56, -44, -25, 5, 8, 4, 3, 0x6a4030);
    f.mesh(b, stone);
    L.akerbryggeView = clearView(x, z, 120, .5, .22, 8); L.open.push([x, z, 60]); }

  { // Tjuvholmen: Astrup Fearnley museum with sweeping glass roof, canal between pavilions
    const [x, z] = L.tjuvholmen = [-1082.6, 689.4], f = frame(x, z, front(-.5, .87)), b = new Builder(), TIM = 0xa98b63, GL = 0xafc7ce;
    // two pavilions
    b.box(-15, 10, 0, 20, 20, 25, TIM);
    b.box(18, 12.5, 0, 25, 25, 30, TIM);
    // canal between them
    b.box(2, .1, 0, 6, .2, 35, 0x5a8a9a);
    // double-curved glass roof over both
    for (let i = 0; i < 16; i++) { const t0 = i / 16, t1 = (i + 1) / 16, u0 = -30 + 70 * t0, u1 = -30 + 70 * t1;
      const y0 = 22 + 8 * Math.sin(t0 * Math.PI), y1 = 22 + 8 * Math.sin(t1 * Math.PI);
      b.quad([u0, y0, -20], [u1, y1, -20], [u1, y1, 20], [u0, y0, 20], undefined, GL); }
    // white steel ribs
    for (let u = -28; u <= 38; u += 5) { const t = (u + 30) / 70; pole(b, [u, 22 + 8 * Math.sin(t * Math.PI), -20], [u, 22 + 8 * Math.sin(t * Math.PI), 20], .15, .15, 0xe8e8e4, 6); }
    f.mesh(b, both); f.solid(-15, 0, 12); f.solid(18, 0, 14);
    L.tjuvholmenView = clearView(x, z, 100, .5, .22, 8); L.open.push([x, z, 40]); }

  { // Grunerlokka: perimeter blocks + Birkelunden park with pavilion
    const [x, z] = L.grunerlokka = [904.1, -1123.0], f = frame(x, z, 0);
    // Birkelunden park with a small music pavilion
    const b = new Builder(); f.grass(0, 0, 60, 40);
    b.cyl(0, .3, 0, 5, 5, .6, 0xd0c8b8, 8);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; b.cyl(Math.sin(a) * 4, 3, Math.cos(a) * 4, .15, .15, 5, 0x4a5048, 6); }
    b.geo(new THREE.ConeGeometry(5.5, 3, 8), new THREE.Matrix4().setPosition(0, 6.5, 0), 0x5a6050);
    f.mesh(b, stone);
    L.grunerlokkaView = [914, -1197, -0.134, .22]; L.open.push([x, z, 35]); }

  { // Karl Johans gate: viewpoint looking west toward the palace
    const [x, z] = L.karljohan = [-138.1, -131.7];
    L.karljohanView = [x, z, -2.10, .1]; L.open.push([x, z, 20]); }

  { // Hovedoya: monastery ruins + two cannon batteries
    const [x, z] = L.hovedoya = [-865.0, 1690.1], f = frame(x - 80, z, 0), b = new Builder(), ST = 0x9a958a;
    // cruciform ruin walls (roofless, 1-2 storeys)
    for (const [u, v, w, d, h] of [[0, 0, 20, 3, 5], [0, 12, 20, 3, 4], [-10, 6, 3, 12, 5], [10, 6, 3, 12, 4], [0, 6, 3, 6, 3]]) {
      b.box(u, h / 2, v, w, h, d, ST); }
    // window openings in the ruin
    arch(b, 0, 0, 1.6, 2, 3, 0, 0x2a2520);
    f.mesh(b, stone);
    // two round cannon batteries on the east shore
    const g = frame(x + 150, z + 30, 0), q = new Builder();
    for (const u of [-20, 25]) { q.cyl(u, 1, 0, 5, 4.5, 2, 0x8c8a80, 12); q.cyl(u, 2.2, 0, 4, 4, .4, 0x7a7870, 12); }
    g.mesh(q, stone);
    L.hovedoyaView = clearView(x, z, 150, .4, .22, 8); L.open.push([x, z, 40]); }

  { // Fram Museum: triangular A-frame hall
    const [x, z] = L.fram = [-2265.7, 1078.5], f = frame(x, z, front(0, 1)), b = new Builder(), TIM = 0x5b4636;
    // A-frame: two large triangular walls + sloping roof planes
    const W = 17.5, H = 30, LN = 60;
    b.tri([-W, 0, -LN / 2], [W, 0, -LN / 2], [0, H, -LN / 2], TIM); // south gable
    b.tri([W, 0, LN / 2], [-W, 0, LN / 2], [0, H, LN / 2], TIM); // north gable
    // roof planes
    b.quad([-W, 0, -LN / 2], [0, H, -LN / 2], [0, H, LN / 2], [-W, 0, LN / 2], undefined, 0x4a3a2c);
    b.quad([0, H, -LN / 2], [W, 0, -LN / 2], [W, 0, LN / 2], [0, H, LN / 2], undefined, 0x4a3a2c);
    // entrance on south gable
    b.box(0, 2, -LN / 2 - .2, 4, 4, .5, 0x3a2e20);
    f.mesh(b, both); f.solid(0, 0, 12);
    L.framView = clearView(x, z, 79, .5, .22, 8); L.open.push([x, z, 42]);
    // lower Gjoa building to the west
    const g = frame(x - 40, z + 10, front(0, 1)), q = new Builder(); q.box(0, 4, 0, 12, 8, 20, TIM); hipf(q, -6, 6, -10, 10, 8, 4, 3, 0x4a3a2c);
    g.mesh(q, stone); }

  { // Ekeberg: viewpoint terrace + Ekebergrestauranten
    const [x, z] = L.ekeberg = [1096.0, 1601.1], f = frame(x, z, front(-1, -.3)), b = new Builder(), WH = 0xf0ece4;
    // viewpoint terrace
    b.box(0, .3, 0, 30, .6, 20, 0xc8c4b8);
    // low white functionalist restaurant
    b.box(0, 3, -8, 20, 6, 12, WH);
    b.box(0, 6.3, -8, 22, .6, 14, WH);
    for (let u = -8; u <= 8; u += 4) b.box(u, 3, -1.8, 3, 5, .1, 0x8a9aa0); // large windows
    f.mesh(b, stone);
    // a few sculptures on the lawn
    person(b, -15, .6, 5, 1.8, BRONZE); person(b, 12, .6, 8, 1.6, 0xc0c0c0);
    L.ekebergView = clearView(x, z, 50, front(-1, -.3), .1, 8); L.open.push([x, z, 25]); }

  L.start = [83.7, -55.6]; L.startY = 9; L.startTo = [-693.1, -455.9];
  flat(pv, new THREE.MeshStandardMaterial({ map: city.tPave, roughness: .95 })); flat(lawn, new THREE.MeshStandardMaterial({ map: T.field('grass'), roughness: 1 })); flat(soil, new THREE.MeshStandardMaterial({ map: T.field('earth'), roughness: 1 }));
  return L;
}
