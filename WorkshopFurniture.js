// ============================================================================
// WorkshopFurniture - Workbenches, Shelving, Server Rack, Gears Plinth,
// Machine Cradle, Calibration Block & Luxo Lamp Mount
// ============================================================================
class WorkshopFurniture {
  static buildFurniture(ws) {
    const THREE = ws.THREE;
    const g = ws.groups.furniture;
    const makeGrp = (id, label, cx, cy, cz) => {
      const grp = new THREE.Group();
      grp.name = id;
      grp.position.set(cx, cy, cz);
      grp.userData.isRoomPropRoot = true;
      grp.userData.roomPropId = id;
      grp.userData.roomPropLabel = label;
      g.add(grp);
      return grp;
    };

    // 1. Main Workbench + Triple Monitors
    const wcx = -0.30, wcz = -1.80;
    const wb = makeGrp('main_workbench', 'Main Workbench & Monitors', wcx, 0, wcz);
    ws._box(wb, 2.90, 0.07, 0.86, 'woodPlank', [-0.30 - wcx, 0.86, -2.07 - wcz]);
    ws._box(wb, 0.72, 0.07, 1.02, 'woodPlank', [0.80 - wcx, 0.86, -1.15 - wcz]);

    [[-1.68, -2.42], [-1.68, -1.72], [1.08, -2.42], [1.08, -1.72], [1.08, -0.72], [0.52, -0.72]].forEach(([lx, lz]) => {
      ws._box(wb, 0.07, 0.83, 0.07, 'darkMetal', [lx - wcx, 0.415, lz - wcz]);
    });
    ws._box(wb, 2.75, 0.05, 0.05, 'darkMetal', [-0.30 - wcx, 0.22, -2.42 - wcz]);
    ws._box(wb, 0.54, 0.72, 0.70, 'darkMetal', [-1.28 - wcx, 0.36, -2.05 - wcz]);
    [0.14, 0.36, 0.58].forEach((dy) => {
      ws._box(wb, 0.48, 0.16, 0.03, 'steel', [-1.28 - wcx, dy, -1.69 - wcz]);
    });

    ws._cyl(wb, 0.03, 0.04, 0.55, 10, 'darkMetal', [-0.30 - wcx, 1.15, -2.36 - wcz]);
    ws._box(wb, 1.35, 0.04, 0.04, 'steel', [-0.30 - wcx, 1.25, -2.33 - wcz]);
    ws._box(wb, 0.74, 0.42, 0.04, 'darkMetal', [-0.30 - wcx, 1.26, -2.26 - wcz]);
    const centerScreen = ws._box(wb, 0.68, 0.36, 0.015, 'screenScope', [-0.30 - wcx, 1.26, -2.235 - wcz]);
    centerScreen.name = 'workshopCenterMonitorScreen';
    ws.droneCamScreenMesh = null;

    ws._box(wb, 0.50, 0.36, 0.04, 'darkMetal', [-0.92 - wcx, 1.24, -2.14 - wcz], [0, 0.42, 0]);
    ws._box(wb, 0.45, 0.31, 0.015, 'screenCyan', [-0.90 - wcx, 1.24, -2.12 - wcz], [0, 0.42, 0]);
    ws._box(wb, 0.34, 0.52, 0.04, 'darkMetal', [0.30 - wcx, 1.28, -2.14 - wcz], [0, -0.38, 0]);
    ws._box(wb, 0.29, 0.46, 0.015, 'accentAmber', [0.28 - wcx, 1.28, -2.12 - wcz], [0, -0.38, 0]);

    ws._box(wb, 0.72, 0.012, 0.42, 'crateTeal', [-0.30 - wcx, 0.90, -1.86 - wcz]);
    ws._box(wb, 0.42, 0.022, 0.14, 'darkMetal', [-0.38 - wcx, 0.915, -1.78 - wcz]);
    ws._box(wb, 0.06, 0.020, 0.10, 'darkMetal', [-0.07 - wcx, 0.914, -1.78 - wcz]);

    ws._buildLuxoLamp(g, -1.60, 0.895, -2.06, 1.15);

    const chairGroup = new THREE.Group();
    chairGroup.name = 'PrimitiveDeskChairFallback';
    const chairPos = [-0.35, -1.18];
    ws._cyl(chairGroup, 0.05, 0.05, 0.42, 10, 'steel', [chairPos[0], 0.25, chairPos[1]]);
    for (let a = 0; a < 5; a++) {
      const ang = (a * Math.PI * 2) / 5;
      ws._box(chairGroup, 0.28, 0.035, 0.04, 'darkMetal', [chairPos[0] + Math.cos(ang) * 0.14, 0.07, chairPos[1] + Math.sin(ang) * 0.14], [0, -ang, 0]);
    }
    ws._cyl(chairGroup, 0.21, 0.21, 0.07, 16, 'darkMetal', [chairPos[0], 0.49, chairPos[1]]);
    ws._box(chairGroup, 0.36, 0.26, 0.06, 'darkMetal', [chairPos[0], 0.72, chairPos[1] + 0.18], [-0.15, 0, 0]);
    g.add(chairGroup);
    ws._primitiveChairGroup = chairGroup;

    // 2. Left Shelf Bays
    [-1.85, -0.80].forEach((bz, bayIdx) => {
      const sb = makeGrp(`left_shelf_${bayIdx}`, `Storage Rack ${bayIdx + 1}`, -3.48, 0, bz);
      [-0.48, 0.48].forEach((dz) => {
        [-0.26, 0.26].forEach((dx) => {
          ws._box(sb, 0.045, 2.42, 0.045, 'darkMetal', [dx, 1.21, dz]);
        });
      });
      [0.24, 0.76, 1.28, 1.80, 2.32].forEach((sy, tierIdx) => {
        ws._box(sb, 0.56, 0.04, 1.00, 'woodPlank', [0, sy, 0]);
        if (tierIdx === 0) {
          ws._box(sb, 0.44, 0.32, 0.42, 'crateAmber', [0.02, sy + 0.18, -0.22]);
          ws._box(sb, 0.44, 0.32, 0.42, 'crateTeal', [0.02, sy + 0.18, 0.24]);
        } else if (tierIdx === 1) {
          ws._box(sb, 0.42, 0.26, 0.38, 'crateTeal', [0.02, sy + 0.15, -0.20]);
          ws._cyl(sb, 0.11, 0.11, 0.34, 12, 'copper', [0.02, sy + 0.19, 0.24]);
        } else if (tierIdx === 2) {
          ws._box(sb, 0.36, 0.30, 0.36, bayIdx === 0 ? 'steel' : 'crateAmber', [0.02, sy + 0.17, -0.18]);
          ws._cyl(sb, 0.14, 0.14, 0.14, 14, 'copper', [0.02, sy + 0.09, 0.24], [0, 0, Math.PI * 0.5]);
        } else if (tierIdx === 3) {
          ws._box(sb, 0.40, 0.24, 0.44, 'crateRed', [0.02, sy + 0.14, 0.15]);
          ws._box(sb, 0.38, 0.28, 0.34, 'darkMetal', [0.02, sy + 0.16, -0.24]);
        }
      });
    });

    [[-3.48, -2.76], [-3.16, -2.80]].forEach(([gx, gz], idx) => {
      const tank = makeGrp(`gas_tank_${idx}`, `Gas Cylinder ${idx + 1}`, gx, 0, gz);
      ws._cyl(tank, 0.13, 0.13, 1.25, 14, idx === 0 ? 'crateTeal' : 'crateRed', [0, 0.63, 0]);
      ws._cyl(tank, 0.04, 0.13, 0.14, 14, idx === 0 ? 'crateTeal' : 'crateRed', [0, 1.32, 0]);
      ws._cyl(tank, 0.03, 0.03, 0.10, 8, 'copper', [0, 1.43, 0]);
    });

    // 3. Server Rack
    const sr = makeGrp('server_rack', 'Server Rack', -3.46, 0, 0.50);
    ws._box(sr, 0.64, 2.22, 0.92, 'darkMetal', [0, 1.11, 0]);
    for (let u = 0; u < 6; u++) {
      ws._box(sr, 0.04, 0.24, 0.78, 'steel', [0.35, 0.34 + u * 0.31, 0]);
      ws._box(sr, 0.02, 0.03, 0.54, u % 2 === 0 ? 'screenCyan' : 'accentMagenta', [0.385, 0.38 + u * 0.31, 0]);
    }
    ws._box(g, 0.20, 0.95, 0.72, 'steel', [-3.74, 1.52, 1.55]);
    ws._box(g, 0.03, 0.28, 0.38, 'accentAmber', [-3.62, 1.68, 1.55]);

    // 4. East Side Bench + 3D Printer
    const eb = makeGrp('east_bench', 'East Side Bench & Printer', 3.48, 0, -1.62);
    ws._box(eb, 0.68, 0.06, 1.96, 'woodPlank', [0, 0.85, 0]);
    [[-0.28, -0.92], [-0.28, 0.92], [0.28, -0.92], [0.28, 0.92]].forEach(([dx, dz]) => {
      ws._box(eb, 0.06, 0.82, 0.06, 'darkMetal', [dx, 0.41, dz]);
    });
    ws._box(eb, 0.62, 0.04, 1.88, 'darkMetal', [0, 0.24, 0]);
    ws._box(eb, 0.52, 0.34, 0.64, 'crateAmber', [0, 0.43, 0.42]);

    ws._box(eb, 0.54, 0.58, 0.54, 'darkMetal', [0, 1.17, -0.58]);
    ws._box(eb, 0.04, 0.42, 0.42, 'glass', [-0.28, 1.17, -0.58], [0, 0, 0], { isGlass: true, noEdge: true });
    ws._box(eb, 0.34, 0.04, 0.34, 'screenCyan', [0, 0.96, -0.58]);
    ws._cyl(eb, 0.07, 0.07, 1.45, 10, 'steel', [0.10, 2.15, -0.58]);
    ws._cyl(eb, 0.07, 0.07, 0.40, 10, 'steel', [0.22, 2.86, -0.58], [0, 0, Math.PI * 0.5]);

    ws._box(g, 0.04, 0.96, 1.32, 'darkMetal', [3.81, 1.24, 0.05]);
    for (let t = 0; t < 5; t++) {
      ws._box(g, 0.03, 0.28 + (t % 2) * 0.12, 0.05, 'steel', [3.77, 1.28, -0.32 + t * 0.18]);
    }
    ws._box(g, 0.28, 0.04, 1.36, 'woodPlank', [3.70, 1.86, 0.05]);
    ws._box(g, 0.22, 0.20, 0.26, 'crateTeal', [3.70, 1.98, -0.28]);
    ws._box(g, 0.22, 0.20, 0.26, 'crateAmber', [3.70, 1.98, 0.30]);

    ws._box(g, 0.08, 0.78, 1.16, 'darkMetal', [3.79, 2.66, 0.05]);
    ws._box(g, 0.03, 0.64, 1.02, 'screenCyan', [3.74, 2.66, 0.05]);

    ws._rollingIslandGroup = null;
  }

