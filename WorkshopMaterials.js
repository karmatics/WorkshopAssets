// ============================================================================
// WorkshopMaterials - Procedural Canvas Textures & PBR Material Palette
// Extracted from CyberpunkWorkshop into WorkshopAssets for modular reuse.
// ============================================================================
class WorkshopMaterials {
  static createPalette(THREE) {
    const textures = [];
    let seed = 42197;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const makeTex = (w, h, drawFn, repX = 1, repY = 1, isColor = true) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      drawFn(ctx, w, h);
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repX, repY);
      if (isColor && 'colorSpace' in tex && THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      textures.push(tex);
      return tex;
    };

    const brickTex = makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#8b8580';
      ctx.fillRect(0, 0, w, h);
      const rows = 8, cols = 4, rh = h / rows, rw = w / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const v = Math.floor(195 + rand() * 55);
          const warm = Math.floor(v - rand() * 18);
          ctx.fillStyle = `rgb(${v},${warm},${Math.max(140, warm - 14)})`;
          ctx.fillRect(c * rw + offset + 2, r * rh + 2, rw - 4, rh - 4);
        }
      }
      for (let i = 0; i < 650; i++) {
        const g = Math.floor(140 + rand() * 90);
        ctx.fillStyle = `rgba(${g},${g},${g},0.16)`;
        ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 4, 2 + rand() * 3);
      }
    }, 3, 2, true);

    const brickBump = makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, 0, w, h);
      const rows = 8, cols = 4, rh = h / rows, rw = w / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const b = Math.floor(195 + rand() * 50);
          ctx.fillStyle = `rgb(${b},${b},${b})`;
          ctx.fillRect(c * rw + offset + 2, r * rh + 2, rw - 4, rh - 4);
        }
      }
    }, 3, 2, false);

    const woodTex = makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#dcd4ca';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const y = rand() * h, thick = 1 + rand() * 3.5, lum = Math.floor(175 + rand() * 65);
        ctx.fillStyle = `rgba(${lum},${Math.floor(lum * 0.94)},${Math.floor(lum * 0.86)},0.35)`;
        ctx.fillRect(0, y, w, thick);
      }
      for (let k = 0; k < 5; k++) {
        ctx.strokeStyle = 'rgba(130, 105, 85, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(rand() * w, rand() * h, 14 + rand() * 14, 4 + rand() * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }, 2, 2, true);

    const stoneTex = makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#d4d8dc';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const lum = Math.floor(165 + rand() * 80);
        ctx.fillStyle = `rgba(${lum},${lum},${lum},0.28)`;
        ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 8, 2 + rand() * 6);
      }
    }, 2, 2, true);

    const concreteTex = makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#d0d4d8';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1200; i++) {
        const lum = Math.floor(155 + rand() * 85);
        ctx.fillStyle = `rgba(${lum},${lum},${lum},0.22)`;
        ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 5, 1 + rand() * 5);
      }
      ctx.strokeStyle = 'rgba(110, 115, 120, 0.28)';
      ctx.lineWidth = 1.2;
      for (let c = 0; c < 4; c++) {
        ctx.beginPath();
        let cx = rand() * w, cy = rand() * h;
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 5; s++) {
          cx += (rand() - 0.5) * 45;
          cy += (rand() - 0.5) * 45;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
    }, 3, 3, true);

    const metalTex = makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#e0e4e8';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 220; i++) {
        const lum = Math.floor(190 + rand() * 58);
        ctx.fillStyle = `rgba(${lum},${lum},${lum},0.3)`;
        ctx.fillRect(0, rand() * h, w, 1);
      }
    }, 1, 1, true);

    const rugTex = makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#5c1f2e';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c88a32'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.strokeStyle = '#1d6b72'; ctx.lineWidth = 5; ctx.strokeRect(24, 24, w - 48, h - 48);
      ctx.fillStyle = '#1b5058';
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 42); ctx.lineTo(w - 42, h * 0.5);
      ctx.lineTo(w * 0.5, h - 42); ctx.lineTo(42, h * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e2a84b'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#8b2e43';
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(0, y, w, 1);
      }
    }, 1, 1, true);

    const chalkTex = makeTex(512, 320, (ctx, w, h) => {
      ctx.fillStyle = '#182421';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) {
        ctx.fillStyle = `rgba(220,235,230,${0.02 + rand() * 0.03})`;
        ctx.fillRect(rand() * w, rand() * h, 14 + rand() * 40, 4 + rand() * 14);
      }
      ctx.strokeStyle = 'rgba(235, 245, 240, 0.85)'; ctx.lineWidth = 2;
      ctx.font = 'bold 20px monospace'; ctx.fillStyle = 'rgba(240, 248, 245, 0.88)';
      ctx.fillText('LAB 07: SYNAPSE + COFFEE', 24, 42);
      ctx.font = '15px monospace'; ctx.fillStyle = 'rgba(110, 235, 255, 0.9)';
      ctx.fillText('dW/dt = η (R - P) * σ(x)', 24, 84);
      ctx.fillStyle = 'rgba(255, 200, 95, 0.9)';
      ctx.fillText('CAUTION: LIVE TESLA COIL!', 24, 118);

      ctx.strokeStyle = 'rgba(120, 255, 190, 0.85)';
      ctx.beginPath();
      for (let x = 28; x <= 260; x += 4) {
        const y = 195 + Math.sin((x - 28) * 0.065) * 28 * Math.cos((x - 28) * 0.015);
        if (x === 28) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(245, 245, 240, 0.85)';
      ctx.strokeRect(350, 95, 92, 74);
      ctx.strokeRect(365, 178, 62, 66);
      ctx.beginPath(); ctx.arc(376, 128, 8, 0, Math.PI * 2); ctx.arc(416, 128, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(374, 152); ctx.lineTo(418, 152); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 150, 200, 0.9)'; ctx.font = '13px monospace';
      ctx.fillText('<- good bot', 345, 272);
    }, 1, 1, true);

    const scopeTex = makeTex(256, 192, (ctx, w, h) => {
      ctx.fillStyle = '#061a1b'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0, 235, 210, 0.2)'; ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = '#1efce0'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const y = h * 0.45 + Math.sin(x * 0.08) * 32 + Math.cos(x * 0.19) * 14;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = '#ffaa33'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = h * 0.72 + Math.sin(x * 0.13 + 1.2) * 16;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }, 1, 1, true);

    const posterTex = makeTex(256, 320, (ctx, w, h) => {
      ctx.fillStyle = '#0e2d4c'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(130, 220, 255, 0.3)'; ctx.lineWidth = 1;
      for (let x = 16; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 16; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = '#8ce8ff'; ctx.lineWidth = 2; ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.44, 62, 0, Math.PI * 2); ctx.arc(w * 0.5, h * 0.44, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(40, h * 0.44); ctx.lineTo(w - 40, h * 0.44); ctx.moveTo(w * 0.5, 58); ctx.lineTo(w * 0.5, h * 0.72); ctx.stroke();
      ctx.fillStyle = '#bcefff'; ctx.font = 'bold 14px monospace';
      ctx.fillText('MK-IV COIL SPEC', 26, h - 28);
    }, 1, 1, true);

    const std = (color, roughness = 0.8, metalness = 0.05, extra = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

    const materials = {
      brick: std(0x8c4a38, 0.86, 0.04, { map: brickTex, bumpMap: brickBump, bumpScale: 0.018 }),
      brickDark: std(0x6b3528, 0.88, 0.04, { map: brickTex, bumpMap: brickBump, bumpScale: 0.018 }),
      stone: std(0x7c848d, 0.82, 0.05, { map: stoneTex, bumpMap: stoneTex, bumpScale: 0.014 }),
      stoneDark: std(0x525962, 0.85, 0.06, { map: stoneTex, bumpMap: stoneTex, bumpScale: 0.014 }),
      woodBeam: std(0x5a3a22, 0.78, 0.03, { map: woodTex, bumpMap: woodTex, bumpScale: 0.012 }),
      woodPlank: std(0x7a5233, 0.72, 0.03, { map: woodTex, bumpMap: woodTex, bumpScale: 0.012 }),
      woodFloor: std(0x45372d, 0.76, 0.04, { map: woodTex, bumpMap: woodTex, bumpScale: 0.01 }),
      concrete: std(0x363c44, 0.88, 0.05, { map: concreteTex, bumpMap: concreteTex, bumpScale: 0.012 }),
      darkMetal: std(0x282e36, 0.45, 0.58, { map: metalTex }),
      steel: std(0x6d7785, 0.38, 0.65, { map: metalTex }),
      copper: std(0xa8643c, 0.36, 0.7, { map: metalTex }),
      brass: std(0xd4a448, 0.30, 0.78, { map: metalTex }),
      crateAmber: std(0xa87832, 0.62, 0.1),
      crateTeal: std(0x2d626b, 0.6, 0.12),
      crateRed: std(0x8f3430, 0.58, 0.15),
      terracotta: std(0xb45b3e, 0.78, 0.04),
      ceramicWhite: std(0xe8e4dc, 0.28, 0.04),
      rubberDark: std(0x1b1f26, 0.90, 0.02),
      soil: std(0x2b1d14, 0.94, 0.0),
      leafDark: std(0x1f5c35, 0.72, 0.04),
      leafMid: std(0x2d7d47, 0.68, 0.04),
      leafBright: std(0x419b58, 0.65, 0.04),
      rug: std(0xffffff, 0.92, 0.0, { map: rugTex }),
      chalkboard: std(0xffffff, 0.88, 0.02, { map: chalkTex }),
      posterBlueprint: new THREE.MeshStandardMaterial({
        color: 0xffffff, map: posterTex, emissive: 0x267aa8, emissiveMap: posterTex,
        emissiveIntensity: 0.35, roughness: 0.6, metalness: 0.05
      }),
      screenCyan: new THREE.MeshStandardMaterial({
        color: 0x1ee3cf, emissive: 0x0ea5a0, emissiveIntensity: 0.75, roughness: 0.25, metalness: 0.1
      }),
      screenScope: new THREE.MeshStandardMaterial({
        color: 0xffffff, map: scopeTex, emissive: 0xffffff, emissiveMap: scopeTex,
        emissiveIntensity: 0.95, roughness: 0.22, metalness: 0.08
      }),
      accentAmber: new THREE.MeshStandardMaterial({
        color: 0xffb347, emissive: 0xd97706, emissiveIntensity: 0.8, roughness: 0.25, metalness: 0.1
      }),
      nixieGlow: new THREE.MeshStandardMaterial({
        color: 0xff8c2b, emissive: 0xff5500, emissiveIntensity: 1.5, roughness: 0.2, metalness: 0.05
      }),
      accentMagenta: new THREE.MeshStandardMaterial({
        color: 0xe84393, emissive: 0xb81d69, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.1
      }),
      plasmaViolet: new THREE.MeshStandardMaterial({
        color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 1.35, roughness: 0.2, metalness: 0.05
      }),
      bioGreen: new THREE.MeshStandardMaterial({
        color: 0x4dff88, emissive: 0x16c95e, emissiveIntensity: 1.15, roughness: 0.3, metalness: 0.05
      }),
      hologram: new THREE.MeshStandardMaterial({
        color: 0x22f3ff, emissive: 0x00d8ff, emissiveIntensity: 1.15, transparent: true, opacity: 0.48, wireframe: true
      }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x8ec5dd, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.22, side: THREE.DoubleSide
      })
    };

    const clayMaterial = new THREE.MeshStandardMaterial({
      color: 0xd4d7dc, roughness: 0.85, metalness: 0.05,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
    });
    const whiteMaskMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
    });
    const darkMaskMaterial = new THREE.MeshBasicMaterial({
      color: 0x0b1017, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
    });
    const edgeMaterials = {
      subtleDark: new THREE.LineBasicMaterial({ color: 0x14181f, transparent: true, opacity: 0.68 }),
      whiteBg: new THREE.LineBasicMaterial({ color: 0x111111 }),
      darkBg: new THREE.LineBasicMaterial({ color: 0x00e5ff })
    };

    return { materials, clayMaterial, whiteMaskMaterial, darkMaskMaterial, edgeMaterials, textures };
  }
}

globalThis.WorkshopMaterials = WorkshopMaterials;
if (typeof window !== 'undefined') window.WorkshopMaterials = WorkshopMaterials;
if (typeof module !== 'undefined' && module.exports) module.exports = WorkshopMaterials;