/**
 * StudioMonitor3D: High-craft anodized aluminum & walnut-inlay 3D studio display.
 * Built in canonical +Z-front coordinates with stand resting flush at Y = 0.
 */
class StudioMonitor3D {

  constructor(THREE, opts = {}) {
        this.THREE = THREE || globalThis.THREE;
        this.screenW = opts.screenW || 0.58;
        this.screenH = opts.screenH || 0.33;
        this.standH = opts.standH || 0.13;
        this.title = opts.title || 'GLOWTUNES STUDIO';
        this.subtitle = opts.subtitle || 'Ready • Click to launch YouTube or Big TV';
        this._t = 0;
        this._activeNotes = [];

        // Magic Grow / Shrink cinema display animation state
        this.isBig = false;
        this._bigT = 0;
        this._bigTarget = 0;
        this.bigScale = opts.bigScale || 3.25;
        this.bigLiftY = opts.bigLiftY !== undefined ? opts.bigLiftY : 0.42;
        this.bigForwardZ = opts.bigForwardZ !== undefined ? opts.bigForwardZ : 0.62;

        this.root = new this.THREE.Group();
        this.root.name = 'StudioMonitor3D';
        this._mats = this._createMaterials();
        this._buildScreenCanvas();
        this._buildDisplayHead();
        this._buildStand();
        this._redrawScreen();
      }

