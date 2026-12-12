// ============================================================================
// AssetCatalog - Canonical Local-Origin Asset Registry & Builder Contract
// Convention:
//   • Front always faces +Z
//   • Origin (0,0,0) sits on the attachment face:
//       - floor / tabletop: bottom-center (minY = 0)
//       - wall: back-center mounting face (z = 0, protruding into +Z)
//       - ceiling: top-center mount point (y = 0, hanging into -Y)
//   • seatable: true  -> responds to SupportSurface3D soft gravity
//   • supportSurfaces -> horizontal surfaces where other assets can rest
// ============================================================================
class AssetCatalog {
  static _registry = new Map();

  static register(def) {
        if (!def || !def.id) throw new Error('AssetCatalog.register requires an id.');
        const entry = {
          id: def.id,
          name: def.name || def.id,
          category: def.category || 'props',
          attachment: def.attachment || 'floor',
          seatable: def.seatable !== undefined ? Boolean(def.seatable) : (def.attachment !== 'wall' && def.attachment !== 'ceiling'),
          supportSurfaces: Array.isArray(def.supportSurfaces) ? def.supportSurfaces : [],
          nestedAssets: Array.isArray(def.nestedAssets) ? def.nestedAssets : [],
          accuDrawHints: def.accuDrawHints && typeof def.accuDrawHints === 'object' ? { ...def.accuDrawHints } : null,
          sourceType: def.sourceType || 'procedural',
          sourceUrl: def.sourceUrl || null,
          defaultHeight: def.defaultHeight || null,
          defaultScale: def.defaultScale || 1.0,
          cameraHint: def.cameraHint || { dir: [0.55, 0.42, 0.85], orbitRad: 0 },
          isLegacyGroup: Boolean(def.isLegacyGroup),
          isAsync: Boolean(def.isAsync || typeof def.buildAsync === 'function'),
          build: def.build || null,
          buildAsync: def.buildAsync || null
        };
        this._registry.set(entry.id, entry);
        return entry;
      }
  static get(id) {
      this._ensureLazyRegistrations();
      return this._registry.get(id) || null;
    }

  static list(category = null) {
      this._ensureLazyRegistrations();
      const all = Array.from(this._registry.values());
      if (!category || category === 'all') return all;
      return all.filter((a) => a.category === category);
    }

  static getCategories() {
      this._ensureLazyRegistrations();
      const set = new Set();
      for (const a of this._registry.values()) set.add(a.category);
      return ['all', ...Array.from(set)];
    }

