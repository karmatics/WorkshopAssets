// ============================================================================
// WorkshopAssets - Standalone Asset Catalog & Interactive 3D Showcase
// Houses Workshop materials, furniture, props, plants, Tesla FX, GLB props,
// Microphone, and MIDI Surface/Router, powered by shared Library/ interactor.
// ============================================================================
class WorkshopAssets {

  constructor() {
      this.app = null;
      this.rootGroup = null;
      this.meshes = [];
      this.edgeLines = [];
      this.grid = null;
      this.interactor = null;
      this._materials = null;
      this._edgeMaterials = null;
      this._camFlyAnim = null;
      this._lastMs = 0;
      this._presetKey = 'calibration_block';
      this._categoryFilter = 'all';
      this._showOriginHelper = true;
      this._boundingBoxOnly = false;
      this._loadToken = 0;
      this._originHelperGroup = null;
      this._activeAssetGroup = null;
      this._metaEl = null;
      this._assetSelectEl = null;
    }
  static getCatalog(category = 'all') {
      if (typeof AssetCatalog !== 'undefined') {
        return AssetCatalog.list(category).map((a) => ({
          id: a.id,
          label: a.name,
          category: a.category,
          attachment: a.attachment,
          seatable: a.seatable,
          isLegacyGroup: a.isLegacyGroup
        }));
      }
      return [{ id: 'workbench', label: '🛠️ Workbench & Calibration Block' }];
    }

  _createBuilderContext(THREE, targetGroup) {
      const pal = this._materials
        ? { materials: this._materials, edgeMaterials: this._edgeMaterials }
        : (typeof WorkshopMaterials !== 'undefined' ? WorkshopMaterials.createPalette(THREE) : null);
      if (pal) {
        this._materials = pal.materials;
        this._edgeMaterials = pal.edgeMaterials;
      }

      const baseCtx = typeof AssetCatalog !== 'undefined'
        ? AssetCatalog.createBuildContext(THREE, {
            materials: this._materials,
            edgeMaterials: this._edgeMaterials,
            meshes: this.meshes,
            edgeLines: this.edgeLines
          })
        : { THREE, materials: this._materials || {}, edgeMaterials: this._edgeMaterials || {} };

      return {
        ...baseCtx,
        scene: this.app?.scene || null,
        lights: [],
        _materials: baseCtx.materials,
        _edgeMaterials: baseCtx.edgeMaterials,
        _hangingSprites: [],
        _renderMode: 'shaded-edges',
        groups: {
          floor: targetGroup,
          backWall: targetGroup,
          leftWall: targetGroup,
          rightWall: targetGroup,
          frontWall: targetGroup,
          ceiling: targetGroup,
          furniture: targetGroup,
          quirkyProps: targetGroup,
          plants: targetGroup,
          machineCradle: targetGroup
        },
        _addPart: baseCtx.addPart,
        _box: baseCtx.box,
        _cyl: baseCtx.cyl,
        _buildLuxoLamp: () => null,
        getGearsMountPoint: () => ({ id: 'gears_exhibit_plinth', x: 0, y: 0.86, z: 0, rotY: 0, width: 0.96, depth: 0.96 }),
        getMountPoints: () => ({ 'floor-pedestal': { surfacePos: [0, 0, 0], cradleHeight: 0.52 } }),
        setRenderMode: () => {}
      };
    }

  _clearShowcase() {
      if (this._activeAssetGroup?.userData?.disposeFn) {
        try { this._activeAssetGroup.userData.disposeFn(); } catch (e) {}
      }
      if (this._originHelperGroup?.parent) {
        this._originHelperGroup.parent.remove(this._originHelperGroup);
        this._originHelperGroup.traverse((n) => {
          if (n.geometry) try { n.geometry.dispose(); } catch (e) {}
          if (n.material) try { n.material.dispose(); } catch (e) {}
        });
        this._originHelperGroup = null;
      }
      if (!this.rootGroup) return;
      while (this.rootGroup.children.length > 0) {
        const ch = this.rootGroup.children[0];
        this.rootGroup.remove(ch);
        ch.traverse((n) => {
          if (n.geometry) try { n.geometry.dispose(); } catch (e) {}
        });
      }
      this._activeAssetGroup = null;
      this.meshes = [];
      this.edgeLines = [];
    }

