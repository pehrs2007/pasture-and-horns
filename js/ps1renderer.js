// PASTURE & HORNS — Authentic PS1 Low-Poly 3D Software Rasterizer & Procedural Goat Mesh Builder
import { mulberry32 } from './genetics.js';

// 4x4 Bayer Matrix for authentic PS1 ordered dithering
const BAYER4 = [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
];

export function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vCross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vNorm(a) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
}

function rotY(v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}
function rotX(v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}
function rotZ(v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
}

// =============================================================================
// PROCEDURAL 3D LOW-POLY GOAT MESH GENERATOR
// =============================================================================
export function buildGoatGeometry(goat, time = 0, walkPhase = null) {
    const dna = goat.dna;
    const rng = mulberry32(goat.seed);
    const tris = [];
    const growth = Math.max(0.08, Math.min(1.0, goat.growth ?? 1.0));
    const isDead = !!goat.dead;
    const isBuck = dna.gender === 'buck';
    const isDoe = dna.gender === 'doe';
    const chroma = (!isDead && dna.chromaticShift > 0) ? (time * 45 * dna.chromaticShift) : 0;

    const addTri = (v0, v1, v2, col, emissive = 0) => {
        tris.push({ v0, v1, v2, col, emissive });
    };
    const addQuad = (a, b, c, d, col, emissive = 0) => {
        addTri(a, b, c, col, emissive);
        addTri(a, c, d, col, emissive);
    };

    const addTube = (p0, p1, r0, r1, col, sides = 5, em = 0) => {
        const dir = vNorm(vSub(p1, p0));
        const up = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        const right = vNorm(vCross(dir, up));
        const fwd = vNorm(vCross(right, dir));
        for (let i = 0; i < sides; i++) {
            const a0 = (i / sides) * Math.PI * 2;
            const a1 = ((i + 1) / sides) * Math.PI * 2;
            const off0 = vAdd(vScale(right, Math.cos(a0)), vScale(fwd, Math.sin(a0)));
            const off1 = vAdd(vScale(right, Math.cos(a1)), vScale(fwd, Math.sin(a1)));
            addQuad(
                vAdd(p0, vScale(off0, r0)),
                vAdd(p0, vScale(off1, r0)),
                vAdd(p1, vScale(off1, r1)),
                vAdd(p1, vScale(off0, r1)),
                col, em
            );
        }
    };

    const addBox = (cx, cy, cz, sx, sy, sz, col, em = 0) => {
        const x0 = cx - sx / 2, x1 = cx + sx / 2;
        const y0 = cy - sy / 2, y1 = cy + sy / 2;
        const z0 = cz - sz / 2, z1 = cz + sz / 2;
        const p000 = [x0, y0, z0], p100 = [x1, y0, z0], p110 = [x1, y1, z0], p010 = [x0, y1, z0];
        const p001 = [x0, y0, z1], p101 = [x1, y0, z1], p111 = [x1, y1, z1], p011 = [x0, y1, z1];
        addQuad(p001, p101, p111, p011, col, em);
        addQuad(p100, p000, p010, p110, col, em);
        addQuad(p010, p011, p111, p110, col, em);
        addQuad(p000, p100, p101, p001, col, em);
        addQuad(p101, p100, p110, p111, col, em);
        addQuad(p000, p001, p011, p010, col, em);
    };

    // Colors
    const coatMain = isDead ? [118, 108, 96] : hslToRgb(dna.coatHue + chroma, dna.coatSat, dna.coatLight);
    const coatDark = isDead ? [92, 84, 74] : hslToRgb(dna.coatHue + chroma, Math.min(95, dna.coatSat + 8), Math.max(16, dna.coatLight - 14));
    const coatPat  = isDead ? [98, 90, 80] : hslToRgb(
        dna.patternHue + chroma * 1.15,
        Math.min(95, dna.coatSat + 16),
        dna.coatLight > 58 ? Math.max(20, dna.coatLight - 34) : Math.min(88, dna.coatLight + 30)
    );
    const hornCol  = isDead ? [95, 86, 72] : hslToRgb(dna.hornHue + chroma * 0.8, dna.gen < 3 ? 34 : 78, dna.gen < 3 ? 46 : 58);
    const hornTip  = isDead ? [76, 68, 56] : hslToRgb((dna.hornHue + 35 + chroma * 1.2) % 360, dna.gen < 3 ? 28 : 88, dna.gen < 3 ? 62 : 74);
    const hoofCol  = [42, 34, 28];
    const noseCol  = isDead ? [88, 76, 72] : [206, 146, 142];
    const collarCol = hslToRgb(dna.collarHue + chroma * 0.4, 58, 44);
    const bellCol   = hslToRgb(dna.bellHue + chroma * 0.5, 76, 62);
    const coatEm = (dna.coatType === 'crystal' || dna.coatType === 'nebula') ? 0.35 : (dna.hornGlow * 0.12);

    // Silhouette, Gender & Growth Scaling (baby kids are smaller with cuter oversized heads!)
    const s = 0.48 + 0.52 * growth;
    const sil = dna.silhouette || 'standard';
    const lenMul  = sil === 'pygmy' ? 0.80 : (sil === 'longneck' ? 0.96 : 1.0);
    const widMul  = (sil === 'pygmy' ? 1.18 : (sil === 'longneck' ? 0.88 : 1.0)) * (isBuck ? 1.08 : 0.96);
    const legMul  = sil === 'pygmy' ? 0.68 : (sil === 'longneck' ? 1.15 : 1.0);
    const neckMul = sil === 'pygmy' ? 0.82 : (sil === 'longneck' ? 1.48 : 1.0);

    const pulse = isDead ? 1.0 : (1.0 + Math.sin(time * 2.6) * dna.breathPulse);
    const hoverY = (!isDead && dna.floatingGap > 0.04) ? (0.14 + dna.floatingGap * 0.48 + Math.sin(time * 2.2) * 0.08) : 0;
    const isWalking = walkPhase !== null && !isDead;
    const idleBob = isDead ? -0.35 : (isWalking ? Math.abs(Math.sin(walkPhase)) * 0.06 : Math.sin(time * dna.bobSpeed) * dna.bobAmp);

    const bodyLen = (dna.bodyLen || 1.05) * lenMul * s * pulse;
    const bodyW   = (dna.bodyWidth || 0.42) * widMul * s * pulse;
    const bodyH   = bodyW * 0.90;
    const legH    = (dna.legHeight || 0.64) * legMul * s;
    const neckLen = (dna.neckLen || 0.48) * neckMul * s;
    const headS   = (dna.headSize || 0.34) * (0.68 + 0.32 * growth) * pulse;

    const groundY = -0.92;
    const torsoY = groundY + legH + bodyH * 0.68 + hoverY + idleBob;

    // -------------------------------------------------------------------------
    // 1. FOUR LOW-POLY LEGS & CLOVEN HOOVES
    // -------------------------------------------------------------------------
    const legPositions = [
        { sx: -1, sz:  1, phase: 0.0 },
        { sx:  1, sz:  1, phase: Math.PI },
        { sx: -1, sz: -1, phase: Math.PI },
        { sx:  1, sz: -1, phase: 0.0 }
    ];
    for (const lp of legPositions) {
        const stride = isWalking ? Math.sin(walkPhase + lp.phase) * 0.22 * s : (isDead ? 0 : Math.sin(time * dna.bobSpeed * 1.4 + lp.phase) * 0.035);
        const lift = isWalking ? Math.max(0, Math.cos(walkPhase + lp.phase)) * 0.14 * s : Math.max(0, stride * 1.4);
        const hipX = lp.sx * bodyW * 0.56;
        const hipZ = lp.sz * bodyLen * 0.34;
        const hipY = torsoY - bodyH * 0.42;
        const kneeY = groundY + legH * 0.46 + hoverY + lift * 0.55;
        const footY = groundY + 0.09 + hoverY + lift;
        const footZ = hipZ + stride;

        const legRad = Math.max(0.065, bodyW * 0.22);
        addTube([hipX, hipY, hipZ], [hipX, kneeY, (hipZ + footZ) * 0.5], legRad * 1.12, legRad * 0.85, coatMain, 4, coatEm);
        addTube([hipX, kneeY, (hipZ + footZ) * 0.5], [hipX, footY, footZ], legRad * 0.82, legRad * 0.68, coatDark, 4, coatEm);
        // Cloven dark hoof
        addBox(hipX, footY - 0.05, footZ + 0.02, legRad * 1.45, 0.11, legRad * 1.7, hoofCol, 0);
    }

    // -------------------------------------------------------------------------
    // 2. FACETED LOW-POLY GOAT TORSO (Oriented along Z)
    // -------------------------------------------------------------------------
    const zRings = [
        { z: -bodyLen * 0.54, rx: bodyW * 0.44, ry: bodyH * 0.44 },
        { z: -bodyLen * 0.36, rx: bodyW * 0.92, ry: bodyH * 0.88 },
        { z:  0.0,            rx: bodyW * 1.02, ry: bodyH * 0.98 },
        { z:  bodyLen * 0.36, rx: bodyW * 0.94, ry: bodyH * 0.92 },
        { z:  bodyLen * 0.54, rx: bodyW * 0.52, ry: bodyH * 0.54 }
    ];
    const segs = 6;
    for (let r = 0; r < zRings.length - 1; r++) {
        const r0 = zRings[r], r1 = zRings[r + 1];
        for (let i = 0; i < segs; i++) {
            const a0 = (i / segs) * Math.PI * 2 + Math.PI / 6;
            const a1 = ((i + 1) / segs) * Math.PI * 2 + Math.PI / 6;
            const p00 = [Math.cos(a0) * r0.rx, torsoY + Math.sin(a0) * r0.ry, r0.z];
            const p10 = [Math.cos(a1) * r0.rx, torsoY + Math.sin(a1) * r0.ry, r0.z];
            const p11 = [Math.cos(a1) * r1.rx, torsoY + Math.sin(a1) * r1.ry, r1.z];
            const p01 = [Math.cos(a0) * r1.rx, torsoY + Math.sin(a0) * r1.ry, r1.z];

            let col = coatMain;
            let em = coatEm;
            if (dna.coatType === 'belted' && (r === 1 || r === 2)) {
                col = coatPat;
            } else if (dna.coatType === 'spotted' && ((r + i) % 2 === 0) && dna.patternAmt > 0.2) {
                col = coatPat;
            } else if (dna.coatType === 'striped' && r % 2 === 1) {
                col = coatPat;
            } else if (dna.coatType === 'nebula' && ((r * 3 + i) % 3 === 0)) {
                col = coatPat;
                em = 0.65;
            } else if (i === 4) {
                // Slightly shaded belly
                col = coatDark;
            }
            addQuad(p00, p10, p11, p01, col, em);
        }
    }
    // Rump & Chest end-caps
    const rumpC = [0, torsoY, -bodyLen * 0.56];
    const chestC = [0, torsoY, bodyLen * 0.56];
    for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2 + Math.PI / 6;
        const a1 = ((i + 1) / segs) * Math.PI * 2 + Math.PI / 6;
        const rf = zRings[0], cf = zRings[zRings.length - 1];
        addTri(rumpC,
            [Math.cos(a1) * rf.rx, torsoY + Math.sin(a1) * rf.ry, rf.z],
            [Math.cos(a0) * rf.rx, torsoY + Math.sin(a0) * rf.ry, rf.z], coatMain, coatEm);
        addTri(chestC,
            [Math.cos(a0) * cf.rx, torsoY + Math.sin(a0) * cf.ry, cf.z],
            [Math.cos(a1) * cf.rx, torsoY + Math.sin(a1) * cf.ry, cf.z], coatMain, coatEm);
    }

    // Shaggy / Angora hanging wool tufts on flanks
    if (dna.coatType === 'shaggy' || dna.coatType === 'angora' || dna.shagginess > 0.55) {
        const tuftLen = (dna.coatType === 'angora' ? 0.34 : 0.22) * s;
        for (const side of [-1, 1]) {
            for (let t = -1; t <= 1; t++) {
                const tz = t * bodyLen * 0.26;
                const tx = side * bodyW * 0.92;
                const ty = torsoY - bodyH * 0.15;
                addTri(
                    [tx, ty, tz - 0.11 * s],
                    [tx, ty, tz + 0.11 * s],
                    [tx + side * 0.08 * s, ty - tuftLen, tz],
                    t === 0 ? coatPat : coatMain, coatEm
                );
            }
        }
    }

    // Crystal coat dorsal spine shards!
    if (dna.coatType === 'crystal') {
        for (let k = -1; k <= 1; k++) {
            const cz = k * bodyLen * 0.25;
            const cy = torsoY + bodyH * 0.88;
            const tip = [0, cy + 0.28 * s, cz - 0.06 * s];
            addTri([-0.08 * s, cy, cz], [0.08 * s, cy, cz], tip, coatPat, 0.7);
            addTri([0, cy, cz - 0.09 * s], [0, cy, cz + 0.09 * s], tip, coatMain, 0.6);
        }
    }

    // Cute udder on Does (extra full on Dairy Does!)
    if (isDoe) {
        const uMul = dna.goatType === 'dairy' ? 1.15 : 0.78;
        addBox(0, torsoY - bodyH * 0.88, -bodyLen * 0.16, bodyW * 0.50 * uMul, bodyH * 0.34 * uMul, bodyLen * 0.20 * uMul, [232, 178, 176], 0);
    }

    // -------------------------------------------------------------------------
    // 3. WAGGING STUBBY GOAT TAIL
    // -------------------------------------------------------------------------
    const tailWag = isDead ? 0 : Math.sin(time * 5.2 + goat.seed) * 0.18;
    const tailBase = [0, torsoY + bodyH * 0.48, -bodyLen * 0.48];
    const tailLen = (dna.tailLen || 0.24) * s;
    const tailTip = [tailWag * 0.45, tailBase[1] + tailLen * 0.85, tailBase[2] - tailLen * 0.65];
    addTri([tailBase[0] - 0.06 * s, tailBase[1], tailBase[2]], [tailBase[0] + 0.06 * s, tailBase[1], tailBase[2]], tailTip, coatPat, coatEm);
    addTri([tailBase[0], tailBase[1] - 0.05 * s, tailBase[2]], [tailBase[0], tailBase[1] + 0.05 * s, tailBase[2]], tailTip, coatMain, coatEm);

    // -------------------------------------------------------------------------
    // 4. NECK + COLLAR / BELL ACCESSORIES
    // -------------------------------------------------------------------------
    const neckBase = [0, torsoY + bodyH * 0.24, bodyLen * 0.40];
    const neckFloat = (!isDead && dna.floatingGap > 0.04) ? dna.floatingGap * 0.16 : 0;
    const neckTop  = [0, neckBase[1] + neckLen * 0.88 + neckFloat, neckBase[2] + neckLen * 0.42];
    const neckRad = bodyW * 0.42;
    addTube(neckBase, neckTop, neckRad * 1.15, neckRad * 0.82, coatMain, 5, coatEm);

    // Collar / Bell sitting mid-neck
    const cPos = [
        (neckBase[0] + neckTop[0]) * 0.5,
        (neckBase[1] + neckTop[1]) * 0.5,
        (neckBase[2] + neckTop[2]) * 0.5
    ];
    const cRad = neckRad * 1.14;
    const cSides = 6;
    for (let i = 0; i < cSides; i++) {
        const a0 = (i / cSides) * Math.PI * 2;
        const a1 = ((i + 1) / cSides) * Math.PI * 2;
        const emC = (dna.collarType === 'crystal_charm' || dna.collarType === 'floating_rune') ? 0.65 : 0.05;
        addQuad(
            [Math.cos(a0) * cRad, cPos[1] - 0.05 * s, cPos[2] + Math.sin(a0) * cRad],
            [Math.cos(a1) * cRad, cPos[1] - 0.05 * s, cPos[2] + Math.sin(a1) * cRad],
            [Math.cos(a1) * cRad, cPos[1] + 0.05 * s, cPos[2] + Math.sin(a1) * cRad],
            [Math.cos(a0) * cRad, cPos[1] + 0.05 * s, cPos[2] + Math.sin(a0) * cRad],
            collarCol, emC
        );
    }
    if (dna.collarType === 'brass_bell' || dna.collarType === 'crystal_charm') {
        const bellSwing = isDead ? 0 : Math.sin(time * 3.4) * 0.05;
        const bTop = [bellSwing, cPos[1] - 0.04 * s, cPos[2] + cRad * 0.95];
        const bBot = [bellSwing * 1.5, cPos[1] - 0.24 * s, cPos[2] + cRad * 1.15];
        const emB = dna.collarType === 'crystal_charm' ? 0.85 : 0.25;
        addTube(bTop, bBot, 0.04 * s, 0.11 * s, bellCol, 4, emB);
    } else if (dna.collarType === 'floral_wreath') {
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const fx = Math.cos(a) * (cRad * 1.25);
            const fz = cPos[2] + Math.sin(a) * (cRad * 1.25);
            const flCol = i % 2 === 0 ? bellCol : [255, 224, 110];
            addTri([fx - 0.06 * s, cPos[1], fz], [fx + 0.06 * s, cPos[1], fz], [fx, cPos[1] + 0.10 * s, fz], flCol, 0.35);
        }
    } else if (dna.collarType === 'floating_rune') {
        const rRad = cRad * 1.65;
        for (let i = 0; i < 8; i++) {
            const a0 = (i / 8) * Math.PI * 2 + time * 1.6;
            const a1 = ((i + 1) / 8) * Math.PI * 2 + time * 1.6;
            addTri(
                [Math.cos(a0) * rRad, cPos[1] + Math.sin(time * 2) * 0.05, cPos[2] + Math.sin(a0) * rRad],
                [Math.cos(a1) * rRad, cPos[1] + Math.sin(time * 2) * 0.05, cPos[2] + Math.sin(a1) * rRad],
                [Math.cos(a1) * rRad * 0.85, cPos[1] + 0.06 + Math.sin(time * 2) * 0.05, cPos[2] + Math.sin(a1) * rRad * 0.85],
                bellCol, 0.9
            );
        }
    }

    // -------------------------------------------------------------------------
    // 5. EXPRESSIVE LOW-POLY GOAT HEAD, EYES, EARS, BEARD & HORNS
    // -------------------------------------------------------------------------
    const headTris = [];
    const hTri = (v0, v1, v2, col, em = 0) => headTris.push({ v0, v1, v2, col, emissive: em });
    const hQuad = (a, b, c, d, col, em = 0) => { hTri(a, b, c, col, em); hTri(a, c, d, col, em); };
    const hTube = (p0, p1, r0, r1, col, sides = 4, em = 0) => {
        const dir = vNorm(vSub(p1, p0));
        const up = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        const right = vNorm(vCross(dir, up));
        const fwd = vNorm(vCross(right, dir));
        for (let i = 0; i < sides; i++) {
            const a0 = (i / sides) * Math.PI * 2;
            const a1 = ((i + 1) / sides) * Math.PI * 2;
            const off0 = vAdd(vScale(right, Math.cos(a0)), vScale(fwd, Math.sin(a0)));
            const off1 = vAdd(vScale(right, Math.cos(a1)), vScale(fwd, Math.sin(a1)));
            hQuad(
                vAdd(p0, vScale(off0, r0)),
                vAdd(p0, vScale(off1, r0)),
                vAdd(p1, vScale(off1, r1)),
                vAdd(p1, vScale(off0, r1)),
                col, em
            );
        }
    };

    const hs = headS;
    // Cranium -> Tapered Goat Snout along +Z
    const hRings = [
        { z: -hs * 0.58, y:  0.04 * hs, rx: hs * 0.56, ry: hs * 0.54 },
        { z:  0.0,       y:  0.06 * hs, rx: hs * 0.64, ry: hs * 0.62 },
        { z:  hs * 0.58, y: -0.06 * hs, rx: hs * 0.42, ry: hs * 0.40 },
        { z:  hs * 1.12, y: -0.18 * hs, rx: hs * 0.28, ry: hs * 0.25 }
    ];
    for (let r = 0; r < hRings.length - 1; r++) {
        const r0 = hRings[r], r1 = hRings[r + 1];
        for (let i = 0; i < 6; i++) {
            const a0 = (i / 6) * Math.PI * 2 + Math.PI / 6;
            const a1 = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
            const col = (r === 2) ? coatDark : coatMain;
            hQuad(
                [Math.cos(a0) * r0.rx, r0.y + Math.sin(a0) * r0.ry, r0.z],
                [Math.cos(a1) * r0.rx, r0.y + Math.sin(a1) * r0.ry, r0.z],
                [Math.cos(a1) * r1.rx, r1.y + Math.sin(a1) * r1.ry, r1.z],
                [Math.cos(a0) * r1.rx, r1.y + Math.sin(a0) * r1.ry, r1.z],
                col, coatEm
            );
        }
    }
    // Back of skull & cute snout nose cap
    const skullBack = [0, 0.04 * hs, -hs * 0.62];
    const snoutTip  = [0, -0.18 * hs, hs * 1.18];
    for (let i = 0; i < 6; i++) {
        const a0 = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const a1 = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6;
        const b0 = hRings[0], f0 = hRings[3];
        hTri(skullBack,
            [Math.cos(a1) * b0.rx, b0.y + Math.sin(a1) * b0.ry, b0.z],
            [Math.cos(a0) * b0.rx, b0.y + Math.sin(a0) * b0.ry, b0.z], coatMain, coatEm);
        hTri(snoutTip,
            [Math.cos(a0) * f0.rx, f0.y + Math.sin(a0) * f0.ry, f0.z],
            [Math.cos(a1) * f0.rx, f0.y + Math.sin(a1) * f0.ry, f0.z], noseCol, 0.05);
    }

    // Cud-chewing lower jaw + Iconic Goat Beard (longer on Bucks, petite on Does!)
    const chew = isDead ? 0 : Math.abs(Math.sin(time * 3.4 + goat.seed)) * 0.06 * hs;
    const chin = [0, -0.38 * hs - chew, hs * 0.72];
    const beardLen = (dna.beardLen || 0.22) * s * (isBuck ? 1.35 : 0.65);
    const beardTip = [Math.sin(time * 2.5) * 0.02, chin[1] - beardLen, chin[2] - 0.06 * hs];
    hTri([-0.18 * hs, chin[1] + 0.08 * hs, chin[2] - 0.14 * hs], [0.18 * hs, chin[1] + 0.08 * hs, chin[2] - 0.14 * hs], beardTip, coatPat, coatEm);
    hTri([0, chin[1] + 0.06 * hs, chin[2] + 0.12 * hs], [0, chin[1] + 0.06 * hs, chin[2] - 0.22 * hs], beardTip, coatDark, coatEm);

    // Classic Goat Eyes (Golden Amber Iris + Horizontal Black Pupil!)
    const blink = (!isDead && Math.sin(time * 1.8 + goat.seed * 0.1) > 0.95);
    const eyeH = blink ? 0.03 * hs : 0.15 * hs;
    for (const side of [-1, 1]) {
        const ex = side * hs * 0.56;
        const ey = hs * 0.16;
        const ez = hs * 0.28;
        // Sclera / golden iris
        hQuad(
            [ex, ey - eyeH, ez - 0.14 * hs],
            [ex + side * 0.03 * hs, ey - eyeH, ez + 0.14 * hs],
            [ex + side * 0.03 * hs, ey + eyeH, ez + 0.14 * hs],
            [ex, ey + eyeH, ez - 0.14 * hs],
            isDead ? [72, 68, 64] : [244, 212, 92], isDead ? 0 : 0.45
        );
        // Horizontal rectangular goat pupil!
        if (!blink && !isDead) {
            hQuad(
                [ex + side * 0.02 * hs, ey - eyeH * 0.32, ez - 0.10 * hs],
                [ex + side * 0.045 * hs, ey - eyeH * 0.32, ez + 0.10 * hs],
                [ex + side * 0.045 * hs, ey + eyeH * 0.32, ez + 0.10 * hs],
                [ex + side * 0.02 * hs, ey + eyeH * 0.32, ez - 0.10 * hs],
                [18, 14, 16], 0
            );
        }
    }

    // Ears (Perky or Floppy depending on earDroop!)
    const earLen = (dna.earLength || 0.28) * s * 1.1;
    const earDroop = dna.earDroop ?? 0.25;
    for (const side of [-1, 1]) {
        const earTwitch = isDead ? 0 : Math.sin(time * 4.2 + side + goat.seed) * 0.04;
        const e0 = [side * hs * 0.52, hs * 0.34, -hs * 0.14];
        const eTip = [
            e0[0] + side * earLen * (1.0 - Math.max(0, earDroop) * 0.55),
            e0[1] - earLen * earDroop + earTwitch,
            e0[2] + earLen * 0.12
        ];
        hTri(e0, [e0[0], e0[1] - 0.14 * hs, e0[2] + 0.10 * hs], eTip, coatMain, coatEm);
        hTri(e0, eTip, [e0[0], e0[1] - 0.10 * hs, e0[2] - 0.10 * hs], coatDark, coatEm);
    }

    // Procedural 3D Horns (Bucks +25% larger, Does sleeker!)
    const hType = dna.hornType || 'curved';
    const hLen = (dna.hornLen || 0.48) * s * growth * (isBuck ? 1.25 : 0.80);
    const hSpr = (dna.hornSpread || 0.32);
    const hEm = Math.max(dna.hornGlow || 0, (hType === 'lantern' || hType === 'halo_horns' || hType === 'crystal_spire') ? 0.65 : 0.05);

    if (hType !== 'none' && hLen > 0.06) {
        for (const side of [-1, 1]) {
            const hb = [side * hs * 0.28, hs * 0.52, -hs * 0.06];
            if (hType === 'nub') {
                hTube(hb, [hb[0] + side * 0.08 * s, hb[1] + hLen * 0.45, hb[2] - 0.05 * s], 0.06 * s, 0.02 * s, hornCol, 4, hEm);
            } else if (hType === 'curved' || hType === 'lantern' || hType === 'third_eye' || hType === 'halo_horns') {
                const p1 = [hb[0] + side * hLen * hSpr * 0.55, hb[1] + hLen * 0.62, hb[2] - hLen * 0.25];
                const p2 = [hb[0] + side * hLen * hSpr * 1.05, hb[1] + hLen * 0.86, hb[2] - hLen * 0.72];
                const p3 = [hb[0] + side * hLen * hSpr * 1.25, hb[1] + hLen * 0.68, hb[2] - hLen * 1.15];
                hTube(hb, p1, 0.075 * s, 0.06 * s, hornCol, 4, hEm);
                hTube(p1, p2, 0.06 * s, 0.042 * s, hornCol, 4, hEm);
                hTube(p2, p3, 0.042 * s, 0.015 * s, hornTip, 4, hEm);
                if (hType === 'lantern') {
                    // Glowing hanging lantern orb off each horn tip!
                    const lSw = Math.sin(time * 2.8 + side) * 0.04;
                    const lc = [p3[0] + lSw, p3[1] - 0.16 * s, p3[2]];
                    const lr = 0.11 * s;
                    hTri([lc[0], lc[1] + lr, lc[2]], [lc[0] - lr, lc[1], lc[2]], [lc[0] + lr, lc[1], lc[2]], hornTip, 0.95);
                    hTri([lc[0], lc[1] - lr, lc[2]], [lc[0] + lr, lc[1], lc[2]], [lc[0] - lr, lc[1], lc[2]], hornCol, 0.85);
                }
            } else if (hType === 'ram_curl') {
                // Big bighorn ram spiral looping back, down, and forward past cheeks!
                const p1 = [hb[0] + side * hLen * 0.45, hb[1] + hLen * 0.45, hb[2] - hLen * 0.30];
                const p2 = [hb[0] + side * hLen * 0.82, hb[1] - hLen * 0.05, hb[2] - hLen * 0.42];
                const p3 = [hb[0] + side * hLen * 0.78, hb[1] - hLen * 0.34, hb[2] + hLen * 0.05];
                const p4 = [hb[0] + side * hLen * 0.62, hb[1] - hLen * 0.16, hb[2] + hLen * 0.38];
                hTube(hb, p1, 0.11 * s, 0.095 * s, hornCol, 5, hEm);
                hTube(p1, p2, 0.095 * s, 0.08 * s, hornCol, 5, hEm);
                hTube(p2, p3, 0.08 * s, 0.06 * s, hornTip, 5, hEm);
                hTube(p3, p4, 0.06 * s, 0.025 * s, hornTip, 4, hEm);
            } else if (hType === 'spiral') {
                // Tall corkscrew Markhor horns!
                let cur = hb;
                for (let k = 1; k <= 4; k++) {
                    const t = k / 4;
                    const ang = t * Math.PI * 3.0 * side;
                    const nxt = [
                        hb[0] + side * hLen * hSpr * t + Math.cos(ang) * 0.08 * s,
                        hb[1] + hLen * 1.15 * t,
                        hb[2] - hLen * 0.25 * t + Math.sin(ang) * 0.08 * s
                    ];
                    hTube(cur, nxt, 0.075 * s * (1 - (k - 1) * 0.18), 0.075 * s * (1 - k * 0.20), k > 2 ? hornTip : hornCol, 4, hEm);
                    cur = nxt;
                }
            } else if (hType === 'antler') {
                const p1 = [hb[0] + side * hLen * 0.45, hb[1] + hLen * 0.55, hb[2] - hLen * 0.15];
                const p2 = [hb[0] + side * hLen * 0.90, hb[1] + hLen * 1.05, hb[2] - hLen * 0.35];
                hTube(hb, p1, 0.065 * s, 0.045 * s, hornCol, 4, hEm);
                hTube(p1, p2, 0.045 * s, 0.02 * s, hornTip, 4, hEm);
                // Branching tines!
                hTube(p1, [p1[0] + side * 0.16 * s, p1[1] + 0.36 * hLen, p1[2] + 0.22 * hLen], 0.038 * s, 0.015 * s, hornTip, 4, hEm);
                hTube(p2, [p2[0] + side * 0.24 * s, p2[1] + 0.28 * hLen, p2[2] + 0.10 * hLen], 0.03 * s, 0.012 * s, hornTip, 4, hEm);
            } else if (hType === 'crown') {
                const gold = [245, 206, 72];
                const p1 = [hb[0] + side * hLen * 0.35, hb[1] + hLen * 0.72, hb[2]];
                hTube(hb, p1, 0.06 * s, 0.025 * s, gold, 4, 0.65);
                hTube([side * hs * 0.12, hs * 0.54, hs * 0.08], [side * hs * 0.16, hs * 0.54 + hLen * 0.62, hs * 0.14], 0.045 * s, 0.015 * s, gold, 4, 0.75);
            } else if (hType === 'crystal_spire') {
                const tip = [hb[0] + side * hLen * hSpr * 0.85, hb[1] + hLen * 1.25, hb[2] - hLen * 0.18];
                hTube(hb, tip, 0.10 * s, 0.01 * s, hornTip, 4, 0.85);
                const subTip = [hb[0] + side * hLen * 0.65, hb[1] + hLen * 0.75, hb[2] + 0.10 * s];
                hTube(hb, subTip, 0.06 * s, 0.01 * s, hornCol, 4, 0.75);
            }
        }

        // Special center-head mystic features!
        if (hType === 'third_eye') {
            const ec = [0, hs * 0.88, hs * 0.10];
            const er = 0.24 * s;
            const eBlink = (!isDead && Math.sin(time * 2.1 + 1.0) > 0.94) ? 0.18 : 1.0;
            for (const zSign of [1, -1]) {
                const z0 = zSign * 0.03, z1 = zSign * 0.06, z2 = zSign * 0.08;
                for (let i = 0; i < 6; i++) {
                    const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2;
                    hTri(vAdd(ec, [0, 0, z0]), vAdd(ec, [Math.cos(a0) * er, Math.sin(a0) * er * eBlink, z0]), vAdd(ec, [Math.cos(a1) * er, Math.sin(a1) * er * eBlink, z0]), [245, 240, 230], 0.55);
                    hTri(vAdd(ec, [0, 0, z1]), vAdd(ec, [Math.cos(a0) * er * 0.55, Math.sin(a0) * er * 0.55 * eBlink, z1]), vAdd(ec, [Math.cos(a1) * er * 0.55, Math.sin(a1) * er * 0.55 * eBlink, z1]), hornTip, 0.8);
                    hTri(vAdd(ec, [0, 0, z2]), vAdd(ec, [Math.cos(a0) * er * 0.24, Math.sin(a0) * er * 0.24 * eBlink, z2]), vAdd(ec, [Math.cos(a1) * er * 0.24, Math.sin(a1) * er * 0.24 * eBlink, z2]), [20, 14, 24], 0);
                }
            }
        } else if (hType === 'halo_horns') {
            const hc = [0, hs * 0.95 + hLen * 0.35, -hs * 0.15];
            const hr = 0.34 * s;
            for (let i = 0; i < 8; i++) {
                const a0 = (i / 8) * Math.PI * 2 + time * 1.5;
                const a1 = ((i + 1) / 8) * Math.PI * 2 + time * 1.5;
                hTri(
                    vAdd(hc, [Math.cos(a0) * hr, 0, Math.sin(a0) * hr]),
                    vAdd(hc, [Math.cos(a1) * hr, 0, Math.sin(a1) * hr]),
                    vAdd(hc, [Math.cos(a1) * hr * 0.80, 0.05 * s, Math.sin(a1) * hr * 0.80]),
                    [255, 236, 130], 0.95
                );
            }
        }
    }

    // Transform head triangles into world goat space with gentle curious look-around!
    const headYaw = isDead ? 0.35 : Math.sin(time * 0.95 + goat.seed) * 0.18;
    const headPitch = isDead ? 0.45 : Math.sin(time * 1.45 + goat.seed) * 0.08;
    const xfHead = (v) => {
        let p = rotX(v, headPitch);
        p = rotY(p, headYaw);
        return [p[0] + neckTop[0], p[1] + neckTop[1], p[2] + neckTop[2]];
    };
    for (const ht of headTris) {
        addTri(xfHead(ht.v0), xfHead(ht.v1), xfHead(ht.v2), ht.col, ht.emissive);
    }

    // -------------------------------------------------------------------------
    // 6. ORBITERS & PASTURE / COSMIC AURAS
    // -------------------------------------------------------------------------
    if (dna.orbiter !== 'none' && !isDead && growth > 0.35) {
        const count = dna.orbiter === 'halo_rings' ? 12 : (dna.orbiter === 'mini_moons' ? 3 : 6);
        for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + time * (dna.orbiter === 'hay_motes' ? 0.6 : 1.15);
            const r = dna.orbiter === 'halo_rings' ? 1.32 : (0.95 + (i % 3) * 0.22);
            const y = torsoY + 0.35 + Math.sin(time * 1.9 + i * 1.4) * 0.42 + (dna.orbiter === 'halo_rings' ? Math.sin(a) * 0.32 : 0);
            const c = [Math.cos(a) * r, y, Math.sin(a) * r];
            const sz = dna.orbiter === 'mini_moons' ? 0.15 : 0.075;
            const oCol = dna.orbiter === 'butterflies' ? [255, 212, 118] :
                         dna.orbiter === 'hay_motes' ? [242, 224, 140] :
                         dna.orbiter === 'clover_sparks' ? [132, 238, 165] :
                         dna.orbiter === 'mini_moons' ? hslToRgb((dna.hornHue + i * 80 + chroma) % 360, 75, 76) :
                         hslToRgb((dna.hornHue + 120 + chroma) % 360, 90, 72);
            if (dna.orbiter === 'butterflies') {
                const flap = Math.sin(time * 12 + i * 2) * sz;
                addTri(c, vAdd(c, [-sz * 1.4, flap, 0]), vAdd(c, [0, 0, sz]), oCol, 0.75);
                addTri(c, vAdd(c, [sz * 1.4, flap, 0]), vAdd(c, [0, 0, sz]), oCol, 0.75);
            } else {
                addTri(vAdd(c, [0, sz, 0]), vAdd(c, [-sz, 0, 0]), vAdd(c, [sz, 0, 0]), oCol, 0.95);
                addTri(vAdd(c, [0, -sz, 0]), vAdd(c, [sz, 0, 0]), vAdd(c, [-sz, 0, 0]), oCol, 0.85);
            }
        }
    }

    return tris;
}