  static createBuildContext(THREE, shared = {}) {
      const pal = (shared.materials && shared.edgeMaterials)
        ? shared
        : (typeof WorkshopMaterials !== 'undefined' ? WorkshopMaterials.createPalette(THREE) : { materials: {}, edgeMaterials: {} });

      const meshes = shared.meshes || [];
      const edgeLines = shared.edgeLines || [];

      const ctx = {
        THREE,
        materials: pal.materials || {},
        edgeMaterials: pal.edgeMaterials || {},
        meshes,
        edgeLines,
        addPart(group, geometry, matKey, pos = [0, 0, 0], rot = [0, 0, 0], opts = {}) {
          const mat = typeof matKey === 'string' ? ctx.materials[matKey] : matKey;
          const mesh = new THREE.Mesh(geometry, mat);
          mesh.position.set(pos[0], pos[1], pos[2]);
          mesh.rotation.set(rot[0], rot[1], rot[2]);
          const isGlass = matKey === 'glass' || opts.isGlass;
          mesh.castShadow = !isGlass && opts.castShadow !== false;
          mesh.receiveShadow = !isGlass && opts.receiveShadow !== false;
          mesh.userData.originalMaterial = mat;
          mesh.userData.isGlass = Boolean(isGlass);
          if (opts.noEdge !== true && ctx.edgeMaterials.subtleDark) {
            const line = new THREE.LineSegments(
              new THREE.EdgesGeometry(geometry, opts.edgeThreshold ?? 18),
              ctx.edgeMaterials.subtleDark
            );
            mesh.add(line);
            edgeLines.push(line);
          }
          group.add(mesh);
          meshes.push(mesh);
          return mesh;
        },
        box(g, w, h, d, m, p = [0, 0, 0], r = [0, 0, 0], o = {}) {
          return ctx.addPart(g, new THREE.BoxGeometry(w, h, d), m, p, r, o);
        },
        cyl(g, rt, rb, h, s, m, p = [0, 0, 0], r = [0, 0, 0], o = {}) {
          return ctx.addPart(g, new THREE.CylinderGeometry(rt, rb, h, s), m, p, r, o);
        },
        sphere(g, r, m, p = [0, 0, 0], o = {}) {
          return ctx.addPart(g, new THREE.SphereGeometry(r, 14, 10), m, p, [0, 0, 0], { edgeThreshold: 34, ...o });
        },
        torus(g, r, tube, m, p = [0, 0, 0], rot = [0, 0, 0], o = {}) {
          return ctx.addPart(g, new THREE.TorusGeometry(r, tube, 10, 24), m, p, rot, { edgeThreshold: 34, ...o });
        },
        cable(g, pts, radius = 0.016, matKey = 'rubberDark') {
          const vectors = pts.map((pt) => new THREE.Vector3(pt[0], pt[1], pt[2]));
          const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vectors), 26, radius, 6, false);
          return ctx.addPart(g, geo, matKey, [0, 0, 0], [0, 0, 0], { noEdge: true, castShadow: false });
        },
        mountChild(parentGroup, childId, pos = [0, 0, 0], rotY = 0, childOpts = {}) {
          const child = AssetCatalog.buildAsset(THREE, childId, {
            ...childOpts,
            ctx,
            parent: parentGroup
          });
          if (child) {
            child.position.set(pos[0], pos[1], pos[2]);
            child.rotation.y = rotY || 0;
            child.updateMatrixWorld(true);
          }
          return child;
        }
      };
      return ctx;
    }

  static buildAsset(THREE, id, opts = {}) {
      const def = this.get(id);
      if (!def || typeof def.build !== 'function') return null;

      const ctx = (opts.ctx && typeof opts.ctx.box === 'function')
        ? opts.ctx
        : this.createBuildContext(THREE, opts.shared || {});
      const group = new THREE.Group();
      group.name = `Asset_${def.id}`;
      def.build(ctx, group, opts);
      return this._finalizeBuiltAsset(THREE, def, group, opts);
    }
  static createOriginAndFrontHelper(THREE, meta, assetObj = null) {
    const grp = new THREE.Group();
    grp.name = 'AssetOriginAndFrontHelper';
    grp.raycast = () => {};
    grp.userData.isInspectorHelper = true;

    let sizeHint = 0.32;
    if (assetObj) {
      assetObj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(assetObj);
      if (!box.isEmpty()) {
        const sz = box.getSize(new THREE.Vector3());
        sizeHint = Math.max(0.14, Math.min(1.6, Math.max(sz.x, sz.y, sz.z) * 0.65));
      }
    }

    const att = meta?.attachment || 'floor';
    const plateMat = new THREE.MeshBasicMaterial({
      color: att === 'wall' ? 0x38bdf8 : (att === 'ceiling' ? 0xa78bfa : 0x34d399),
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const plateGeo = new THREE.RingGeometry(sizeHint * 0.35, sizeHint * 0.55, 32);
    const plate = new THREE.Mesh(plateGeo, plateMat);
    if (att === 'floor' || att === 'tabletop' || att === 'ceiling') {
      plate.rotation.x = -Math.PI * 0.5;
      plate.position.y = att === 'ceiling' ? -0.002 : 0.002;
    } else {
      plate.position.z = 0.002;
    }
    plate.raycast = () => {};
    grp.add(plate);

    const originSphere = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(0.014, sizeHint * 0.045), 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, depthTest: false })
    );
    originSphere.renderOrder = 25;
    originSphere.raycast = () => {};
    grp.add(originSphere);

    const arrowLen = Math.max(0.16, sizeHint * 0.95);
    const frontArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, att === 'wall' ? 0 : 0.006, 0),
      arrowLen,
      0x00f2fe,
      arrowLen * 0.22,
      arrowLen * 0.12
    );
    frontArrow.traverse((c) => { c.raycast = () => {}; });
    grp.add(frontArrow);

    const xArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0.004, 0),
      arrowLen * 0.55,
      0xf87171,
      arrowLen * 0.14,
      arrowLen * 0.08
    );
    xArrow.traverse((c) => { c.raycast = () => {}; });
    grp.add(xArrow);

    const yDir = att === 'ceiling' ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(0, 1, 0);
    const yArrow = new THREE.ArrowHelper(
      yDir,
      new THREE.Vector3(0, 0, 0),
      arrowLen * 0.55,
      0x4ade80,
      arrowLen * 0.14,
      arrowLen * 0.08
    );
    yArrow.traverse((c) => { c.raycast = () => {}; });
    grp.add(yArrow);

    if (Array.isArray(meta?.supportSurfaces) && meta.supportSurfaces.length > 0) {
      const surfMat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.9 });
      for (const s of meta.supportSurfaces) {
        const pts = [];
        const y = s.topY + 0.004;
        if (s.radius) {
          for (let i = 0; i <= 32; i++) {
            const a = (i / 32) * Math.PI * 2;
            pts.push(new THREE.Vector3((s.cx || 0) + Math.cos(a) * s.radius, y, (s.cz || 0) + Math.sin(a) * s.radius));
          }
        } else {
          pts.push(
            new THREE.Vector3(s.minX, y, s.minZ),
            new THREE.Vector3(s.maxX, y, s.minZ),
            new THREE.Vector3(s.maxX, y, s.maxZ),
            new THREE.Vector3(s.minX, y, s.maxZ),
            new THREE.Vector3(s.minX, y, s.minZ)
          );
        }
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), surfMat);
        line.raycast = () => {};
        grp.add(line);
      }
    }

    return grp;
  }

  static registerCoreAssets() {
    if (this._coreRegistered) return;
    this._coreRegistered = true;

    this.register({
      id: 'calibration_block',
      name: 'Desk Calibration Block',
      category: 'electronics',
      attachment: 'tabletop',
      seatable: true,
      supportSurfaces: [{ idSuffix: 'top', label: 'Calibration Top', topY: 0.129, minX: -0.048, maxX: 0.048, minZ: -0.042, maxZ: 0.042 }],
      build(ctx, g) {
        ctx.box(g, 0.16, 0.022, 0.14, 'darkMetal', [0, 0.011, 0]);
        ctx.box(g, 0.13, 0.085, 0.11, 'crateTeal', [0, 0.0645, 0]);
        ctx.box(g, 0.095, 0.022, 0.085, 'brass', [0, 0.118, 0]);
        ctx.box(g, 0.055, 0.028, 0.014, 'screenCyan', [0, 0.068, 0.058]); // Front +Z
        ctx.cyl(g, 0.018, 0.022, 0.024, 14, 'accentAmber', [0, 0.141, 0]);
      }
    });

    this.register({
      id: 'floor_toolbox',
      name: 'Amber Toolbox',
      category: 'storage',
      attachment: 'floor',
      seatable: true,
      supportSurfaces: [{ idSuffix: 'lid', label: 'Toolbox Lid', topY: 0.22, minX: -0.21, maxX: 0.21, minZ: -0.11, maxZ: 0.11 }],
      build(ctx, g) {
        ctx.box(g, 0.42, 0.22, 0.22, 'crateAmber', [0, 0.11, 0]);
        ctx.box(g, 0.18, 0.04, 0.04, 'steel', [0, 0.24, 0]);
        ctx.box(g, 0.08, 0.03, 0.016, 'steel', [0, 0.14, 0.112]); // Front latch +Z
      }
    });

    this.register({
      id: 'wall_clock',
      name: 'Workshop Wall Clock',
      category: 'wall-decor',
      attachment: 'wall',
      seatable: false,
      build(ctx, g) {
        // Back mounted at z=0, face pointing +Z
        ctx.cyl(g, 0.28, 0.28, 0.07, 24, 'darkMetal', [0, 0, 0.035], [Math.PI * 0.5, 0, 0]);
        ctx.cyl(g, 0.22, 0.22, 0.08, 24, 'ceramicWhite', [0, 0, 0.045], [Math.PI * 0.5, 0, 0]);
        ctx.box(g, 0.025, 0.13, 0.02, 'darkMetal', [0, 0.04, 0.095]);
        ctx.box(g, 0.10, 0.025, 0.02, 'crateRed', [0.05, 0, 0.095]);
      }
    });

    this.register({
      id: 'neon_cat_sign',
      name: 'Neon Cat Wall Sign',
      category: 'wall-decor',
      attachment: 'wall',
      seatable: false,
      build(ctx, g) {
        ctx.box(g, 0.30, 0.24, 0.03, 'accentMagenta', [0, 0, 0.015]);
        ctx.box(g, 0.09, 0.11, 0.03, 'accentMagenta', [-0.12, 0.15, 0.015], [0, 0, 0.35]);
        ctx.box(g, 0.09, 0.11, 0.03, 'accentMagenta', [0.12, 0.15, 0.015], [0, 0, -0.35]);
      }
    });

    this.register({
      id: 'glossy_cube',
      name: 'Glossy Studio Cube',
      category: 'primitives',
      attachment: 'tabletop',
      seatable: true,
      supportSurfaces: [{ idSuffix: 'top', label: 'Cube Top', topY: 0.40, minX: -0.20, maxX: 0.20, minZ: -0.20, maxZ: 0.20 }],
      build(ctx, g) {
        ctx.box(g, 0.40, 0.40, 0.40, 'crateTeal', [0, 0.20, 0]);
      }
    });

    this.register({
      id: 'glossy_sphere',
      name: 'Glossy Studio Sphere',
      category: 'primitives',
      attachment: 'tabletop',
      seatable: true,
      build(ctx, g) {
        ctx.sphere(g, 0.22, 'crateAmber', [0, 0.22, 0]);
      }
    });

    this.register({
      id: 'glossy_cylinder',
      name: 'Glossy Studio Cylinder',
      category: 'primitives',
      attachment: 'tabletop',
      seatable: true,
      supportSurfaces: [{ idSuffix: 'top', label: 'Cylinder Top', topY: 0.45, cx: 0, cz: 0, radius: 0.16 }],
      build(ctx, g) {
        ctx.cyl(g, 0.16, 0.16, 0.45, 28, 'copper', [0, 0.225, 0]);
      }
    });

    // Legacy multi-object group previews (kept until Steps 2-3 extract every member individually)
    this.register({
      id: 'group:workbench',
      name: '📦 Group Preview: Workbench & Racks',
      category: 'groups',
      attachment: 'floor',
      seatable: false,
      isLegacyGroup: true,
      build() {}
    });
    this.register({
      id: 'group:props',
      name: '📦 Group Preview: Tesla, Holo & Lab Props',
      category: 'groups',
      attachment: 'floor',
      seatable: false,
      isLegacyGroup: true,
      build() {}
    });
    this.register({
      id: 'group:plants',
      name: '📦 Group Preview: Plants & Edison Bulbs',
      category: 'groups',
      attachment: 'ceiling',
      seatable: false,
      isLegacyGroup: true,
      build() {}
    });
  }

  static _ensureLazyRegistrations() {
      if (!this._coreRegistered) this.registerCoreAssets();
      if (typeof globalThis.WorkshopFurniture?.registerCatalogAssets === 'function') {
        globalThis.WorkshopFurniture.registerCatalogAssets();
      }
      if (typeof globalThis.WorkshopPropsAndPlants?.registerCatalogAssets === 'function') {
        globalThis.WorkshopPropsAndPlants.registerCatalogAssets();
      }
      if (typeof globalThis.ExternalAssetAdapters?.registerCatalogAssets === 'function') {
        globalThis.ExternalAssetAdapters.registerCatalogAssets();
      }
    }

  static async buildAssetAsync(THREE, id, opts = {}) {
      const def = this.get(id);
      if (!def) return null;
      if (!def.isAsync && typeof def.build === 'function') {
        return this.buildAsset(THREE, id, opts);
      }

      const ctx = (opts.ctx && typeof opts.ctx.box === 'function')
        ? opts.ctx
        : this.createBuildContext(THREE, opts.shared || {});
      const group = new THREE.Group();
      group.name = `Asset_${def.id}`;
      if (typeof def.buildAsync === 'function') {
        await def.buildAsync(ctx, group, opts);
      }
      return this._finalizeBuiltAsset(THREE, def, group, opts);
    }

  static setBoundingBoxMode(THREE, rootObj, enabled, opts = {}) {
        if (!THREE || !rootObj) return 0;
        const wantBox = Boolean(enabled);
        rootObj.userData._bboxOnlyActive = wantBox;
        const palette = [0x00f2fe, 0xfbbf24, 0x34d399, 0xf472b6, 0xa78bfa];

        const isHelperNode = (n) => Boolean(
          n?.userData?._isAssetBBoxHelper ||
          n?.userData?.isInspectorHelper ||
          n?.userData?.isAccuDrawManipulator ||
          n?.userData?.isPivotMarker
        );

        const removeAllBBoxHelpers = () => {
          const toRemove = [];
          rootObj.traverse((n) => {
            if (n.userData?._isAssetBBoxHelper) toRemove.push(n);
          });
          for (const h of toRemove) {
            if (h.parent) h.parent.remove(h);
            h.traverse((c) => {
              if (c.geometry) try { c.geometry.dispose(); } catch (e) {}
              if (c.material) try { c.material.dispose(); } catch (e) {}
            });
          }
        };

        removeAllBBoxHelpers();

        if (!wantBox) {
          rootObj.traverse((n) => {
            if (isHelperNode(n)) return;
            if (n.userData?._origBBoxVis !== undefined) {
              n.visible = n.userData._origBBoxVis;
              delete n.userData._origBBoxVis;
            }
          });
          return 0;
        }

        const assetRoots = [];
        const visit = (node, depth) => {
          if (!node || isHelperNode(node)) return;
          const isAsset = Boolean(
            node !== rootObj && (
              node.userData?.assetId ||
              node.userData?.isRoomPropRoot ||
              node.userData?.teacupInstance ||
              node.userData?.humanInstance ||
              node.userData?.gearsInstance
            )
          );
          if (isAsset) assetRoots.push({ node, depth });
          for (const ch of (node.children || [])) {
            visit(ch, isAsset ? depth + 1 : depth);
          }
        };
        visit(rootObj, 0);

        rootObj.updateMatrixWorld(true);
        const localBoxes = new Map();
        const vTmp = new THREE.Vector3();
        const instMat = new THREE.Matrix4();

        for (const { node } of assetRoots) {
          node.updateMatrixWorld(true);
          const invNode = node.matrixWorld.clone().invert();
          const lBox = new THREE.Box3();
          node.traverse((m) => {
            if (!m.isMesh || !m.geometry || isHelperNode(m)) return;
            if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
            const gb = m.geometry.boundingBox;
            if (!gb || gb.isEmpty()) return;
            m.updateMatrixWorld(true);
            const relBase = new THREE.Matrix4().multiplyMatrices(invNode, m.matrixWorld);
            const expandMat = (mat) => {
              for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++) for (let iz = 0; iz < 2; iz++) {
                vTmp.set(ix ? gb.max.x : gb.min.x, iy ? gb.max.y : gb.min.y, iz ? gb.max.z : gb.min.z).applyMatrix4(mat);
                lBox.expandByPoint(vTmp);
              }
            };
            if (m.isInstancedMesh && m.count > 0) {
              const tmpM = new THREE.Matrix4();
              for (let ii = 0; ii < m.count; ii++) {
                m.getMatrixAt(ii, instMat);
                tmpM.multiplyMatrices(relBase, instMat);
                expandMat(tmpM);
              }
            } else {
              expandMat(relBase);
            }
          });
          if (!lBox.isEmpty()) localBoxes.set(node, lBox);
        }

        for (const { node } of assetRoots) {
          node.traverse((n) => {
            if (isHelperNode(n)) return;
            if (n.isMesh || n.isLine || n.isLineSegments || n.isPoints || n.isSprite) {
              if (n.userData._origBBoxVis === undefined) n.userData._origBBoxVis = n.visible;
              n.visible = false;
            }
          });
        }

        let count = 0;
        for (const { node, depth } of assetRoots) {
          const lBox = localBoxes.get(node);
          if (!lBox) continue;
          const sz = lBox.getSize(new THREE.Vector3());
          const ctr = lBox.getCenter(new THREE.Vector3());
          const colHex = palette[depth % palette.length];

          const helper = new THREE.Group();
          helper.name = 'AssetLocalBoundingBox';
          helper.position.copy(ctr);
          helper.userData._isAssetBBoxHelper = true;
          helper.userData.isInspectorHelper = true;
          helper.userData.roomPropRoot = node;

          const boxGeo = new THREE.BoxGeometry(Math.max(0.02, sz.x), Math.max(0.02, sz.y), Math.max(0.02, sz.z));
          const edgeGeo = new THREE.EdgesGeometry(boxGeo);
          const edgeMat = new THREE.LineBasicMaterial({ color: colHex, transparent: true, opacity: depth === 0 ? 0.95 : 0.85, toneMapped: false });
          const wire = new THREE.LineSegments(edgeGeo, edgeMat);
          wire.userData._isAssetBBoxHelper = true;
          wire.raycast = () => {};

          const proxyMat = new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.06, depthWrite: false });
          const proxy = new THREE.Mesh(boxGeo, proxyMat);
          proxy.userData._isAssetBBoxHelper = true;
          proxy.userData.roomPropRoot = node;

          helper.add(wire, proxy);
          node.add(helper);
          count++;
        }
        return count;
      }

  static _finalizeBuiltAsset(THREE, def, group, opts = {}) {
        const isWall = def.attachment === 'wall';
        const isCeiling = def.attachment === 'ceiling';
        const hints = {
          defaultPlane: isWall ? 'front' : 'top',
          surfaceKind: isWall ? 'wall' : 'floor',
          gravityAware: Boolean(def.seatable),
          topUpOnSurface: !isWall && !isCeiling && Boolean(def.seatable),
          groundY: 0.0,
          ...(def.accuDrawHints || {}),
          ...(opts.accuDrawHints || {})
        };

        group.userData.assetId = def.id;
        group.userData.assetMeta = def;
        group.userData.cameraHint = def.cameraHint;

        if (typeof globalThis.ScenePropKit !== 'undefined') {
          globalThis.ScenePropKit.registerProp(group, {
            id: opts.instanceId || def.id,
            label: opts.label || def.name,
            forceDefault: true,
            accuDrawHints: hints
          });
        } else {
          group.userData.isRoomPropRoot = true;
          group.userData.roomPropId = opts.instanceId || def.id;
          group.userData.roomPropLabel = opts.label || def.name;
          group.userData.accuDrawHints = hints;
        }

        if (def.supportSurfaces.length > 0 && typeof globalThis.SupportSurface3D !== 'undefined') {
          const reg = globalThis.SupportSurface3D.shared;
          reg.THREE = THREE;
          const owner = opts.surfaceOwner || 'workshop_assets';
          def.supportSurfaces.forEach((surf, idx) => {
            const sid = `${opts.instanceId || def.id}_${surf.idSuffix || idx}`;
            reg.registerSurface({
              id: sid,
              label: surf.label || `${def.name} Top`,
              owner,
              object: group,
              localBounds: {
                topY: surf.topY,
                minX: surf.minX,
                maxX: surf.maxX,
                minZ: surf.minZ,
                maxZ: surf.maxZ,
                cx: surf.cx,
                cz: surf.cz,
                radius: surf.radius
              },
              topY: surf.topY,
              priority: surf.priority !== undefined ? surf.priority : 5
            });
          });
        }

        if (opts.parent) opts.parent.add(group);
        return group;
      }
}

AssetCatalog.registerCoreAssets();

globalThis.AssetCatalog = AssetCatalog;
if (typeof window !== 'undefined') window.AssetCatalog = AssetCatalog;
if (typeof module !== 'undefined' && module.exports) module.exports = AssetCatalog;