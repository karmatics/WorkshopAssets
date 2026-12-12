// ============================================================================
// WorkshopPropsAndPlants - Quirky Lab Props, Edison Bulbs & Hanging Plants
// Extracted from CyberpunkWorkshop into WorkshopAssets for modular reuse.
// ============================================================================
class WorkshopPropsAndPlants {
  static buildHangingEdisonLights(ws) {
    const THREE = ws.THREE;
    const g = ws.groups.ceiling;
    if (!g) return;

    if (!ws._edisonGlowTex) {
      const size = 96;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const half = size / 2;
      const img = ctx.createImageData(size, size);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const dx = (x + 0.5 - half) / half;
          const dy = (y + 0.5 - half) / half;
          const r = Math.min(1.0, Math.sqrt(dx * dx + dy * dy));
          const a = r >= 1.0 ? 0.0 : Math.pow(1.0 - r, 2.8);
          const idx = (y * size + x) * 4;
          img.data[idx] = 255;
          img.data[idx + 1] = 255;
          img.data[idx + 2] = 255;
          img.data[idx + 3] = Math.round(a * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      ws._edisonGlowTex = new THREE.CanvasTexture(canvas);
    }

    ws._hangingGlowItems = [];

    const bulbProfile = new THREE.SplineCurve([
      new THREE.Vector2(0.030, -0.055),
      new THREE.Vector2(0.036, -0.075),
      new THREE.Vector2(0.062, -0.115),
      new THREE.Vector2(0.078, -0.160),
      new THREE.Vector2(0.072, -0.205),
      new THREE.Vector2(0.045, -0.235),
      new THREE.Vector2(0.0, -0.245)
    ]);
    const glassGeo = new THREE.LatheGeometry(bulbProfile.getPoints(24), 24);

    const coilPts = [new THREE.Vector3(-0.012, -0.09, 0), new THREE.Vector3(-0.032, -0.155, 0)];
    for (let i = 1; i < 64; i++) {
      const t = i / 64;
      const x = -0.032 + t * 0.064;
      const r = 0.014 * Math.pow(Math.sin(t * Math.PI), 0.35);
      const ang = t * 5 * Math.PI * 2;
      coilPts.push(new THREE.Vector3(x, -0.16 + r * Math.sin(ang), r * Math.cos(ang)));
    }
    coilPts.push(new THREE.Vector3(0.032, -0.155, 0), new THREE.Vector3(0.012, -0.09, 0));
    const coilGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 80, 0.0028, 5, false);

    const hangingSpecs = [
      { pos: [-0.35, 2.78, -1.85], col: 0xffaa22, hasLight: true, lightIntensity: 1.05 },
      { pos: [0.25, 2.58, 0.55], col: 0x00f0ff, hasLight: true, lightIntensity: 0.95 },
      { pos: [-2.10, 2.88, -0.80], col: 0xff22aa, hasLight: true, lightIntensity: 0.95 },
      { pos: [-1.45, 2.55, 0.45], col: 0x22ff88, hasLight: true, lightIntensity: 0.95 },
      { pos: [-1.15, 3.05, -2.25], col: 0x4488ff, hasLight: false },
      { pos: [1.35, 2.92, -1.35], col: 0xaa55ff, hasLight: false },
      { pos: [-2.65, 2.75, 0.85], col: 0xffdd44, hasLight: false },
      { pos: [1.65, 2.85, 0.85], col: 0xff5533, hasLight: false },
      { pos: [-0.45, 3.15, 1.45], col: 0x33ffcc, hasLight: false }
    ];

    hangingSpecs.forEach((spec) => {
      const [bx, by, bz] = spec.pos;
      const roofY = 5.42 - Math.abs(bx) * (1.25 / 4.0);
      const cordLen = Math.max(0.25, roofY - by);

      ws._cyl(g, 0.008, 0.008, cordLen, 6, 'darkMetal', [bx, by + cordLen * 0.5, bz], [0, 0, 0], { noEdge: true });
      ws._cyl(g, 0.034, 0.038, 0.06, 12, 'copper', [bx, by - 0.025, bz]);

      const c = new THREE.Color(spec.col);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: c.clone().lerp(new THREE.Color(0xffffff), 0.35),
        emissive: c,
        emissiveIntensity: 1.25,
        transparent: true,
        opacity: 0.62,
        roughness: 0.08,
        depthWrite: false
      });
      ws._addPart(g, glassGeo, glassMat, [bx, by, bz], [0, 0, 0], { isGlass: true, noEdge: true, castShadow: false });

      const coilMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: c.clone().lerp(new THREE.Color(0xffffff), 0.55),
        emissiveIntensity: 3.5,
        roughness: 0.2
      });
      ws._addPart(g, coilGeo, coilMat, [bx, by, bz], [0, 0, 0], { noEdge: true, castShadow: false });

      const spMat = new THREE.SpriteMaterial({
        map: ws._edisonGlowTex,
        color: c,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(spMat);
      sprite.position.set(bx, by - 0.16, bz);
      sprite.scale.set(0.55, 0.55, 1);
      g.add(sprite);
      ws._hangingSprites.push(sprite);
      ws._hangingGlowItems.push({ glassMat, coilMat, spMat, baseGlass: 1.25, baseCoil: 3.5, baseSprite: 0.48 });

      if (spec.hasLight && ws.scene) {
        const pt = new THREE.PointLight(spec.col, spec.lightIntensity || 0.95, 6.2, 1.35);
        pt.position.set(bx, by - 0.18, bz);
        pt.userData.baseIntensity = pt.intensity;
        pt.userData.isHangingLight = true;
        ws.scene.add(pt);
        ws.lights.push(pt);
      }
    });
  }

  static buildExtraDetails(ws) {
    const THREE = ws.THREE;
    const bw = ws.groups.backWall;
    const lw = ws.groups.leftWall;
    const rw = ws.groups.rightWall;
    const fw = ws.groups.frontWall;
    const cg = ws.groups.ceiling;
    const fg = ws.groups.furniture;
    const qp = ws.groups.quirkyProps || fg;

    const addCable = (parent, pts, radius = 0.016, matKey = 'rubberDark') => {
      const vectors = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      const curve = new THREE.CatmullRomCurve3(vectors);
      const geo = new THREE.TubeGeometry(curve, 26, radius, 6, false);
      return ws._addPart(parent, geo, matKey, [0, 0, 0], [0, 0, 0], { noEdge: true, castShadow: false });
    };
    const addTorus = (parent, r, tube, matKey, pos, rot = [0, 0, 0], opts = {}) =>
      ws._addPart(parent, new THREE.TorusGeometry(r, tube, 10, 24), matKey, pos, rot, { edgeThreshold: 34, ...opts });
    const addSphere = (parent, r, matKey, pos, opts = {}) =>
      ws._addPart(parent, new THREE.SphereGeometry(r, 14, 10), matKey, pos, [0, 0, 0], { edgeThreshold: 34, ...opts });
    const tagAction = (mesh, action) => { if (mesh) mesh.userData.workshopAction = action; return mesh; };
    const makePropGroup = (id, label, x, y, z, parent = qp) => {
      const grp = new THREE.Group();
      grp.name = `prop_${id}`;
      grp.position.set(x, y, z);
      grp.userData.isRoomPropRoot = true;
      grp.userData.roomPropId = id;
      grp.userData.roomPropLabel = label;
      parent.add(grp);
      return grp;
    };

    const clockGrp = makePropGroup('wall_clock', 'Workshop Clock', -2.96, 3.12, -2.99, bw);
    ws._cyl(clockGrp, 0.28, 0.28, 0.07, 20, 'darkMetal', [0, 0, 0], [Math.PI * 0.5, 0, 0]);
    ws._cyl(clockGrp, 0.22, 0.22, 0.08, 20, 'ceramicWhite', [0, 0, 0.01], [Math.PI * 0.5, 0, 0]);
    ws._box(clockGrp, 0.025, 0.13, 0.02, 'darkMetal', [0, 0.04, 0.06]);
    ws._box(clockGrp, 0.10, 0.025, 0.02, 'crateRed', [0.05, 0, 0.06]);

    const nixieShelfGrp = makePropGroup('nixie_wall_shelf', 'Nixie Wall Shelf', 2.95, 2.02, -2.90, bw);
    ws._box(nixieShelfGrp, 0.96, 0.045, 0.28, 'woodPlank', [0, 0, 0]);
    ws._box(nixieShelfGrp, 0.04, 0.18, 0.24, 'darkMetal', [-0.37, -0.10, -0.02]);
    ws._box(nixieShelfGrp, 0.04, 0.18, 0.24, 'darkMetal', [0.37, -0.10, -0.02]);
    ws._box(nixieShelfGrp, 0.44, 0.05, 0.13, 'brass', [-0.10, 0.045, 0]);
    for (let i = 0; i < 5; i++) {
      const nx = -0.26 + i * 0.08;
      ws._cyl(nixieShelfGrp, 0.026, 0.026, 0.115, 10, 'glass', [nx, 0.125, 0], [0, 0, 0], { isGlass: true, noEdge: true });
      ws._cyl(nixieShelfGrp, 0.012, 0.012, 0.085, 8, 'nixieGlow', [nx, 0.12, 0], [0, 0, 0], { noEdge: true });
    }
    ws._box(nixieShelfGrp, 0.16, 0.20, 0.12, 'crateTeal', [0.29, 0.12, 0]);
    ws._box(nixieShelfGrp, 0.12, 0.10, 0.10, 'steel', [0.29, 0.27, 0]);
    ws._box(nixieShelfGrp, 0.08, 0.025, 0.02, 'screenCyan', [0.29, 0.275, 0.055]);

    ws._box(bw, 0.30, 0.24, 0.03, 'accentMagenta', [0.55, 3.10, -3.38]);
    ws._box(bw, 0.09, 0.11, 0.03, 'accentMagenta', [0.43, 3.25, -3.38], [0, 0, 0.35]);
    ws._box(bw, 0.09, 0.11, 0.03, 'accentMagenta', [0.67, 3.25, -3.38], [0, 0, -0.35]);

    const gyroGrp = makePropGroup('wall_gyro_art', 'Kinetic Gyro Art', -2.55, 3.74, -3.01, bw);
    ws._box(gyroGrp, 0.56, 0.56, 0.04, 'darkMetal', [0, 0, 0]);
    addSphere(gyroGrp, 0.055, 'nixieGlow', [0, 0, 0.05], { noEdge: true });
    addTorus(gyroGrp, 0.22, 0.012, 'screenCyan', [0, 0, 0.05], [0.5, 0.4, 0.4], { noEdge: true });
    addTorus(gyroGrp, 0.22, 0.012, 'accentMagenta', [0, 0, 0.05], [-0.5, 0.4, -0.6], { noEdge: true });
    addTorus(gyroGrp, 0.22, 0.012, 'bioGreen', [0, 0, 0.05], [1.2, -0.3, 0.2], { noEdge: true });

    ws._box(bw, 0.62, 0.62, 0.12, 'darkMetal', [2.55, 2.95, -3.00]);
    ws._cyl(bw, 0.24, 0.24, 0.14, 16, 'steel', [2.55, 2.95, -2.98], [Math.PI * 0.5, 0, 0]);
    const fanBladesGroup = new THREE.Group();
    fanBladesGroup.position.set(2.55, 2.95, -2.90);
    for (let b = 0; b < 4; b++) {
      ws._box(fanBladesGroup, 0.38, 0.06, 0.03, 'darkMetal', [0, 0, 0], [0, 0, (b * Math.PI) / 2 + 0.35]);
    }
    bw.add(fanBladesGroup);
    ws._exhaustFanBlades = fanBladesGroup;
    ws._exhaustFanSpeed = 2.6;

    ws._box(bw, 0.68, 0.85, 0.02, 'posterBlueprint', [1.95, 2.15, -3.02]);

    const terraGrp = makePropGroup('terrarium_dome', 'Bio-Mushroom Terrarium', -0.68, 0.965, -3.02, bw);
    ws._cyl(terraGrp, 0.22, 0.24, 0.05, 16, 'brass', [0, 0.025, 0]);
    ws._cyl(terraGrp, 0.20, 0.20, 0.03, 14, 'soil', [0, 0.055, 0], [0, 0, 0], { noEdge: true });
    addSphere(terraGrp, 0.08, 'leafMid', [-0.05, 0.075, 0.02], { noEdge: true });
    addSphere(terraGrp, 0.07, 'leafDark', [0.07, 0.065, -0.03], { noEdge: true });
    [[0, 0.105, 0.01], [0.06, 0.095, 0.05], [-0.06, 0.095, -0.03]].forEach(([mx, my, mz]) => {
      ws._cyl(terraGrp, 0.008, 0.01, 0.045, 6, 'ceramicWhite', [mx, my - 0.015, mz], [0, 0, 0], { noEdge: true });
      addSphere(terraGrp, 0.022, 'bioGreen', [mx, my + 0.01, mz], { noEdge: true });
    });
    const domeGeo = new THREE.SphereGeometry(0.205, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    ws._addPart(terraGrp, domeGeo, 'glass', [0, 0.05, 0], [0, 0, 0], { isGlass: true, noEdge: true });

    const herbGrp = makePropGroup('herb_planter', 'UV Herb Planter', 2.15, 1.17, -2.92, bw);
    ws._box(herbGrp, 0.88, 0.16, 0.26, 'woodPlank', [0, 0.08, 0]);
    ws._box(herbGrp, 0.80, 0.04, 0.20, 'soil', [0, 0.15, 0], [0, 0, 0], { noEdge: true });
    for (let s = 0; s < 5; s++) {
      const sx = -0.32 + s * 0.16;
      ws._cyl(herbGrp, 0.01, 0.01, 0.09, 6, 'leafDark', [sx, 0.20, 0], [0, 0, 0], { noEdge: true });
      addSphere(herbGrp, 0.045, s % 2 === 0 ? 'leafBright' : 'leafMid', [sx, 0.25, 0], { noEdge: true });
    }
    ws._box(herbGrp, 0.86, 0.05, 0.22, 'darkMetal', [0, 0.49, 0]);
    ws._box(herbGrp, 0.04, 0.34, 0.04, 'steel', [-0.41, 0.32, -0.04]);
    ws._box(herbGrp, 0.04, 0.34, 0.04, 'steel', [0.41, 0.32, -0.04]);
    ws._cyl(herbGrp, 0.016, 0.016, 0.78, 8, 'plasmaViolet', [0, 0.45, 0], [0, 0, Math.PI * 0.5], { noEdge: true });

    const nixieGrp = makePropGroup('nixie_dock', 'Nixie Clock Dock', 0.74, 0.895, -2.26, qp);
    ws._box(nixieGrp, 0.42, 0.045, 0.14, 'woodBeam', [0, 0.023, 0]);
    for (let d = 0; d < 6; d++) {
      const dx = -0.16 + d * 0.064;
      ws._cyl(nixieGrp, 0.022, 0.024, 0.02, 10, 'brass', [dx, 0.055, 0]);
      ws._cyl(nixieGrp, 0.019, 0.019, 0.085, 10, 'glass', [dx, 0.105, 0], [0, 0, 0], { isGlass: true, noEdge: true });
      ws._cyl(nixieGrp, 0.008, 0.008, 0.055, 8, 'nixieGlow', [dx, 0.100, 0], [0, 0, 0], { noEdge: true });
    }

    const toolboxGrp = makePropGroup('floor_toolbox', 'Amber Toolbox', 0.35, 0.0, -1.55, fg);
    toolboxGrp.rotation.y = -0.25;
    ws._box(toolboxGrp, 0.42, 0.22, 0.22, 'crateAmber', [0, 0.11, 0]);
    ws._box(toolboxGrp, 0.18, 0.04, 0.04, 'steel', [0, 0.24, 0]);

    const teslaGrp = makePropGroup('tesla_coil', 'Tesla Coil Cart', 2.35, 0.0, -2.42, qp);
    ws._box(teslaGrp, 0.64, 0.05, 0.56, 'darkMetal', [0, 0.10, 0]);
    ws._box(teslaGrp, 0.64, 0.05, 0.56, 'woodPlank', [0, 0.58, 0]);
    [[-0.27, -0.23], [0.27, -0.23], [-0.27, 0.23], [0.27, 0.23]].forEach(([dx, dz]) => {
      ws._box(teslaGrp, 0.045, 0.50, 0.045, 'steel', [dx, 0.34, dz]);
      ws._cyl(teslaGrp, 0.035, 0.035, 0.04, 10, 'rubberDark', [dx, 0.035, dz], [Math.PI * 0.5, 0, 0]);
    });
    tagAction(ws._box(teslaGrp, 0.36, 0.30, 0.34, 'crateRed', [0, 0.27, 0]), 'teslaCoil');
    ws._cyl(teslaGrp, 0.04, 0.05, 0.08, 10, 'ceramicWhite', [-0.12, 0.46, 0]);
    ws._cyl(teslaGrp, 0.04, 0.05, 0.08, 10, 'ceramicWhite', [0.12, 0.46, 0]);
    tagAction(addTorus(teslaGrp, 0.21, 0.018, 'copper', [0, 0.65, 0], [Math.PI * 0.5, 0, 0]), 'teslaCoil');
    tagAction(addTorus(teslaGrp, 0.17, 0.018, 'copper', [0, 0.68, 0], [Math.PI * 0.5, 0, 0]), 'teslaCoil');
    tagAction(ws._cyl(teslaGrp, 0.075, 0.075, 0.72, 16, 'copper', [0, 0.98, 0]), 'teslaCoil');
    tagAction(addTorus(teslaGrp, 0.17, 0.055, 'steel', [0, 1.38, 0], [Math.PI * 0.5, 0, 0]), 'teslaCoil');
    ws._cyl(teslaGrp, 0.008, 0.008, 0.36, 8, 'steel', [-0.14, 0.76, 0.20], [0, 0, 0.22]);
    ws._cyl(teslaGrp, 0.008, 0.008, 0.36, 8, 'steel', [-0.02, 0.76, 0.20], [0, 0, -0.22]);
    addCable(teslaGrp, [[-0.17, 0.88, 0.20], [-0.11, 0.93, 0.20], [-0.05, 0.91, 0.20], [0.01, 0.88, 0.20]], 0.009, 'screenCyan');

    ws._cyl(fg, 0.07, 0.07, 0.22, 12, 'screenCyan', [-3.46, 2.45, -2.05]);
    ws._cyl(fg, 0.07, 0.07, 0.22, 12, 'accentMagenta', [-3.46, 2.45, -1.82]);
    ws._cyl(fg, 0.08, 0.08, 0.18, 12, 'copper', [-3.46, 2.43, -1.55]);
    ws._box(fg, 0.34, 0.24, 0.38, 'darkMetal', [-3.46, 2.46, -0.92]);
    ws._box(fg, 0.02, 0.14, 0.22, 'screenScope', [-3.28, 2.48, -0.92]);
    ws._box(fg, 0.28, 0.22, 0.42, 'crateTeal', [-3.46, 1.93, -0.82]);
    ws._box(fg, 0.03, 0.08, 0.26, 'accentAmber', [-3.31, 1.94, -0.82]);

    [-1.95, 0.05, 1.55].forEach((vz) => {
      ws._cyl(lw, 0.025, 0.025, 0.12, 8, 'brass', [-3.70, 3.82, vz], [0, 0, Math.PI * 0.5]);
      addTorus(lw, 0.095, 0.016, 'crateRed', [-3.63, 3.82, vz], [0, Math.PI * 0.5, 0]);
      ws._box(lw, 0.016, 0.18, 0.016, 'crateRed', [-3.63, 3.82, vz]);
    });

    const oscGrp = makePropGroup('oscilloscope_cart', 'Oscilloscope Cart', 3.18, 0.0, 1.04, fg);
    oscGrp.rotation.y = -0.35;
    ws._box(oscGrp, 0.56, 0.72, 0.46, 'darkMetal', [0, 0.40, 0]);
    ws._box(oscGrp, 0.44, 0.32, 0.38, 'steel', [0, 0.92, 0]);
    ws._box(oscGrp, 0.02, 0.20, 0.26, 'screenScope', [-0.21, 0.94, 0]);

    ws._cyl(rw, 0.085, 0.085, 0.48, 12, 'crateRed', [3.74, 1.05, 1.18]);
    ws._cyl(rw, 0.03, 0.04, 0.08, 8, 'darkMetal', [3.74, 1.33, 1.18]);

    const dimmerGrp = makePropGroup('wall_dimmer', 'Wall Dimmer Box', 3.81, 1.66, 1.18, rw);
    tagAction(ws._box(dimmerGrp, 0.08, 0.28, 0.20, 'darkMetal', [0, 0, 0]), 'dimmerSwitch');
    ws._dimmerKnobMesh = tagAction(ws._cyl(dimmerGrp, 0.042, 0.046, 0.04, 14, 'brass', [-0.06, 0.05, 0], [0, 0, Math.PI * 0.5]), 'dimmerSwitch');
    tagAction(ws._box(dimmerGrp, 0.02, 0.028, 0.08, 'accentAmber', [-0.06, -0.09, 0]), 'dimmerSwitch');

    const spoolsGrp = makePropGroup('wire_spools', 'Wire Spools Rack', 3.65, 1.90, -2.05, rw);
    ws._cyl(spoolsGrp, 0.018, 0.018, 0.72, 8, 'steel', [0, 0, 0], [Math.PI * 0.5, 0, 0]);
    [[-0.20, 'screenCyan'], [0, 'accentMagenta'], [0.20, 'crateAmber']].forEach(([dz, mat]) => {
      ws._cyl(spoolsGrp, 0.12, 0.12, 0.08, 14, 'darkMetal', [0, 0, dz], [Math.PI * 0.5, 0, 0]);
      ws._cyl(spoolsGrp, 0.095, 0.095, 0.055, 14, mat, [0, 0, dz], [Math.PI * 0.5, 0, 0]);
    });

    const ceilMonGrp = makePropGroup('ceiling_monitor', 'Ceiling Scope Monitor', -0.95, 2.85, -0.65, cg);
    ws._cyl(ceilMonGrp, 0.025, 0.025, 1.25, 8, 'darkMetal', [0, 0.70, 0]);
    ws._box(ceilMonGrp, 0.62, 0.38, 0.05, 'darkMetal', [0, 0, 0], [0.22, 0.35, 0]);
    ws._box(ceilMonGrp, 0.54, 0.30, 0.02, 'screenScope', [0.01, -0.005, 0.025], [0.22, 0.35, 0]);

    const gaugeGrp = makePropGroup('left_gauge_cluster', 'Wall Pressure Gauges', -3.79, 2.52, 0.25, lw);
    ws._box(gaugeGrp, 0.06, 0.38, 0.54, 'darkMetal', [0, 0, 0]);
    ws._cyl(gaugeGrp, 0.085, 0.085, 0.05, 14, 'copper', [0.06, 0.03, -0.15], [0, 0, Math.PI * 0.5]);
    ws._cyl(gaugeGrp, 0.085, 0.085, 0.05, 14, 'copper', [0.06, 0.03, 0.15], [0, 0, Math.PI * 0.5]);
    ws._cyl(gaugeGrp, 0.065, 0.065, 0.06, 14, 'screenCyan', [0.075, 0.03, -0.15], [0, 0, Math.PI * 0.5]);
    ws._cyl(gaugeGrp, 0.065, 0.065, 0.06, 14, 'accentAmber', [0.075, 0.03, 0.15], [0, 0, Math.PI * 0.5]);

    ws._box(qp, 2.15, 0.008, 1.38, 'rug', [-0.35, 0.022, -1.20], [0, 0.03, 0], { castShadow: false });

    const chalkGrp = makePropGroup('wall_chalkboard', 'Wall Chalkboard', 2.25, 1.75, 3.00, fw);
    ws._box(chalkGrp, 1.38, 0.94, 0.04, 'woodBeam', [0, 0, 0]);
    ws._box(chalkGrp, 1.28, 0.84, 0.02, 'chalkboard', [0, 0, -0.022]);
    ws._box(chalkGrp, 1.32, 0.05, 0.09, 'woodBeam', [0, -0.46, -0.05]);
    ws._cyl(chalkGrp, 0.01, 0.01, 0.08, 6, 'ceramicWhite', [-0.20, -0.43, -0.06], [0, 0, Math.PI * 0.5]);
    ws._cyl(chalkGrp, 0.01, 0.01, 0.07, 6, 'screenCyan', [-0.03, -0.43, -0.06], [0, 0, Math.PI * 0.5]);

    const holoGrp = makePropGroup('hologram_pedestal', 'Hologram Pedestal', 2.16, 0.0, 2.34, qp);
    tagAction(ws._cyl(holoGrp, 0.26, 0.32, 0.10, 8, 'darkMetal', [0, 0.05, 0]), 'hologram');
    tagAction(ws._cyl(holoGrp, 0.16, 0.22, 0.64, 8, 'steel', [0, 0.42, 0]), 'hologram');
    tagAction(ws._cyl(holoGrp, 0.24, 0.18, 0.09, 8, 'darkMetal', [0, 0.78, 0]), 'hologram');
    tagAction(ws._cyl(holoGrp, 0.16, 0.16, 0.025, 16, 'screenCyan', [0, 0.83, 0], [0, 0, 0], { noEdge: true }), 'hologram');
    addTorus(holoGrp, 0.20, 0.014, 'brass', [0, 0.83, 0], [Math.PI * 0.5, 0, 0]);
    const holoKnot = new THREE.TorusKnotGeometry(0.15, 0.042, 48, 8, 2, 3);
    ws._holoMesh = tagAction(ws._addPart(holoGrp, holoKnot, 'hologram', [0, 1.24, 0], [0.4, 0.6, 0.2], { noEdge: true, castShadow: false }), 'hologram');
    ws._holoRingMesh = addTorus(holoGrp, 0.26, 0.005, 'screenCyan', [0, 1.24, 0], [Math.PI * 0.42, 0.2, 0], { noEdge: true, castShadow: false });
    ws._holoSpinSpeed = 0.55;
  }

  static buildPlants(ws, lushness = 1.25) {
    const THREE = ws.THREE;
    const pg = ws.groups.plants;
    if (!pg || !THREE) return;

    ws._plantLushness = Math.max(0.25, Math.min(2.0, Number(lushness) || 1.0));

    while (pg.children.length > 0) {
      const child = pg.children[0];
      pg.remove(child);
      if (child.geometry && child.geometry !== ws._plantLeafGeo) child.geometry.dispose();
    }
    ws._plantInstancedMeshes = [];
    ws.meshes = ws.meshes.filter((m) => !m.userData?.isPlant);
    ws.edgeLines = ws.edgeLines.filter((l) => !l.userData?.isPlant);

    if (!ws._plantLeafGeo) {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(0.030, 0.040, 0, 0.098);
      shape.quadraticCurveTo(-0.030, 0.040, 0, 0);
      ws._plantLeafGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.005, bevelEnabled: false, curveSegments: 4 });
      ws._plantLeafGeo.translate(0, 0, -0.0025);
    }

    const spots = [
      { x: -0.96, y: 2.68, z: -2.76, roofY: 4.95, seed: 11, scale: 1.05, potted: false },
      { x: -0.44, y: 2.94, z: -2.68, roofY: 5.15, seed: 23, scale: 1.15, potted: false },
      { x:  0.08, y: 2.54, z: -2.82, roofY: 5.30, seed: 37, scale: 1.10, potted: false },
      { x:  0.58, y: 2.84, z: -2.68, roofY: 5.12, seed: 53, scale: 1.08, potted: false },
      { x:  1.02, y: 2.44, z: -2.84, roofY: 4.92, seed: 71, scale: 1.00, potted: false },
      { x:  1.18, y: 1.03, z: -2.96, roofY: null, seed: 89, scale: 0.92, potted: true },
      { x: -1.10, y: 1.03, z: -2.96, roofY: null, seed: 103, scale: 0.88, potted: true },
      { x: -2.75, y: 3.12, z: -0.70, roofY: 4.28, seed: 127, scale: 1.05, potted: false },
      { x:  2.35, y: 3.18, z: -0.70, roofY: 4.42, seed: 149, scale: 1.00, potted: false }
    ];

    const leafBuckets = [[], [], []];
    const stemMatrices = [];
    const dummy = new THREE.Object3D();
    const upVec = new THREE.Vector3(0, 1, 0);
    const tmpQuat = new THREE.Quaternion();
    const stemVec = new THREE.Vector3();

    const addPartTagged = (geo, matKey, pos, rot = [0, 0, 0], opts = {}) => {
      const m = ws._addPart(pg, geo, matKey, pos, rot, opts);
      m.userData.isPlant = true;
      m.children.forEach((c) => { c.userData.isPlant = true; });
      return m;
    };

    for (const sp of spots) {
      let s = Math.abs(Math.floor(sp.seed * 9301 + 49297)) % 233280;
      const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };

      const sc = sp.scale;
      const potH = 0.14 * sc;
      const rimY = sp.y + potH * 0.5;

      if (!sp.potted && sp.roofY !== null) {
        const hookY = rimY + 0.18 * sc;
        const cordLen = Math.max(0.10, sp.roofY - hookY);
        const cord = ws._cyl(pg, 0.007, 0.007, cordLen, 6, 'darkMetal', [sp.x, hookY + cordLen * 0.5, sp.z], [0, 0, 0], { noEdge: true });
        cord.userData.isPlant = true;
        for (let w = 0; w < 3; w++) {
          const ang = (w * Math.PI * 2) / 3 + rand() * 0.4;
          const pA = new THREE.Vector3(sp.x, hookY, sp.z);
          const pB = new THREE.Vector3(sp.x + Math.cos(ang) * 0.11 * sc, rimY, sp.z + Math.sin(ang) * 0.11 * sc);
          const mid = pA.clone().lerp(pB, 0.5);
          const wire = ws._cyl(pg, 0.004, 0.004, pA.distanceTo(pB), 5, 'darkMetal', [mid.x, mid.y, mid.z], [0, 0, 0], { noEdge: true });
          wire.quaternion.setFromUnitVectors(upVec, pB.clone().sub(pA).normalize());
          wire.userData.isPlant = true;
        }
      }

      addPartTagged(new THREE.CylinderGeometry(0.115 * sc, 0.078 * sc, potH, 12), 'terracotta', [sp.x, sp.y, sp.z]);
      addPartTagged(new THREE.CylinderGeometry(0.105 * sc, 0.105 * sc, 0.015 * sc, 10), 'soil', [sp.x, rimY - 0.005 * sc, sp.z], [0, 0, 0], { noEdge: true });

      const crownCount = Math.round(10 * ws._plantLushness);
      for (let i = 0; i < crownCount; i++) {
        const yaw = (i / crownCount) * Math.PI * 2 + (rand() - 0.5) * 0.4;
        const tilt = 0.42 + rand() * 0.80;
        const lSc = (0.85 + rand() * 0.60) * sc;
        dummy.position.set(sp.x + Math.cos(yaw) * 0.035 * sc, rimY, sp.z + Math.sin(yaw) * 0.035 * sc);
        dummy.rotation.set(0, -yaw + Math.PI * 0.5, 0);
        dummy.rotateX(tilt);
        dummy.scale.setScalar(lSc);
        dummy.updateMatrix();
        leafBuckets[i % 3].push(dummy.matrix.clone());
      }

      const baseVines = sp.potted ? 5 : 8;
      const vineCount = Math.max(3, Math.round(baseVines * ws._plantLushness));
      for (let v = 0; v < vineCount; v++) {
        const baseYaw = (v / vineCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
        const baseSegs = sp.potted ? 5 : (10 + Math.floor(rand() * 6));
        const segs = Math.max(3, Math.round(baseSegs * Math.min(1.45, 0.55 + ws._plantLushness * 0.55)));
        let vx = sp.x + Math.cos(baseYaw) * 0.105 * sc;
        let vy = rimY - 0.01 * sc;
        let vz = sp.z + Math.sin(baseYaw) * 0.105 * sc;
        let outSpeed = (0.048 + rand() * 0.032) * sc;
        const dropStep = (0.072 + rand() * 0.025) * sc;

        for (let seg = 0; seg < segs; seg++) {
          const nx = vx + Math.cos(baseYaw + (rand() - 0.5) * 0.35) * outSpeed;
          const ny = Math.max(1.02, vy - dropStep);
          const nz = vz + Math.sin(baseYaw + (rand() - 0.5) * 0.35) * outSpeed;
          outSpeed *= 0.58;

          const p0 = new THREE.Vector3(vx, vy, vz);
          const p1 = new THREE.Vector3(nx, ny, nz);
          const segLen = p0.distanceTo(p1);
          if (segLen < 0.005) break;

          stemVec.subVectors(p1, p0).normalize();
          tmpQuat.setFromUnitVectors(upVec, stemVec);
          dummy.position.copy(p0).lerp(p1, 0.5);
          dummy.quaternion.copy(tmpQuat);
          dummy.scale.set(sc, segLen, sc);
          dummy.updateMatrix();
          stemMatrices.push(dummy.matrix.clone());

          const leavesPerNode = ws._plantLushness >= 0.9 ? 2 : 1;
          for (let lp = 0; lp < leavesPerNode; lp++) {
            const lSize = Math.max(0.48, 1.05 - seg * 0.055) * sc * (0.85 + rand() * 0.3);
            const sideSign = ((seg + lp) % 2 === 0) ? 1 : -1;
            dummy.position.copy(p0).lerp(p1, 0.35 + lp * 0.4);
            dummy.rotation.set(0, -baseYaw + sideSign * (0.85 + rand() * 0.45), 0);
            dummy.rotateX(1.28 + (rand() - 0.5) * 0.5);
            dummy.scale.set(lSize, lSize * 0.98, lSize);
            dummy.updateMatrix();
            leafBuckets[(v + seg + lp) % 3].push(dummy.matrix.clone());
          }

          vx = nx; vy = ny; vz = nz;
          if (ny <= 1.03) break;
        }
      }
    }

    const leafMatKeys = ['leafDark', 'leafMid', 'leafBright'];
    leafMatKeys.forEach((mk, idx) => {
      const mats = leafBuckets[idx];
      if (mats.length === 0) return;
      const mat = ws._materials[mk];
      const im = new THREE.InstancedMesh(ws._plantLeafGeo, mat, mats.length);
      mats.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = true;
      im.receiveShadow = true;
      im.userData.architectural = true;
      im.userData.preserveMaterial = true;
      im.userData.originalMaterial = mat;
      im.userData.isPlant = true;
      pg.add(im);
      ws.meshes.push(im);
      ws._plantInstancedMeshes.push(im);
    });

    if (stemMatrices.length > 0) {
      const stemGeo = new THREE.CylinderGeometry(0.005, 0.004, 1.0, 5);
      const stemMat = ws._materials.leafDark;
      const imS = new THREE.InstancedMesh(stemGeo, stemMat, stemMatrices.length);
      stemMatrices.forEach((m, i) => imS.setMatrixAt(i, m));
      imS.instanceMatrix.needsUpdate = true;
      imS.userData.architectural = true;
      imS.userData.preserveMaterial = true;
      imS.userData.originalMaterial = stemMat;
      imS.userData.isPlant = true;
      pg.add(imS);
      ws.meshes.push(imS);
      ws._plantInstancedMeshes.push(imS);
    }

    ws.setRenderMode(ws._renderMode);
  }

  static async buildStudioTeacups(ws, env = null, resolveUrlFn = null) {
    if (!ws.THREE || !ws.root) return [];

    if (typeof globalThis.Teacup === 'undefined' && typeof resolveUrlFn === 'function') {
      const url = resolveUrlFn('teacup/src/Teacup.js');
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = url;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Could not load ' + url));
        document.head.appendChild(s);
      }).catch(() => {});
    }
    if (typeof globalThis.Teacup === 'undefined' || typeof globalThis.Teacup.mountInto !== 'function') {
      return [];
    }

    if (Array.isArray(ws.teacups)) {
      ws.teacups.forEach((tc) => tc?.destroy?.());
    }
    ws.teacups = [];

    const specs = [
      {
        id: 'desk_right_mug',
        title: 'Teacup Factory — Operator Desk Mug',
        position: [0.62, 0.895, -1.36],
        rotY: 0.82,
        scale: 0.10,
        params: {
          color: '#0f766e',
          cupHeight: 1.24,
          cupRadius: 0.64,
          baseRadius: 0.50,
          wallThickness: 0.065,
          cupSquareness: 0.58,
          bulgeHeight: 0.50,
          bulgeScale: 0.96,
          handleSize: 0.74,
          handleStretch: 0.65,
          handleSquareness: 0.88,
          sectionSquareness: 0.78,
          hasCoffee: true,
          coffeeLevel: 0.74,
          cremaAmount: 0.32,
          steamEnabled: true,
          steamIntensity: 0.75,
          resolution: 18
        }
      },
      {
        id: 'workbench_left_cup',
        title: 'Teacup Factory — Workbench Espresso Cup',
        position: [-1.18, 0.895, -1.74],
        rotY: 2.38,
        scale: 0.088,
        params: {
          color: '#d97706',
          cupHeight: 0.82,
          cupRadius: 0.70,
          baseRadius: 0.54,
          wallThickness: 0.06,
          cupSquareness: 0.28,
          bulgeHeight: 0.35,
          bulgeScale: 1.03,
          handleSize: 0.56,
          handleStretch: 0.75,
          handleAngle: 8.0,
          hasCoffee: true,
          coffeeLevel: 0.84,
          cremaAmount: 0.56,
          steamEnabled: true,
          steamIntensity: 0.82,
          resolution: 18
        }
      }
    ];

    for (const sp of specs) {
      const tc = globalThis.Teacup.mountInto(ws.THREE, ws.root, { ...sp, env });
      ws.teacups.push(tc);
    }
    return ws.teacups;
  }

  static buildDrone(w) {
    if (w._workshopDrone || !w.app?.THREE || !w.workshopScene?.root) return w._workshopDrone;
    const THREE = w.app.THREE;

    const grp = new THREE.Group();
    grp.name = 'WorkshopFlyableDrone';

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.35, metalness: 0.72 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.48, metalness: 0.55 });
    const cyanLed = new THREE.MeshStandardMaterial({ color: 0x00f2fe, emissive: 0x00f2fe, emissiveIntensity: 1.8 });
    const amberLed = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.6 });
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.75, side: THREE.DoubleSide });

    const core = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.038, 0.16), bodyMat);
    const topShell = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.12), carbonMat);
    topShell.position.y = 0.025;
    const camPod = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), bodyMat);
    camPod.position.set(0, -0.015, -0.075);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 12), cyanLed);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.015, -0.092);
    grp.add(core, topShell, camPod, lens);

    const rotors = [];
    const armCoords = [
      [-0.11, -0.11, cyanLed],
      [0.11, -0.11, cyanLed],
      [-0.11, 0.11, amberLed],
      [0.11, 0.11, amberLed]
    ];
    armCoords.forEach(([ax, az, ledMat], idx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.16), carbonMat);
      arm.position.set(ax * 0.55, 0.005, az * 0.55);
      arm.rotation.y = Math.atan2(ax, az);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.026, 12), bodyMat);
      pod.position.set(ax, 0.012, az);
      const navLed = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), ledMat);
      navLed.position.set(ax, -0.003, az);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.003, 0.014), bladeMat);
      blade.position.set(ax, 0.028, az);
      blade.userData.spinDir = idx % 2 === 0 ? 1 : -1;
      rotors.push(blade);
      grp.add(arm, pod, navLed, blade);
    });

    const homePos = new THREE.Vector3(-1.08, 0.94, -1.72);
    const homeYaw = -2.38;
    grp.position.copy(homePos);
    grp.rotation.y = homeYaw;
    grp.traverse((o) => {
      if (o.isMesh) o.userData.workshopAction = 'drone';
    });
    w.workshopScene.root.add(grp);

    w._workshopDrone = {
      group: grp,
      rotors,
      homePos,
      yaw: homeYaw,
      velForward: 0,
      velUp: 0,
      velStrafe: 0,
      cruiseSpeed: 1.6,
      fpvActive: false
    };
    return w._workshopDrone;
  }

  static stepDrone(w, dtSec) {
    const d = w._workshopDrone;
    const THREE = w.app?.THREE;
    if (!d || !THREE) return false;

    const moving = Math.abs(d.velForward) > 0.01 || Math.abs(d.velUp) > 0.01 || Math.abs(d.velStrafe) > 0.01 || d.group.position.y > d.homePos.y + 0.03;
    const rotorRate = moving ? 26.0 : 4.5;
    d.rotors.forEach((r) => { r.rotation.y += dtSec * rotorRate * r.userData.spinDir; });

    const spd = d.cruiseSpeed || 1.6;
    const fwd = new THREE.Vector3(-Math.sin(d.yaw), 0, -Math.cos(d.yaw));
    const right = new THREE.Vector3(Math.cos(d.yaw), 0, -Math.sin(d.yaw));

    d.group.position.addScaledVector(fwd, d.velForward * spd * dtSec);
    d.group.position.addScaledVector(right, d.velStrafe * spd * dtSec);
    d.group.position.y += d.velUp * spd * 0.85 * dtSec;

    d.group.position.x = Math.max(-3.6, Math.min(3.6, d.group.position.x));
    d.group.position.z = Math.max(-2.9, Math.min(2.9, d.group.position.z));
    d.group.position.y = Math.max(0.35, Math.min(3.8, d.group.position.y));

    d.group.rotation.y = d.yaw;
    d.group.rotation.x = -d.velForward * 0.22;
    d.group.rotation.z = -d.velStrafe * 0.22;

    if (d.fpvActive && w.app?.camera && w.app?.controls) {
      const chaseOffset = new THREE.Vector3(0, 0.18, 0.42).applyAxisAngle(new THREE.Vector3(0, 1, 0), d.yaw);
      const lookAhead = new THREE.Vector3(0, -0.06, -1.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), d.yaw);
      w.app.camera.position.copy(d.group.position).add(chaseOffset);
      w.app.controls.target.copy(d.group.position).add(lookAhead);
      w.app.controls.update();
    }
    return true;
  }

  static async attachLuxoManipulator(ws, targetId = null, opts = {}) {
      const interactor = opts.interactor || ws._getInteractor?.() || null;

      if (ws._luxoDirectPullCleanup) {
        ws._luxoDirectPullCleanup();
        ws._luxoDirectPullCleanup = null;
      }
      if (ws._workshopManipulator) {
        const old = ws._workshopManipulator;
        ws._workshopManipulator = null;
        if (interactor && interactor.activeManipulator === old) interactor.activeManipulator = null;
        old.dispose();
      }
      if (ws._luxoRig?.selRingMat) ws._luxoRig.selRingMat.visible = targetId === 'lamp';
      if (!targetId) {
        ws._activeManipTarget = null;
        if (ws.app?.controls) ws.app.controls.enabled = true;
        return null;
      }

      if (typeof globalThis.AccuDrawManipulator === 'undefined') {
        const url = ws._resolveCrossAppUrl?.('Library/AccuDrawManipulator.js') || '/Library/AccuDrawManipulator.js';
        await new Promise((resolve) => {
          const s = document.createElement('script');
          s.src = url; s.onload = resolve; s.onerror = resolve;
          document.head.appendChild(s);
        }).catch(() => {});
      }

      const Manip = globalThis.AccuDrawManipulator;
      const THREE = ws.THREE;
      const dom = ws.app?.renderer?.domElement;
      const camera = ws.app?.camera;
      if (!Manip || !THREE || !dom || !camera || targetId !== 'lamp' || !ws._luxoRig) return null;

      ws._activeManipTarget = 'lamp';
      const threeCtx = { THREE, scene: ws.scene, camera, domElement: dom, renderer: ws.app?.renderer || null, controls: ws.app?.controls || null };
      const handleDismiss = () => {
        if (ws._luxoDirectPullCleanup) { ws._luxoDirectPullCleanup(); ws._luxoDirectPullCleanup = null; }
        const cur = ws._workshopManipulator;
        ws._workshopManipulator = null;
        ws._activeManipTarget = null;
        if (interactor && interactor.activeManipulator === cur) interactor.activeManipulator = null;
        if (ws._luxoRig?.selRingMat) ws._luxoRig.selRingMat.visible = false;
      };
      const safeMode = (m, allowed) => (allowed.includes(m) ? m : allowed[0]);
      const surfReg = globalThis.SupportSurface3D?.shared || null;
      const sharedOpts = {
        frameMode: opts.frameMode || 'world',
        env: opts.env || null,
        hierarchyRoot: ws.root,
        onFrameModeChanged: opts.onFrameModeChanged,
        onStepHierarchy: opts.onStepHierarchy,
        onSelectHierarchyNode: opts.onSelectHierarchyNode,
        onGroupAction: opts.onGroupAction,
        onMaterialAction: opts.onMaterialAction
      };

      if (ws._lampControlMode === 'ik') {
        if (!ws._luxoIkProxy) {
          ws._luxoIkProxy = new THREE.Group();
          ws._luxoIkProxy.name = 'LuxoIKTargetProxy';
          ws.root.add(ws._luxoIkProxy);
        }
        const headPos = new THREE.Vector3();
        const baseWorld = new THREE.Vector3();
        ws._luxoRig.group.updateMatrixWorld(true);
        ws._luxoRig.group.getWorldPosition(baseWorld);
        ws._luxoRig.head.updateMatrixWorld(true);
        ws._luxoRig.head.getWorldPosition(headPos);
        ws._luxoIkProxy.position.copy(headPos);
        ws._luxoIkProxy.quaternion.identity();

        const lampScale = Math.max(0.5, ws._luxoRig.group.scale?.y || 1.0);
        const reach = 0.95 * lampScale;
        let dialStartState = null;
        const allowed = ['planeFlip', 'dial'];

        ws._workshopManipulator = Manip.attach(threeCtx, ws._luxoIkProxy, {
          ...sharedOpts,
          mode: safeMode(ws._manipMode, allowed),
          allowedModes: allowed,
          defaultPlane: 'top',
          planeBias: { y: 0.45 },
          referenceObject: ws._luxoRig.group,
          gravityAware: false,
          handleHitsOnly: true,
          popToCursorOnDisc: false,
          flashOutlineOnSelect: false,
          discRadius: 0.15,
          dialRadius: 0.18,
          bounds: {
            minX: baseWorld.x - reach, maxX: baseWorld.x + reach,
            minY: baseWorld.y + 0.06, maxY: baseWorld.y + reach,
            minZ: baseWorld.z - reach, maxZ: baseWorld.z + reach
          },
          showHud: true,
          hudTitle: '💡 Red Luxo Lamp (IK Pull)',
          onModeChanged: (m) => { ws._manipMode = m; },
          onDismiss: handleDismiss,
          onDragStart: () => { ws._isDraggingLampIK = true; dialStartState = { ...ws._luxoRig.state }; },
          onDragMove: (info) => {
            if (info.worldAxis && dialStartState) {
              const dRad = info.angleRad || 0;
              if (info.axisKey === 'x') ws.poseLuxoLamp({ headPitch: dialStartState.headPitch + dRad });
              else if (info.axisKey === 'z') ws.poseLuxoLamp({ headRoll: dialStartState.headRoll + dRad });
              else ws.poseLuxoLamp({ swivel: dialStartState.swivel + dRad });
            } else if (info.worldPos) {
              ws.solveLuxoIK(info.worldPos);
            }
          },
          onDragEnd: () => {
            ws._isDraggingLampIK = false;
            const solvedHead = new THREE.Vector3();
            ws._luxoRig.head.getWorldPosition(solvedHead);
            ws._luxoIkProxy.position.copy(solvedHead);
            ws._workshopManipulator?.refreshBounds();
          },
          extraActions: [
            { id: 'base', label: '🔧 Whole Lamp', onClick: () => { ws._lampControlMode = 'base'; WorkshopPropsAndPlants.attachLuxoManipulator(ws, 'lamp', opts); } },
            { id: 'bulb', label: ws._deskLampOn ? '💡 On' : '⚫ Off', onClick: () => { ws.setDeskLampOn(!ws._deskLampOn); WorkshopPropsAndPlants.attachLuxoManipulator(ws, 'lamp', opts); } },
            { id: 'track', label: ws._lampTrackTestBlock ? '🎯 Track: ON' : '🎯 Track Block', onClick: () => { ws.setLuxoTrackTestBlock?.(!ws._lampTrackTestBlock); WorkshopPropsAndPlants.attachLuxoManipulator(ws, 'lamp', opts); } },
            { id: 'reset', label: '↺ Reset', onClick: () => { ws.setLuxoTrackTestBlock?.(false); ws.poseLuxoLamp(ws._luxoRig.defaults); WorkshopPropsAndPlants.attachLuxoManipulator(ws, 'lamp', opts); } }
          ]
        });

        // Allow pulling directly on the lamp shade/arms in 3D to drive the IK proxy while base stays anchored
        const pullRc = new THREE.Raycaster();
        let pullingPid = null;
        const onPullDown = (ev) => {
          if (ev.button !== 0 || ev.altKey || ev.ctrlKey || ev.metaKey || (ev.buttons & 3) === 3) return;
          const m = ws._workshopManipulator;
          if (!m || m.mode !== 'planeFlip' || m.isDragging() || m.isPlacing?.()) return;
          const rect = dom.getBoundingClientRect();
          pullRc.setFromCamera(new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1), camera);
          const hits = pullRc.intersectObjects(m.getHitTargets().concat(m.getChipTargets()), false);
          if (hits.length > 0) return;
          const lampHits = pullRc.intersectObject(ws._luxoRig.group, true);
          const armHit = lampHits.find((h) => h.object?.isMesh && h.object.userData?.luxoPart !== 'base');
          if (!armHit) return;
          pullingPid = ev.pointerId;
          m.beginDrag(ev, armHit.point, { fromDisc: true, fromRim: false, fromArrow: false, hitObject: armHit.object });
          try { dom.setPointerCapture?.(ev.pointerId); } catch (_) {}
          if (ws.app?.controls) ws.app.controls.enabled = false;
          dom.style.cursor = 'grabbing';
          ev.stopImmediatePropagation();
          ev.preventDefault();
        };
        const onPullMove = (ev) => {
          if (pullingPid === null || (ev.pointerId !== undefined && ev.pointerId !== pullingPid)) return;
          ws._workshopManipulator?.updateDrag(ev);
        };
        const onPullUp = (ev) => {
          if (pullingPid === null || (ev.pointerId !== undefined && ev.pointerId !== pullingPid)) return;
          try { if (dom.hasPointerCapture?.(pullingPid)) dom.releasePointerCapture(pullingPid); } catch (_) {}
          pullingPid = null;
          ws._workshopManipulator?.endDrag();
          if (ws.app?.controls) ws.app.controls.enabled = true;
          dom.style.cursor = 'default';
        };
        dom.addEventListener('pointerdown', onPullDown, true);
        window.addEventListener('pointermove', onPullMove, true);
        window.addEventListener('pointerup', onPullUp, true);
        ws._luxoDirectPullCleanup = () => {
          dom.removeEventListener('pointerdown', onPullDown, true);
          window.removeEventListener('pointermove', onPullMove, true);
          window.removeEventListener('pointerup', onPullUp, true);
        };
      } else {
        const allowed = ['planeFlip', 'dial', 'scale'];
        ws._workshopManipulator = Manip.attach(threeCtx, ws._luxoRig.group, {
          ...sharedOpts,
          mode: safeMode(ws._manipMode, allowed),
          allowedModes: allowed,
          defaultPlane: 'top',
          planeBias: { y: 0.65 },
          hitPoint: opts.hitPoint || null,
          handleHitsOnly: false,
          allowBodyDrag: true,
          popToCursorOnDisc: false,
          discRadius: 0.16,
          dialRadius: 0.21,
          gravityAware: true,
          topUpOnSurface: true,
          supportSurfaceRegistry: surfReg,
          groundY: 0.0,
          minScale: 0.65,
          maxScale: 1.75,
          bounds: { minX: -3.65, maxX: 3.65, minY: 0.0, maxY: 3.55, minZ: -2.95, maxZ: 2.95 },
          showHud: true,
          hudTitle: '💡 Red Luxo Lamp (Whole Lamp)',
          onModeChanged: (m) => { ws._manipMode = m; },
          onDismiss: handleDismiss,
          extraActions: [
            { id: 'ik', label: '🦾 IK Aim', onClick: () => { ws._lampControlMode = 'ik'; WorkshopPropsAndPlants.attachLuxoManipulator(ws, 'lamp', opts); } },
            { id: 'bulb', label: ws._deskLampOn ? '💡 On' : '⚫ Off', onClick: () => { ws.setDeskLampOn(!ws._deskLampOn); WorkshopPropsAndPlants.attachLuxoManipulator(ws, 'lamp', opts); } },
            {
              id: 'reset', label: '↺ Reset',
              onClick: () => {
                ws.setLuxoTrackTestBlock?.(false);
                ws._luxoRig.group.position.set(-1.60, 0.895, -2.06);
                ws._luxoRig.group.rotation.set(0, 1.15, 0);
                ws._luxoRig.group.scale.set(1, 1, 1);
                ws.poseLuxoLamp(ws._luxoRig.defaults);
                WorkshopPropsAndPlants.attachLuxoManipulator(ws, 'lamp', opts);
              }
            }
          ]
        });
      }

      if (interactor && ws._workshopManipulator) {
        interactor.activeManipulator = ws._workshopManipulator;
      }
      return ws._workshopManipulator;
    }
  static playRoomTone(ws, freqs = [440, 660], dur = 0.08, type = 'triangle') {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!ws._roomAudioCtx || ws._roomAudioCtx.state === 'closed') {
        ws._roomAudioCtx = new AudioCtx();
      }
      if (ws._roomAudioCtx.state === 'suspended') {
        ws._roomAudioCtx.resume().catch(() => {});
      }
      const ctx = ws._roomAudioCtx;
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t0 = ctx.currentTime + idx * dur;
        osc.type = type;
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(0.04, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur);
      });
    } catch (e) {}
  }

  static registerCatalogAssets() {
      if (this._catalogRegistered || typeof globalThis.AssetCatalog === 'undefined') return;
      this._catalogRegistered = true;
      const AC = globalThis.AssetCatalog;

      AC.register({
        id: 'nixie_wall_shelf',
        name: 'Nixie Wall Shelf & Scope',
        category: 'wall-decor',
        attachment: 'wall',
        seatable: false,
        supportSurfaces: [{ idSuffix: 'shelf', label: 'Nixie Wall Shelf', topY: 0.0225, minX: -0.48, maxX: 0.48, minZ: 0.0, maxZ: 0.28 }],
        build(ctx, g) {
          ctx.box(g, 0.96, 0.045, 0.28, 'woodPlank', [0, 0, 0.14]);
          ctx.box(g, 0.04, 0.18, 0.24, 'darkMetal', [-0.37, -0.10, 0.12]);
          ctx.box(g, 0.04, 0.18, 0.24, 'darkMetal', [0.37, -0.10, 0.12]);
          ctx.box(g, 0.44, 0.05, 0.13, 'brass', [-0.10, 0.045, 0.14]);
          for (let i = 0; i < 5; i++) {
            const nx = -0.26 + i * 0.08;
            ctx.cyl(g, 0.026, 0.026, 0.115, 10, 'glass', [nx, 0.125, 0.14], [0, 0, 0], { isGlass: true, noEdge: true });
            ctx.cyl(g, 0.012, 0.012, 0.085, 8, 'nixieGlow', [nx, 0.12, 0.14], [0, 0, 0], { noEdge: true });
          }
          ctx.box(g, 0.16, 0.20, 0.12, 'crateTeal', [0.29, 0.12, 0.14]);
          ctx.box(g, 0.12, 0.10, 0.10, 'steel', [0.29, 0.27, 0.14]);
          ctx.box(g, 0.08, 0.025, 0.02, 'screenCyan', [0.29, 0.275, 0.195]);
        }
      });

      AC.register({
        id: 'wall_gyro_art',
        name: 'Kinetic Gyro Wall Art',
        category: 'wall-decor',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          ctx.box(g, 0.56, 0.56, 0.04, 'darkMetal', [0, 0, 0.02]);
          ctx.sphere(g, 0.055, 'nixieGlow', [0, 0, 0.07], { noEdge: true });
          const t1 = ctx.torus(g, 0.22, 0.012, 'screenCyan', [0, 0, 0.07], [0.5, 0.4, 0.4], { noEdge: true });
          const t2 = ctx.torus(g, 0.22, 0.012, 'accentMagenta', [0, 0, 0.07], [-0.5, 0.4, -0.6], { noEdge: true });
          const t3 = ctx.torus(g, 0.22, 0.012, 'bioGreen', [0, 0, 0.07], [1.2, -0.3, 0.2], { noEdge: true });
          g.userData.updateFn = (dt) => {
            t1.rotation.z += dt * 0.6;
            t2.rotation.x -= dt * 0.45;
            t3.rotation.y += dt * 0.5;
          };
        }
      });

      AC.register({
        id: 'exhaust_fan',
        name: 'Industrial Exhaust Fan',
        category: 'wall-decor',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          const THREE = ctx.THREE;
          ctx.box(g, 0.62, 0.62, 0.12, 'darkMetal', [0, 0, 0.06]);
          ctx.cyl(g, 0.24, 0.24, 0.14, 16, 'steel', [0, 0, 0.08], [Math.PI * 0.5, 0, 0]);
          const blades = new THREE.Group();
          blades.position.set(0, 0, 0.16);
          for (let b = 0; b < 4; b++) {
            ctx.box(blades, 0.38, 0.06, 0.03, 'darkMetal', [0, 0, 0], [0, 0, (b * Math.PI) / 2 + 0.35]);
          }
          g.add(blades);
          g.userData.bladesGroup = blades;
          g.userData.updateFn = (dt) => { blades.rotation.z -= dt * 2.6; };
        }
      });

      AC.register({
        id: 'blueprint_poster',
        name: 'MK-IV Coil Blueprint Poster',
        category: 'wall-decor',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          ctx.box(g, 0.68, 0.85, 0.02, 'posterBlueprint', [0, 0, 0.01]);
        }
      });

      AC.register({
        id: 'wall_chalkboard',
        name: 'Lab Chalkboard & Tray',
        category: 'wall-decor',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          ctx.box(g, 1.38, 0.94, 0.04, 'woodBeam', [0, 0, 0.02]);
          ctx.box(g, 1.28, 0.84, 0.02, 'chalkboard', [0, 0, 0.042]);
          ctx.box(g, 1.32, 0.05, 0.09, 'woodBeam', [0, -0.46, 0.065]);
          ctx.cyl(g, 0.01, 0.01, 0.08, 6, 'ceramicWhite', [-0.20, -0.43, 0.075], [0, 0, Math.PI * 0.5]);
          ctx.cyl(g, 0.01, 0.01, 0.07, 6, 'screenCyan', [-0.03, -0.43, 0.075], [0, 0, Math.PI * 0.5]);
        }
      });

      AC.register({
        id: 'wall_dimmer',
        name: 'Wall Light Dimmer Box',
        category: 'electronics',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          const tag = (m) => { if (m) m.userData.workshopAction = 'dimmerSwitch'; return m; };
          tag(ctx.box(g, 0.20, 0.28, 0.08, 'darkMetal', [0, 0, 0.04]));
          const knob = tag(ctx.cyl(g, 0.042, 0.046, 0.04, 14, 'brass', [0, 0.05, 0.10], [Math.PI * 0.5, 0, 0]));
          tag(ctx.box(g, 0.08, 0.028, 0.02, 'accentAmber', [0, -0.09, 0.10]));
          g.userData.dimmerKnobMesh = knob;
        }
      });

      AC.register({
        id: 'wire_spools',
        name: 'Wall Wire Spools Rack',
        category: 'wall-decor',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          ctx.box(g, 0.72, 0.06, 0.04, 'darkMetal', [0, 0, 0.02]);
          ctx.cyl(g, 0.018, 0.018, 0.72, 8, 'steel', [0, 0, 0.14], [0, 0, Math.PI * 0.5]);
          [[-0.20, 'screenCyan'], [0, 'accentMagenta'], [0.20, 'crateAmber']].forEach(([dx, mat]) => {
            ctx.cyl(g, 0.12, 0.12, 0.08, 14, 'darkMetal', [dx, 0, 0.14], [0, 0, Math.PI * 0.5]);
            ctx.cyl(g, 0.095, 0.095, 0.055, 14, mat, [dx, 0, 0.14], [0, 0, Math.PI * 0.5]);
          });
        }
      });

      AC.register({
        id: 'wall_pressure_gauges',
        name: 'Wall Pressure Gauge Cluster',
        category: 'wall-decor',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          ctx.box(g, 0.54, 0.38, 0.06, 'darkMetal', [0, 0, 0.03]);
          ctx.cyl(g, 0.085, 0.085, 0.05, 14, 'copper', [-0.15, 0.03, 0.06], [Math.PI * 0.5, 0, 0]);
          ctx.cyl(g, 0.085, 0.085, 0.05, 14, 'copper', [0.15, 0.03, 0.06], [Math.PI * 0.5, 0, 0]);
          ctx.cyl(g, 0.065, 0.065, 0.06, 14, 'screenCyan', [-0.15, 0.03, 0.075], [Math.PI * 0.5, 0, 0]);
          ctx.cyl(g, 0.065, 0.065, 0.06, 14, 'accentAmber', [0.15, 0.03, 0.075], [Math.PI * 0.5, 0, 0]);
        }
      });

      AC.register({
        id: 'steam_valve',
        name: 'Wall Steam Valve Wheel',
        category: 'wall-decor',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          ctx.cyl(g, 0.025, 0.025, 0.12, 8, 'brass', [0, 0, 0.06], [Math.PI * 0.5, 0, 0]);
          ctx.torus(g, 0.095, 0.016, 'crateRed', [0, 0, 0.13], [0, 0, 0]);
          ctx.box(g, 0.016, 0.18, 0.016, 'crateRed', [0, 0, 0.13]);
          ctx.box(g, 0.18, 0.016, 0.016, 'crateRed', [0, 0, 0.13]);
        }
      });

      AC.register({
        id: 'fire_extinguisher',
        name: 'Workshop Fire Extinguisher',
        category: 'props',
        attachment: 'floor',
        seatable: true,
        build(ctx, g) {
          ctx.cyl(g, 0.085, 0.085, 0.48, 12, 'crateRed', [0, 0.24, 0]);
          ctx.cyl(g, 0.03, 0.04, 0.08, 8, 'darkMetal', [0, 0.52, 0]);
          ctx.box(g, 0.025, 0.03, 0.08, 'darkMetal', [0, 0.53, 0.04]);
        }
      });

      AC.register({
        id: 'breaker_box',
        name: 'Wall Breaker & Fuse Box',
        category: 'electronics',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          ctx.box(g, 0.72, 0.95, 0.20, 'steel', [0, 0, 0.10]);
          ctx.box(g, 0.38, 0.28, 0.03, 'accentAmber', [0, 0.16, 0.21]);
        }
      });

      AC.register({
        id: 'ceiling_monitor',
        name: 'Ceiling Scope Monitor',
        category: 'electronics',
        attachment: 'ceiling',
        seatable: false,
        build(ctx, g) {
          ctx.cyl(g, 0.025, 0.025, 1.25, 8, 'darkMetal', [0, -0.625, 0]);
          ctx.box(g, 0.62, 0.38, 0.05, 'darkMetal', [0, -1.25, 0], [0.22, 0, 0]);
          ctx.box(g, 0.54, 0.30, 0.02, 'screenScope', [0, -1.255, 0.028], [0.22, 0, 0]);
        }
      });

      AC.register({
        id: 'edison_pendant_lamp',
        name: 'Industrial Edison Pendant Lamp',
        category: 'lighting',
        attachment: 'ceiling',
        seatable: false,
        build(ctx, g, opts = {}) {
          const THREE = ctx.THREE;
          const cordLen = opts.cordLength || 0.95;
          const col = opts.color !== undefined ? opts.color : 0xffaa22;
          const c = new THREE.Color(col);

          ctx.cyl(g, 0.008, 0.008, cordLen, 6, 'darkMetal', [0, -cordLen * 0.5, 0], [0, 0, 0], { noEdge: true });
          ctx.cyl(g, 0.06, 0.24, 0.18, 14, 'darkMetal', [0, -cordLen + 0.06, 0]);
          ctx.cyl(g, 0.034, 0.038, 0.06, 12, 'copper', [0, -cordLen - 0.025, 0]);

          const bulbProfile = new THREE.SplineCurve([
            new THREE.Vector2(0.030, -0.055), new THREE.Vector2(0.036, -0.075),
            new THREE.Vector2(0.062, -0.115), new THREE.Vector2(0.078, -0.160),
            new THREE.Vector2(0.072, -0.205), new THREE.Vector2(0.045, -0.235),
            new THREE.Vector2(0.0, -0.245)
          ]);
          const glassMat = new THREE.MeshPhysicalMaterial({
            color: c.clone().lerp(new THREE.Color(0xffffff), 0.35),
            emissive: c, emissiveIntensity: 1.25, transparent: true, opacity: 0.62, roughness: 0.08, depthWrite: false
          });
          ctx.addPart(g, new THREE.LatheGeometry(bulbProfile.getPoints(20), 20), glassMat, [0, -cordLen, 0], [0, 0, 0], { isGlass: true, noEdge: true, castShadow: false });

          const coilMat = new THREE.MeshStandardMaterial({
            color: 0xffffff, emissive: c.clone().lerp(new THREE.Color(0xffffff), 0.55), emissiveIntensity: 3.5, roughness: 0.2
          });
          ctx.cyl(g, 0.012, 0.012, 0.08, 8, coilMat, [0, -cordLen - 0.15, 0], [0, 0, 0], { noEdge: true, castShadow: false });
        }
      });

      AC.register({
        id: 'bio_terrarium',
        name: 'Bio-Mushroom Terrarium Dome',
        category: 'plants',
        attachment: 'tabletop',
        seatable: true,
        build(ctx, g) {
          const THREE = ctx.THREE;
          ctx.cyl(g, 0.22, 0.24, 0.05, 16, 'brass', [0, 0.025, 0]);
          ctx.cyl(g, 0.20, 0.20, 0.03, 14, 'soil', [0, 0.055, 0], [0, 0, 0], { noEdge: true });
          ctx.sphere(g, 0.08, 'leafMid', [-0.05, 0.075, 0.02], { noEdge: true });
          ctx.sphere(g, 0.07, 'leafDark', [0.07, 0.065, -0.03], { noEdge: true });
          [[0, 0.105, 0.01], [0.06, 0.095, 0.05], [-0.06, 0.095, -0.03]].forEach(([mx, my, mz]) => {
            ctx.cyl(g, 0.008, 0.01, 0.045, 6, 'ceramicWhite', [mx, my - 0.015, mz], [0, 0, 0], { noEdge: true });
            ctx.sphere(g, 0.022, 'bioGreen', [mx, my + 0.01, mz], { noEdge: true });
          });
          const domeGeo = new THREE.SphereGeometry(0.205, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
          ctx.addPart(g, domeGeo, 'glass', [0, 0.05, 0], [0, 0, 0], { isGlass: true, noEdge: true });
        }
      });

      AC.register({
        id: 'uv_herb_planter',
        name: 'UV Hydroponic Herb Planter',
        category: 'plants',
        attachment: 'tabletop',
        seatable: true,
        build(ctx, g) {
          ctx.box(g, 0.88, 0.16, 0.26, 'woodPlank', [0, 0.08, 0]);
          ctx.box(g, 0.80, 0.04, 0.20, 'soil', [0, 0.15, 0], [0, 0, 0], { noEdge: true });
          for (let s = 0; s < 5; s++) {
            const sx = -0.32 + s * 0.16;
            ctx.cyl(g, 0.01, 0.01, 0.09, 6, 'leafDark', [sx, 0.20, 0], [0, 0, 0], { noEdge: true });
            ctx.sphere(g, 0.045, s % 2 === 0 ? 'leafBright' : 'leafMid', [sx, 0.25, 0], { noEdge: true });
          }
          ctx.box(g, 0.86, 0.05, 0.22, 'darkMetal', [0, 0.49, 0]);
          ctx.box(g, 0.04, 0.34, 0.04, 'steel', [-0.41, 0.32, -0.04]);
          ctx.box(g, 0.04, 0.34, 0.04, 'steel', [0.41, 0.32, -0.04]);
          ctx.cyl(g, 0.016, 0.016, 0.78, 8, 'plasmaViolet', [0, 0.45, 0], [0, 0, Math.PI * 0.5], { noEdge: true });
        }
      });

      AC.register({
        id: 'nixie_dock',
        name: 'Desk Nixie Clock Dock',
        category: 'electronics',
        attachment: 'tabletop',
        seatable: true,
        build(ctx, g) {
          ctx.box(g, 0.42, 0.045, 0.14, 'woodBeam', [0, 0.0225, 0]);
          for (let d = 0; d < 6; d++) {
            const dx = -0.16 + d * 0.064;
            ctx.cyl(g, 0.022, 0.024, 0.02, 10, 'brass', [dx, 0.055, 0]);
            ctx.cyl(g, 0.019, 0.019, 0.085, 10, 'glass', [dx, 0.105, 0], [0, 0, 0], { isGlass: true, noEdge: true });
            ctx.cyl(g, 0.008, 0.008, 0.055, 8, 'nixieGlow', [dx, 0.100, 0], [0, 0, 0], { noEdge: true });
          }
        }
      });

      const buildBotanical = (ctx, g, { potted, cordLen = 0.85, seed = 23, lush = 1.2 }) => {
        const THREE = ctx.THREE;
        let s = Math.abs(Math.floor(seed * 9301 + 49297)) % 233280;
        const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };

        const potH = 0.14;
        const rimY = potted ? potH : -(cordLen + 0.18);
        const potY = rimY - potH * 0.5;

        if (!potted) {
          const hookY = -cordLen;
          ctx.cyl(g, 0.007, 0.007, cordLen, 6, 'darkMetal', [0, hookY * 0.5, 0], [0, 0, 0], { noEdge: true });
          const upVec = new THREE.Vector3(0, 1, 0);
          for (let w = 0; w < 3; w++) {
            const ang = (w * Math.PI * 2) / 3 + 0.2;
            const pA = new THREE.Vector3(0, hookY, 0);
            const pB = new THREE.Vector3(Math.cos(ang) * 0.11, rimY, Math.sin(ang) * 0.11);
            const mid = pA.clone().lerp(pB, 0.5);
            const wire = ctx.cyl(g, 0.004, 0.004, pA.distanceTo(pB), 5, 'darkMetal', [mid.x, mid.y, mid.z], [0, 0, 0], { noEdge: true });
            wire.quaternion.setFromUnitVectors(upVec, pB.clone().sub(pA).normalize());
          }
        }

        ctx.cyl(g, 0.115, 0.078, potH, 12, 'terracotta', [0, potY, 0]);
        ctx.cyl(g, 0.105, 0.105, 0.015, 10, 'soil', [0, rimY - 0.005, 0], [0, 0, 0], { noEdge: true });

        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.quadraticCurveTo(0.030, 0.040, 0, 0.098);
        shape.quadraticCurveTo(-0.030, 0.040, 0, 0);
        const leafGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.005, bevelEnabled: false, curveSegments: 4 });
        leafGeo.translate(0, 0, -0.0025);

        const leafMats = ['leafDark', 'leafMid', 'leafBright'];
        const crownCount = Math.round(10 * lush);
        for (let i = 0; i < crownCount; i++) {
          const yaw = (i / crownCount) * Math.PI * 2 + (rand() - 0.5) * 0.4;
          const m = ctx.addPart(g, leafGeo, leafMats[i % 3], [Math.cos(yaw) * 0.035, rimY, Math.sin(yaw) * 0.035], [0, -yaw + Math.PI * 0.5, 0], { noEdge: true });
          m.rotateX(0.42 + rand() * 0.80);
          m.scale.setScalar(0.85 + rand() * 0.55);
        }

        const vineCount = potted ? 5 : 8;
        for (let v = 0; v < vineCount; v++) {
          const baseYaw = (v / vineCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
          const segs = potted ? 3 : 8;
          let vx = Math.cos(baseYaw) * 0.105;
          let vy = rimY - 0.01;
          let vz = Math.sin(baseYaw) * 0.105;
          let outSpd = 0.048 + rand() * 0.030;
          const minY = potted ? 0.025 : -4.0;

          for (let seg = 0; seg < segs; seg++) {
            const nx = vx + Math.cos(baseYaw) * outSpd;
            const ny = Math.max(minY, vy - (0.072 + rand() * 0.02));
            const nz = vz + Math.sin(baseYaw) * outSpd;
            outSpd *= 0.58;
            const lSize = Math.max(0.5, 1.0 - seg * 0.06);
            const m = ctx.addPart(g, leafGeo, leafMats[(v + seg) % 3], [(vx + nx) * 0.5, (vy + ny) * 0.5, (vz + nz) * 0.5], [0, -baseYaw + (seg % 2 === 0 ? 0.9 : -0.9), 0], { noEdge: true });
            m.rotateX(1.25);
            m.scale.setScalar(lSize);
            vx = nx; vy = ny; vz = nz;
            if (ny <= minY) break;
          }
        }
      };

      AC.register({
        id: 'hanging_plant',
        name: 'Hanging Trailing Vine Plant',
        category: 'plants',
        attachment: 'ceiling',
        seatable: false,
        build(ctx, g, opts = {}) {
          buildBotanical(ctx, g, { potted: false, cordLen: opts.cordLength || 0.75, seed: opts.seed || 23, lush: 1.2 });
        }
      });

      AC.register({
        id: 'potted_plant',
        name: 'Potted Tabletop Plant',
        category: 'plants',
        attachment: 'tabletop',
        seatable: true,
        build(ctx, g, opts = {}) {
          buildBotanical(ctx, g, { potted: true, seed: opts.seed || 89, lush: 1.0 });
        }
      });

      AC.register({
        id: 'hologram_pedestal',
        name: 'Hologram Projector Pedestal',
        category: 'electronics',
        attachment: 'floor',
        seatable: true,
        build(ctx, g) {
          const THREE = ctx.THREE;
          ctx.cyl(g, 0.26, 0.32, 0.10, 8, 'darkMetal', [0, 0.05, 0]);
          ctx.cyl(g, 0.16, 0.22, 0.64, 8, 'steel', [0, 0.42, 0]);
          ctx.cyl(g, 0.24, 0.18, 0.09, 8, 'darkMetal', [0, 0.78, 0]);
          ctx.cyl(g, 0.16, 0.16, 0.025, 16, 'screenCyan', [0, 0.83, 0], [0, 0, 0], { noEdge: true });
          ctx.torus(g, 0.20, 0.014, 'brass', [0, 0.83, 0], [Math.PI * 0.5, 0, 0]);
          const knot = ctx.addPart(g, new THREE.TorusKnotGeometry(0.15, 0.042, 48, 8, 2, 3), 'hologram', [0, 1.24, 0], [0.4, 0.6, 0.2], { noEdge: true, castShadow: false });
          const ring = ctx.torus(g, 0.26, 0.005, 'screenCyan', [0, 1.24, 0], [Math.PI * 0.42, 0.2, 0], { noEdge: true, castShadow: false });
          g.userData.updateFn = (dt) => {
            knot.rotation.y += dt * 0.65;
            knot.rotation.x += dt * 0.22;
            ring.rotation.z += dt * 0.45;
          };
        }
      });

      AC.register({
        id: 'tesla_coil_cart',
        name: 'Tesla Coil & Jacob Ladder Cart',
        category: 'props',
        attachment: 'floor',
        seatable: true,
        supportSurfaces: [{ idSuffix: 'deck', label: 'Tesla Cart Top Deck', topY: 0.605, minX: -0.32, maxX: 0.32, minZ: -0.28, maxZ: 0.28 }],
        build(ctx, g) {
          ctx.box(g, 0.64, 0.05, 0.56, 'darkMetal', [0, 0.10, 0]);
          ctx.box(g, 0.64, 0.05, 0.56, 'woodPlank', [0, 0.58, 0]);
          [[-0.27, -0.23], [0.27, -0.23], [-0.27, 0.23], [0.27, 0.23]].forEach(([dx, dz]) => {
            ctx.box(g, 0.045, 0.50, 0.045, 'steel', [dx, 0.34, dz]);
            ctx.cyl(g, 0.035, 0.035, 0.04, 10, 'rubberDark', [dx, 0.035, dz], [Math.PI * 0.5, 0, 0]);
          });
          ctx.box(g, 0.36, 0.30, 0.34, 'crateRed', [0, 0.27, 0]);
          ctx.cyl(g, 0.04, 0.05, 0.08, 10, 'ceramicWhite', [-0.12, 0.46, 0]);
          ctx.cyl(g, 0.04, 0.05, 0.08, 10, 'ceramicWhite', [0.12, 0.46, 0]);
          ctx.torus(g, 0.21, 0.018, 'copper', [0, 0.65, 0], [Math.PI * 0.5, 0, 0]);
          ctx.torus(g, 0.17, 0.018, 'copper', [0, 0.68, 0], [Math.PI * 0.5, 0, 0]);
          ctx.cyl(g, 0.075, 0.075, 0.72, 16, 'copper', [0, 0.98, 0]);
          ctx.torus(g, 0.17, 0.055, 'steel', [0, 1.38, 0], [Math.PI * 0.5, 0, 0]);
          // Jacob's ladder V-antennas on +Z front
          ctx.cyl(g, 0.008, 0.008, 0.36, 8, 'steel', [-0.14, 0.76, 0.20], [0, 0, 0.22]);
          ctx.cyl(g, 0.008, 0.008, 0.36, 8, 'steel', [-0.02, 0.76, 0.20], [0, 0, -0.22]);
          ctx.cable(g, [[-0.17, 0.88, 0.20], [-0.11, 0.93, 0.20], [-0.05, 0.91, 0.20], [0.01, 0.88, 0.20]], 0.009, 'screenCyan');
        }
      });

      AC.register({
        id: 'workshop_drone',
        name: 'Flyable Workshop Quadcopter Drone',
        category: 'electronics',
        attachment: 'tabletop',
        seatable: true,
        build(ctx, g) {
          const THREE = ctx.THREE;
          // Landing skids at y=0, front camera facing +Z
          ctx.box(g, 0.11, 0.038, 0.16, 'darkMetal', [0, 0.025, 0]);
          ctx.box(g, 0.09, 0.018, 0.12, 'steel', [0, 0.050, 0]);
          ctx.sphere(g, 0.022, 'darkMetal', [0, 0.012, 0.075], { noEdge: true });
          ctx.cyl(g, 0.012, 0.012, 0.014, 12, 'screenCyan', [0, 0.012, 0.092], [Math.PI * 0.5, 0, 0], { noEdge: true });

          const rotors = [];
          [[-0.11, 0.11, 'screenCyan'], [0.11, 0.11, 'screenCyan'], [-0.11, -0.11, 'accentAmber'], [0.11, -0.11, 'accentAmber']].forEach(([ax, az, led], idx) => {
            ctx.box(g, 0.018, 0.012, 0.16, 'steel', [ax * 0.55, 0.030, az * 0.55], [0, Math.atan2(ax, az), 0]);
            ctx.cyl(g, 0.018, 0.020, 0.026, 12, 'darkMetal', [ax, 0.037, az]);
            ctx.sphere(g, 0.008, led, [ax, 0.022, az], { noEdge: true });
            const blade = ctx.box(g, 0.11, 0.003, 0.014, 'glass', [ax, 0.053, az], [0, 0, 0], { noEdge: true, isGlass: true });
            blade.userData.spinDir = idx % 2 === 0 ? 1 : -1;
            rotors.push(blade);
          });
          g.userData.updateFn = (dt) => {
            rotors.forEach((r) => { r.rotation.y += dt * 14 * r.userData.spinDir; });
          };
        }
      });
    }

  static configureLuxoCapabilities(ws, lamp, targetGroup = null) {
      const rig = lamp?.getRig?.() || ws?._luxoRig;
      const grp = targetGroup || rig?.group;
      if (!grp || typeof globalThis.ScenePropKit === 'undefined') return null;

      globalThis.ScenePropKit.setCapabilities(grp, {
        midiTarget: 'lamp',
        midiLabel: '🎛️ MIDI Lamp',
        midiSocket: 'operator_desk',
        cameraHint: { dir: [0.65, 0.45, 0.72], distance: 0.90 },
        onSelect: (frontHit, e, interactor) => {
          if (ws._luxoRig?.group) {
            interactor.selectedObject = ws._luxoRig.group;
            const isHeadOrArm = frontHit.object?.userData?.luxoPart && frontHit.object.userData.luxoPart !== 'base';
            interactor.detachManipulator();
            ws._lampControlMode = isHeadOrArm ? 'ik' : 'base';
            WorkshopPropsAndPlants.attachLuxoManipulator(ws, 'lamp', {
              interactor,
              hitPoint: frontHit.point ? frontHit.point.clone() : null,
              frameMode: interactor.preferredFrameMode,
              env: interactor.env,
              onFrameModeChanged: (fm) => { interactor.preferredFrameMode = fm; interactor.updateMultiSelectionBoxes(); },
              onStepHierarchy: (dir, curObj) => (dir === 'up' ? interactor.stepSelectionParent(curObj) : interactor.stepSelectionChild(curObj)),
              onMaterialAction: (curObj) => globalThis.MaterialStudio3D?.openDialog({ THREE: ws.THREE, scene: ws.scene, camera: ws.app?.camera, renderer: ws.app?.renderer, env: interactor.env }, curObj)
            });
            interactor.onOpenMoveMidi?.(ws._luxoRig.group, { midiTarget: 'lamp', midiSocket: 'operator_desk' });
            interactor.showContextBar({
              title: `💡 Red Luxo Lamp (${ws._lampControlMode === 'ik' ? 'IK Aim' : 'Whole Lamp'})`,
              onZoom: () => interactor.onFlyTo?.(ws._luxoRig.group, { cameraHint: { dir: [0.65, 0.45, 0.72], distance: 0.90 } }),
              onCenter: () => interactor.showPivotMarker(new ws.THREE.Box3().setFromObject(ws._luxoRig.group).getCenter(new ws.THREE.Vector3())),
              midiLabel: interactor.onOpenMoveMidi ? '🎛️ MIDI Lamp' : null,
              onMidi: interactor.onOpenMoveMidi ? () => interactor.onOpenMoveMidi(ws._luxoRig.group, { midiTarget: 'lamp', midiSocket: 'operator_desk' }) : null,
              extras: [
                { label: ws._lampControlMode === 'ik' ? '🔧 Whole Lamp' : '🦾 IK Aim', onClick: () => { ws._lampControlMode = ws._lampControlMode === 'ik' ? 'base' : 'ik'; WorkshopPropsAndPlants.attachLuxoManipulator(ws, 'lamp', { interactor }); } },
                { label: ws._deskLampOn !== false ? '💡 Off' : '💡 On', onClick: () => ws.setDeskLampOn?.(!(ws._deskLampOn !== false)) },
                { label: '↺ Reset', onClick: () => ws.poseLuxoLamp?.(ws._luxoRig.defaults) }
              ]
            });
            return true;
          }
          return false;
        },
        onRestoreDefault: () => {
          ws.setLuxoTrackTestBlock?.(false);
          ws.poseLuxoLamp?.(rig.defaults);
        }
      });
      return grp.userData.capabilities;
    }
}

globalThis.WorkshopPropsAndPlants = WorkshopPropsAndPlants;
if (typeof window !== 'undefined') window.WorkshopPropsAndPlants = WorkshopPropsAndPlants;
if (typeof module !== 'undefined' && module.exports) module.exports = WorkshopPropsAndPlants;