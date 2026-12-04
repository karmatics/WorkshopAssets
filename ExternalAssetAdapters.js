// ============================================================================
// ExternalAssetAdapters - Registers GLB & Cross-App Assets into AssetCatalog
// Supports multiple independent instances, normalized default sizes,
// material/color editing, and source URL metadata.
// ============================================================================
class ExternalAssetAdapters {
  static _registered = false;

  static _getGltfLoader(THREE, app) {
    if (app?.loaders?.gltf) return app.loaders.gltf;
    if (app?.modules?.GLTFLoader) return new app.modules.GLTFLoader();
    if (globalThis.GLTFLoader) return new globalThis.GLTFLoader();
    return null;
  }

  static async _loadGlbScene(THREE, app, relCandidates) {
    const loader = this._getGltfLoader(THREE, app);
    if (!loader) return null;
    if (typeof ThreeJSLoader !== 'undefined' && typeof ThreeJSLoader.ensureDraco === 'function') {
      await ThreeJSLoader.ensureDraco(loader, app);
    }

    const resolve = (p) => (typeof ThreeJSLoader !== 'undefined' ? ThreeJSLoader.resolveAppUrl(p) : p);
    const urls = Array.from(new Set(relCandidates.flatMap((p) => [resolve(p), p, `./${p}`]).filter(Boolean)));

    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const buf = await res.arrayBuffer();
        if (buf.byteLength < 12) continue;
        const hdr = new Uint8Array(buf, 0, 4);
        const isGlb = hdr[0] === 0x67 && hdr[1] === 0x6c && hdr[2] === 0x54 && hdr[3] === 0x46;
        const isJson = hdr[0] === 0x7b;
        if (!isGlb && !isJson) continue;
        const gltf = await new Promise((resolveParse, rejectParse) => {
          loader.parse(buf, url.slice(0, url.lastIndexOf('/') + 1), resolveParse, rejectParse);
        });
        if (gltf?.scene) return { scene: gltf.scene, url };
      } catch (e) {}
    }
    return null;
  }

  static _normalizeModel(THREE, model, targetHeight, attachment = 'floor', rotDeg = [0, 0, 0]) {
    const D2R = Math.PI / 180;
    model.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(model);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
    const autoScale = (targetHeight || 1.0) / maxDim;

    const wrap = new THREE.Group();
    model.scale.setScalar(autoScale);
    wrap.add(model);
    wrap.rotation.set((rotDeg[0] || 0) * D2R, (rotDeg[1] || 0) * D2R, (rotDeg[2] || 0) * D2R);
    wrap.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(wrap);
    const ctr = box.getCenter(new THREE.Vector3());
    if (attachment === 'wall') {
      wrap.position.set(-ctr.x, -ctr.y, -box.min.z);
    } else {
      wrap.position.set(-ctr.x, -box.min.y, -ctr.z);
    }
    wrap.updateMatrixWorld(true);

    model.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
      }
    });
    return { wrap, rawSize, autoScale };
  }

  static registerCatalogAssets() {
    if (this._registered || typeof globalThis.AssetCatalog === 'undefined') return;
    this._registered = true;
    const AC = globalThis.AssetCatalog;
    const resolve = (p) => (typeof ThreeJSLoader !== 'undefined' ? ThreeJSLoader.resolveAppUrl(p) : `/${p}`);

    // 1. Sketchfab Office Chair GLB
    AC.register({
      id: 'office_chair_glb',
      name: 'Office Chair (officechair.glb)',
      category: 'external-glb',
      attachment: 'floor',
      seatable: true,
      sourceType: 'glb',
      sourceUrl: 'Assets/models/officechair.glb',
      defaultHeight: 1.26,
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        const THREE = ctx.THREE;
        const hit = await ExternalAssetAdapters._loadGlbScene(THREE, opts.app, [
          'Assets/models/officechair.glb',
          'WorkshopAssets/officechair.glb',
          'Workshop/officechair.glb'
        ]);
        if (!hit) return;
        const rawBox = new THREE.Box3().setFromObject(hit.scene);
        const rSz = rawBox.getSize(new THREE.Vector3());
        const rx = (rSz.y < rSz.z * 0.65 && rSz.y < rSz.x * 0.65) ? -90 : 0;
        const { wrap, autoScale } = ExternalAssetAdapters._normalizeModel(
          THREE, hit.scene, opts.targetHeight || 1.26, 'floor', [rx, 0, 0]
        );
        g.add(wrap);
        g.userData.loadedSourceUrl = hit.url;
        g.userData.autoScale = autoScale;
        if (typeof globalThis.MaterialStudio3D !== 'undefined') {
          globalThis.MaterialStudio3D.snapshotOriginals(g);
        }
      }
    });

    // 2. Sketchfab Acoustic Guitar GLB
    AC.register({
      id: 'acoustic_guitar_glb',
      name: 'Acoustic Guitar (guitar.glb)',
      category: 'external-glb',
      attachment: 'wall',
      seatable: false,
      sourceType: 'glb',
      sourceUrl: 'Assets/models/guitar.glb',
      defaultHeight: 1.02,
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        const THREE = ctx.THREE;
        const hit = await ExternalAssetAdapters._loadGlbScene(THREE, opts.app, [
          'Assets/models/guitar.glb',
          'WorkshopAssets/guitar.glb',
          'Workshop/guitar.glb'
        ]);
        if (!hit) return;
        const rawBox = new THREE.Box3().setFromObject(hit.scene);
        const rSz = rawBox.getSize(new THREE.Vector3());
        let rotDeg = [0, 0, 5];
        if (rSz.z > rSz.y * 1.35 && rSz.z >= rSz.x) rotDeg = [-90, 0, 5];
        else if (rSz.x > rSz.y * 1.35 && rSz.x > rSz.z) rotDeg = [0, 0, 95];

        const { wrap, autoScale } = ExternalAssetAdapters._normalizeModel(
          THREE, hit.scene, opts.targetHeight || 1.02, 'wall', rotDeg
        );
        g.add(wrap);
        g.userData.loadedSourceUrl = hit.url;
        g.userData.autoScale = autoScale;
        if (typeof globalThis.MaterialStudio3D !== 'undefined') {
          globalThis.MaterialStudio3D.snapshotOriginals(g);
        }
      }
    });

    // 3. Studio Microphone GLB / Microphone3D
    AC.register({
      id: 'studio_microphone',
      name: 'Studio Microphone (microphone.glb)',
      category: 'external-glb',
      attachment: 'tabletop',
      seatable: true,
      sourceType: 'glb',
      sourceUrl: 'Assets/models/microphone.glb',
      defaultHeight: 0.28,
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        if (typeof globalThis.Microphone3D === 'undefined') {
          await ThreeJSLoader.loadGlobal('Microphone3D', resolve('WorkshopAssets/Microphone3D.js'), { optional: true });
        }
        if (typeof globalThis.Microphone3D !== 'undefined') {
          const mic = new globalThis.Microphone3D(opts.app || { THREE: ctx.THREE }, null);
          await mic.mount(g, { position: [0, 0, 0], rotY: 0, targetHeight: opts.targetHeight || 0.28 });
          g.userData.loadedSourceUrl = mic.inspectionReport?.url || 'Assets/models/microphone.glb';
          g.userData.updateFn = (dt) => mic.update(dt);
          g.userData.disposeFn = () => mic.destroy();
        }
      }
    });

    // 4. Articulated Red Luxo Lamp
    AC.register({
      id: 'luxo_lamp',
      name: 'Articulated Red Luxo Lamp',
      category: 'external-app',
      attachment: 'tabletop',
      seatable: true,
      sourceType: 'external-app',
      sourceUrl: 'Library/LuxoLamp3D.js',
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        const THREE = ctx.THREE;
        if (typeof globalThis.LuxoLamp3D === 'undefined') {
          await ThreeJSLoader.loadGlobal('LuxoLamp3D', resolve('Library/LuxoLamp3D.js'), { optional: true });
        }
        if (typeof globalThis.LuxoLamp3D !== 'undefined') {
          const lamp = globalThis.LuxoLamp3D.mountInto({ THREE, scene: opts.app?.scene }, g, {
            position: [0, 0, 0],
            rotationY: 0,
            materials: ctx.materials,
            edgeMaterial: ctx.edgeMaterials?.subtleDark,
            enabled: true
          });
          g.userData.luxoInstance = lamp;
          g.userData.loadedSourceUrl = 'Library/LuxoLamp3D.js';
          g.userData.disposeFn = () => lamp.dispose();
        } else {
          // Procedural fallback if LuxoLamp3D isn't in host library
          ctx.cyl(g, 0.11, 0.12, 0.025, 20, 'crateRed', [0, 0.0125, 0]);
          ctx.box(g, 0.025, 0.26, 0.025, 'crateRed', [0, 0.15, -0.02], [0.28, 0, 0]);
          ctx.box(g, 0.022, 0.24, 0.022, 'crateRed', [0, 0.34, 0.04], [-0.48, 0, 0]);
          ctx.cyl(g, 0.035, 0.085, 0.11, 18, 'crateRed', [0, 0.36, 0.15], [0.95, 0, 0]);
          ctx.sphere(g, 0.026, 'accentAmber', [0, 0.33, 0.19], { noEdge: true });
        }
      }
    });

    // 5. Parametric Studio Teacup (multi-instance)
    AC.register({
      id: 'studio_teacup',
      name: 'Parametric Studio Teacup / Mug',
      category: 'external-app',
      attachment: 'tabletop',
      seatable: true,
      sourceType: 'external-app',
      sourceUrl: 'teacup/src/Teacup.js',
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        await ThreeJSLoader.loadGlobal('Teacup', resolve('teacup/src/Teacup.js'), { optional: true });
        if (typeof globalThis.Teacup?.mountInto === 'function') {
          const tc = globalThis.Teacup.mountInto(ctx.THREE, g, {
            id: opts.instanceId || `teacup_${Date.now().toString(36)}`,
            title: opts.title || 'Studio Teacup',
            position: [0, 0, 0],
            rotY: 0,
            scale: opts.scale || 0.10,
            env: opts.env || null,
            params: opts.params || {
              color: '#0f766e', cupHeight: 1.24, cupRadius: 0.64, baseRadius: 0.50,
              wallThickness: 0.065, cupSquareness: 0.58, hasCoffee: true, coffeeLevel: 0.74,
              cremaAmount: 0.32, steamEnabled: true, steamIntensity: 0.75, resolution: 18
            }
          });
          g.userData.teacupInstance = tc;
          g.userData.loadedSourceUrl = 'teacup/src/Teacup.js';
          g.userData.updateFn = (dt) => tc.update?.(dt);
          g.userData.disposeFn = () => tc.destroy?.();
        }
      }
    });

    // 6. Steampunk Holo Christmas Tree (multi-instance)
    AC.register({
      id: 'holo_christmas_tree',
      name: 'Steampunk Holo Christmas Tree',
      category: 'external-app',
      attachment: 'floor',
      seatable: true,
      sourceType: 'external-app',
      sourceUrl: 'ChristmasTree/src/HoloChristmasTree.js',
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        await ThreeJSLoader.loadGlobal('HoloChristmasTree', resolve('ChristmasTree/src/HoloChristmasTree.js'), { optional: true });
        if (typeof globalThis.HoloChristmasTree?.mountInto === 'function') {
          const tree = globalThis.HoloChristmasTree.mountInto(opts.app || { THREE: ctx.THREE }, g, {
            position: [0, 0, 0],
            rotationY: 0,
            scale: opts.scale || 1.06,
            enabled: opts.enabled !== undefined ? opts.enabled : true,
            projectorVisible: true,
            floorStandHeight: 0.36,
            interactive: Boolean(opts.app?.renderer),
            domElement: opts.app?.renderer?.domElement || null,
            camera: opts.app?.camera || null,
            renderer: opts.app?.renderer || null,
            params: { analogFlicker: 0.36, holoMix: 0.65 }
          });
          g.userData.holoTreeInstance = tree;
          g.userData.loadedSourceUrl = 'ChristmasTree/src/HoloChristmasTree.js';
          g.userData.updateFn = (dt) => tree.update?.(dt);
          g.userData.disposeFn = () => tree.dispose?.();
        }
      }
    });

    // 7. Cyberpunk Holo Fireplace (multi-instance)
    AC.register({
      id: 'holo_fireplace',
      name: 'Cyberpunk Holo Fireplace',
      category: 'external-app',
      attachment: 'floor',
      seatable: false,
      sourceType: 'external-app',
      sourceUrl: 'Fireplace/src/HoloFireplace.js',
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        await ThreeJSLoader.loadGlobal('HoloFireplace', resolve('Fireplace/src/HoloFireplace.js'), { optional: true });
        if (typeof globalThis.HoloFireplace?.mountInto === 'function') {
          const fp = globalThis.HoloFireplace.mountInto(opts.app || { THREE: ctx.THREE }, g, {
            position: [0, 0, 0],
            rotationY: 0,
            scale: opts.scale || 1.0,
            enabled: true,
            openingWidth: 1.06,
            openingHeight: 0.98,
            depth: 0.50,
            showStoneSurround: true,
            controlPodVisible: true,
            interactive: Boolean(opts.app?.renderer),
            domElement: opts.app?.renderer?.domElement || null,
            camera: opts.app?.camera || null,
            renderer: opts.app?.renderer || null,
            env: opts.env || null
          });
          g.userData.holoFireplaceInstance = fp;
          g.userData.loadedSourceUrl = 'Fireplace/src/HoloFireplace.js';
          g.userData.updateFn = (dt) => fp.update?.(dt);
          g.userData.disposeFn = () => fp.dispose?.();
        }
      }
    });

    // 8. CyberSteamPunk Espresso Machine (multi-instance)
    AC.register({
      id: 'steampunk_espresso',
      name: 'Steampunk Coffee Maker (CyberSteamPunk)',
      category: 'external-app',
      attachment: 'tabletop',
      seatable: true,
      sourceType: 'external-app',
      sourceUrl: 'CyberSteamPunk/EspressoMachine.js',
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        await ThreeJSLoader.loadGlobal('EspressoMachine', resolve('CyberSteamPunk/EspressoMachine.js'), { optional: true });
        if (typeof globalThis.EspressoMachine?.mountInto === 'function') {
          const em = globalThis.EspressoMachine.mountInto(opts.app || { THREE: ctx.THREE }, g, {
            position: [0, 0, 0],
            rotationY: 0,
            scale: opts.scale || 0.44,
            mode: 'espresso',
            interactive: Boolean(opts.app?.renderer),
            soundEnabled: false,
            showPlinth: false,
            showEspressoCup: true,
            domElement: opts.app?.renderer?.domElement || null,
            camera: opts.app?.camera || null,
            renderer: opts.app?.renderer || null,
            env: opts.env || null
          });
          g.userData.espressoInstance = em;
          g.userData.loadedSourceUrl = 'CyberSteamPunk/EspressoMachine.js';
          g.userData.updateFn = (dt) => em.update?.(dt);
          g.userData.disposeFn = () => em.dispose?.();
        }
      }
    });

    // 9. Articulated Human Figure (multi-instance)
    AC.register({
      id: 'human_figure',
      name: 'Articulated Human Rig (human)',
      category: 'external-app',
      attachment: 'floor',
      seatable: true,
      sourceType: 'external-app',
      sourceUrl: 'human/src/Human.js',
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        const mods = [
          ['SquircleSurface', 'human/src/SquircleSurface.js'],
          ['HumanPresets', 'human/src/HumanPresets.js'],
          ['HeadBuilder', 'human/src/HeadBuilder.js'],
          ['TorsoBuilder', 'human/src/TorsoBuilder.js'],
          ['HandBuilder', 'human/src/HandBuilder.js'],
          ['FootBuilder', 'human/src/FootBuilder.js'],
          ['RigAdapter', 'human/src/RigAdapter.js'],
          ['HumanHistory', 'human/src/HumanHistory.js'],
          ['RotationGizmo', 'human/src/RotationGizmo.js'],
          ['FBXExplorer', 'human/src/FBXExplorer.js'],
          ['HumanUI', 'human/src/HumanUI.js'],
          ['Human', 'human/src/Human.js']
        ];
        for (const [gn, rel] of mods) {
          await ThreeJSLoader.loadGlobal(gn, resolve(rel), { optional: true });
        }
        if (typeof globalThis.Human !== 'undefined') {
          const h = new globalThis.Human({
            THREE: ctx.THREE,
            viewerMode: true,
            selectedJoint: null,
            position: { x: 0, y: 0, z: 0 },
            orientation: { x: 0, y: 0, z: 0 },
            scale: opts.scale || 1.0,
            pose: opts.pose || 'contrapposto',
            shapeOptions: {
              highlightSelectedLimb: true,
              showJointSpheres: true,
              groundSnap: true,
              materialPreset: opts.materialPreset || 'bronze'
            }
          });
          h.loader = opts.app || null;
          h._resolveAssetUrl = resolve;
          h.buildInto(ctx.THREE, g);
          g.userData.humanInstance = h;
          g.userData.loadedSourceUrl = 'human/src/Human.js';
          g.userData.disposeFn = () => h.destroy?.();
        }
      }
    });

    // 10. Hypoid Differential Gears Assembly
    AC.register({
      id: 'hypoid_gears',
      name: 'Hypoid Differential Gears (Gears)',
      category: 'external-app',
      attachment: 'tabletop',
      seatable: true,
      sourceType: 'external-app',
      sourceUrl: 'PleasureAndPain/src/GearsExhibit.js',
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        await ThreeJSLoader.loadGlobal('GearsExhibit', resolve('PleasureAndPain/src/GearsExhibit.js'), { optional: true });
        if (typeof globalThis.GearsExhibit !== 'undefined' && opts.app) {
          const mockHost = {
            workshopScene: {
              root: g,
              getGearsMountPoint: () => ({ x: 0, y: 0, z: 0, rotY: 0, width: 0.96, depth: 0.96 }),
              resizeGearsPlinth: () => {}
            }
          };
          const ex = new globalThis.GearsExhibit(opts.app, mockHost);
          await ex.mount();
          if (ex.mountGroup) {
            ex.mountGroup.position.set(0, 0, 0);
            ex.mountGroup.rotation.set(0, 0, 0);
          }
          g.userData.gearsExhibit = ex;
          g.userData.loadedSourceUrl = 'PleasureAndPain/src/GearsExhibit.js';
          g.userData.updateFn = (dt) => ex.step?.(dt);
          g.userData.disposeFn = () => ex.destroy?.();
        }
      }
    });

    // 11. DJ-Tech MIX-101 3D Controller
    AC.register({
      id: 'mix101_midi',
      name: 'DJ-Tech MIX-101 Controller (DjController)',
      category: 'external-app',
      attachment: 'tabletop',
      seatable: true,
      sourceType: 'external-app',
      sourceUrl: 'DjController/src/DjController.js',
      isAsync: true,
      async buildAsync(ctx, g, opts = {}) {
        await ThreeJSLoader.loadGlobal('PlaneDrag3D', resolve('Library/PlaneDrag3D.js'), { optional: true });
        await ThreeJSLoader.loadGlobal('DjController', resolve('DjController/src/DjController.js'), { optional: true });
        if (typeof globalThis.DjController?.mountInto === 'function') {
          const dj = globalThis.DjController.mountInto(ctx.THREE, g, {
            position: [0, 0, 0],
            scale: opts.scale || 0.018,
            mode: '3d',
            midiEnabled: false,
            env: opts.env || null
          });
          g.userData.djInstance = dj;
          g.userData.loadedSourceUrl = 'DjController/src/DjController.js';
          g.userData.disposeFn = () => dj.destroyEmbedded?.();
        }
      }
    });
  }
}

globalThis.ExternalAssetAdapters = ExternalAssetAdapters;
if (typeof window !== 'undefined') window.ExternalAssetAdapters = ExternalAssetAdapters;
if (typeof module !== 'undefined' && module.exports) module.exports = ExternalAssetAdapters;