  async loadShowcase(presetId = 'calibration_block') {
      this._presetKey = presetId;
      const token = ++this._loadToken;
      const THREE = this.app?.THREE;
      if (!THREE || !this.rootGroup) return;

      this.interactor?.detachManipulator();
      this._clearShowcase();
      this.rootGroup.position.set(0, 0, 0);

      if (typeof globalThis.SupportSurface3D !== 'undefined') {
        const reg = globalThis.SupportSurface3D.shared;
        reg.THREE = THREE;
        reg.clearByOwner('workshop_assets');
        reg.registerSurface({
          id: 'assets_floor',
          label: 'Studio Floor',
          owner: 'workshop_assets',
          topY: 0,
          minX: -6, maxX: 6, minZ: -6, maxZ: 6,
          isFloor: true,
          priority: -10
        });
      }

      const meta = typeof AssetCatalog !== 'undefined' ? AssetCatalog.get(presetId) : null;
      if (meta && !meta.isLegacyGroup) {
        if (meta.isAsync && this._feedback) {
          this._feedback.textContent = `Loading ${meta.name}...`;
        }
        const ctx = this._createBuilderContext(THREE, this.rootGroup);
        const assetGrp = meta.isAsync
          ? await AssetCatalog.buildAssetAsync(THREE, presetId, {
              ctx, app: this.app, env: this.env, surfaceOwner: 'workshop_assets'
            })
          : AssetCatalog.buildAsset(THREE, presetId, {
              ctx, surfaceOwner: 'workshop_assets'
            });

        if (this._loadToken !== token || !this.rootGroup) {
          assetGrp?.userData?.disposeFn?.();
          return;
        }

        if (assetGrp) {
          this.rootGroup.add(assetGrp);
          this._activeAssetGroup = assetGrp;
          if (this._boundingBoxOnly) {
            AssetCatalog.setBoundingBoxMode(THREE, this.rootGroup, true);
          }
          if (this._showOriginHelper) {
            this._originHelperGroup = AssetCatalog.createOriginAndFrontHelper(THREE, meta, assetGrp);
            this.rootGroup.add(this._originHelperGroup);
          }
        }
        this._frameCurrentAsset(meta);
      } else {
        const legacyId = presetId.startsWith('group:') ? presetId.slice(6) : presetId;
        const ctx = this._createBuilderContext(THREE, this.rootGroup);
        if (legacyId === 'plants' && typeof WorkshopPropsAndPlants !== 'undefined') {
          WorkshopPropsAndPlants.buildPlants(ctx, 1.25);
          WorkshopPropsAndPlants.buildHangingEdisonLights(ctx);
          this.rootGroup.position.set(0, -1.2, 2.2);
        } else if (legacyId === 'props' && typeof WorkshopPropsAndPlants !== 'undefined') {
          this.rootGroup.position.set(-1.6, 0, 1.8);
          WorkshopPropsAndPlants.buildExtraDetails(ctx);
        } else if (typeof WorkshopFurniture !== 'undefined') {
          this.rootGroup.position.set(0.3, 0, 1.7);
          WorkshopFurniture.buildFurniture(ctx);
          WorkshopFurniture.buildDeskTestProp(ctx);
          WorkshopFurniture.buildGearsMountPlinth(ctx);
        }
        this._frameCurrentAsset(meta);
      }

      this.interactor?.snapshotDefaultTransforms(true);
      this._updateInspectorMeta(meta);
      if (this._assetSelectEl && this._assetSelectEl.value !== presetId) {
        this._assetSelectEl.value = presetId;
      }
      this._feedback && (this._feedback.textContent = `Inspecting: ${meta ? meta.name : presetId}`);
    }

