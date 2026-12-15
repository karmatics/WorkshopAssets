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
      const tagAndCap = (g, inst, caps) => {
        if (typeof globalThis.ScenePropKit === 'undefined') return;
        globalThis.ScenePropKit.tagInteractiveControls(g, inst);
        globalThis.ScenePropKit.setCapabilities(g, caps);
      };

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
            'Assets/models/officechair.glb', 'WorkshopAssets/officechair.glb', 'Workshop/officechair.glb'
          ]);
          if (!hit) return;
          const rawBox = new THREE.Box3().setFromObject(hit.scene);
          const rSz = rawBox.getSize(new THREE.Vector3());
          const rx = (rSz.y < rSz.z * 0.65 && rSz.y < rSz.x * 0.65) ? -90 : 0;
          const { wrap, autoScale } = ExternalAssetAdapters._normalizeModel(THREE, hit.scene, opts.targetHeight || 1.26, 'floor', [rx, 0, 0]);
          g.add(wrap);
          g.userData.loadedSourceUrl = hit.url;
          g.userData.autoScale = autoScale;
          globalThis.MaterialStudio3D?.snapshotOriginals?.(g);
          tagAndCap(g, null, { midiTarget: 'chair' });
        }
      });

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
            'Assets/models/guitar.glb', 'WorkshopAssets/guitar.glb', 'Workshop/guitar.glb'
          ]);
          if (!hit) return;
          const rawBox = new THREE.Box3().setFromObject(hit.scene);
          const rSz = rawBox.getSize(new THREE.Vector3());
          let rotDeg = [0, 0, 5];
          if (rSz.z > rSz.y * 1.35 && rSz.z >= rSz.x) rotDeg = [-90, 0, 5];
          else if (rSz.x > rSz.y * 1.35 && rSz.x > rSz.z) rotDeg = [0, 0, 95];
          const { wrap, autoScale } = ExternalAssetAdapters._normalizeModel(THREE, hit.scene, opts.targetHeight || 1.02, 'wall', rotDeg);
          g.add(wrap);
          g.userData.loadedSourceUrl = hit.url;
          g.userData.autoScale = autoScale;
          globalThis.MaterialStudio3D?.snapshotOriginals?.(g);
        }
      });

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
            g.userData.micInstance = mic;
            g.userData.loadedSourceUrl = mic.inspectionReport?.url || 'Assets/models/microphone.glb';
            g.userData.updateFn = (dt) => mic.update(dt);
            g.userData.disposeFn = () => mic.destroy();
            tagAndCap(g, mic, {
              midiTarget: 'object',
              cameraHint: { dir: [0.35, 0.28, 0.90], distance: 0.50, targetOffset: [0, 0.14, 0] },
              contextActions: [{ label: '💬 Dictate', onClick: () => { mic.openDialog(opts.env); mic.toggleListening(); } }]
            });
          }
        }
      });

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
              position: [0, 0, 0], rotationY: 0, materials: ctx.materials,
              edgeMaterial: ctx.edgeMaterials?.subtleDark, enabled: true
            });
            g.userData.luxoInstance = lamp;
            g.userData.loadedSourceUrl = 'Library/LuxoLamp3D.js';
            g.userData.disposeFn = () => lamp.dispose();
            if (typeof globalThis.WorkshopPropsAndPlants?.configureLuxoCapabilities === 'function') {
              globalThis.WorkshopPropsAndPlants.configureLuxoCapabilities({
                THREE, scene: opts.app?.scene, app: opts.app, root: opts.root || g,
                luxoLamp: lamp, _luxoRig: lamp.getRig(), _deskLampOn: true,
                _getInteractor: () => opts.getInteractor?.() || opts.interactor || null,
                poseLuxoLamp: (p) => lamp.pose(p),
                solveLuxoIK: (t, o) => lamp.solveIK(t, o),
                setDeskLampOn: (on) => lamp.setOn(on)
              }, lamp, g);
            }
          } else {
            ctx.cyl(g, 0.11, 0.12, 0.025, 20, 'crateRed', [0, 0.0125, 0]);
            ctx.box(g, 0.025, 0.26, 0.025, 'crateRed', [0, 0.15, -0.02], [0.28, 0, 0]);
            ctx.box(g, 0.022, 0.24, 0.022, 'crateRed', [0, 0.34, 0.04], [-0.48, 0, 0]);
            ctx.cyl(g, 0.035, 0.085, 0.11, 18, 'crateRed', [0, 0.36, 0.15], [0.95, 0, 0]);
            ctx.sphere(g, 0.026, 'accentAmber', [0, 0.33, 0.19], { noEdge: true });
          }
        }
      });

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
              position: [0, 0, 0], rotY: 0, scale: opts.scale || 0.10, env: opts.env || null,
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
            tagAndCap(g, tc, {
              midiTarget: 'teacup',
              midiLabel: '🎛️ MIDI Cup',
              midiSocket: opts.midiSocket || (opts.instanceId === 'desk_right_mug' ? 'desk_right_wing' : 'operator_desk'),
              cameraHint: { dir: [0.55, 0.52, 0.75], distance: 0.42, targetOffset: [0, 0.04, 0] },
              contextTitle: `☕ ${tc.title}`,
              contextActions: [{ label: '☕ Cup Controls', onClick: () => tc.openControlsDialog(opts.env) }]
            });
          }
        }
      });

      AC.register({
        id: 'holo_stand',
        name: 'Steampunk Hologram Stand (Tree / DNA / Jack-o-Lantern)',
        category: 'external-app',
        attachment: 'floor',
        seatable: true,
        sourceType: 'external-app',
        sourceUrl: 'HoloStand/src/HoloProjectorStand.js',
        isAsync: true,
        async buildAsync(ctx, g, opts = {}) {
          await ThreeJSLoader.loadGlobal('HoloProjectorStand', resolve('HoloStand/src/HoloProjectorStand.js'), { optional: true });
          if (typeof globalThis.HoloProjectorStand?.mountInto === 'function') {
            const stand = globalThis.HoloProjectorStand.mountInto(opts.app || { THREE: ctx.THREE }, g, {
              position: [0, 0, 0],
              rotationY: 0,
              scale: opts.scale || 1.06,
              enabled: opts.enabled !== undefined ? opts.enabled : true,
              floorStandHeight: opts.floorStandHeight !== undefined ? opts.floorStandHeight : 0.36,
              exhibit: opts.exhibit || 'tree',
              interactive: Boolean(opts.app?.renderer),
              domElement: opts.app?.renderer?.domElement || null,
              camera: opts.app?.camera || null,
              renderer: opts.app?.renderer || null,
              env: opts.env || null
            });
            g.userData.holoStandInstance = stand;
            g.userData.holoTreeInstance = stand;
            g.userData.loadedSourceUrl = 'HoloStand/src/HoloProjectorStand.js';
            g.userData.updateFn = (dt) => stand.update?.(dt);
            g.userData.disposeFn = () => stand.dispose?.();
            tagAndCap(g, stand, {
              midiTarget: 'tree',
              midiLabel: '🎛️ MIDI Holo',
              openSettings: () => stand.openActiveControls(opts.env || null),
              captureControlState: () => stand.captureControlState(),
              didControlConsumeClick: (prev) => stand.didControlConsumeClick(prev),
              contextActions: [
                { label: '🎄 Tree', onClick: () => stand.setExhibit('tree') },
                { label: '🧬 DNA', onClick: () => stand.setExhibit('dna') },
                { label: '🎃 Pumpkin', onClick: () => stand.setExhibit('pumpkin') },
                { label: '⚡ Power', onClick: () => stand.toggle() },
                { label: '✨ FX', onClick: () => stand.triggerEffect() },
                { label: '⚙ Settings', onClick: () => stand.openActiveControls(opts.env || null) }
              ]
            });
          }
        }
      });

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
              position: [0, 0, 0], rotationY: 0, scale: opts.scale || 1.06,
              enabled: opts.enabled !== undefined ? opts.enabled : true,
              projectorVisible: true, floorStandHeight: 0.36,
              interactive: Boolean(opts.app?.renderer),
              domElement: opts.app?.renderer?.domElement || null,
              camera: opts.app?.camera || null, renderer: opts.app?.renderer || null,
              params: { analogFlicker: 0.36, holoMix: 0.65 }
            });
            g.userData.holoTreeInstance = tree;
            g.userData.loadedSourceUrl = 'ChristmasTree/src/HoloChristmasTree.js';
            g.userData.updateFn = (dt) => tree.update?.(dt);
            g.userData.disposeFn = () => tree.dispose?.();
            tagAndCap(g, tree, {
              midiTarget: 'tree',
              midiLabel: '🎛️ MIDI Tree',
              captureControlState: () => ({ enabled: Boolean(tree.enabled) }),
              didControlConsumeClick: (prev) => Boolean(prev && Boolean(tree.enabled) !== prev.enabled),
              contextActions: [
                { label: '🎄 Power On/Off', onClick: () => tree.setEnabled?.(!tree.enabled) }
              ]
            });
          }
        }
      });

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
              position: [0, 0, 0], rotationY: 0, scale: opts.scale || 1.0,
              enabled: true, openingWidth: 1.06, openingHeight: 0.98, depth: 0.50,
              showStoneSurround: true, controlPodVisible: true,
              interactive: Boolean(opts.app?.renderer),
              domElement: opts.app?.renderer?.domElement || null,
              camera: opts.app?.camera || null, renderer: opts.app?.renderer || null,
              env: opts.env || null
            });
            g.userData.holoFireplaceInstance = fp;
            g.userData.loadedSourceUrl = 'Fireplace/src/HoloFireplace.js';
            g.userData.updateFn = (dt) => fp.update?.(dt);
            g.userData.disposeFn = () => fp.dispose?.();
            tagAndCap(g, fp, {
              midiTarget: 'fireplace',
              midiLabel: '🎛️ MIDI Fire',
              captureControlState: () => ({ enabled: Boolean(fp.enabled) }),
              didControlConsumeClick: (prev) => Boolean(prev && Boolean(fp.enabled) !== prev.enabled),
              contextActions: [
                { label: '🔥 Fire On/Off', onClick: () => fp.setEnabled?.(!fp.enabled) }
              ]
            });
          }
        }
      });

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
              position: [0, 0, 0], rotationY: 0, scale: opts.scale || 0.44,
              mode: 'espresso', interactive: Boolean(opts.app?.renderer),
              soundEnabled: false, showPlinth: false, showEspressoCup: true,
              domElement: opts.app?.renderer?.domElement || null,
              camera: opts.app?.camera || null, renderer: opts.app?.renderer || null,
              env: opts.env || null
            });
            g.userData.espressoInstance = em;
            g.userData.loadedSourceUrl = 'CyberSteamPunk/EspressoMachine.js';
            g.userData.updateFn = (dt) => em.update?.(dt);
            g.userData.disposeFn = () => em.dispose?.();
            tagAndCap(g, em, {
              midiTarget: 'espresso',
              midiLabel: '🎛️ MIDI Café',
              captureControlState: () => ({ brewing: Boolean(em.brewing || em.isBrewing || em.steaming) }),
              didControlConsumeClick: (prev) => Boolean(prev && Boolean(em.brewing || em.isBrewing || em.steaming) !== prev.brewing),
              contextActions: [
                { label: '☕ Brew / Steam', onClick: () => (em.triggerBrew?.() || em.toggleBrew?.()) }
              ]
            });
          }
        }
      });

      AC.register({
        id: 'pleasure_and_pain',
        name: 'Pleasure & Pain Neural Machine',
        category: 'external-app',
        attachment: 'floor',
        seatable: true,
        sourceType: 'external-app',
        sourceUrl: 'PleasureAndPain/src/PleasureAndPain.js',
        isAsync: true,
        async buildAsync(ctx, g, opts = {}) {
          if (typeof globalThis.Simple3dShapes === 'undefined') {
            await ThreeJSLoader.loadScript(resolve('PleasureAndPain/src/Simple3dShapes.js'));
          } else if (typeof globalThis.Simple3dShapes.createBulb !== 'function') {
            const res = await fetch(resolve('PleasureAndPain/src/Simple3dShapes.js'));
            if (res.ok) {
              const PpShapes = new Function('module', 'exports', (await res.text()) + '\nreturn Simple3dShapes;')({}, {});
              if (PpShapes) ['createBulb', 'createButton', 'alignGroup', '_getBulbGlowTexture'].forEach((k) => { if (PpShapes[k]) globalThis.Simple3dShapes[k] = PpShapes[k]; });
            }
          }
          const deps = [
            ['NeuronGrid', 'PleasureAndPain/src/NeuronGrid.js'],
            ['ExternalDeviceManager', 'PleasureAndPain/src/ExternalDeviceManager.js'],
            ['GridWalker', 'PleasureAndPain/src/GridWalker.js'],
            ['FeedbackWave', 'PleasureAndPain/src/FeedbackWave.js'],
            ['FluidReservoirs', 'PleasureAndPain/src/FluidReservoirs.js'],
            ['DroneCamMonitor', 'PleasureAndPain/src/DroneCamMonitor.js'],
            ['WorkshopFlyIn', 'PleasureAndPain/src/WorkshopFlyIn.js'],
            ['AutoTrainer', 'PleasureAndPain/src/AutoTrainer.js'],
            ['AnalogConsole3D', 'PleasureAndPain/src/AnalogConsole3D.js'],
            ['PropStudio', 'PleasureAndPain/src/PropStudio.js'],
            ['LLMBridge', 'PleasureAndPain/src/LLMBridge.js'],
            ['PleasureAndPain', 'PleasureAndPain/src/PleasureAndPain.js']
          ];
          for (const [gn, rel] of deps) await ThreeJSLoader.loadGlobal(gn, resolve(rel), { optional: true });
          if (typeof globalThis.PleasureAndPain !== 'undefined' && opts.app) {
            const pp = new globalThis.PleasureAndPain();
            pp.mountInto(opts.app, g, {
              pos: [0, 0.52, 0], scale: opts.scale || 0.42,
              includeConsole: Boolean(opts.includeConsole), installOscillation: false
            });
            g.userData.pleasurePainInstance = pp;
            g.userData.loadedSourceUrl = 'PleasureAndPain/src/PleasureAndPain.js';
            g.userData.updateFn = () => pp._updateAnimations?.();
            g.userData.disposeFn = () => pp.unmountEmbedded?.();
            tagAndCap(g, pp, {
              midiTarget: 'machine',
              midiLabel: '🎛️ MIDI Rig',
              contextActions: [
                { label: '⚡ Fire', onClick: () => pp.triggerHighlightSequence?.() },
                { label: '👍', onClick: () => pp.rewardPunish?.(true) },
                { label: '👎', onClick: () => pp.rewardPunish?.(false) }
              ]
            });
          }
        }
      });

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
            ['SquircleSurface', 'human/src/SquircleSurface.js'], ['HumanPresets', 'human/src/HumanPresets.js'],
            ['HeadBuilder', 'human/src/HeadBuilder.js'], ['TorsoBuilder', 'human/src/TorsoBuilder.js'],
            ['HandBuilder', 'human/src/HandBuilder.js'], ['FootBuilder', 'human/src/FootBuilder.js'],
            ['RigAdapter', 'human/src/RigAdapter.js'], ['HumanHistory', 'human/src/HumanHistory.js'],
            ['RotationGizmo', 'human/src/RotationGizmo.js'], ['FBXExplorer', 'human/src/FBXExplorer.js'],
            ['HumanUI', 'human/src/HumanUI.js'], ['Human', 'human/src/Human.js']
          ];
          for (const [gn, rel] of mods) await ThreeJSLoader.loadGlobal(gn, resolve(rel), { optional: true });
          if (typeof globalThis.Human !== 'undefined') {
            const h = new globalThis.Human({
              THREE: ctx.THREE, viewerMode: true, selectedJoint: null,
              position: { x: 0, y: 0, z: 0 }, orientation: { x: 0, y: 0, z: 0 },
              scale: opts.scale || 1.0, pose: opts.pose || 'contrapposto',
              shapeOptions: { highlightSelectedLimb: true, showJointSpheres: true, groundSnap: true, materialPreset: opts.materialPreset || 'bronze' }
            });
            h.loader = opts.app || null;
            h._resolveAssetUrl = resolve;
            h.buildInto(ctx.THREE, g);
            if (opts.app?.renderer) {
              h.attachEditor({
                THREE: ctx.THREE, scene: opts.app.scene, camera: opts.app.camera,
                renderer: opts.app.renderer, controls: opts.app.controls, domElement: opts.app.renderer.domElement,
                openUI: false, selectedJoint: null
              });
              h.deselectJoint();
            }
            g.userData.humanInstance = h;
            g.userData.loadedSourceUrl = 'human/src/Human.js';
            g.userData.disposeFn = () => h.destroy?.();
            const R2D = 180 / Math.PI;
            tagAndCap(g, h, {
              midiTarget: 'human',
              onTransformChanged: () => {
                h.transformOptions.position = { x: g.position.x, y: g.position.y, z: g.position.z };
                h.transformOptions.orientation = { x: g.rotation.x * R2D, y: g.rotation.y * R2D, z: g.rotation.z * R2D };
                h.gizmo?.refresh?.();
              },
              onSelect: (frontHit, e, interactor) => {
                let jName = typeof frontHit.object.userData?.pickJointFn === 'function'
                  ? frontHit.object.userData.pickJointFn(frontHit)
                  : frontHit.object.userData?.jointName;
                if (!jName || !h.joints?.[jName]) jName = h.selectedJoint || 'rightShoulder';
                interactor.detachManipulator();
                interactor.selectedObject = g;
                h.selectJoint(jName);
                interactor.showContextBar({
                  title: `🧍 Human [${jName}]`,
                  onZoom: () => interactor.onFlyTo?.(g),
                  extras: [
                    { label: '✥ Move/Rotate Body', onClick: () => { h.deselectJoint?.(); interactor.attachManipulator(g, { groundY: 0, hitPoint: frontHit.point, allowScale: false }); } },
                    { label: '💃 Dance', onClick: () => h.toggleFigureDance?.() }
                  ]
                });
                return true;
              }
            });
          }
        }
      });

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
            if (ex.mountGroup) { ex.mountGroup.position.set(0, 0, 0); ex.mountGroup.rotation.set(0, 0, 0); }
            g.userData.gearsExhibit = ex;
            g.userData.loadedSourceUrl = 'PleasureAndPain/src/GearsExhibit.js';
            g.userData.updateFn = (dt) => ex.step?.(dt);
            g.userData.disposeFn = () => ex.destroy?.();
            tagAndCap(g, ex.gearsInstance, {
              midiTarget: 'gears',
              zoomLabel: '🔍 Zoom to Teeth',
              onZoom: () => ex.zoomToMeshingTeeth(),
              contextActions: [{ label: '⚙ Tune', onClick: () => ex.openSettingsDialog() }]
            });
          }
        }
      });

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
              position: [0, 0, 0], scale: opts.scale || 0.018, mode: '3d', midiEnabled: false, env: opts.env || null
            });
            g.userData.djInstance = dj;
            g.userData.loadedSourceUrl = 'DjController/src/DjController.js';
            g.userData.disposeFn = () => dj.destroyEmbedded?.();
            tagAndCap(g, dj, {});
          }
        }
      });

      ExternalAssetAdapters._registerPiano3D(AC, resolve, tagAndCap);
    }

  static _registerPiano3D(AC, resolve, tagAndCap) {
          AC.register({
            id: 'piano_midi_controller',
            name: 'iCON iKeyboard X MIDI Panel (PianoMidiController)',
            category: 'external-app',
            attachment: 'tabletop',
            seatable: true,
            sourceType: 'external-app',
            sourceUrl: 'PianoMidiController/PianoMidiController.js',
            isAsync: true,
            async buildAsync(ctx, g, opts = {}) {
              const deps = [
                ['MidiInputHandler', 'Library/MidiInputHandler.js'],
                ['MidiControlBridge', 'Library/MidiControlBridge.js'],
                ['ControlPanelModel', 'PianoMidiController/ControlPanelModel.js'],
                ['ControlPanelSvgRenderer', 'PianoMidiController/ControlPanelSvgRenderer.js'],
                ['ControlPanel3DBuilder', 'PianoMidiController/ControlPanel3DBuilder.js'],
                ['PianoMidiController', 'PianoMidiController/PianoMidiController.js']
              ];
              for (const [gn, rel] of deps) {
                await ThreeJSLoader.loadGlobal(gn, resolve(rel), { optional: true });
              }
              if (typeof globalThis.PianoMidiController === 'function') {
                const pmc = new globalThis.PianoMidiController({ finishPreset: opts.finishPreset || 'classic' });
                const built = pmc.buildInto(ctx.THREE, g, { skipPropRegister: true });
                pmc.initMidiBridge({ autoEnable: Boolean(opts.midiEnabled) }).catch(() => {});
                g.userData.pianoMidiCtrl = pmc;
                g.userData.loadedSourceUrl = 'PianoMidiController/PianoMidiController.js';
                g.userData.disposeFn = () => pmc.destroy?.();
                tagAndCap(g, pmc, {
                  contextTitle: '🎛️ iCON iKeyboard X Panel',
                  contextActions: [
                    { label: '🪄 Guided Learn', onClick: () => pmc.openMidiLearnWizard?.() }
                  ]
                });
                void built;
              }
            }
          });

          AC.register({
            id: 'studio_monitor_3d',
            name: 'Walnut & Aluminum Studio Monitor (GlowTunes TV)',
            category: 'external-app',
            attachment: 'tabletop',
            seatable: true,
            sourceType: 'external-app',
            sourceUrl: 'WorkshopAssets/StudioMonitor3D.js',
            isAsync: true,
            async buildAsync(ctx, g, opts = {}) {
              await ThreeJSLoader.loadGlobal('StudioMonitor3D', resolve('WorkshopAssets/StudioMonitor3D.js'), { optional: true });
              if (typeof globalThis.StudioMonitor3D?.mountInto === 'function') {
                const mon = globalThis.StudioMonitor3D.mountInto(opts.app || { THREE: ctx.THREE }, g, {
                  position: [0, 0, 0],
                  rotationY: 0,
                  screenW: opts.screenW || 0.66,
                  screenH: opts.screenH || 0.37,
                  standH: opts.standH || 0.14,
                  bigScale: opts.bigScale || 3.25,
                  bigLiftY: opts.bigLiftY !== undefined ? opts.bigLiftY : 0.42,
                  bigForwardZ: opts.bigForwardZ !== undefined ? opts.bigForwardZ : 0.62,
                  title: opts.title || 'GLOWTUNES STUDIO',
                  subtitle: opts.subtitle || 'Click 📺 YouTube on TV or 🔍 Big TV to expand!'
                });
                g.userData.monitorInstance = mon;
                g.userData.loadedSourceUrl = 'WorkshopAssets/StudioMonitor3D.js';
                g.userData.updateFn = (dt) => mon.update(dt);
                g.userData.disposeFn = () => mon.dispose();
                tagAndCap(g, mon, {
                  cameraHint: { dir: [0.08, 0.16, 0.98], distance: 1.05, targetOffset: [0, 0.32, 0] },
                  contextTitle: '🖥️ Studio OLED Monitor',
                  contextActions: [
                    { label: '🔍 Big / Small TV', onClick: () => mon.toggleBigMode() },
                    { label: '📺 YouTube on TV', onClick: () => opts.onMonitorMode?.() || opts.onPlayAlong?.() },
                    { label: '🎵 Piano Studio', onClick: () => opts.onPlayAlong?.() },
                    { label: '🌌 Stage Mode', onClick: () => opts.onStageMode?.() }
                  ]
                });
              }
            }
          });

          AC.register({
            id: 'electronic_piano_3d',
            name: 'Walnut Wood Studio Keyboard (Piano3D)',
            category: 'external-app',
            attachment: 'tabletop',
            seatable: true,
            sourceType: 'external-app',
            sourceUrl: 'Piano3D/src/Piano3DAsset.js',
            isAsync: true,
            async buildAsync(ctx, g, opts = {}) {
              const deps = [
                ['GeometryUtils3d', 'AardvarkPlaylist/piano3d/utils/GeometryUtils3d.js'],
                ['KeyGeometry', 'AardvarkPlaylist/piano3d/KeyGeometry.js'],
                ['KeyVisuals', 'AardvarkPlaylist/piano3d/KeyVisuals.js'],
                ['MidiInputHandler', 'Library/MidiInputHandler.js'],
                ['MidiControlBridge', 'Library/MidiControlBridge.js'],
                ['ControlPanelModel', 'PianoMidiController/ControlPanelModel.js'],
                ['ControlPanelSvgRenderer', 'PianoMidiController/ControlPanelSvgRenderer.js'],
                ['ControlPanel3DBuilder', 'PianoMidiController/ControlPanel3DBuilder.js'],
                ['KeyboardCase3D', 'Piano3D/src/KeyboardCase3D.js'],
                ['HologramProjector3D', 'Piano3D/src/HologramProjector3D.js'],
                ['GlbQueryTools', 'Piano3D/src/GlbQueryTools.js'],
                ['GlbInspectorKit', 'Library/GlbInspectorKit.js'],
                ['FallingNotes3D', 'Piano3D/src/FallingNotes3D.js'],
                ['PianoEffects3D', 'Piano3D/src/PianoEffects3D.js'],
                ['GlowTunesBridge', 'Piano3D/src/GlowTunesBridge.js'],
                ['PianoPerformanceKit', 'Library/PianoPerformanceKit.js'],
                ['Piano3DAsset', 'Piano3D/src/Piano3DAsset.js']
              ];
              for (const [gn, rel] of deps) {
                await ThreeJSLoader.loadGlobal(gn, resolve(rel), { optional: true });
              }
              if (typeof globalThis.Piano3DAsset?.mountInto === 'function') {
                const piano = globalThis.Piano3DAsset.mountInto(opts.app || { THREE: ctx.THREE }, g, {
                  position: [0, 0, 0],
                  rotationY: 0,
                  caseStyle: opts.caseStyle || 'wood',
                  midiPanelStyle: opts.midiPanelStyle || 'walnut-clean',
                  showLegs: Boolean(opts.showLegs),
                  rainbowKeys: opts.rainbowKeys !== undefined ? opts.rainbowKeys : 'pastel',
                  targetWidth: opts.targetWidth || 0.88,
                  whiteKeyHeight: opts.whiteKeyHeight !== undefined ? opts.whiteKeyHeight : 0.72,
                  minMidi: opts.minMidi !== undefined ? opts.minMidi : 36,
                  maxMidi: opts.maxMidi !== undefined ? opts.maxMidi : 84
                });
                if (piano.midiPanelStyle && piano.midiPanelStyle !== 'none') {
                  piano.ensurePanelMidiBridge?.().catch(() => {});
                  piano.setupMidiKeyInput?.().catch(() => {});
                }
                g.userData.pianoInstance = piano;
                g.userData.loadedSourceUrl = 'Piano3D/src/Piano3DAsset.js';
                g.userData.updateFn = (dt) => piano.update(dt);
                g.userData.disposeFn = () => piano.dispose();
                tagAndCap(g, piano, {
                  midiTarget: 'piano',
                  midiLabel: '🎹 MIDI Keyboard',
                  cameraHint: { dir: [0.35, 0.45, 0.82], distance: 1.35, targetOffset: [0, 0.32, 0] },
                  contextTitle: '🎹 Walnut Wood Keyboard',
                  contextActions: [
                    { label: '🎵 Piano Studio', onClick: () => piano.openStudioDialog?.(opts.env || null, 'playlists') },
                    { label: '🖥️ TV Mode', onClick: () => piano.openGlowTunesDialog?.(opts.env || null, 'monitor') },
                    { label: '🌌 Stage Mode', onClick: () => piano.openGlowTunesDialog?.(opts.env || null, 'stage') },
                    { label: '🎛️ Panel 2D', onClick: () => piano.openPanel2DOverlay?.(opts.env || null) },
                    { label: '🪄 MIDI Learn', onClick: () => piano.openPanelMidiLearnWizard?.(opts.env || null) },
                    { label: '🎹 Demo', onClick: () => piano.playDemo() },
                    { label: '⚙ 3D Settings', onClick: () => piano.openStudioDialog?.(opts.env || null, 'piano3d') }
                  ]
                });
              }
            }
          });
        }
}

globalThis.ExternalAssetAdapters = ExternalAssetAdapters;
if (typeof window !== 'undefined') window.ExternalAssetAdapters = ExternalAssetAdapters;
if (typeof module !== 'undefined' && module.exports) module.exports = ExternalAssetAdapters;