  static buildCenterStageMarker(ws) {
    const g = ws.groups.floor;
    if (!g) return;
    const cx = 0.25, cz = 0.25;
    ws._cyl(g, 0.44, 0.46, 0.012, 28, 'darkMetal', [cx, 0.006, cz], [0, 0, 0], { castShadow: false });
    ws._cyl(g, 0.39, 0.39, 0.015, 28, 'slateMat' in ws._materials ? 'slateMat' : 'concrete', [cx, 0.008, cz], [0, 0, 0], { castShadow: false });
    ws._addPart(
      g,
      new ws.THREE.TorusGeometry(0.41, 0.006, 8, 36),
      'screenCyan',
      [cx, 0.014, cz],
      [Math.PI * 0.5, 0, 0],
      { noEdge: true, castShadow: false }
    );
  }

  static buildGearsMountPlinth(ws) {
    const g = ws.groups.furniture;
    if (!g || ws._gearsPlinthGroup) return;
    const THREE = ws.THREE;
    const mp = ws.getGearsMountPoint();
    const plinth = new THREE.Group();
    plinth.name = 'GearsExhibitMountPlinth';
    plinth.userData.isRoomPropRoot = true;
    plinth.userData.roomPropId = 'GearsExhibitMountPlinth';
    plinth.userData.roomPropLabel = 'Hypoid Gears Table & Rig';
    plinth.position.set(mp.x, 0, mp.z);
    plinth.rotation.y = mp.rotY;

    g.add(plinth);
    ws._gearsPlinthGroup = plinth;
    ws._rollingIslandGroup = plinth;
    WorkshopFurniture.resizeGearsPlinth(ws, mp.width, mp.depth);
  }