  _setupUI() {
      if (this.env?.hideUi) return;
      const makeEl = typeof makeElement !== 'undefined' ? makeElement : null;
      if (!makeEl || typeof UITools === 'undefined') return;

      const feedback = makeEl('div', {
        style: { marginTop: '6px', fontSize: '10.5px', color: '#8b949e', fontFamily: 'monospace' }
      }, 'Click asset for SmartPlane • Cyan = +Z Front • Gold = (0,0,0)');
      this._feedback = feedback;

      const btnCss = {
        padding: '4px 6px', cursor: 'pointer', background: '#161b22',
        color: '#e2e8f0', border: '1px solid #30363d', borderRadius: '4px',
        fontFamily: 'monospace', fontSize: '10.5px'
      };

      const categories = typeof AssetCatalog !== 'undefined' ? AssetCatalog.getCategories() : ['all'];
      const catSel = makeEl('select', {
        style: {
          width: '100%', background: '#0d1117', color: '#a5f3fc',
          border: '1px solid #30363d', borderRadius: '4px', padding: '4px 6px',
          fontSize: '11px', fontFamily: 'monospace'
        },
        onchange: (e) => {
          this._categoryFilter = e.target.value;
          populateAssets();
        }
      }, categories.map((c) => makeEl('option', { value: c }, `Category: ${c}`)));

      const assetSel = makeEl('select', {
        style: {
          width: '100%', background: '#0d1117', color: '#00f2fe',
          border: '1px solid #30363d', borderRadius: '4px', padding: '4px 6px',
          fontSize: '11px', fontFamily: 'monospace'
        },
        onchange: (e) => this.loadShowcase(e.target.value)
      });
      this._assetSelectEl = assetSel;

      const populateAssets = () => {
        const list = WorkshopAssets.getCatalog(this._categoryFilter);
        assetSel.innerHTML = '';
        list.forEach((c) => assetSel.appendChild(makeEl('option', { value: c.id }, c.label)));
        if (list.length > 0) {
          const keep = list.some((c) => c.id === this._presetKey);
          const nextId = keep ? this._presetKey : list[0].id;
          assetSel.value = nextId;
          this.loadShowcase(nextId);
        }
      };

      const stepAsset = (dir) => {
        const list = WorkshopAssets.getCatalog(this._categoryFilter);
        if (!list.length) return;
        const idx = Math.max(0, list.findIndex((c) => c.id === this._presetKey));
        const next = list[(idx + dir + list.length) % list.length];
        this.loadShowcase(next.id);
      };

      const navRow = makeEl('div', { style: { display: 'flex', gap: '4px' } }, [
        makeEl('button', { style: { ...btnCss, flex: '1' }, onclick: () => stepAsset(-1) }, '◀ Prev'),
        makeEl('button', { style: { ...btnCss, flex: '1' }, onclick: () => this._frameCurrentAsset(AssetCatalog?.get(this._presetKey)) }, '🎯 Frame'),
        makeEl('button', { style: { ...btnCss, flex: '1' }, onclick: () => stepAsset(1) }, 'Next ▶')
      ]);

      const metaEl = makeEl('div', {
        style: {
          padding: '6px', background: '#090e17', border: '1px solid #1e293b',
          borderRadius: '4px', fontSize: '10px', fontFamily: 'monospace',
          color: '#cbd5e1', lineHeight: '1.45'
        }
      });
      this._metaEl = metaEl;

      const originChk = makeEl('input', {
        type: 'checkbox', id: 'waOriginChk', checked: this._showOriginHelper,
        onchange: () => {
          this._showOriginHelper = originChk.checked;
          if (this._originHelperGroup) this._originHelperGroup.visible = this._showOriginHelper;
        }
      });

      const bboxChk = makeEl('input', {
        type: 'checkbox', id: 'waBBoxChk', checked: this._boundingBoxOnly,
        onchange: () => {
          this._boundingBoxOnly = bboxChk.checked;
          if (typeof AssetCatalog !== 'undefined' && this.rootGroup) {
            AssetCatalog.setBoundingBoxMode(this.app.THREE, this.rootGroup, this._boundingBoxOnly);
          }
        }
      });

      const gridChk = makeEl('input', {
        type: 'checkbox', id: 'waGridChk', checked: true,
        onchange: () => { if (this.grid) this.grid.visible = gridChk.checked; }
      });

      const actRow = makeEl('div', { style: { display: 'flex', gap: '4px' } }, [
        makeEl('button', {
          style: { ...btnCss, flex: '1', background: '#0e2938', color: '#67e8f9', borderColor: '#0891b2' },
          onclick: () => this.interactor?.restoreAllTransforms()
        }, '↺ Reset'),
        makeEl('button', {
          style: { ...btnCss, flex: '1', background: '#064e3b', color: '#a7f3d0', borderColor: '#34d399' },
          onclick: () => {
            if (this._activeAssetGroup && typeof globalThis.SupportSurface3D !== 'undefined') {
              globalThis.SupportSurface3D.shared.seatObjectOnSurface(this._activeAssetGroup, {
                THREE: this.app.THREE,
                topUp: true
              });
              this._updateInspectorMeta(AssetCatalog?.get(this._presetKey));
            }
          }
        }, '⬇ Seat'),
        makeEl('button', {
          style: { ...btnCss, flex: '1', background: '#2e1065', color: '#e9d5ff', borderColor: '#a855f7' },
          onclick: () => {
            if (this._activeAssetGroup && typeof globalThis.MaterialStudio3D !== 'undefined') {
              globalThis.MaterialStudio3D.openDialog(
                { THREE: this.app.THREE, scene: this.app.scene, renderer: this.app.renderer, env: this.env },
                this._activeAssetGroup
              );
            }
          }
        }, '🎨 Mats')
      ]);

      const dropZone = makeEl('div', {
        style: {
          border: '1.5px dashed #30363d', borderRadius: '6px', padding: '7px',
          textAlign: 'center', color: '#8b949e', fontSize: '10.5px',
          fontFamily: 'monospace', background: '#0d1117'
        }
      }, 'Drop .glb model here');

      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = '#00f2fe'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = '#30363d'; };
      dropZone.ondrop = (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '#30363d';
        const file = e.dataTransfer?.files?.[0];
        if (file && file.name.toLowerCase().endsWith('.glb') && typeof ModelLoader !== 'undefined') {
          ModelLoader.loadGLB(file, this.app, feedback, (loadedModel) => {
            this._clearShowcase();
            this.rootGroup.add(loadedModel);
            loadedModel.userData.isRoomPropRoot = true;
            loadedModel.userData.roomPropLabel = file.name;
            this._activeAssetGroup = loadedModel;
            if (this._boundingBoxOnly && typeof AssetCatalog !== 'undefined') {
              AssetCatalog.setBoundingBoxMode(this.app.THREE, this.rootGroup, true);
            }
            this.interactor?.snapshotDefaultTransforms();
            this._frameCurrentAsset(null);
          });
        }
      };