  _createMaterials() {
        const THREE = this.THREE;
        let woodMat = null;
        if (typeof KeyboardCase3D !== 'undefined' && typeof KeyboardCase3D.makeProceduralWalnutMaterial === 'function') {
          woodMat = KeyboardCase3D.makeProceduralWalnutMaterial(THREE, 'x', 0.48, [1.4, 0.5, 0.9]);
        } else {
          const MatPhys = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
          const woodOpts = { color: 0x5c3318, roughness: 0.30, metalness: 0.03 };
          if (THREE.MeshPhysicalMaterial) {
            woodOpts.clearcoat = 0.78;
            woodOpts.clearcoatRoughness = 0.20;
          }
          woodMat = new MatPhys(woodOpts);
        }

        return {
          chassis: new THREE.MeshStandardMaterial({ color: 0x1b1f29, roughness: 0.30, metalness: 0.78 }),
          bezel: new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.22, metalness: 0.35 }),
          standMetal: new THREE.MeshStandardMaterial({ color: 0x262b36, roughness: 0.26, metalness: 0.85 }),
          wood: woodMat,
          led: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.4 })
        };
      }
  _roundedRectGeo(w, h, depth, r, bev = 0.004) {
    const THREE = this.THREE;
    const hw = w * 0.5;
    const hh = h * 0.5;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + r, -hh);
    sh.lineTo(hw - r, -hh);
    sh.quadraticCurveTo(hw, -hh, hw, -hh + r);
    sh.lineTo(hw, hh - r);
    sh.quadraticCurveTo(hw, hh, hw - r, hh);
    sh.lineTo(-hw + r, hh);
    sh.quadraticCurveTo(-hw, hh, -hw, hh - r);
    sh.lineTo(-hw, -hh + r);
    sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.002, depth - bev * 2),
      bevelEnabled: bev > 0,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2
    });
    geo.translate(0, 0, -(depth - bev * 2) * 0.5);
    return geo;
  }

  _buildScreenCanvas() {
    const THREE = this.THREE;
    this._canvas = document.createElement('canvas');
    this._canvas.width = 512;
    this._canvas.height = 288;
    this._ctx = this._canvas.getContext('2d');
    this._screenTex = new THREE.CanvasTexture(this._canvas);
    if ('colorSpace' in this._screenTex && THREE.SRGBColorSpace) {
      this._screenTex.colorSpace = THREE.SRGBColorSpace;
    }
    this._screenMat = new THREE.MeshStandardMaterial({
      map: this._screenTex,
      emissiveMap: this._screenTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.05
    });
  }

  _buildDisplayHead() {
    const THREE = this.THREE;
    const head = new THREE.Group();
    head.name = 'MonitorHead';
    const centerY = this.standH + this.screenH * 0.5 + 0.015;
    head.position.set(0, centerY, 0);
    head.rotation.x = -0.05; // Subtle ergonomic studio tilt

    const outerW = this.screenW + 0.026;
    const outerH = this.screenH + 0.030;
    const bodyD = 0.022;

    // Chamfered anodized aluminum outer housing
    const bodyMesh = new THREE.Mesh(this._roundedRectGeo(outerW, outerH, bodyD, 0.014, 0.0035), this._mats.chassis);
    bodyMesh.castShadow = bodyMesh.receiveShadow = true;
    head.add(bodyMesh);

    // Warm walnut rear wood inlay panel matching the keyboard craftsmanship
    const inlay = new THREE.Mesh(
      this._roundedRectGeo(outerW * 0.88, outerH * 0.78, 0.005, 0.008, 0.001),
      this._mats.wood
    );
    inlay.position.z = -bodyD * 0.5 - 0.001;
    head.add(inlay);

    // Recessed glossy black bezel frame
    const bezel = new THREE.Mesh(
      this._roundedRectGeo(this.screenW + 0.012, this.screenH + 0.012, 0.004, 0.006, 0.001),
      this._mats.bezel
    );
    bezel.position.set(0, 0.002, bodyD * 0.5 - 0.001);
    head.add(bezel);

    // Live OLED screen surface
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(this.screenW, this.screenH), this._screenMat);
    screen.name = 'studioMonitorScreen';
    screen.position.set(0, 0.002, bodyD * 0.5 + 0.0022);
    screen.userData.isMonitorScreen = true;
    head.add(screen);
    this.screenMesh = screen;

    // Tiny brushed aluminum chin LED
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.0025, 0.002), this._mats.led);
    led.position.set(outerW * 0.42, -outerH * 0.46, bodyD * 0.5 + 0.001);
    head.add(led);

    this.headGroup = head;
    this.root.add(head);
  }

  _buildStand() {
    const THREE = this.THREE;
    const stand = new THREE.Group();
    stand.name = 'MonitorStand';

    // Weighted chamfered base plate flush at Y = 0
    const baseW = this.screenW * 0.44;
    const baseD = 0.16;
    const baseH = 0.014;
    const baseGeo = this._roundedRectGeo(baseW, baseD, baseH, 0.014, 0.0025);
    baseGeo.rotateX(Math.PI / 2);
    const baseMesh = new THREE.Mesh(baseGeo, this._mats.standMetal);
    baseMesh.position.set(0, baseH * 0.5, -0.01);
    baseMesh.castShadow = baseMesh.receiveShadow = true;
    stand.add(baseMesh);

    // Walnut accent pad set cleanly into the top of the stand foot
    const padGeo = this._roundedRectGeo(baseW * 0.80, baseD * 0.68, 0.004, 0.008, 0.001);
    padGeo.rotateX(Math.PI / 2);
    const pad = new THREE.Mesh(padGeo, this._mats.wood);
    pad.position.set(0, baseH + 0.001, -0.01);
    stand.add(pad);

    // Swept vertical anodized column rising to VESA hub
    const colH = this.standH + this.screenH * 0.46;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.052, colH, 0.014), this._mats.standMetal);
    col.position.set(0, baseH + colH * 0.48, -0.058);
    col.rotation.x = 0.12;
    col.castShadow = true;
    stand.add(col);

    // Rear VESA mount bridge connecting column to monitor back
    const hubY = this.standH + this.screenH * 0.5 + 0.01;
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.042), this._mats.chassis);
    hub.position.set(0, hubY, -0.032);
    stand.add(hub);

    this.root.add(stand);
  }

  setScreenInfo(info = {}) {
    if (info.title !== undefined) this.title = String(info.title);
    if (info.subtitle !== undefined) this.subtitle = String(info.subtitle);
    if (Array.isArray(info.activeNotes)) this._activeNotes = info.activeNotes;
    this._redrawScreen();
  }

  _redrawScreen() {
    const ctx = this._ctx;
    if (!ctx) return;
    const w = this._canvas.width;
    const h = this._canvas.height;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#070b14');
    bg.addColorStop(1, '#101827');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle top studio bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('● ' + this.title.slice(0, 34), 16, 22);

    // Animated rainbow spectrum / piano-roll bars across lower canvas
    const colors = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#00aaff', '#7c4dff', '#ff2d95'];
    const barCount = 28;
    const gap = 4;
    const bw = (w - 40 - gap * (barCount - 1)) / barCount;
    for (let i = 0; i < barCount; i++) {
      const wave = 0.25 + 0.55 * Math.abs(Math.sin(this._t * 2.2 + i * 0.42));
      const bh = Math.round(24 + wave * 110);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.78;
      ctx.fillRect(20 + i * (bw + gap), h - 46 - bh, bw, bh);
    }
    ctx.globalAlpha = 1.0;

    // Clean bottom status strip
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px monospace';
    ctx.fillText(this.subtitle.slice(0, 56), 18, h - 16);

    this._screenTex.needsUpdate = true;
  }

  update(dt = 0.016) {
        const safeDt = Math.min(0.1, Math.max(0, dt));
        this._t += safeDt;

        // Smooth magic Grow / Shrink animation for the display head + stand
        if (Math.abs(this._bigT - this._bigTarget) > 0.0008) {
          const speed = 3.4;
          if (this._bigT < this._bigTarget) this._bigT = Math.min(this._bigTarget, this._bigT + safeDt * speed);
          else this._bigT = Math.max(this._bigTarget, this._bigT - safeDt * speed);

          const t = this._bigT;
          const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

          const baseCenterY = this.standH + this.screenH * 0.5 + 0.015;
          const s = 1 + (this.bigScale - 1) * ease;

          if (this.headGroup) {
            this.headGroup.scale.setScalar(s);
            this.headGroup.position.set(
              0,
              baseCenterY + this.bigLiftY * ease + (this.screenH * 0.5 * (s - 1)),
              this.bigForwardZ * ease
            );
            this.headGroup.rotation.x = -0.05 * (1 - ease);
          }
          const stand = this.root.getObjectByName('MonitorStand');
          if (stand) {
            const stScale = Math.max(0.01, 1 - ease * 0.92);
            stand.scale.set(1, stScale, 1);
            stand.visible = ease < 0.95;
          }
        }

        if (Math.floor(this._t * 10) !== this._lastTick) {
          this._lastTick = Math.floor(this._t * 10);
          this._redrawScreen();
        }
      }
  dispose() {
    this._screenTex?.dispose?.();
    this._screenMat?.dispose?.();
    this.root.traverse((n) => {
      if (n.geometry) n.geometry.dispose();
    });
    if (this.root.parent) this.root.parent.remove(this.root);
  }

  static mountInto(appOrThree, parent, opts = {}) {
    const THREE = appOrThree?.THREE || appOrThree || globalThis.THREE;
    const inst = new StudioMonitor3D(THREE, opts);
    if (Array.isArray(opts.position)) inst.root.position.set(...opts.position);
    if (opts.rotationY) inst.root.rotation.y = opts.rotationY;
    if (opts.scale) inst.root.scale.setScalar(opts.scale);
    if (parent) parent.add(inst.root);
    return inst;
  }

  setBigMode(on) {
        this.isBig = Boolean(on);
        this._bigTarget = this.isBig ? 1 : 0;
        if (this._mats?.led) {
          this._mats.led.emissive.setHex(this.isBig ? 0x34d399 : 0x38bdf8);
          this._mats.led.emissiveIntensity = this.isBig ? 2.4 : 1.4;
        }
        return this.isBig;
      }

  toggleBigMode() {
        return this.setBigMode(!this.isBig);
      }
}

globalThis.StudioMonitor3D = StudioMonitor3D;
if (typeof module !== 'undefined' && module.exports) module.exports = StudioMonitor3D;