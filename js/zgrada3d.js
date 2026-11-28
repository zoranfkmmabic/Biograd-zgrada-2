/* Interaktivni 3D prikaz projekta (ilustrativni, nije u mjerilu), modeliran prema fotografijama zgrade A:
   topla bež žbuka, tamni antracit pojas, kutne lođe s tamnim staklenim ogradama, rolete, plitki četverostrešni
   krov s dubokim bijelim strehama, kameni zid od vapnenca, travnjak, masline i palma.
   Zgrada A (završena) je ispred, zgrada B (nova) odmah iza nje s ulazom s istoka.
   "Po etažama": katovi zgrade B se razmaknu, krov se podigne, stanovi su obojeni prema statusu. */
(function () {
  const host = document.getElementById('v3d');
  if (!host || !window.THREE || !window.ZB || !THREE.OrbitControls) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return; }
  document.getElementById('fallback').hidden = true;
  host.hidden = false;
  const T = THREE, ZB = window.ZB;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = host.querySelector('.stage');
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  stage.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(32, 1, 0.5, 4000);
  cam.position.set(50, 15, 52);
  const ctl = new T.OrbitControls(cam, renderer.domElement);
  ctl.target.set(0, 5.5, 9);
  ctl.enableDamping = true;
  ctl.maxPolarAngle = Math.PI * 0.485;
  ctl.minDistance = 24; ctl.maxDistance = 110;
  ctl.enablePan = false;
  ctl.autoRotate = !reduce; ctl.autoRotateSpeed = 0.45;
  renderer.domElement.addEventListener('pointerdown', () => { ctl.autoRotate = false; });

  // nebo (fizikalni model, duboko plavo kao na fotografijama) i okolišno svjetlo
  const sunDir = new T.Vector3();
  sunDir.setFromSphericalCoords(1, T.MathUtils.degToRad(90 - 38), T.MathUtils.degToRad(200));
  {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#1f5fb8'); gr.addColorStop(0.55, '#4f8fd6'); gr.addColorStop(1, '#b9d6ef');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const bg = new T.CanvasTexture(c); bg.encoding = T.sRGBEncoding; scene.background = bg;
    scene.fog = new T.Fog(0xb9d6ef, 90, 260);
  }
  if (T.RoomEnvironment) {
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
  }
  scene.add(new T.HemisphereLight(0xbcd8ff, 0x6b7a4a, 0.35));
  const sun = new T.DirectionalLight(0xfff0dc, 2.1);
  sun.position.copy(sunDir).multiplyScalar(80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 10, far: 200 });
  scene.add(sun);

  // proceduralne teksture
  const canvasTex = (w, h, draw, rx, ry) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || 1);
    t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  };
  const speckle = (g, w, h, base, n, amp, sz) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = (Math.random() - 0.5) * amp;
      g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(60,45,30,${-v})`;
      g.fillRect(Math.random() * w, Math.random() * h, sz, sz);
    }
  };
  const stuccoT = canvasTex(256, 256, (g, w, h) => speckle(g, w, h, '#f3efe7', 9000, 0.12, 1.5), 4, 4);
  const stripeT = canvasTex(256, 256, (g, w, h) => speckle(g, w, h, '#5b5f62', 9000, 0.14, 1.5), 2, 4);
  const grassT = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4f8a2e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const l = 28 + Math.random() * 22, hue = 85 + Math.random() * 25;
      g.fillStyle = `hsla(${hue},55%,${l}%,0.55)`; g.fillRect(Math.random() * w, Math.random() * h, 1.2, 3);
    }
  }, 70, 70);
  const paveT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5f6366'; g.fillRect(0, 0, w, h);
    const s = 32;
    for (let y = 0; y < h; y += s / 2) for (let x = (y / (s / 2)) % 2 ? -s / 2 : 0; x < w; x += s) {
      const l = 40 + Math.random() * 12; g.fillStyle = `hsl(200,4%,${l}%)`; g.fillRect(x + 1, y + 1, s - 2, s / 2 - 2);
    }
  }, 6, 40);
  const stoneT = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#b9ad95'; g.fillRect(0, 0, w, h);
    let y = 0;
    while (y < h) {
      const rh = 20 + Math.random() * 18; let x = -Math.random() * 40;
      while (x < w) {
        const rw = 40 + Math.random() * 50, l = 72 + Math.random() * 12;
        g.fillStyle = `hsl(40,28%,${l}%)`; g.fillRect(x + 2, y + 2, rw - 4, rh - 4); x += rw;
      }
      y += rh;
    }
  }, 6, 1);
  // crveni kupa kanalica (kao na fotografijama zgrade A)
  const tileT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9c3f24'; g.fillRect(0, 0, w, h);
    const rows = 8, cols = 10, rh = h / rows, cw = w / cols;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw + (r % 2) * cw / 2, y = r * rh, l = 40 + Math.random() * 9, hue = 12 + Math.random() * 6;
      const gr = g.createLinearGradient(x, 0, x + cw, 0);
      gr.addColorStop(0, `hsl(${hue},58%,${l - 9}%)`); gr.addColorStop(0.5, `hsl(${hue},62%,${l + 5}%)`); gr.addColorStop(1, `hsl(${hue},58%,${l - 11}%)`);
      g.fillStyle = gr; g.fillRect(x + 1, y, cw - 2, rh - 3);
      g.fillStyle = 'rgba(40,12,6,0.45)'; g.fillRect(x, y + rh - 3, cw, 3);
    }
  }, 34, 7);
  const shutterT = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#6f7477'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { g.fillStyle = '#5a5f62'; g.fillRect(0, y, w, 1); g.fillStyle = '#8a8f92'; g.fillRect(0, y + 1, w, 1); }
  }, 1, 6);

  const M = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.9, envMapIntensity: 0.5 }, o));
  const mat = {
    wall: M({ map: stuccoT }),
    stripe: M({ map: stripeT }),
    white: M({ color: 0xf4f1ea, roughness: 0.8 }),
    frame: M({ color: 0x2f3437, roughness: 0.5 }),
    glassWin: new T.MeshPhysicalMaterial({ color: 0x1d2a33, roughness: 0.06, metalness: 0.1, envMapIntensity: 1.4 }),
    rail: new T.MeshPhysicalMaterial({ color: 0x23394a, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.62, envMapIntensity: 1.3 }),
    shutter: M({ map: shutterT, roughness: 0.6 }),
    roof: M({ map: tileT, roughness: 0.78, envMapIntensity: 0.25 }),
    ac: M({ color: 0xf2f2ef, roughness: 0.5 }),
    lav: M({ color: 0x8a7fae, roughness: 0.9, envMapIntensity: 0.2 }),
    line: M({ color: 0xf2f2f2, roughness: 0.7 }),
    gutter: M({ color: 0x2a2c2e, roughness: 0.5 }),
    grass: M({ map: grassT }),
    pave: M({ map: paveT }),
    stone: M({ map: stoneT }),
    tiles: M({ color: 0xe4ded3, roughness: 0.55 }),
    lamp: new T.MeshBasicMaterial({ color: 0xfff4d6 }),
    door: M({ color: 0x33383b, roughness: 0.45 }),
  };
  const box = (w, h, d, m, x, y, z, parent, cast = true) => {
    const b = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true;
    (parent || scene).add(b); return b;
  };

  // teren
  const ground = new T.Mesh(new T.PlaneGeometry(400, 400), mat.grass);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  box(7, 0.06, 64, mat.pave, 14.5, 0.03, 10, scene, false);
  // kameni zid od vapnenca uz rub parcele (kao na fotografiji)
  box(0.6, 1.15, 62, mat.stone, -14, 0.58, 10);
  box(25, 1.15, 0.6, mat.stone, -1.5, 0.58, 41);
  // metalna ograda uz prilaz
  for (let z = -20; z <= 40; z += 2.5) box(0.06, 1.2, 0.06, mat.frame, 11, 0.6, z);
  box(0.04, 0.04, 60, mat.frame, 11, 1.15, 10, scene, false);

  // vegetacija
  const leaf = (c) => M({ color: c, roughness: 0.85, envMapIntensity: 0.2 });
  const oliveLeaf = leaf(0x7f8f5c), olivePale = leaf(0x96a273), bushM = leaf(0x6a9a2e), palmM = leaf(0x5f8636), cypressM = leaf(0x3d5f2b);
  const trunkM = M({ color: 0x6f6252, roughness: 1 });
  const blob = (r, m, x, y, z, sy = 0.85) => {
    const s = new T.Mesh(new T.IcosahedronGeometry(r, 2), m); s.position.set(x, y, z); s.scale.y = sy; s.castShadow = true; scene.add(s); return s;
  };
  const olive = (x, z, s = 1) => {
    const t = new T.Mesh(new T.CylinderGeometry(0.09 * s, 0.16 * s, 2.2 * s, 7), trunkM);
    t.position.set(x, 1.1 * s, z); t.rotation.z = 0.08; t.castShadow = true; scene.add(t);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, r = 0.55 * s;
      blob(0.42 * s + Math.random() * 0.2 * s, i % 3 ? oliveLeaf : olivePale, x + Math.cos(a) * r, (2.3 + Math.random() * 0.7) * s, z + Math.sin(a) * r);
    }
  };
  const palm = (x, z) => {
    const t = new T.Mesh(new T.CylinderGeometry(0.28, 0.42, 1.4, 10), M({ color: 0x8a7350, roughness: 1 }));
    t.position.set(x, 0.7, z); t.castShadow = true; scene.add(t);
    const fg = new T.PlaneGeometry(0.42, 2.4, 1, 4);
    fg.translate(0, 1.2, 0);
    const pos = fg.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setZ(i, -0.12 * y * y); }
    fg.computeVertexNormals();
    const pm2 = palmM.clone(); pm2.side = T.DoubleSide;
    for (let i = 0; i < 16; i++) {
      const f = new T.Mesh(fg, pm2); f.position.set(x, 1.35, z);
      f.rotation.set(0, i / 16 * Math.PI * 2, 0); f.rotateX(0.75 + (i % 2) * 0.35); f.castShadow = true; scene.add(f);
    }
  };
  const bush = (x, z, r = 0.6) => { blob(r, bushM, x, r * 0.7, z); blob(r * 0.7, bushM, x + r * 0.6, r * 0.6, z + 0.2); };
  const cypress = (x, z) => { const c = new T.Mesh(new T.ConeGeometry(0.45, 3.4, 10), cypressM); c.position.set(x, 1.7, z); c.castShadow = true; scene.add(c); };

  // zgrada (ista za A i B)
  const W = 16, D = 11, H = 3, N = 3.4; // N = veličina kutne lođe
  function windowAt(parent, x, y, z, w, h, axis, shutterPart = 0.45) {
    const g = new T.Group(); g.position.set(x, y, z); parent.add(g);
    box(...(axis === 'z' ? [w, h, 0.12] : [0.12, h, w]), mat.frame, 0, 0, 0, g, false);
    box(...(axis === 'z' ? [w - 0.14, h - 0.14, 0.14] : [0.14, h - 0.14, w - 0.14]), mat.glassWin, 0, 0, 0, g, false);
    const sh = h * shutterPart;
    box(...(axis === 'z' ? [w - 0.1, sh, 0.16] : [0.16, sh, w - 0.1]), mat.shutter, 0, h / 2 - sh / 2 - 0.05, 0, g, false);
    return g;
  }
  function building(isB) {
    const root = new T.Group(); scene.add(root);
    const floors = [], units = {};
    for (let lv = 0; lv < 3; lv++) {
      const g = new T.Group(); g.userData.base = lv * H; g.position.y = lv * H; root.add(g); floors.push(g);
      const shell = new T.Group(); g.add(shell); g.userData.shell = shell;
      const cy = H / 2;
      // zidovi s izrezanim kutnim lođama na jugozapadu i jugoistoku
      box(W - 2 * N, H, D, mat.wall, 0, cy, 0, shell);
      box(N, H, D - N, mat.wall, -W / 2 + N / 2, cy, -N / 2, shell);
      box(N, H, D - N, mat.wall, W / 2 - N / 2, cy, -N / 2, shell);
      // tamni antracit pojas
      box(0.05, H, 2.6, mat.stripe, -W / 2 - 0.03, cy, -1.4, shell);          // zapad: središnji tamni pojas
      box(6.6, H, 0.05, mat.stripe, 0, cy, -D / 2 - 0.03, shell);           // sjever: široka tamna ploha
      box(1.7, H, 0.05, mat.stripe, -W / 2 + N + 1.4, cy, D / 2 + 0.03, shell);
      // prozori s roletama
      const wy = lv === 0 ? 1.25 : 1.5, wh = lv === 0 ? 2.1 : 1.6;
      windowAt(shell, 1.6, wy, D / 2 + 0.02, 1.1, wh, 'z');
      windowAt(shell, -W / 2 + N + 2.9, 1.5, D / 2 + 0.02, 0.6, 0.7, 'z', 0.3);
      // sjever: po dva prozora u tamnoj plohi
      if (lv > 0) [-1.9, 1.9].forEach(x => windowAt(shell, x, 1.55, -D / 2 - 0.04, 0.75, 0.75, 'z', 0.2));
      else windowAt(shell, 1.9, 1.55, -D / 2 - 0.04, 0.75, 0.75, 'z', 0.2);
      // zapad: prozori s roletama u bijelom dijelu, mali prozor u tamnom pojasu
      windowAt(shell, -W / 2 - 0.02, wy, 2.2, 1.2, wh, 'x', 0.55);
      windowAt(shell, -W / 2 - 0.04, 1.6, -1.4, 0.6, 0.85, 'x', 0.15);
      windowAt(shell, -W / 2 - 0.02, lv === 0 ? 1.1 : 1.5, -3.9, 1.0, lv === 0 ? 2.2 : 1.3, 'x', 0.7);
      [-4.2, -0.6].forEach(z => windowAt(shell, W / 2 + 0.02, 1.5, z, 1.1, 1.6, 'x'));
      // velike staklene stijene prema lođama
      [-1, 1].forEach(s => {
        windowAt(shell, s * (W / 2 - N) - s * 0.02, 1.25, D / 2 - N + 1.6, 2.2, 2.3, 'x', 0.15);
        windowAt(shell, s * (W / 2 - N / 2), 1.25, D / 2 - N - 0.02, 2.0, 2.3, 'z', 0.15);
      });
      // kutne lođe: debela bijela ploča, staklene ograde, svjetiljka u stropu
      [-1, 1].forEach(s => {
        const L = N + 1.3, cx = s * (W / 2 - N + L / 2), cz = D / 2 - N + L / 2;
        box(L, 0.34, L, mat.white, cx, 0.17, cz, g);
        if (lv > 0) {
          box(L, 1.0, 0.04, mat.rail, cx, 0.84, cz + L / 2 - 0.05, g, false);
          box(0.04, 1.0, L, mat.rail, cx + s * (L / 2 - 0.05), 0.84, cz, g, false);
          box(L, 0.05, 0.08, mat.frame, cx, 1.35, cz + L / 2 - 0.05, g, false);
          box(0.08, 0.05, L, mat.frame, cx + s * (L / 2 - 0.05), 1.35, cz, g, false);
        } else {
          box(L + 2.5, 0.04, L + 1.2, mat.tiles, cx + s * 1.0, 0.36, cz + 0.6, g, false);
        }
        const lamp = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.02, 16), mat.lamp);
        lamp.position.set(cx, H - 0.05, cz - 0.4); g.add(lamp);
      });
      // mali istočni balkoni
      if (lv > 0) {
        box(1.6, 0.3, 3.2, mat.white, W / 2 + 0.8, 0.15, -3.8, g);
        box(0.04, 0.95, 3.2, mat.rail, W / 2 + 1.58, 0.8, -3.8, g, false);
        box(0.06, 0.05, 3.2, mat.frame, W / 2 + 1.58, 1.3, -3.8, g, false);
      }
      // stanovi (vidljivi u presjeku)
      if (isB) ['zapad', 'istok'].forEach(side => {
        const u = ZB.U.find(v => v.lv === lv && v.side === side);
        const m = new T.Mesh(new T.BoxGeometry(W / 2 - 0.4, H - 0.6, D - 0.5),
          new T.MeshStandardMaterial({ color: 0x17b0a7, roughness: 0.6, envMapIntensity: 0.3 }));
        m.position.set((side === 'zapad' ? -1 : 1) * W / 4, H / 2, 0);
        m.castShadow = true; m.visible = false; m.userData.id = u.id; g.add(m); units[u.id] = m;
      });
    }
    // krov: duboka bijela streha, tamni oluk, plitki četverostrešni krov
    const roofG = new T.Group(); roofG.userData.base = 3 * H; roofG.position.y = 3 * H; root.add(roofG);
    box(W + 2.6, 0.42, D + 2.6, mat.white, 0, 0.21, 0, roofG);
    box(W + 2.75, 0.16, 0.08, mat.gutter, 0, 0.36, (D + 2.7) / 2, roofG);
    box(W + 2.75, 0.16, 0.08, mat.gutter, 0, 0.36, -(D + 2.7) / 2, roofG);
    box(0.08, 0.16, D + 2.75, mat.gutter, (W + 2.7) / 2, 0.36, 0, roofG);
    box(0.08, 0.16, D + 2.75, mat.gutter, -(W + 2.7) / 2, 0.36, 0, roofG);
    const roof = new T.Mesh(new T.ConeGeometry(1, 2.3, 4, 1), mat.roof);
    roof.rotation.y = Math.PI / 4; roof.scale.set((W + 2.5) / Math.SQRT2, 1, (D + 2.5) / Math.SQRT2);
    roof.position.y = 1.57; roof.castShadow = true; roofG.add(roof);
    // tri dimnjaka sa šeširićem
    [[-3.4, -1.2], [0.8, 0.6], [4.2, -0.8]].forEach(([x, z]) => {
      box(0.7, 1.9, 0.7, mat.white, x, 1.6, z, roofG);
      box(0.95, 0.12, 0.95, mat.gutter, x, 2.6, z, roofG);
      box(0.5, 0.22, 0.5, mat.white, x, 2.78, z, roofG);
    });
    // olučne vertikale na uglovima
    [[-W / 2 - 0.08, D / 2 - N - 0.1], [-W / 2 - 0.08, -D / 2 + 0.1], [W / 2 + 0.08, -D / 2 + 0.1], [-W / 2 + N + 0.1, D / 2 + 0.1]].forEach(([x, z]) => {
      const pipe = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 9.3, 8), mat.gutter);
      pipe.position.set(x, 4.65, z); pipe.castShadow = true; root.add(pipe);
    });
    // sjever: tamna nadstrešnica sa 6 klima jedinica iznad ulaza u prizemlju
    box(6.2, 0.14, 1.2, mat.gutter, 0, 2.7, -D / 2 - 0.6, root);
    for (let i = 0; i < 6; i++) {
      const x = -2.5 + i;
      box(0.82, 0.55, 0.32, mat.ac, x, 3.06, -D / 2 - 0.5, root);
      const fan = new T.Mesh(new T.CircleGeometry(0.19, 16), mat.gutter);
      fan.position.set(x + 0.13, 3.06, -D / 2 - 0.67); fan.rotation.y = Math.PI; root.add(fan);
    }
    if (!isB) { box(1.1, 2.3, 0.1, mat.door, -1.2, 1.15, -D / 2 - 0.06, root); box(1.4, 0.1, 0.06, mat.frame, -1.2, 2.35, -D / 2 - 0.08, root); }
    return { root, floors, roofG, units };
  }

  const A = building(false); A.root.position.z = 24;
  const B = building(true);
  // ulaz u zgradu B s istoka
  box(0.12, 2.4, 1.5, mat.door, W / 2 + 0.06, 1.2, 1.5);
  box(2.2, 0.18, 2.6, mat.white, W / 2 + 1.1, 2.75, 1.5);
  box(2.4, 0.12, 3, mat.tiles, W / 2 + 1.2, 0.06, 1.5, scene, false);
  const marker = new T.Object3D(); marker.position.set(W / 2 + 2.2, 3.6, 1.5); scene.add(marker);

  // popločeni parking na zapadu s bijelim linijama, lavanda uz pročelje
  [24, 0].forEach(zc => {
    box(5, 0.06, 12, mat.pave, -11.4, 0.035, zc, scene, false);
    for (let k = -2; k <= 2; k++) box(4.2, 0.02, 0.14, mat.line, -11.6, 0.075, zc + k * 2.6, scene, false);
    for (let k = 0; k < 9; k++) blob(0.3 + Math.random() * 0.1, mat.lav, -8.45, 0.25, zc + 5.4 - k * 0.7, 0.7);
  });

  // vegetacija oko zgrada
  olive(-11.5, 13.5, 1.1); olive(12.6, 18, 1); olive(-11, -8, 0.9); olive(13, -6, 0.9);
  palm(-4, 39); palm(-9.5, 9.5);
  bush(5, 31.5, 0.7); bush(-2, 31.3, 0.5); bush(9.6, 30.5, 0.55); bush(9.6, 6, 0.55);
  [-6, -3, 0, 3].forEach(x => cypress(x, -8.6));
  box(6.6, 0.1, 3.6, mat.tiles, -8.6, 0.03, 31, scene, false);
  const pool = new T.Mesh(new T.BoxGeometry(6, 0.1, 3), M({ color: 0x3fc4d8, roughness: 0.08, envMapIntensity: 1.2 }));
  pool.position.set(-8.6, 0.06, 31); scene.add(pool);

  // HTML oznake
  const tags = [];
  const tag = (txt, cls, obj, off) => {
    const d = document.createElement('div'); d.className = 'tag3d ' + cls; d.textContent = txt; stage.appendChild(d);
    tags.push({ d, obj, off: off || new T.Vector3() }); return d;
  };
  tag('Ulaz · K. Ćosića 1', 'enter', marker);
  tag('Zgrada A · završena', 'ghost', A.roofG, new T.Vector3(0, 2.6, 0));
  tag('Zgrada B · nova', 'enter', B.roofG, new T.Vector3(0, 2.6, 0));
  const uTags = {};
  Object.keys(B.units).forEach(id => { uTags[id] = tag(id, 'unit', B.units[id], new T.Vector3(0, 0.3, 0)); });

  const statusCol = id => ZB.U.find(v => v.id === id).sold ? 0xd2453b : 0x17b0a7;
  let exploded = 0, target = location.hash === '#etaze' ? 1 : 0;
  const btns = host.querySelectorAll('[data-mode]');
  const setMode = cut => { target = cut ? 1 : 0; btns.forEach(x => x.setAttribute('aria-pressed', String((x.dataset.mode === 'cut') === cut))); };
  btns.forEach(b => b.addEventListener('click', () => { setMode(b.dataset.mode === 'cut'); ctl.autoRotate = false; }));
  const refresh = () => {
    Object.entries(B.units).forEach(([id, m]) => {
      m.material.color.setHex(statusCol(id));
      const sel = id === ZB.cur();
      m.material.emissive.setHex(sel ? 0x3a3a3a : 0);
      m.scale.setScalar(sel ? 1.04 : 1);
      uTags[id].classList.toggle('sel', sel);
      uTags[id].textContent = id + (ZB.U.find(v => v.id === id).sold ? ' · prodano' : '');
    });
  };
  ZB.onPick = refresh; refresh();

  const ray = new T.Raycaster(), p = new T.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    if (exploded < 0.5) { setMode(true); return; }
    const r = renderer.domElement.getBoundingClientRect();
    p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p, cam);
    const hit = ray.intersectObjects(Object.values(B.units))[0];
    if (hit) ZB.pick(hit.object.userData.id);
  });
  Object.values(uTags).forEach(d => d.addEventListener('click', () => ZB.pick(d.textContent.split(' ')[0])));

  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = w < 520 ? 40 : 32; cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(size); ro.observe(stage); size();

  // zgrada A postaje prozirna u prikazu po etažama
  const aMats = new Set();
  A.root.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); aMats.add(o.material); } });
  aMats.forEach(m => { m.userData.op = m.opacity; });

  const v = new T.Vector3();
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    exploded += (target - exploded) * (reduce ? 1 : 0.08);
    B.floors.forEach((g, i) => {
      g.position.y = g.userData.base + exploded * i * 2.8;
      g.userData.shell.visible = exploded < 0.35;
    });
    Object.values(B.units).forEach(m => { m.visible = exploded >= 0.35; });
    B.roofG.position.y = B.roofG.userData.base + exploded * 9.5;
    aMats.forEach(m => { m.transparent = m.userData.op < 1 || exploded > 0.02; m.opacity = m.userData.op * (1 - exploded * 0.85); m.depthWrite = exploded < 0.5; });
    ctl.update();
    renderer.render(scene, cam);
    const w = stage.clientWidth, h = stage.clientHeight;
    tags.forEach(t => {
      t.obj.getWorldPosition(v); v.add(t.off).project(cam);
      const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && (t.d.classList.contains('unit') ? exploded > 0.5 : true);
      t.d.style.display = on ? '' : 'none';
      t.d.style.transform = `translate(-50%,-50%) translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px)`;
    });
  })();
})();