      const content = makeEl('div', { style: { display: 'flex', flexDirection: 'column', gap: '5px' } }, [
        catSel,
        assetSel,
        navRow,
        metaEl,
        makeEl('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10.5px' } }, [
          originChk,
          makeEl('label', { htmlFor: 'waOriginChk', style: { cursor: 'pointer', color: '#fbbf24' } }, 'Origin (0,0,0) & +Z Front')
        ]),
        makeEl('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10.5px' } }, [
          bboxChk,
          makeEl('label', { htmlFor: 'waBBoxChk', style: { cursor: 'pointer', color: '#00f2fe' } }, '📦 Bounding Box Only (Nested)')
        ]),
        makeEl('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10.5px' } }, [
          gridChk,
          makeEl('label', { htmlFor: 'waGridChk', style: { cursor: 'pointer' } }, 'Show Studio Grid')
        ]),
        actRow,
        dropZone,
        feedback
      ]);

      this.controlsDialog = UITools.makeDialog({
        env: this.env,
        title: 'WorkshopAssets Inspector',
        contentElement: content,
        size: [276, 'auto'],
        position: [16, 20]
      });

      populateAssets();
    }
  async run(env) {
      if (this.rootElement) this.destroy();
      this.env = env || {};
      if (!this.env.container) throw new Error('[WorkshopAssets] container required.');

      const parentElement = this.env.container;
      parentElement.style.position = 'relative';
      parentElement.style.width = '100%';
      parentElement.style.height = '100%';
      parentElement.style.overflow = 'hidden';
      parentElement.style.background = '#11161f';

      const canvasId = 'wa-canvas-' + Math.random().toString(36).slice(2);
      const canvasContainer = document.createElement('div');
      canvasContainer.id = canvasId;
      canvasContainer.tabIndex = 0;
      canvasContainer.style.cssText = 'position:absolute; inset:0; overflow:hidden; background:#11161f; outline:none;';
      parentElement.appendChild(canvasContainer);
      this.rootElement = canvasContainer;

      this.app = new ThreeJSLoader(canvasId, {
        cameraPos: { x: 0.7, y: 0.6, z: 1.0 },
        enableControls: true,
        useThickLines: true,
        useRaycaster: true,
        commonLoaders: true,
        environment: false,
        hdrPath: ''
      });
      await this.app.init(canvasContainer);

      const THREE = this.app.THREE;
      this.app.scene.background = new THREE.Color(0x11161f);
      this.rootGroup = new THREE.Group();
      this.rootGroup.name = 'WorkshopAssetsRoot';
      this.app.scene.add(this.rootGroup);

      this.grid = new THREE.GridHelper(12, 24, 0x00f2fe, 0x21262d);
      this.grid.position.y = -0.002;
      this.app.scene.add(this.grid);

      if (typeof SceneObjectInteractor !== 'undefined') {
        this.interactor = new SceneObjectInteractor({
          app: this.app,
          rootElement: this.rootElement,
          env: this.env,
          storageKey: 'luno_workshop_assets_edits_v1',
          getRootGroup: () => this.rootGroup,
          onFlyTo: (obj, opts) => {
            if (opts?.flyState) { this._camFlyAnim = opts.flyState; return; }
            const fr = CameraViewTools.resolveObjectFraming(THREE, obj);
            if (!fr) return;
            const endPos = CameraViewTools.computeSafeFlyPose(THREE, this.app.camera, fr.center, fr.radius, fr.hint, fr.frameObj);
            this.interactor.showPivotMarker(fr.center);
            this._camFlyAnim = CameraViewTools.createFlyState(THREE, this.app.camera, this.app.controls, endPos, fr.center);
          },
          onFeedback: (msg) => { if (this._feedback && msg) this._feedback.textContent = msg; }
        });
        this.interactor.attach();
      }

      this._setupUI();
      if (!this._assetSelectEl) {
        this.loadShowcase(this._presetKey);
      }

      this._lastMs = performance.now();
      this.app.onUpdateCallback = () => {
        const now = performance.now();
        const dt = Math.min(0.1, (now - this._lastMs) / 1000);
        this._lastMs = now;
        this.interactor?.update(dt);
        this._activeAssetGroup?.userData?.updateFn?.(dt);
        if (this._camFlyAnim && typeof CameraViewTools !== 'undefined') {
          if (!CameraViewTools.stepCameraFly(THREE, this.app.camera, this.app.controls, this._camFlyAnim, dt)) {
            this._camFlyAnim = null;
          }
        }
      };

      window.threeApp = this.app;
      window.basic3d = this;
      return this;
    }
  onResize(w, h) {
    this.app?.resize?.(w, h);
  }

  destroy() {
    this.interactor?.dispose();
    this.interactor = null;
    if (this.controlsDialog?.close) {
      try { this.controlsDialog.close(); } catch (e) {}
      this.controlsDialog = null;
    }
    this.app?.destroy?.();
    if (this.rootElement?.parentElement) this.rootElement.parentElement.removeChild(this.rootElement);
    this.rootElement = null;
    this.app = null;
  }

  _frameCurrentAsset(meta = null) {
      const THREE = this.app?.THREE;
      const cam = this.app?.camera;
      const ctrl = this.app?.controls;
      if (!THREE || !cam || !ctrl || !this.rootGroup) return;

      const target = this._activeAssetGroup || this.rootGroup;
      target.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(target);
      if (box.isEmpty()) return;

      const ctr = box.getCenter(new THREE.Vector3());
      const sz = box.getSize(new THREE.Vector3());
      const rad = Math.max(0.14, 0.5 * Math.hypot(sz.x, sz.y, sz.z));
      const dirVec = meta?.cameraHint?.dir
        ? new THREE.Vector3(...meta.cameraHint.dir).normalize()
        : new THREE.Vector3(0.55, 0.42, 0.85).normalize();
      const dist = Math.max(0.45, rad * 2.75);

      const endPos = ctr.clone().addScaledVector(dirVec, dist);
      if (typeof CameraViewTools !== 'undefined') {
        this._camFlyAnim = CameraViewTools.createFlyState(THREE, cam, ctrl, endPos, ctr, { durationMs: 420 });
      } else {
        cam.position.copy(endPos);
        ctrl.target.copy(ctr);
        ctrl.update();
      }
    }

  _updateInspectorMeta(meta) {
        if (!this._metaEl) return;
        const THREE = this.app?.THREE;
        if (!meta || meta.isLegacyGroup) {
          this._metaEl.textContent = 'Legacy multi-prop group preview.';
          return;
        }
        const fmtIn = (m) => (typeof globalThis.ScenePropKit?.formatInches === 'function' ? globalThis.ScenePropKit.formatInches(m) : `${m.toFixed(2)}m`);
        let dimStr = '';
        if (THREE && this._activeAssetGroup) {
          const box = new THREE.Box3().setFromObject(this._activeAssetGroup);
          if (!box.isEmpty()) {
            const sz = box.getSize(new THREE.Vector3());
            dimStr = `Size: ${fmtIn(sz.x)} × ${fmtIn(sz.y)} × ${fmtIn(sz.z)} (${sz.x.toFixed(2)}×${sz.y.toFixed(2)}×${sz.z.toFixed(2)}m)`;
          }
        }
        const surfs = Array.isArray(meta.supportSurfaces) ? meta.supportSurfaces : [];
        const surfNames = surfs.slice(0, 3).map((s) => s.label || s.idSuffix).join(', ') + (surfs.length > 3 ? ` +${surfs.length - 3} more` : '');
        const surfLine = surfs.length > 0 ? `<span style="color:#34d399;">Yes (${surfs.length}: ${surfNames})</span>` : '<span style="color:#94a3b8;">None</span>';
        const srcLabel = this._activeAssetGroup?.userData?.loadedSourceUrl || meta.sourceUrl || 'Procedural';
        this._metaEl.innerHTML = [
          `<div><b>Category:</b> ${meta.category} | <b>Attach:</b> ${meta.attachment}</div>`,
          `<div><b>Gravity:</b> ${meta.seatable ? 'Yes' : 'No'} | <b>Horiz Surfaces:</b> ${surfLine}</div>`,
          `<div style="color:#a5f3fc;word-break:break-all;"><b>Source:</b> ${meta.sourceType}: ${srcLabel}</div>`,
          dimStr ? `<div style="color:#7dd3fc;">${dimStr}</div>` : ''
        ].join('');
      }
}

globalThis.WorkshopAssets = WorkshopAssets;
if (typeof window !== 'undefined') window.WorkshopAssets = WorkshopAssets;
if (typeof module !== 'undefined' && module.exports) module.exports = WorkshopAssets;