/* Interaktivni 3D prikaz zgrade B (ilustrativni, nije u mjerilu).
   Izvana: bijela fasada, sivi pojas, prozori s roletama, staklene ograde balkona, četverostrešni krov.
   "Po etažama": etaže se razmaknu, krov se podigne, stanovi su obojeni prema statusu. */
(function () {
  const host = document.getElementById('v3d');
  if (!host || !window.THREE || !window.ZB) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  document.getElementById('fallback').hidden = true;
  host.hidden = false;
  const T = THREE, ZB = window.ZB;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = host.querySelector('.stage');
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  stage.appendChild(renderer.domElement);

  const scene = new T.Scene();
  scene.fog = new T.Fog(0x0b4a55, 60, 120);
  const cam = new T.PerspectiveCamera(36, 1, 0.5, 300);
  cam.position.set(36, 24, 40);
  const ctl = new T.OrbitControls(cam, renderer.domElement);
  ctl.target.set(0, 4.5, 0);
  ctl.enableDamping = true;
  ctl.maxPolarAngle = Math.PI * 0.47;
  ctl.minDistance = 26; ctl.maxDistance = 80;
  ctl.enablePan = false;
  ctl.autoRotate = !reduce; ctl.autoRotateSpeed = 0.6;
  renderer.domElement.addEventListener('pointerdown', () => { ctl.autoRotate = false; });

  scene.add(new T.HemisphereLight(0xcfe9ff, 0x3c5a34, 0.55));
  const sun = new T.DirectionalLight(0xffe8c8, 1.25);
  sun.position.set(22, 34, 26);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
  scene.add(sun);
  const fill = new T.DirectionalLight(0xbfdcff, 0.35); fill.position.set(-20, 12, -10); scene.add(fill);

  const M = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));
  const mWall = M(0xfbf6ee), mStripe = M(0x8d9496), mWin = M(0x2a3438, { roughness: 0.35, metalness: 0.2 }),
    mRoll = M(0x5c6468), mRoof = M(0x3d4244, { roughness: 0.7 }), mSlab = M(0xfbf8f3),
    mGlass = new T.MeshPhysicalMaterial({ color: 0x5f7f92, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.1 }),
    mGrass = M(0x4f8f3a), mPave = M(0xa8adb0), mStone = M(0xd9d0bd), mWater = M(0x37c3d6, { roughness: 0.15 });
  const box = (w, h, d, m, x, y, z, parent) => {
    const b = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true;
    (parent || scene).add(b); return b;
  };

  // teren
  const ground = new T.Mesh(new T.CircleGeometry(70, 48), M(0x3f7034));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  box(26, 0.06, 20, mGrass, -1, 0.03, 1);
  box(8, 0.08, 26, mPave, 15, 0.04, 0);            // istočni prilaz i parking
  box(0.4, 1.4, 20, mStone, -14, 0.7, 1);          // zid oko vrta
  box(26, 1.4, 0.4, mStone, -1, 0.7, 11);
  const pool = box(6, 0.12, 3, mWater, -8.5, 0.1, 8.2); // mogućnost bazena


  // drveće kao na vizualizacijama (crvenolisne krošnje i zelenilo)
  const trunkM = M(0x8a7a66), crowns = [M(0x7a3b4f), M(0x4f7d3a), M(0x8c4660)];
  [[-12, 9, 0, 2.3], [-3, 9.5, 1, 1.6], [12.5, -7, 2, 2.1], [-12, -6, 1, 1.8], [4, 9.6, 2, 1.4], [19, 8, 0, 2]].forEach(([x, z, c, r]) => {
    box(0.3, 2.4, 0.3, trunkM, x, 1.2, z);
    const cr = new T.Mesh(new T.IcosahedronGeometry(r, 1), crowns[c]);
    cr.position.set(x, 2.4 + r * 0.7, z); cr.scale.y = 0.8; cr.castShadow = true; scene.add(cr);
  });
  // zgrada A (ispred, prozirna)
  const ghost = new T.Mesh(new T.BoxGeometry(16, 9, 11), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 }));
  ghost.position.set(0, 4.5, 30); scene.add(ghost);
  const gEdge = new T.LineSegments(new T.EdgesGeometry(ghost.geometry), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
  gEdge.position.copy(ghost.position); scene.add(gEdge);

  // zgrada B: 3 etaže, zapad (x<0) i istok (x>0); jug je +z
  const W = 16, D = 11, H = 3;
  const floors = [];
  const units = {};
  const statusCol = id => { const u = ZB.U.find(v => v.id === id); return u.sold ? 0xd2453b : 0x17b0a7; };
  for (let lv = 0; lv < 3; lv++) {
    const g = new T.Group(); g.userData.base = lv * H; g.position.y = lv * H; scene.add(g); floors.push(g);
    // fasadna kora (skriva se u presjeku)
    const shell = new T.Group(); g.add(shell); g.userData.shell = shell;
    box(W, H - 0.25, D, mWall, 0, H / 2, 0, shell);
    box(2.2, H - 0.25, 0.06, mStripe, -2.6, H / 2, D / 2 + 0.03, shell);
    box(0.06, H - 0.25, 3, mStripe, W / 2 + 0.03, H / 2, -1, shell);
    // prozori: jug, sjever, istok, zapad
    [[-6.2, 1.6], [-0.8, 1.3], [2.2, 1.3], [5.6, 1.6]].forEach(([x, w]) => {
      box(w, 1.7, 0.08, mWin, x, 1.5, D / 2 + 0.05, shell);
      box(w, 0.8, 0.1, mRoll, x, 2.0, D / 2 + 0.06, shell);
      box(w, 1.7, 0.08, mWin, x, 1.5, -D / 2 - 0.05, shell);
    });
    [-3, 1.5].forEach(z => { box(0.08, 1.7, 1.3, mWin, W / 2 + 0.05, 1.5, z, shell); box(0.08, 1.7, 1.3, mWin, -W / 2 - 0.05, 1.5, z, shell); });
    // ploča i balkoni s staklenom ogradom (jugozapad i jugoistok)
    box(W + 0.4, 0.25, D + 0.4, mSlab, 0, 0.12, 0, g);
    [-1, 1].forEach(s => {
      const bx = s * 5.2;
      box(5.4, 0.3, 2.6, mSlab, bx, 0.15, D / 2 + 1.3, g);
      if (lv > 0) {
        box(5.4, 1.05, 0.05, mGlass, bx, 0.82, D / 2 + 2.58, g);
        box(0.05, 1.05, 2.6, mGlass, bx + s * 2.68, 0.82, D / 2 + 1.3, g);
      }
    });
    // stanovi (vidljivi u presjeku)
    ['zapad', 'istok'].forEach(side => {
      const u = ZB.U.find(v => v.lv === lv && v.side === side);
      const m = new T.Mesh(new T.BoxGeometry(W / 2 - 0.35, H - 0.5, D - 0.4), M(statusCol(u.id), { transparent: true, opacity: 0.92 }));
      m.position.set((side === 'zapad' ? -1 : 1) * W / 4, H / 2, 0);
      m.castShadow = true; m.visible = false; m.userData.id = u.id; g.add(m); units[u.id] = m;
    });
  }
  // krov (četverostrešni, veliki prepust)
  const roofG = new T.Group(); roofG.userData.base = 3 * H; roofG.position.y = 3 * H; scene.add(roofG);
  box(W + 1.6, 0.35, D + 1.6, mSlab, 0, 0.17, 0, roofG);
  const roof = new T.Mesh(new T.ConeGeometry(1, 2.6, 4, 1), mRoof);
  roof.rotation.y = Math.PI / 4; roof.scale.set((W + 1.8) / Math.SQRT2, 1, (D + 1.8) / Math.SQRT2);
  roof.position.y = 1.65; roof.castShadow = true; roofG.add(roof);
  box(0.6, 1.4, 0.6, mStripe, 3, 3, -1, roofG); // dimnjak

  // ulaz s istoka
  const entry = new T.Group(); scene.add(entry);
  box(0.1, 2.3, 1.4, M(0x2b3134), W / 2 + 0.06, 1.15, -1, entry);
  box(1.8, 0.15, 2.4, mSlab, W / 2 + 0.9, 2.6, -1, entry);
  const arrow = new T.Mesh(new T.ConeGeometry(0.7, 1.6, 24), M(0x17b0a7, { emissive: 0x0d6b65 }));
  arrow.rotation.z = Math.PI / 2; arrow.position.set(W / 2 + 3.2, 1.4, -1); entry.add(arrow);

  // HTML oznake
  const tags = [];
  const tag = (txt, cls, obj, off) => {
    const d = document.createElement('div'); d.className = 'tag3d ' + cls; d.textContent = txt; stage.appendChild(d);
    tags.push({ d, obj, off: off || new T.Vector3() }); return d;
  };
  tag('Ulaz', 'enter', arrow, new T.Vector3(1.2, 1.2, 0));
  tag('Zgrada A', 'ghost', ghost, new T.Vector3(0, 5.5, 0));
  tag('Vrt · bazen (opcija)', 'ghost', pool, new T.Vector3(0, 1.2, 0));
  const uTags = {};
  Object.keys(units).forEach(id => { uTags[id] = tag(id, 'unit', units[id], new T.Vector3(0, 0.2, 0)); });

  // načini prikaza
  let exploded = 0, target = location.hash === '#etaze' ? 1 : 0;
  const btns = host.querySelectorAll('[data-mode]');
  btns.forEach(b => b.addEventListener('click', () => {
    target = b.dataset.mode === 'cut' ? 1 : 0;
    btns.forEach(x => x.setAttribute('aria-pressed', x === b));
    ctl.autoRotate = false;
  }));
  const refresh = () => {
    Object.entries(units).forEach(([id, m]) => {
      m.material.color.setHex(statusCol(id));
      const sel = id === ZB.cur();
      m.material.emissive.setHex(sel ? 0x444444 : 0);
      m.scale.setScalar(sel ? 1.04 : 1);
      uTags[id].classList.toggle('sel', sel);
      const u = ZB.U.find(v => v.id === id);
      uTags[id].textContent = id + (u.sold ? ' · prodano' : '');
    });
  };
  ZB.onPick = refresh; refresh();

  // klik na stan
  const ray = new T.Raycaster(), p = new T.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    if (exploded < 0.5) { target = 1; btns.forEach(x => x.setAttribute('aria-pressed', x.dataset.mode === 'cut')); }
    const r = renderer.domElement.getBoundingClientRect();
    p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p, cam);
    const hit = ray.intersectObjects(Object.values(units))[0];
    if (hit) ZB.pick(hit.object.userData.id);
  });
  Object.values(uTags).forEach(d => d.addEventListener('click', () => ZB.pick(d.textContent.split(' ')[0])));

  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = w < 520 ? 42 : 36; cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(size); ro.observe(stage); size();

  const v = new T.Vector3();
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    exploded += (target - exploded) * (reduce ? 1 : 0.08);
    floors.forEach((g, i) => {
      g.position.y = g.userData.base + exploded * i * 2.6;
      g.userData.shell.visible = exploded < 0.35;
      Object.values(units).forEach(m => { if (m.parent === g) m.visible = exploded >= 0.35; });
    });
    roofG.position.y = roofG.userData.base + exploded * 9;
    roof.material.opacity = 1 - exploded * 0.8; roof.material.transparent = exploded > 0.01;
    ctl.update();
    renderer.render(scene, cam);
    const w = stage.clientWidth, h = stage.clientHeight;
    tags.forEach(t => {
      t.obj.getWorldPosition(v); v.add(t.off).project(cam);
      const on = v.z < 1 && (t.d.classList.contains('unit') ? exploded > 0.5 : true);
      t.d.style.display = on ? '' : 'none';
      t.d.style.transform = `translate(-50%,-50%) translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px)`;
    });
  })();
})();