  static resizeGearsPlinth(ws, width, depth) {
    if (!ws._gearsPlinthGroup || !ws.THREE) return;
    const plinth = ws._gearsPlinthGroup;
    const mp = ws.getGearsMountPoint();
    const deckY = mp.y;
    const r = Math.max(0.45, Math.min(0.64, 0.5 * Math.max(Number(width) || mp.width, Number(depth) || mp.depth)));

    while (plinth.children.length > 0) {
      const child = plinth.children[0];
      plinth.remove(child);
      child.traverse((n) => { if (n.geometry) n.geometry.dispose(); });
    }
    ws.meshes = ws.meshes.filter((m) => !m.userData || !m.userData.isGearsPlinth);
    ws.edgeLines = ws.edgeLines.filter((l) => !l.userData || !l.userData.isGearsPlinth);

    const tagPlinth = (obj) => {
      obj.userData.isGearsPlinth = true;
      obj.traverse((n) => { n.userData.isGearsPlinth = true; });
      return obj;
    };

    tagPlinth(ws._cyl(plinth, r + 0.025, r + 0.015, 0.055, 36, 'woodBeam', [0, deckY - 0.0275, 0]));
    tagPlinth(ws._cyl(plinth, r - 0.01, r - 0.01, 0.018, 36, 'woodPlank', [0, deckY - 0.004, 0]));
    tagPlinth(ws._cyl(plinth, r - 0.065, r - 0.065, 0.010, 36, 'stoneDark', [0, deckY + 0.001, 0]));
    tagPlinth(ws._addPart(
      plinth,
      new ws.THREE.TorusGeometry(r + 0.022, 0.008, 8, 40),
      'brass',
      [0, deckY - 0.028, 0],
      [Math.PI * 0.5, 0, 0],
      { noEdge: true }
    ));

    tagPlinth(ws._cyl(plinth, 0.055, 0.075, deckY - 0.07, 16, 'darkMetal', [0, (deckY - 0.07) * 0.5 + 0.02, 0]));
    tagPlinth(ws._cyl(plinth, 0.22, 0.25, 0.04, 24, 'darkMetal', [0, 0.02, 0]));
    tagPlinth(ws._cyl(plinth, 0.095, 0.11, 0.035, 16, 'brass', [0, 0.055, 0]));

    const reg = globalThis.SupportSurface3D?.shared;
    if (reg) {
      reg.registerSurface({
        id: 'gears_table_top',
        label: 'Circular Gears Table',
        owner: 'workshop',
        object: plinth,
        localBounds: { topY: deckY, cx: 0, cz: 0, radius: r },
        topY: deckY,
        cx: mp.x,
        cz: mp.z,
        radius: r,
        priority: 6
      });
    }
    ws.setRenderMode(ws._renderMode);
  }

  static buildDeskTestProp(ws) {
    const g = ws.groups.quirkyProps || ws.groups.furniture;
    const THREE = ws.THREE;
    if (!g || !THREE) return null;

    const grp = new THREE.Group();
    grp.name = 'DeskCalibrationBlock';
    grp.position.set(0.22, 0.895, -1.80);
    grp.userData.isRoomPropRoot = true;
    grp.userData.roomPropId = 'desk_test_block';
    grp.userData.roomPropLabel = 'Desk Calibration Block (AccuDraw)';
    grp.userData.accuDrawHints = {
      mode: 'planeFlip',
      defaultPlane: 'top',
      planeBias: { y: 0.65 },
      gravityAware: true,
      topUpOnSurface: true,
      groundY: 0.0,
      hudTitle: 'Calibration Block'
    };

    const tag = (m) => {
      if (m) {
        m.userData.workshopAction = 'deskTestBlock';
        m.userData.roomPropRoot = grp;
      }
      return m;
    };

    tag(ws._box(grp, 0.16, 0.022, 0.14, 'darkMetal', [0, 0.011, 0]));
    tag(ws._box(grp, 0.13, 0.085, 0.11, 'crateTeal', [0, 0.0645, 0]));
    tag(ws._box(grp, 0.095, 0.022, 0.085, 'brass', [0, 0.118, 0]));
    tag(ws._box(grp, 0.055, 0.028, 0.014, 'screenCyan', [0, 0.068, 0.058]));
    tag(ws._cyl(grp, 0.018, 0.022, 0.024, 14, 'accentAmber', [0, 0.141, 0]));

    g.add(grp);
    ws._deskTestBlock = grp;
    return grp;
  }