// =============================================================================
// HALF-LIFE 1 / GOLDSRC-ESQUE LOW-POLY 3D NPC BUILDER (Faceted, Angular, Jaw-Flap!)
// =============================================================================
export function buildNpcGeometry(npcStyle, time = 0, happyTimer = 0, talkTimer = 0) {
    const tris = [];
    const addTri = (v0, v1, v2, col, emissive = 0) => tris.push({ v0, v1, v2, col, emissive });
    const addQuad = (a, b, c, d, col, emissive = 0) => { addTri(a, b, c, col, emissive); addTri(a, c, d, col, emissive); };

    const addFrustum = (cx, y0, cz, rx0, rz0, y1, rx1, rz1, sides, col, emissive = 0, rotOff = 0) => {
        for (let i = 0; i < sides; i++) {
            const a0 = (i / sides) * Math.PI * 2 + rotOff;
            const a1 = ((i + 1) / sides) * Math.PI * 2 + rotOff;
            const p00 = [cx + Math.cos(a0) * rx0, y0, cz + Math.sin(a0) * rz0];
            const p10 = [cx + Math.cos(a1) * rx0, y0, cz + Math.sin(a1) * rz0];
            const p11 = [cx + Math.cos(a1) * rx1, y1, cz + Math.sin(a1) * rz1];
            const p01 = [cx + Math.cos(a0) * rx1, y1, cz + Math.sin(a0) * rz1];
            addQuad(p00, p10, p11, p01, col, emissive);
        }
    };

    const addBox = (cx, cy, cz, sx, sy, sz, col, emissive = 0) => {
        const x0 = cx - sx / 2, x1 = cx + sx / 2;
        const y0 = cy - sy / 2, y1 = cy + sy / 2;
        const z0 = cz - sz / 2, z1 = cz + sz / 2;
        const p000 = [x0, y0, z0], p100 = [x1, y0, z0], p110 = [x1, y1, z0], p010 = [x0, y1, z0];
        const p001 = [x0, y0, z1], p101 = [x1, y0, z1], p111 = [x1, y1, z1], p011 = [x0, y1, z1];
        addQuad(p001, p101, p111, p011, col, emissive);
        addQuad(p100, p000, p010, p110, col, emissive);
        addQuad(p010, p011, p111, p110, col, emissive);
        addQuad(p000, p100, p101, p001, col, emissive);
        addQuad(p101, p100, p110, p111, col, emissive);
        addQuad(p000, p001, p011, p010, col, emissive);
    };

    const s = npcStyle || {};
    const robe = s.robe || [205, 208, 204];
    const shirt = s.shirt || [164, 174, 178];
    const trim = s.trim || [148, 42, 42];
    const skin = s.skin || [218, 180, 150];
    const skinDark = [Math.round(skin[0] * 0.80), Math.round(skin[1] * 0.78), Math.round(skin[2] * 0.78)];
    const hair = s.hair || [178, 174, 168];
    const hatCol = s.hatCol || [68, 62, 56];
    const hatType = s.hat || 'scientist';

    const jump = happyTimer > 0 ? Math.abs(Math.sin(happyTimer * 10)) * 0.16 : 0;
    const breath = Math.sin(time * 2.1) * 0.025 + jump;
    const headYaw = Math.sin(time * 0.85) * 0.16;
    const headPitch = Math.sin(time * 1.3) * 0.06;
    const talking = (talkTimer > 0 || happyTimer > 0);
    const jawDrop = talking ? (0.04 + Math.abs(Math.sin(time * 18)) * 0.09) : 0.0;

    addFrustum(0, -0.95 + breath * 0.4, 0, 0.36, 0.22, -0.05 + breath * 0.6, 0.56, 0.28, 6, robe, 0, Math.PI / 6);
    addFrustum(0, -0.05 + breath * 0.6, 0, 0.56, 0.28, 0.14 + breath * 0.7, 0.24, 0.18, 6, robe, 0, Math.PI / 6);
    addTri([-0.16, 0.10 + breath * 0.7, 0.24], [0.16, 0.10 + breath * 0.7, 0.24], [0, -0.34 + breath * 0.6, 0.30], shirt);
    addTri([-0.05, 0.06 + breath * 0.7, 0.27], [0.05, 0.06 + breath * 0.7, 0.27], [0, -0.44 + breath * 0.6, 0.31], trim, 0.1);
    addTri([-0.26, 0.06 + breath * 0.7, 0.25], [-0.14, 0.11 + breath * 0.7, 0.26], [-0.04, -0.30 + breath * 0.6, 0.30], [robe[0] * 0.88 | 0, robe[1] * 0.88 | 0, robe[2] * 0.88 | 0]);
    addTri([0.14, 0.11 + breath * 0.7, 0.26], [0.26, 0.06 + breath * 0.7, 0.25], [0.04, -0.30 + breath * 0.6, 0.30], [robe[0] * 0.88 | 0, robe[1] * 0.88 | 0, robe[2] * 0.88 | 0]);

    for (const side of [-1, 1]) {
        const gesture = (talking && side === 1) ? Math.sin(time * 6) * 0.14 : (happyTimer > 0 ? 0.24 : 0);
        const shX = side * 0.50, shY = -0.02 + breath * 0.65;
        const elX = side * 0.58, elY = -0.44 + breath * 0.6 + gesture * 0.5;
        const haX = side * 0.42, haY = -0.48 + breath * 0.6 + gesture;
        addFrustum(shX, elY, 0.02, 0.11, 0.11, shY, 0.14, 0.13, 5, robe);
        addBox((elX + haX) * 0.5, (elY + haY) * 0.5, 0.18, 0.16, 0.16, 0.36, robe);
        addBox(haX, haY, 0.38, 0.15, 0.12, 0.16, skin);
    }

    const neckY = 0.12 + breath * 0.75;
    addFrustum(0, neckY, 0, 0.15, 0.14, neckY + 0.20, 0.14, 0.13, 6, skinDark);

    const headBaseY = neckY + 0.16;
    const headTris = [];
    const hTri = (a, b, c, col, em = 0) => headTris.push({ v0: a, v1: b, v2: c, col, emissive: em });
    const hQuad = (a, b, c, d, col, em = 0) => { hTri(a, b, c, col, em); hTri(a, c, d, col, em); };

    const hFrustum = (y0, rx0, rz0, y1, rx1, rz1, col, em = 0) => {
        const sides = 6;
        for (let i = 0; i < sides; i++) {
            const a0 = (i / sides) * Math.PI * 2 + Math.PI / 6;
            const a1 = ((i + 1) / sides) * Math.PI * 2 + Math.PI / 6;
            hQuad(
                [Math.cos(a0) * rx0, y0, Math.sin(a0) * rz0],
                [Math.cos(a1) * rx0, y0, Math.sin(a1) * rz0],
                [Math.cos(a1) * rx1, y1, Math.sin(a1) * rz1],
                [Math.cos(a0) * rx1, y1, Math.sin(a0) * rz1],
                col, em
            );
        }
    };

    hFrustum(0.0 - jawDrop, 0.15, 0.16, 0.17 - jawDrop * 0.4, 0.25, 0.24, skinDark);
    if (jawDrop > 0.02) {
        hQuad([-0.10, 0.11 - jawDrop, 0.22], [0.10, 0.11 - jawDrop, 0.22], [0.09, 0.17, 0.24], [-0.09, 0.17, 0.24], [38, 18, 20]);
    } else {
        hQuad([-0.10, 0.13, 0.23], [0.10, 0.13, 0.23], [0.10, 0.15, 0.23], [-0.10, 0.15, 0.23], [88, 56, 52]);
    }
    hFrustum(0.16, 0.25, 0.24, 0.40, 0.29, 0.29, skin);
    hFrustum(0.40, 0.29, 0.29, 0.56, 0.26, 0.27, skin);
    hFrustum(0.56, 0.26, 0.27, 0.64, 0.14, 0.16, hatType === 'scientist' ? skin : hair);

    const nTip = [0, 0.24, 0.37];
    hTri([-0.06, 0.22, 0.26], [0.06, 0.22, 0.26], nTip, skinDark);
    hTri([-0.06, 0.22, 0.26], nTip, [0, 0.37, 0.28], skin);
    hTri([0.06, 0.22, 0.26], [0, 0.37, 0.28], nTip, skin);

    hQuad([-0.22, 0.37, 0.26], [0.22, 0.37, 0.26], [0.20, 0.42, 0.29], [-0.20, 0.42, 0.29], skinDark);
    const blink = Math.sin(time * 1.9 + 1.2) > 0.96;
    const eyeCol = s.glowEyes || [24, 24, 30];
    const eyeEm = s.glowEyes ? 0.9 : 0;
    const eyH = blink ? 0.015 : 0.055;
    for (const sx of [-0.11, 0.11]) {
        if (!s.glowEyes) hQuad([sx - 0.055, 0.31, 0.275], [sx + 0.055, 0.31, 0.275], [sx + 0.055, 0.31 + eyH, 0.275], [sx - 0.055, 0.31 + eyH, 0.275], [225, 224, 218]);
        hQuad([sx - 0.03, 0.315, 0.285], [sx + 0.03, 0.315, 0.285], [sx + 0.03, 0.315 + eyH * 0.8, 0.285], [sx - 0.03, 0.315 + eyH * 0.8, 0.285], eyeCol, eyeEm);
    }

    for (const side of [-1, 1]) {
        hTri([side * 0.27, 0.24, 0.0], [side * 0.33, 0.31, -0.02], [side * 0.27, 0.37, 0.0], skinDark);
    }

    if (s.glasses) {
        const gCol = [48, 44, 42];
        const lens = [165, 210, 225];
        for (const sx of [-0.11, 0.11]) {
            hQuad([sx - 0.08, 0.29, 0.30], [sx + 0.08, 0.29, 0.30], [sx + 0.08, 0.39, 0.30], [sx - 0.08, 0.39, 0.30], lens, 0.35);
            hQuad([sx - 0.09, 0.38, 0.31], [sx + 0.09, 0.38, 0.31], [sx + 0.09, 0.40, 0.31], [sx - 0.09, 0.40, 0.31], gCol);
        }
        hQuad([-0.03, 0.34, 0.31], [0.03, 0.34, 0.31], [0.03, 0.36, 0.31], [-0.03, 0.36, 0.31], gCol);
    }

    if (s.beard) {
        hTri([-0.19, 0.14 - jawDrop, 0.23], [0.19, 0.14 - jawDrop, 0.23], [0, -0.16 - jawDrop, 0.25], s.beard);
        hTri([-0.14, 0.20, 0.27], [0.14, 0.20, 0.27], [0, 0.15, 0.30], s.beard);
    }

    if (hatType === 'scientist') {
        for (const side of [-1, 1]) {
            hQuad([side * 0.26, 0.34, -0.22], [side * 0.38, 0.42, -0.02], [side * 0.32, 0.56, 0.06], [side * 0.24, 0.50, -0.24], hair);
        }
    } else if (hatType === 'chef') {
        hFrustum(0.54, 0.28, 0.28, 0.66, 0.30, 0.30, [242, 238, 230]);
        hFrustum(0.66, 0.32, 0.32, 0.94, 0.26, 0.26, [250, 246, 240]);
    } else if (hatType === 'witch' || hatType === 'wizard') {
        hFrustum(0.50, 0.56, 0.56, 0.54, 0.30, 0.30, hatCol);
        hFrustum(0.54, 0.28, 0.28, 1.15, 0.02, 0.02, hatCol, hatType === 'wizard' ? 0.2 : 0);
    } else if (hatType === 'hood') {
        hFrustum(0.10, 0.35, 0.34, 0.66, 0.32, 0.32, hatCol);
        hFrustum(0.66, 0.32, 0.32, 0.88, 0.05, 0.08, hatCol);
    } else if (hatType === 'crown') {
        hFrustum(0.52, 0.28, 0.28, 0.72, 0.31, 0.31, [242, 204, 56], 0.45);
    } else if (hatType === 'straw') {
        hFrustum(0.50, 0.58, 0.58, 0.54, 0.28, 0.28, [224, 194, 118]);
        hFrustum(0.54, 0.28, 0.28, 0.72, 0.24, 0.24, [210, 176, 98]);
    } else if (hatType === 'mushroom') {
        hFrustum(0.46, 0.54, 0.54, 0.86, 0.06, 0.06, hatCol, 0.25);
    } else {
        hFrustum(0.50, 0.29, 0.29, 0.66, 0.25, 0.25, hatCol);
        hQuad([-0.24, 0.50, 0.24], [0.24, 0.50, 0.24], [0.20, 0.48, 0.44], [-0.20, 0.48, 0.44], [32, 32, 36]);
    }

    const xfHead = (v) => {
        let p = rotX(v, headPitch);
        p = rotY(p, headYaw);
        return [p[0], p[1] + headBaseY, p[2]];
    };
    for (const ht of headTris) {
        addTri(xfHead(ht.v0), xfHead(ht.v1), xfHead(ht.v2), ht.col, ht.emissive);
    }

    return tris;
}

// =============================================================================
// PS1 3D SOFTWARE RASTERIZER (Unified Single-Canvas Viewport + Full-Frame Dither)
// =============================================================================
export class PS1Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { willReadFrequently: true });
        this.lightDir = vNorm([0.55, 0.78, 0.45]);
    }

    projectAndDrawTris(tris, vx, vy, vw, vh, camDist, fov, cx, cy, rotAngleY, tiltX, yOffset = -0.18) {
        const ctx = this.ctx;
        const projected = [];
        for (let i = 0; i < tris.length; i++) {
            const tr = tris[i];
            const transform = (v) => {
                let p = rotY(v, rotAngleY);
                p = rotX(p, tiltX);
                return [p[0], p[1] + yOffset, p[2] + camDist];
            };
            const p0 = transform(tr.v0);
            const p1 = transform(tr.v1);
            const p2 = transform(tr.v2);
            if (p0[2] <= 0.3 || p1[2] <= 0.3 || p2[2] <= 0.3) continue;

            const e1 = vSub(p1, p0);
            const e2 = vSub(p2, p0);
            const n = vNorm(vCross(e1, e2));
            const ndl = Math.abs(vDot(n, this.lightDir));
            const shade = Math.min(1.18, 0.42 + ndl * 0.65 + tr.emissive * 0.55);

            const s0x = Math.round(cx + (p0[0] / p0[2]) * fov);
            const s0y = Math.round(cy - (p0[1] / p0[2]) * fov);
            const s1x = Math.round(cx + (p1[0] / p1[2]) * fov);
            const s1y = Math.round(cy - (p1[1] / p1[2]) * fov);
            const s2x = Math.round(cx + (p2[0] / p2[2]) * fov);
            const s2y = Math.round(cy - (p2[1] / p2[2]) * fov);

            const depth = (p0[2] + p1[2] + p2[2]) / 3;
            const r = Math.min(255, Math.round(tr.col[0] * shade));
            const g = Math.min(255, Math.round(tr.col[1] * shade));
            const b = Math.min(255, Math.round(tr.col[2] * shade));

            projected.push({ s0x, s0y, s1x, s1y, s2x, s2y, depth, fill: `rgb(${r},${g},${b})` });
        }

        projected.sort((a, b) => b.depth - a.depth);
        for (let i = 0; i < projected.length; i++) {
            const p = projected[i];
            ctx.fillStyle = p.fill;
            ctx.beginPath();
            ctx.moveTo(p.s0x, p.s0y);
            ctx.lineTo(p.s1x, p.s1y);
            ctx.lineTo(p.s2x, p.s2y);
            ctx.closePath();
            ctx.fill();
        }
    }

    renderGoatOnPasture(goat, rotAngleY, tiltX, time, cx, cy, scaleSize = 48, walkPhase = null) {
        const tris = buildGoatGeometry(goat, time, walkPhase);
        this.projectAndDrawTris(tris, 0, 296, 320, 220, 4.35, scaleSize * 1.32, cx, cy, rotAngleY, tiltX, -0.14);
    }

    renderInViewport(goat, rotAngleY, tiltX, time, vx, vy, vw, vh, options = {}) {
        const ctx = this.ctx;
        const isThumb = !!options.isThumb;
        const isShop = !!options.isShop;

        ctx.save();
        ctx.beginPath();
        ctx.rect(vx, vy, vw, vh);
        ctx.clip();

        // 1. Cozy PS1 Sunlit Pasture / Barn Storefront Backdrop
        if (isThumb) {
            const bg = ctx.createLinearGradient(vx, vy, vx, vy + vh);
            bg.addColorStop(0, '#3a5730');
            bg.addColorStop(1, '#22361c');
            ctx.fillStyle = bg;
            ctx.fillRect(vx, vy, vw, vh);
            // Tiny pixel clover/grass blades in pen stall
            ctx.fillStyle = '#4e733e';
            ctx.fillRect(vx + 6, vy + vh - 10, 2, 3);
            ctx.fillRect(vx + vw - 10, vy + vh - 12, 2, 3);
        } else {
            const isCosmic = goat.gen >= 8 || goat.dna.chromaticShift > 0.35;
            const dusk = (Math.sin(time * 0.07 - 0.6) + 1) * 0.5;
            const sky = ctx.createLinearGradient(vx, vy, vx, vy + vh * 0.68);
            if (isShop) {
                sky.addColorStop(0, '#3b281c');
                sky.addColorStop(0.6, '#5c3c28');
                sky.addColorStop(1, '#7a5236');
            } else if (isCosmic) {
                sky.addColorStop(0, '#1f1538');
                sky.addColorStop(0.55, '#3b2254');
                sky.addColorStop(1, '#573666');
            } else {
                const lerpCol = (c1, c2, t) => {
                    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
                    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
                    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
                    return `rgb(${r},${g},${b})`;
                };
                sky.addColorStop(0, lerpCol([84, 134, 168], [30, 30, 62], dusk));
                sky.addColorStop(0.55, lerpCol([154, 190, 182], [78, 52, 88], dusk));
                sky.addColorStop(1, lerpCol([224, 214, 164], [156, 94, 92], dusk));
            }
            ctx.fillStyle = sky;
            ctx.fillRect(vx, vy, vw, vh);

            if (isShop) {
                // Barn interior shelves with milk jugs & tonics
                ctx.fillStyle = '#2b1b12';
                ctx.fillRect(vx, vy + Math.floor(vh * 0.25), vw, 4);
                ctx.fillRect(vx, vy + Math.floor(vh * 0.48), vw, 4);
                const jugCols = ['#e8e2d0', '#6ec4e8', '#ff94b2', '#c98aff', '#ffd66b'];
                for (let i = 0; i < 5; i++) {
                    const bx = vx + 26 + i * 62;
                    ctx.fillStyle = jugCols[i];
                    ctx.fillRect(bx, vy + Math.floor(vh * 0.25) - 10, 7, 10);
                    ctx.fillStyle = '#5c3b23';
                    ctx.fillRect(bx + 2, vy + Math.floor(vh * 0.25) - 12, 3, 2);
                }
            } else {
                // Twinkling pixel stars at dusk / cosmic
                if (dusk > 0.55 || isCosmic) {
                    const alpha = isCosmic ? 0.85 : (dusk - 0.55) * 1.8;
                    ctx.fillStyle = `rgba(255, 244, 210, ${alpha.toFixed(2)})`;
                    for (let s = 0; s < 14; s++) {
                        const sx = vx + ((s * 53 + 17) % vw);
                        const sy = vy + ((s * 29 + 11) % Math.floor(vh * 0.48));
                        if (Math.sin(time * 2.5 + s * 1.7) > -0.2) ctx.fillRect(sx, sy, 2, 2);
                    }
                }
                // Warm diagonal sunbeam during daytime
                if (dusk < 0.65 && !isCosmic) {
                    const beamA = (0.14 * (1 - dusk / 0.65)).toFixed(3);
                    ctx.fillStyle = `rgba(255, 244, 198, ${beamA})`;
                    ctx.beginPath();
                    ctx.moveTo(vx + vw * 0.10, vy);
                    ctx.lineTo(vx + vw * 0.44, vy);
                    ctx.lineTo(vx + vw * 0.78, vy + vh * 0.72);
                    ctx.lineTo(vx + vw * 0.34, vy + vh * 0.72);
                    ctx.closePath();
                    ctx.fill();
                }

                // Distant rolling green pasture hills
                const hillY = vy + Math.floor(vh * 0.58);
                ctx.fillStyle = isCosmic ? '#33244a' : (dusk > 0.6 ? '#2c3d32' : '#4a7042');
                ctx.beginPath();
                ctx.moveTo(vx, hillY + 26);
                ctx.lineTo(vx + vw * 0.22, hillY - 12);
                ctx.lineTo(vx + vw * 0.55, hillY + 8);
                ctx.lineTo(vx + vw * 0.84, hillY - 16);
                ctx.lineTo(vx + vw, hillY + 4);
                ctx.lineTo(vx + vw, hillY + 34);
                ctx.lineTo(vx, hillY + 34);
                ctx.closePath();
                ctx.fill();

                // Wooden Post-and-Rail Pasture Fence behind the goat!
                const fenceTop = vy + Math.floor(vh * 0.55);
                const fenceH = Math.floor(vh * 0.14);
                // Horizontal wooden rails
                ctx.fillStyle = '#6e492b';
                ctx.fillRect(vx, fenceTop + 5, vw, 4);
                ctx.fillRect(vx, fenceTop + 16, vw, 4);
                ctx.fillStyle = '#8c603a';
                ctx.fillRect(vx, fenceTop + 5, vw, 1);
                ctx.fillRect(vx, fenceTop + 16, vw, 1);
                // Vertical fence posts
                for (let px = vx + 16; px < vx + vw; px += 48) {
                    ctx.fillStyle = '#52341d';
                    ctx.fillRect(px, fenceTop, 7, fenceH);
                    ctx.fillStyle = '#7d5432';
                    ctx.fillRect(px + 1, fenceTop + 1, 2, fenceH - 2);
                }
            }

            if (isShop && options.npcStyle) {
                const npcTris = buildNpcGeometry(options.npcStyle, time, options.npcHappy || 0, options.npcTalk || 0);
                const npcRot = -0.22 + Math.sin(time * 0.65) * 0.12;
                this.projectAndDrawTris(
                    npcTris, vx, vy, vw, vh,
                    4.6, vh * 1.18,
                    vx + vw * 0.71, vy + vh * 0.60,
                    npcRot, 0.08, -0.08
                );
            }

            // Ground: Wooden Barn Counter (shop) OR Lush Grassy Pasture (main)
            if (isShop) {
                const wood = ctx.createLinearGradient(vx, vy + vh * 0.68, vx, vy + vh);
                wood.addColorStop(0, '#785032');
                wood.addColorStop(0.2, '#5c3b23');
                wood.addColorStop(1, '#331f12');
                ctx.fillStyle = wood;
                ctx.fillRect(vx, vy + Math.floor(vh * 0.68), vw, Math.ceil(vh * 0.34));
            } else {
                const grass = ctx.createLinearGradient(vx, vy + vh * 0.66, vx, vy + vh);
                grass.addColorStop(0, isCosmic ? '#3b335c' : '#56853c');
                grass.addColorStop(0.35, isCosmic ? '#2b2447' : '#3d6329');
                grass.addColorStop(1, isCosmic ? '#1a152e' : '#253d19');
                ctx.fillStyle = grass;
                ctx.fillRect(vx, vy + Math.floor(vh * 0.66), vw, Math.ceil(vh * 0.36));
                // Pixel grass tufts & tiny daisies
                for (let g = 0; g < 16; g++) {
                    const gx = vx + ((g * 43 + 11) % (vw - 8));
                    const gy = vy + Math.floor(vh * 0.70) + ((g * 19) % Math.floor(vh * 0.24));
                    ctx.fillStyle = isCosmic ? '#6c5ca3' : '#6fa14d';
                    ctx.fillRect(gx, gy, 2, 3);
                    if (g % 5 === 0) {
                        ctx.fillStyle = '#fff2b2';
                        ctx.fillRect(gx + 1, gy - 1, 2, 2);
                    }
                }
            }

            // Soft goat ground shadow
            const goatCenterX = (isShop && options.npcStyle) ? (vx + vw * 0.33) : (vx + vw * 0.5);
            ctx.fillStyle = 'rgba(14, 18, 10, 0.38)';
            ctx.beginPath();
            ctx.ellipse(goatCenterX, vy + vh * 0.79, vw * 0.17, vh * 0.048, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // 2. Build & Project 3D Goat Triangles with PS1 Integer Vertex Snapping
        const tris = buildGoatGeometry(goat, time);
        const camDist = isThumb ? 4.35 : (isShop && options.npcStyle ? 4.85 : 4.25);
        const fov = isThumb ? (vw * 1.16) : (vh * 1.24);
        const cx = (isShop && options.npcStyle) ? (vx + vw * 0.33) : (vx + vw * 0.5);
        const cy = vy + (isThumb ? vh * 0.62 : vh * 0.59);

        this.projectAndDrawTris(tris, vx, vy, vw, vh, camDist, fov, cx, cy, rotAngleY, tiltX, -0.14);

        ctx.restore();
    }
}

// Unified Full-Screen PS1 15-Bit Color Quantization + 4x4 Bayer Dithering + Subtle Scanlines
export function applyPS1PostProcess(ctx, W, H, enableDither = true) {
    if (!enableDither) return;
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    for (let y = 0; y < H; y++) {
        const row = BAYER4[y & 3];
        const scan = (y & 1) === 1 ? 0.91 : 1.0;
        for (let x = 0; x < W; x++) {
            const idx = (y * W + x) * 4;
            const bias = (row[x & 3] - 7.5) * 1.25;
            d[idx]     = Math.max(0, Math.min(255, (((d[idx]     + bias) & 0xF8) * scan) | 0));
            d[idx + 1] = Math.max(0, Math.min(255, (((d[idx + 1] + bias) & 0xF8) * scan) | 0));
            d[idx + 2] = Math.max(0, Math.min(255, (((d[idx + 2] + bias) & 0xF8) * scan) | 0));
        }
    }
    ctx.putImageData(img, 0, 0);
}