  static clearMachineCradle(ws) {
    const cg = ws.groups.machineCradle;
    if (!cg) return;
    while (cg.children.length > 0) {
      const child = cg.children[0];
      cg.remove(child);
      child.traverse((node) => { if (node.geometry) node.geometry.dispose(); });
    }
    ws.meshes = ws.meshes.filter((m) => !m.userData || !m.userData.isCradle);
    ws.edgeLines = ws.edgeLines.filter((l) => !l.userData || !l.userData.isCradle);
  }

  static buildMachineCradle(ws, mountKey = 'floor-pedestal', scale = 0.42, gridDims = null, opts = {}) {
    WorkshopFurniture.clearMachineCradle(ws);
    const THREE = ws.THREE;
    const cg = ws.groups.machineCradle;
    if (!cg) return null;

    const mounts = ws.getMountPoints();
    const spec = mounts['floor-pedestal'];
    const [mx, sy, mz] = spec.surfacePos;
    const ch = spec.cradleHeight;

    const gridW = gridDims ? gridDims.dx * scale : scale * 1.1;
    const gridD = gridDims ? gridDims.dz * scale : scale * 2.1;
    const gridH = gridDims ? gridDims.dy * scale : scale * 2.1;
    const localMinY = gridDims ? gridDims.minY : -1.05;
    const topDeckY = sy + ch;
    const machineY = topDeckY - localMinY * scale;

    if (opts && opts.placementOnly) {
      return {
        x: mx,
        y: machineY,
        z: mz,
        scale,
        camPos: [mx + Math.max(2.5, gridD * 2.1), topDeckY + gridH * 0.82 + 0.55, mz + Math.max(2.0, gridD * 1.9)],
        camTarget: [mx, topDeckY + gridH * 0.48, mz]
      };
    }

    const halfW = gridW * 0.5;
    const halfD = gridD * 0.5;
    const pedR = Math.max(0.18, Math.min(0.42, Math.max(halfW, halfD) * 0.68));
    const hubY = sy + 0.34;
    const up = new THREE.Vector3(0, 1, 0);

    const tagCradle = (mesh) => {
      mesh.userData.isCradle = true;
      mesh.traverse((n) => { n.userData.isCradle = true; });
      return mesh;
    };

    const addStrut = (pA, pB, r, matKey) => {
      const delta = new THREE.Vector3().subVectors(pB, pA);
      const len = delta.length();
      if (len < 0.01) return;
      const mid = pA.clone().lerp(pB, 0.5);
      const m = ws._cyl(cg, r, r, len, 16, matKey, [mid.x, mid.y, mid.z], [0, 0, 0], { noEdge: true });
      m.quaternion.setFromUnitVectors(up, delta.normalize());
      tagCradle(m);
    };

    tagCradle(ws._cyl(cg, pedR * 1.05, pedR * 1.18, 0.08, 48, 'darkMetal', [mx, sy + 0.04, mz], [0, 0, 0], { noEdge: true }));
    tagCradle(ws._cyl(cg, pedR * 0.72, pedR * 0.82, 0.24, 48, 'concrete', [mx, sy + 0.20, mz], [0, 0, 0], { noEdge: true }));
    tagCradle(ws._cyl(cg, pedR * 0.78, pedR * 0.78, 0.05, 48, 'copper', [mx, sy + 0.16, mz], [0, 0, 0], { noEdge: true }));
    tagCradle(ws._cyl(cg, pedR * 0.76, pedR * 0.76, 0.028, 48, 'screenCyan', [mx, sy + 0.24, mz], [0, 0, 0], { noEdge: true }));
    tagCradle(ws._cyl(cg, pedR * 0.86, pedR * 0.70, 0.09, 48, 'darkMetal', [mx, hubY + 0.04, mz], [0, 0, 0], { noEdge: true }));
    tagCradle(ws._cyl(cg, pedR * 0.68, pedR * 0.68, 0.025, 48, 'screenCyan', [mx, topDeckY - 0.05, mz], [0, 0, 0], { noEdge: true }));

    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const hubOrigin = new THREE.Vector3(mx + sx * (pedR * 0.45), hubY, mz + sz * (pedR * 0.45));
      const postSocket = new THREE.Vector3(mx + sx * halfW, topDeckY - 0.015, mz + sz * halfD);
      addStrut(hubOrigin, postSocket, 0.022, 'steel');
      tagCradle(ws._cyl(cg, 0.028, 0.034, 0.04, 16, 'copper', [postSocket.x, topDeckY - 0.018, postSocket.z], [0, 0, 0], { noEdge: true }));
    });

    ws.setRenderMode(ws._renderMode);
    return {
      x: mx,
      y: machineY,
      z: mz,
      scale,
      camPos: [mx + Math.max(2.5, gridD * 2.1), topDeckY + gridH * 0.82 + 0.55, mz + Math.max(2.0, gridD * 1.9)],
      camTarget: [mx, topDeckY + gridH * 0.48, mz]
    };
  }

  static buildSpiralStaircase(ws, g, cx, cz, yBottom, yTop, radius = 0.84, steps = 13) {
    const THREE = ws.THREE;
    ws._cyl(g, 0.18, 0.22, 0.16, 12, 'stoneDark', [cx, yBottom + 0.08, cz]);
    ws._cyl(g, 0.085, 0.095, (yTop - yBottom) + 0.86, 16, 'darkMetal', [cx, yBottom + (yTop - yBottom + 0.86) * 0.5, cz]);
    ws._cyl(g, 0.125, 0.125, 0.06, 16, 'brass', [cx, yTop + 0.86, cz]);

    const buildWedgeGeo = (rIn, rOut, halfAngle, thickness) => {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, rOut, -halfAngle, halfAngle, false);
      shape.lineTo(rIn * Math.cos(halfAngle), rIn * Math.sin(halfAngle));
      shape.absarc(0, 0, rIn, halfAngle, -halfAngle, true);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 6 });
      geo.rotateX(-Math.PI * 0.5);
      return geo;
    };

    const wedgeGeo = buildWedgeGeo(0.11, radius, 0.22, 0.052);
    const topWedgeGeo = buildWedgeGeo(0.11, radius, 0.30, 0.060);

    const startAng = -Math.PI * 0.82;
    const sweep = Math.PI * 1.40;
    const stepH = (yTop - yBottom) / steps;
    const postPts = [];

    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const ang = startAng + t * sweep;
      const y = yBottom + (i + 1) * stepH;
      const dirX = Math.cos(ang);
      const dirZ = Math.sin(ang);
      const isTop = i === steps - 1;

      ws._cyl(g, 0.115, 0.115, 0.06, 12, 'darkMetal', [cx, y - 0.04, cz]);
      const midR = radius * 0.50;
      ws._box(g, radius * 0.78, 0.028, 0.07, 'darkMetal', [cx + dirX * midR, y - 0.02, cz + dirZ * midR], [0, -ang, 0]);
      ws._addPart(g, isTop ? topWedgeGeo : wedgeGeo, 'woodPlank', [cx, y - 0.026, cz], [0, -ang, 0]);

      const outerX = cx + dirX * (radius * 0.94);
      const outerZ = cz + dirZ * (radius * 0.94);
      ws._cyl(g, 0.015, 0.015, 0.84, 8, 'steel', [outerX, y + 0.42, outerZ]);
      postPts.push([outerX, y + 0.84, outerZ]);
    }

    const lastPt = postPts[postPts.length - 1];
    ws._addPart(g, new THREE.SphereGeometry(0.036, 12, 10), 'brass', lastPt, [0, 0, 0], { noEdge: true });

    const curve = new THREE.CatmullRomCurve3(postPts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const railGeo = new THREE.TubeGeometry(curve, 44, 0.022, 8, false);
    ws._addPart(g, railGeo, 'brass', [0, 0, 0], [0, 0, 0], { edgeThreshold: 36 });
  }

  static registerCatalogAssets() {
      if (this._catalogRegistered || typeof globalThis.AssetCatalog === 'undefined') return;
      this._catalogRegistered = true;
      const AC = globalThis.AssetCatalog;

      AC.register({
        id: 'triple_monitors',
        name: 'Triple Monitor Rig',
        category: 'electronics',
        attachment: 'tabletop',
        seatable: true,
        build(ctx, g) {
          ctx.cyl(g, 0.03, 0.04, 0.52, 10, 'darkMetal', [0, 0.26, -0.09]);
          ctx.box(g, 1.35, 0.04, 0.04, 'steel', [0, 0.355, -0.06]);
          // Center scope monitor (+Z front)
          ctx.box(g, 0.74, 0.42, 0.04, 'darkMetal', [0, 0.365, 0.01]);
          const cs = ctx.box(g, 0.68, 0.36, 0.015, 'screenScope', [0, 0.365, 0.035]);
          cs.name = 'workshopCenterMonitorScreen';
          // Left angled monitor
          ctx.box(g, 0.50, 0.36, 0.04, 'darkMetal', [-0.62, 0.345, 0.13], [0, 0.42, 0]);
          ctx.box(g, 0.45, 0.31, 0.015, 'screenCyan', [-0.60, 0.345, 0.15], [0, 0.42, 0]);
          // Right vertical amber monitor
          ctx.box(g, 0.34, 0.52, 0.04, 'darkMetal', [0.60, 0.385, 0.13], [0, -0.38, 0]);
          ctx.box(g, 0.29, 0.46, 0.015, 'accentAmber', [0.58, 0.385, 0.15], [0, -0.38, 0]);
        }
      });

      AC.register({
        id: 'desk_mat_keyboard',
        name: 'Desk Mat, Keyboard & Mouse',
        category: 'electronics',
        attachment: 'tabletop',
        seatable: true,
        build(ctx, g) {
          ctx.box(g, 0.72, 0.012, 0.42, 'crateTeal', [0, 0.006, 0]);
          ctx.box(g, 0.42, 0.022, 0.14, 'darkMetal', [-0.08, 0.021, 0.08]);
          ctx.box(g, 0.06, 0.020, 0.10, 'darkMetal', [0.23, 0.020, 0.08]);
        }
      });

      AC.register({
        id: 'main_workbench',
        name: 'L-Shaped Main Workbench',
        category: 'furniture',
        attachment: 'floor',
        seatable: true,
        nestedAssets: ['triple_monitors', 'desk_mat_keyboard'],
        supportSurfaces: [
          { idSuffix: 'main_top', label: 'Main Workbench Top', topY: 0.895, minX: -1.45, maxX: 1.45, minZ: -0.43, maxZ: 0.43, priority: 5 },
          { idSuffix: 'right_wing', label: 'Workbench Right Wing', topY: 0.895, minX: 0.74, maxX: 1.46, minZ: 0.41, maxZ: 1.43, priority: 5 }
        ],
        cameraHint: { dir: [0.55, 0.48, 0.82], orbitRad: 0 },
        build(ctx, g, opts = {}) {
          ctx.box(g, 2.90, 0.07, 0.86, 'woodPlank', [0, 0.86, 0]);
          ctx.box(g, 0.72, 0.07, 1.02, 'woodPlank', [1.10, 0.86, 0.92]);
          [[-1.38, -0.35], [-1.38, 0.35], [1.38, -0.35], [1.38, 0.35], [1.38, 1.35], [0.82, 1.35]].forEach(([lx, lz]) => {
            ctx.box(g, 0.07, 0.83, 0.07, 'darkMetal', [lx, 0.415, lz]);
          });
          ctx.box(g, 2.75, 0.05, 0.05, 'darkMetal', [0, 0.22, -0.35]);
          // Drawer cabinet facing +Z
          ctx.box(g, 0.54, 0.72, 0.70, 'darkMetal', [-0.98, 0.36, 0.02]);
          [0.14, 0.36, 0.58].forEach((dy) => {
            ctx.box(g, 0.48, 0.16, 0.03, 'steel', [-0.98, dy, 0.38]);
          });
          if (opts.includeChildren !== false) {
            ctx.mountChild(g, 'triple_monitors', [0, 0.895, -0.26], 0, opts);
            ctx.mountChild(g, 'desk_mat_keyboard', [0, 0.895, 0.21], 0, opts);
          }
        }
      });

      AC.register({
        id: 'primitive_desk_chair',
        name: 'Task Chair (Procedural)',
        category: 'furniture',
        attachment: 'floor',
        seatable: true,
        supportSurfaces: [{ idSuffix: 'seat', label: 'Chair Seat', topY: 0.525, cx: 0, cz: 0, radius: 0.21 }],
        build(ctx, g) {
          ctx.cyl(g, 0.05, 0.05, 0.42, 10, 'steel', [0, 0.25, 0]);
          for (let a = 0; a < 5; a++) {
            const ang = (a * Math.PI * 2) / 5;
            ctx.box(g, 0.28, 0.035, 0.04, 'darkMetal', [Math.cos(ang) * 0.14, 0.0175, Math.sin(ang) * 0.14], [0, -ang, 0]);
          }
          ctx.cyl(g, 0.21, 0.21, 0.07, 16, 'darkMetal', [0, 0.49, 0]);
          ctx.box(g, 0.36, 0.26, 0.06, 'darkMetal', [0, 0.72, -0.18], [0.15, 0, 0]);
        }
      });

      AC.register({
        id: 'storage_crate',
        name: 'Industrial Storage Crate',
        category: 'storage',
        attachment: 'tabletop',
        seatable: true,
        supportSurfaces: [{ idSuffix: 'top', label: 'Crate Top', topY: 0.32, minX: -0.22, maxX: 0.22, minZ: -0.21, maxZ: 0.21 }],
        build(ctx, g, opts = {}) {
          const matKey = opts.colorKey || 'crateAmber';
          ctx.box(g, 0.44, 0.32, 0.42, matKey, [0, 0.16, 0]);
          ctx.box(g, 0.16, 0.04, 0.02, 'steel', [0, 0.22, 0.215]);
        }
      });

      AC.register({
        id: 'storage_rack',
        name: '5-Tier Industrial Storage Rack',
        category: 'storage',
        attachment: 'floor',
        seatable: true,
        nestedAssets: ['storage_crate'],
        supportSurfaces: [0.26, 0.78, 1.30, 1.82, 2.34].map((topY, idx) => ({
          idSuffix: `tier_${idx}`, label: `Shelf Tier ${idx + 1}`, topY, minX: -0.50, maxX: 0.50, minZ: -0.28, maxZ: 0.28, priority: 4
        })),
        build(ctx, g, opts = {}) {
          [-0.48, 0.48].forEach((dx) => {
            [-0.26, 0.26].forEach((dz) => {
              ctx.box(g, 0.045, 2.42, 0.045, 'darkMetal', [dx, 1.21, dz]);
            });
          });
          [0.24, 0.76, 1.28, 1.80, 2.32].forEach((sy, tierIdx) => {
            ctx.box(g, 1.00, 0.04, 0.56, 'woodPlank', [0, sy, 0]);
            if (opts.includeChildren === false) return;
            if (tierIdx === 0) {
              ctx.box(g, 0.42, 0.32, 0.44, 'crateAmber', [-0.22, sy + 0.18, 0.02]);
              ctx.box(g, 0.42, 0.32, 0.44, 'crateTeal', [0.24, sy + 0.18, 0.02]);
            } else if (tierIdx === 1) {
              ctx.box(g, 0.38, 0.26, 0.42, 'crateTeal', [-0.20, sy + 0.15, 0.02]);
              ctx.cyl(g, 0.11, 0.11, 0.34, 12, 'copper', [0.24, sy + 0.19, 0.02]);
            } else if (tierIdx === 2) {
              ctx.box(g, 0.36, 0.30, 0.36, 'steel', [-0.18, sy + 0.17, 0.02]);
              ctx.cyl(g, 0.14, 0.14, 0.14, 14, 'copper', [0.24, sy + 0.09, 0.02], [Math.PI * 0.5, 0, 0]);
            } else if (tierIdx === 3) {
              ctx.box(g, 0.44, 0.24, 0.40, 'crateRed', [0.15, sy + 0.14, 0.02]);
              ctx.box(g, 0.34, 0.28, 0.38, 'darkMetal', [-0.24, sy + 0.16, 0.02]);
            }
          });
        }
      });

      AC.register({
        id: 'gas_cylinder',
        name: 'Pressurized Gas Cylinder',
        category: 'props',
        attachment: 'floor',
        seatable: true,
        build(ctx, g, opts = {}) {
          const mk = opts.colorKey || 'crateTeal';
          ctx.cyl(g, 0.13, 0.13, 1.25, 14, mk, [0, 0.625, 0]);
          ctx.cyl(g, 0.04, 0.13, 0.14, 14, mk, [0, 1.32, 0]);
          ctx.cyl(g, 0.03, 0.03, 0.10, 8, 'copper', [0, 1.44, 0]);
          ctx.box(g, 0.04, 0.04, 0.06, 'brass', [0, 1.43, 0.04]);
        }
      });

      AC.register({
        id: 'server_rack',
        name: 'Cyber Server Rack',
        category: 'electronics',
        attachment: 'floor',
        seatable: true,
        supportSurfaces: [{ idSuffix: 'top', label: 'Server Rack Top', topY: 2.22, minX: -0.46, maxX: 0.46, minZ: -0.32, maxZ: 0.32 }],
        build(ctx, g) {
          ctx.box(g, 0.92, 2.22, 0.64, 'darkMetal', [0, 1.11, 0]);
          for (let u = 0; u < 6; u++) {
            ctx.box(g, 0.78, 0.24, 0.04, 'steel', [0, 0.34 + u * 0.31, 0.35]);
            ctx.box(g, 0.54, 0.03, 0.02, u % 2 === 0 ? 'screenCyan' : 'accentMagenta', [0, 0.38 + u * 0.31, 0.385]);
          }
        }
      });

      AC.register({
        id: 'printer_3d',
        name: 'Enclosed 3D Printer',
        category: 'electronics',
        attachment: 'tabletop',
        seatable: true,
        supportSurfaces: [{ idSuffix: 'top', label: 'Printer Enclosure Top', topY: 0.58, minX: -0.27, maxX: 0.27, minZ: -0.27, maxZ: 0.27 }],
        build(ctx, g) {
          ctx.box(g, 0.54, 0.58, 0.54, 'darkMetal', [0, 0.29, 0]);
          ctx.box(g, 0.42, 0.42, 0.04, 'glass', [0, 0.29, 0.28], [0, 0, 0], { isGlass: true, noEdge: true });
          ctx.box(g, 0.34, 0.04, 0.34, 'screenCyan', [0, 0.08, 0]);
          ctx.cyl(g, 0.07, 0.07, 1.45, 10, 'steel', [0, 1.27, -0.10]);
          ctx.cyl(g, 0.07, 0.07, 0.40, 10, 'steel', [0, 1.98, 0.02], [Math.PI * 0.5, 0, 0]);
        }
      });

      AC.register({
        id: 'east_bench',
        name: 'Side Fabrication Bench',
        category: 'furniture',
        attachment: 'floor',
        seatable: true,
        nestedAssets: ['printer_3d', 'storage_crate'],
        supportSurfaces: [{ idSuffix: 'top', label: 'Fabrication Bench Top', topY: 0.88, minX: -0.98, maxX: 0.98, minZ: -0.34, maxZ: 0.34, priority: 5 }],
        build(ctx, g, opts = {}) {
          ctx.box(g, 1.96, 0.06, 0.68, 'woodPlank', [0, 0.85, 0]);
          [[-0.92, -0.28], [0.92, -0.28], [-0.92, 0.28], [0.92, 0.28]].forEach(([dx, dz]) => {
            ctx.box(g, 0.06, 0.82, 0.06, 'darkMetal', [dx, 0.41, dz]);
          });
          ctx.box(g, 1.88, 0.04, 0.62, 'darkMetal', [0, 0.24, 0]);
          ctx.box(g, 0.64, 0.34, 0.52, 'crateAmber', [-0.42, 0.43, 0]);
          if (opts.includeChildren !== false) {
            ctx.mountChild(g, 'printer_3d', [0.58, 0.88, 0], 0, opts);
          }
        }
      });

      AC.register({
        id: 'tool_pegboard',
        name: 'Wall Tool Pegboard & Shelf',
        category: 'wall-decor',
        attachment: 'wall',
        seatable: false,
        supportSurfaces: [{ idSuffix: 'shelf', label: 'Toolboard Shelf', topY: 0.64, minX: -0.68, maxX: 0.68, minZ: 0.0, maxZ: 0.28 }],
        build(ctx, g) {
          ctx.box(g, 1.32, 0.96, 0.04, 'darkMetal', [0, 0, 0.02]);
          for (let t = 0; t < 5; t++) {
            ctx.box(g, 0.05, 0.28 + (t % 2) * 0.12, 0.03, 'steel', [-0.36 + t * 0.18, 0.04, 0.06]);
          }
          ctx.box(g, 1.36, 0.04, 0.28, 'woodPlank', [0, 0.62, 0.14]);
          ctx.box(g, 0.26, 0.20, 0.22, 'crateTeal', [-0.33, 0.74, 0.14]);
          ctx.box(g, 0.26, 0.20, 0.22, 'crateAmber', [0.25, 0.74, 0.14]);
        }
      });

      AC.register({
        id: 'wall_monitor',
        name: 'Wall Telemetry Display',
        category: 'electronics',
        attachment: 'wall',
        seatable: false,
        build(ctx, g) {
          ctx.box(g, 1.16, 0.78, 0.08, 'darkMetal', [0, 0, 0.04]);
          ctx.box(g, 1.02, 0.64, 0.03, 'screenCyan', [0, 0, 0.085]);
        }
      });

      AC.register({
        id: 'gears_plinth',
        name: 'Circular Gears Plinth Table',
        category: 'furniture',
        attachment: 'floor',
        seatable: true,
        supportSurfaces: [{ idSuffix: 'top', label: 'Circular Plinth Top', topY: 0.86, cx: 0, cz: 0, radius: 0.48, priority: 6 }],
        build(ctx, g) {
          const deckY = 0.86;
          const r = 0.48;
          ctx.cyl(g, r + 0.025, r + 0.015, 0.055, 36, 'woodBeam', [0, deckY - 0.0275, 0]);
          ctx.cyl(g, r - 0.01, r - 0.01, 0.018, 36, 'woodPlank', [0, deckY - 0.004, 0]);
          ctx.cyl(g, r - 0.065, r - 0.065, 0.010, 36, 'stoneDark', [0, deckY + 0.001, 0]);
          ctx.torus(g, r + 0.022, 0.008, 'brass', [0, deckY - 0.028, 0], [Math.PI * 0.5, 0, 0], { noEdge: true });
          ctx.cyl(g, 0.055, 0.075, deckY - 0.07, 16, 'darkMetal', [0, (deckY - 0.07) * 0.5 + 0.02, 0]);
          ctx.cyl(g, 0.22, 0.25, 0.04, 24, 'darkMetal', [0, 0.02, 0]);
          ctx.cyl(g, 0.095, 0.11, 0.035, 16, 'brass', [0, 0.055, 0]);
        }
      });

      AC.register({
        id: 'center_stage_marker',
        name: 'Center Stage Floor Pad',
        category: 'furniture',
        attachment: 'floor',
        seatable: false,
        supportSurfaces: [{ idSuffix: 'pad', label: 'Stage Pad', topY: 0.016, cx: 0, cz: 0, radius: 0.44 }],
        build(ctx, g) {
          ctx.cyl(g, 0.44, 0.46, 0.012, 28, 'darkMetal', [0, 0.006, 0], [0, 0, 0], { castShadow: false });
          ctx.cyl(g, 0.39, 0.39, 0.015, 28, 'concrete', [0, 0.008, 0], [0, 0, 0], { castShadow: false });
          ctx.torus(g, 0.41, 0.006, 'screenCyan', [0, 0.014, 0], [Math.PI * 0.5, 0, 0], { noEdge: true, castShadow: false });
        }
      });

      AC.register({
        id: 'floor_rug',
        name: 'Woven Studio Rug',
        category: 'furniture',
        attachment: 'floor',
        seatable: false,
        supportSurfaces: [{ idSuffix: 'rug', label: 'Studio Rug', topY: 0.008, minX: -1.075, maxX: 1.075, minZ: -0.69, maxZ: 0.69, priority: 0 }],
        build(ctx, g) {
          ctx.box(g, 2.15, 0.008, 1.38, 'rug', [0, 0.004, 0], [0, 0, 0], { castShadow: false });
        }
      });

      AC.register({
        id: 'oscilloscope_cart',
        name: 'Rolling Oscilloscope Cart',
        category: 'electronics',
        attachment: 'floor',
        seatable: true,
        supportSurfaces: [{ idSuffix: 'top', label: 'Oscilloscope Top', topY: 1.11, minX: -0.19, maxX: 0.19, minZ: -0.22, maxZ: 0.22 }],
        build(ctx, g) {
          [[-0.18, -0.22], [0.18, -0.22], [-0.18, 0.22], [0.18, 0.22]].forEach(([wx, wz]) => {
            ctx.cyl(g, 0.03, 0.03, 0.035, 10, 'rubberDark', [wx, 0.03, wz], [0, 0, Math.PI * 0.5]);
          });
          ctx.box(g, 0.46, 0.72, 0.56, 'darkMetal', [0, 0.42, 0]);
          ctx.box(g, 0.38, 0.32, 0.44, 'steel', [0, 0.95, 0]);
          ctx.box(g, 0.26, 0.20, 0.02, 'screenScope', [0, 0.97, 0.215]);
        }
      });

      AC.register({
        id: 'spiral_staircase',
        name: 'Spiral Mezzanine Staircase',
        category: 'furniture',
        attachment: 'floor',
        seatable: false,
        build(ctx, g, opts = {}) {
          const THREE = ctx.THREE;
          const yTop = opts.height || 2.62;
          const radius = opts.radius || 0.84;
          const steps = opts.steps || 13;

          ctx.cyl(g, 0.18, 0.22, 0.16, 12, 'stoneDark', [0, 0.08, 0]);
          ctx.cyl(g, 0.085, 0.095, yTop + 0.86, 16, 'darkMetal', [0, (yTop + 0.86) * 0.5, 0]);
          ctx.cyl(g, 0.125, 0.125, 0.06, 16, 'brass', [0, yTop + 0.86, 0]);

          const buildWedge = (rIn, rOut, halfAngle, thickness) => {
            const shape = new THREE.Shape();
            shape.absarc(0, 0, rOut, -halfAngle, halfAngle, false);
            shape.lineTo(rIn * Math.cos(halfAngle), rIn * Math.sin(halfAngle));
            shape.absarc(0, 0, rIn, halfAngle, -halfAngle, true);
            shape.closePath();
            const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 6 });
            geo.rotateX(-Math.PI * 0.5);
            return geo;
          };

          const wedgeGeo = buildWedge(0.11, radius, 0.22, 0.052);
          const topWedgeGeo = buildWedge(0.11, radius, 0.30, 0.060);
          const startAng = -Math.PI * 0.82;
          const sweep = Math.PI * 1.40;
          const stepH = yTop / steps;
          const postPts = [];

          for (let i = 0; i < steps; i++) {
            const t = i / (steps - 1);
            const ang = startAng + t * sweep;
            const y = (i + 1) * stepH;
            const dirX = Math.cos(ang);
            const dirZ = Math.sin(ang);
            ctx.cyl(g, 0.115, 0.115, 0.06, 12, 'darkMetal', [0, y - 0.04, 0]);
            ctx.box(g, radius * 0.78, 0.028, 0.07, 'darkMetal', [dirX * radius * 0.5, y - 0.02, dirZ * radius * 0.5], [0, -ang, 0]);
            ctx.addPart(g, i === steps - 1 ? topWedgeGeo : wedgeGeo, 'woodPlank', [0, y - 0.026, 0], [0, -ang, 0]);
            const outerX = dirX * radius * 0.94;
            const outerZ = dirZ * radius * 0.94;
            ctx.cyl(g, 0.015, 0.015, 0.84, 8, 'steel', [outerX, y + 0.42, outerZ]);
            postPts.push(new THREE.Vector3(outerX, y + 0.84, outerZ));
          }
          ctx.sphere(g, 0.036, 'brass', [postPts[postPts.length - 1].x, postPts[postPts.length - 1].y, postPts[postPts.length - 1].z], { noEdge: true });
          const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(postPts), 44, 0.022, 8, false);
          ctx.addPart(g, railGeo, 'brass', [0, 0, 0], [0, 0, 0], { edgeThreshold: 36 });
        }
      });
    }
}

globalThis.WorkshopFurniture = WorkshopFurniture;
if (typeof window !== 'undefined') window.WorkshopFurniture = WorkshopFurniture;
if (typeof module !== 'undefined' && module.exports) module.exports = WorkshopFurniture;