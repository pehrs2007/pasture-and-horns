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
    // 0. SPECIAL MYTHIC 3D MESHES: SATYR & ENLIGHTENED BUDDHA-GOAT
    // -------------------------------------------------------------------------
    const mut = dna.mutation || 'none';
    const contrastFromSkin = (rgb, skinRgb, scale = 0.54) => {
        const d = Math.hypot(rgb[0] - skinRgb[0], rgb[1] - skinRgb[1], rgb[2] - skinRgb[2]);
        if (d >= 105) return rgb;
        return [
            Math.max(22, Math.round(rgb[0] * scale)),
            Math.max(18, Math.round(rgb[1] * scale * 0.92)),
            Math.max(16, Math.round(rgb[2] * scale * 0.86))
        ];
    };
    const addChestWedge = (yMid, zBack, halfW, halfH, depth, colTop, colBot, em = 0) => {
        const tl = [-halfW, yMid + halfH, zBack];
        const tr = [ halfW, yMid + halfH, zBack];
        const bl = [-halfW * 0.92, yMid - halfH, zBack];
        const br = [ halfW * 0.92, yMid - halfH, zBack];
        const rl = [-halfW * 0.86, yMid - halfH * 0.10, zBack + depth];
        const rr = [ halfW * 0.86, yMid - halfH * 0.10, zBack + depth];
        addQuad(tl, tr, rr, rl, colTop, em);
        addQuad(rl, rr, br, bl, colBot, em);
        addTri(tl, rl, bl, colBot, em);
        addTri(tr, br, rr, colBot, em);
    };

    if (mut === 'satyr' || mut === 'moonshine_satyr' || mut === 'harpy_faun' || mut === 'uber_goat') {
        const isUber = mut === 'uber_goat';
        const isMoon = mut === 'moonshine_satyr';
        const isHarpy = mut === 'harpy_faun';
        const sc = isUber ? s * 1.16 : s;
        const skinMain = isDead ? [138, 124, 112] : (isUber ? [246, 212, 164] : [232, 186, 152]);
        const skinDark = isDead ? [110, 98, 88] : (isUber ? [214, 174, 124] : [198, 150, 116]);
        // Ensure goat bottom fur & matching top clearly contrast with human skin
        const furMain  = isDead ? coatMain : (isUber ? [168, 122, 34] : contrastFromSkin(coatMain, skinMain, 0.52));
        const furDark  = [Math.max(16, Math.round(furMain[0] * 0.74)), Math.max(14, Math.round(furMain[1] * 0.72)), Math.max(12, Math.round(furMain[2] * 0.70))];
        const satHover = (isUber || isHarpy) && !isDead ? (0.16 + Math.sin(time * (isHarpy ? 5.2 : 2.2)) * 0.07) : 0;
        const pelvisY = groundY + legH * (isUber ? 1.08 : 1.02) + idleBob + satHover;
        const chestY = pelvisY + 0.48 * sc;
        const headY = chestY + 0.34 * sc;

        // Bipedal shaggy goat legs with reverse-bend hocks & cloven hooves
        for (const side of [-1, 1]) {
            const ph = side < 0 ? 0 : Math.PI;
            const stride = isWalking ? Math.sin(walkPhase + ph) * 0.24 * sc : (isDead ? 0 : Math.sin(time * 2.0 + ph) * 0.03);
            const lift = isWalking ? Math.max(0, Math.cos(walkPhase + ph)) * 0.14 * sc : 0;
            const hip = [side * 0.16 * sc, pelvisY - 0.04 * sc, 0];
            const knee = [side * 0.18 * sc, pelvisY - legH * 0.36 + lift * 0.4, 0.12 * sc + stride * 0.5];
            const hock = [side * 0.17 * sc, groundY + legH * 0.34 + satHover + lift * 0.7, -0.10 * sc + stride * 0.7];
            const foot = [side * 0.17 * sc, groundY + 0.08 + satHover + lift, 0.04 * sc + stride];
            addTube(hip, knee, 0.12 * sc, 0.095 * sc, furMain, 5, isUber ? 0.22 : coatEm);
            addTube(knee, hock, 0.09 * sc, 0.072 * sc, furMain, 5, isUber ? 0.22 : coatEm);
            addTube(hock, foot, 0.068 * sc, 0.058 * sc, furDark, 4, coatEm);
            addBox(foot[0], foot[1] - 0.04 * sc, foot[2] + 0.03 * sc, 0.11 * sc, 0.09 * sc, 0.14 * sc, isUber ? [232, 188, 66] : hoofCol, isUber ? 0.45 : 0);
        }
        // Shaggy goat hindquarters & wagging goat tail
        addBox(0, pelvisY + 0.04 * sc, 0, 0.42 * sc, 0.24 * sc, 0.28 * sc, furMain, isUber ? 0.22 : coatEm);
        const wag = isDead ? 0 : Math.sin(time * 6.0 + goat.seed) * 0.12 * sc;
        addTube([0, pelvisY + 0.04 * sc, -0.12 * sc], [wag, pelvisY + 0.14 * sc, -0.32 * sc], 0.06 * sc, 0.025 * sc, furDark, 4);

        // Human upper torso & shoulders
        if (isDoe) {
            const topCol = furMain;
            const topDark = furDark;
            const beltCol = isUber ? [255, 224, 96] : contrastFromSkin(coatPat, skinMain, 0.44);
            addTube([0, pelvisY + 0.12 * sc, 0], [0, chestY, 0], 0.145 * sc, 0.195 * sc, topCol, 6, isUber ? 0.22 : coatEm);
            addBox(0, chestY - 0.03 * sc, 0.01 * sc, 0.40 * sc, 0.17 * sc, 0.21 * sc, topCol, isUber ? 0.22 : coatEm);
            for (const side of [-1, 1]) {
                addBox(side * 0.13 * sc, chestY + 0.06 * sc, 0.01 * sc, 0.075 * sc, 0.08 * sc, 0.19 * sc, topDark, coatEm);
            }
            addChestWedge(chestY - 0.055 * sc, 0.115 * sc, 0.185 * sc, 0.08 * sc, 0.125 * sc, topCol, topDark, isUber ? 0.22 : coatEm);
            addBox(0, pelvisY + 0.14 * sc, 0.0, 0.36 * sc, 0.07 * sc, 0.26 * sc, beltCol, isUber ? 0.55 : 0);
        } else {
            addTube([0, pelvisY + 0.12 * sc, 0], [0, chestY, 0], 0.17 * sc, 0.22 * sc, skinMain, 6, isUber ? 0.14 : 0);
            addBox(0, chestY - 0.02 * sc, 0.01 * sc, 0.46 * sc, 0.18 * sc, 0.24 * sc, skinMain, isUber ? 0.14 : 0);
            if (isUber) addBox(0, pelvisY + 0.14 * sc, 0.0, 0.38 * sc, 0.07 * sc, 0.28 * sc, [255, 224, 96], 0.65);
        }
        // Human arms swinging + pan-flute (gilded on Uber-Goat)
        for (const side of [-1, 1]) {
            const swing = isWalking ? Math.sin(walkPhase + (side < 0 ? Math.PI : 0)) * 0.20 * sc : Math.sin(time * 2.2 + side) * 0.05 * sc;
            const sh = [side * (isDoe ? 0.23 : 0.26) * sc, chestY + 0.02 * sc, 0];
            const el = [side * (isDoe ? 0.31 : 0.34) * sc, chestY - 0.22 * sc, 0.04 * sc + swing * 0.5];
            const ha = [side * (isDoe ? 0.25 : 0.28) * sc, chestY - 0.42 * sc, 0.16 * sc + swing];
            addTube(sh, el, (isDoe ? 0.062 : 0.072) * sc, (isDoe ? 0.052 : 0.060) * sc, skinMain, 5);
            addTube(el, ha, (isDoe ? 0.050 : 0.058) * sc, (isDoe ? 0.042 : 0.048) * sc, skinDark, 5);
            addBox(ha[0], ha[1], ha[2], 0.075 * sc, 0.075 * sc, 0.075 * sc, skinMain);
            if (side === 1 && !isDead && !isMoon) {
                const pipeCol = isUber ? [255, 226, 98] : [218, 174, 96];
                for (let r = 0; r < 4; r++) {
                    const rh = (0.15 - r * 0.022) * sc;
                    addBox(ha[0] + (r - 1.5) * 0.028 * sc, ha[1] + 0.02 * sc, ha[2] + 0.06 * sc, 0.022 * sc, rh, 0.022 * sc, pipeCol, isUber ? 0.7 : 0.15);
                }
            }
        }
        // MOONSHINE SATYR: Tiny rusted copper/tin still jug at hip + rising green/amber vapor wisps!
        if (isMoon) {
            const jx = -0.28 * sc, jy = pelvisY + 0.06 * sc, jz = 0.08 * sc;
            addTube([jx, jy - 0.14 * sc, jz], [jx, jy + 0.10 * sc, jz], 0.11 * sc, 0.085 * sc, [168, 92, 48], 6, 0.1);
            addTube([jx, jy + 0.10 * sc, jz], [jx, jy + 0.18 * sc, jz], 0.045 * sc, 0.035 * sc, [118, 72, 42], 5);
            addTube([jx + 0.05 * sc, jy + 0.14 * sc, jz], [jx + 0.14 * sc, jy + 0.22 * sc, jz - 0.04 * sc], 0.018 * sc, 0.014 * sc, [196, 134, 62], 4);
            if (!isDead) {
                for (let v = 0; v < 4; v++) {
                    const phase = (time * 1.4 + v * 0.25) % 1.0;
                    const vx = jx + Math.sin(time * 3.5 + v * 1.9) * 0.08 * sc;
                    const vy = jy + 0.22 * sc + phase * 0.55 * sc;
                    const vz = jz + Math.cos(time * 2.8 + v) * 0.05 * sc;
                    const vr = (0.045 - phase * 0.022) * sc;
                    const vCol = v % 2 === 0 ? [142, 232, 92] : [244, 186, 68];
                    addTri([vx, vy + vr, vz], [vx - vr, vy - vr, vz], [vx + vr, vy - vr, vz], vCol, 0.85);
                }
            }
        }
        // HARPY FAUN: Jagged low-poly feathered wings flapping on its back!
        if (isHarpy) {
            const flap = isDead ? 0.2 : Math.sin(time * 7.2 + goat.seed) * 0.52;
            const wMain = [212, 198, 174];
            const wTip  = [148, 128, 108];
            for (const side of [-1, 1]) {
                const root = [side * 0.14 * sc, chestY + 0.02 * sc, -0.14 * sc];
                const mid  = [side * (0.58 + Math.cos(flap) * 0.16) * sc, chestY + (0.28 + Math.sin(flap) * 0.34) * sc, -0.26 * sc];
                const tip  = [side * (1.02 + Math.cos(flap) * 0.18) * sc, chestY + (0.14 + Math.sin(flap) * 0.56) * sc, -0.20 * sc];
                const low1 = [side * 0.42 * sc, chestY - 0.22 * sc, -0.22 * sc];
                const low2 = [side * 0.78 * sc, chestY - 0.18 * sc + Math.sin(flap) * 0.32 * sc, -0.20 * sc];
                addTri(root, mid, low1, wMain, 0.12);
                addTri(mid, tip, low2, wTip, 0.12);
                addTri(mid, low2, low1, wMain, 0.08);
                // Jagged primary feather tips
                addTri(tip, [tip[0] + side * 0.14 * sc, tip[1] - 0.12 * sc, tip[2]], low2, wTip, 0.15);
            }
        }
        // Human neck, head, hair, pointed ears & curled goat horns
        addTube([0, chestY + 0.06 * sc, 0], [0, headY - 0.10 * sc, 0], 0.08 * sc, 0.075 * sc, skinDark, 5);
        addBox(0, headY, 0.02 * sc, 0.26 * sc, 0.30 * sc, 0.26 * sc, skinMain);
        addBox(0, headY + 0.13 * sc, -0.01 * sc, 0.28 * sc, 0.10 * sc, 0.28 * sc, furDark);
        if (isDoe) {
            const bSway = isDead ? 0 : Math.sin(time * 2.6 + goat.seed) * 0.04 * sc;
            const b0 = [0, headY + 0.05 * sc, -0.14 * sc];
            const b1 = [bSway, headY - 0.16 * sc, -0.22 * sc];
            const b2 = [bSway * 1.6, headY - 0.38 * sc, -0.20 * sc];
            addTube(b0, b1, 0.062 * sc, 0.048 * sc, furDark, 4);
            addTube(b1, b2, 0.046 * sc, 0.022 * sc, furDark, 4);
        }
        for (const side of [-1, 1]) {
            addBox(side * 0.065 * sc, headY + 0.03 * sc, 0.155 * sc, 0.045 * sc, 0.035 * sc, 0.02 * sc, [240, 238, 228]);
            addBox(side * 0.065 * sc, headY + 0.03 * sc, 0.166 * sc, 0.024 * sc, 0.024 * sc, 0.015 * sc, isUber ? [255, 214, 72] : [28, 24, 24], isUber ? 0.9 : 0);
            addTri([side * 0.13 * sc, headY + 0.02 * sc, 0], [side * 0.24 * sc, headY + 0.08 * sc, -0.03 * sc], [side * 0.13 * sc, headY - 0.04 * sc, 0], skinDark);
            const h0 = [side * 0.08 * sc, headY + 0.15 * sc, 0.04 * sc];
            const h1 = [side * 0.19 * sc, headY + 0.30 * sc, -0.06 * sc];
            const h2 = [side * 0.26 * sc, headY + 0.22 * sc, -0.22 * sc];
            addTube(h0, h1, 0.046 * sc, 0.034 * sc, isUber ? [255, 224, 96] : hornCol, 5, isUber ? 0.7 : dna.hornGlow * 0.3);
            addTube(h1, h2, 0.034 * sc, 0.014 * sc, isUber ? [255, 248, 178] : hornTip, 4, isUber ? 0.85 : dna.hornGlow * 0.5);
        }
        addBox(0, headY - 0.01 * sc, 0.16 * sc, 0.045 * sc, 0.07 * sc, 0.05 * sc, skinDark);
        if (!isDoe) {
            addTube([0, headY - 0.14 * sc, 0.12 * sc], [0, headY - 0.26 * sc, 0.14 * sc], 0.055 * sc, 0.015 * sc, furDark, 4);
        }
        // UBER-GOAT: Crisp geometric hexagonal golden halo behind head!
        if (isUber && !isDead) {
            const hR = 0.34 * sc;
            const hc = [0, headY + 0.08 * sc, -0.18 * sc];
            for (let i = 0; i < 6; i++) {
                const a0 = time * 0.6 + (i / 6) * Math.PI * 2;
                const a1 = time * 0.6 + ((i + 1) / 6) * Math.PI * 2;
                addTube(
                    [hc[0] + Math.cos(a0) * hR, hc[1] + Math.sin(a0) * hR, hc[2]],
                    [hc[0] + Math.cos(a1) * hR, hc[1] + Math.sin(a1) * hR, hc[2]],
                    0.026 * sc, 0.026 * sc, [255, 232, 108], 4, 0.95
                );
            }
        }
        return tris;
    }

    // 3. CULT LEADER (SHUB-GOAT): Hooded dark-robed satyr with wriggling tentacles from sleeves & hood
    if (mut === 'cult_leader') {
        const robeDark = isDead ? [56, 50, 62] : [36, 22, 52];
        const robeTrim = isDead ? [78, 68, 86] : [132, 46, 168];
        const tentCol  = isDead ? [68, 82, 76] : [64, 174, 148];
        const pelvisY  = groundY + legH * 0.98 + idleBob;
        const chestY   = pelvisY + 0.48 * s;
        const headY    = chestY + 0.32 * s;
        // Hooves peeking beneath long dark cult robe
        for (const side of [-1, 1]) {
            const stride = isWalking ? Math.sin(walkPhase + (side < 0 ? 0 : Math.PI)) * 0.18 * s : 0;
            addBox(side * 0.15 * s, groundY + 0.05 * s, 0.04 * s + stride, 0.11 * s, 0.10 * s, 0.15 * s, hoofCol);
        }
        // Dark occult robe cone & torso
        addTube([0, groundY + 0.10 * s, 0], [0, chestY + 0.06 * s, 0], 0.34 * s, 0.22 * s, robeDark, 6, 0.06);
        addBox(0, chestY - 0.18 * s, 0.21 * s, 0.08 * s, 0.56 * s, 0.05 * s, robeTrim, 0.35);
        // Wide sleeves with wriggling low-poly tentacles peeking out!
        for (const side of [-1, 1]) {
            const sh = [side * 0.24 * s, chestY + 0.02 * s, 0];
            const cuff = [side * 0.36 * s, chestY - 0.32 * s, 0.14 * s];
            addTube(sh, cuff, 0.095 * s, 0.11 * s, robeDark, 5);
            for (let t = 0; t < 3; t++) {
                const w = isDead ? 0 : Math.sin(time * 4.8 + t * 1.9 + side) * 0.06 * s;
                const tEnd = [cuff[0] + side * (0.08 + t * 0.03) * s + w, cuff[1] - 0.18 * s, cuff[2] + 0.08 * s + w];
                addTube(cuff, tEnd, 0.028 * s, 0.010 * s, tentCol, 4, 0.45);
            }
        }
        // Pointed occult hood, glowing violet eyes, horns poking out & tiny face tentacles!
        addBox(0, headY, 0.0, 0.32 * s, 0.34 * s, 0.32 * s, robeDark);
        addTube([0, headY + 0.14 * s, -0.02 * s], [0, headY + 0.36 * s, -0.14 * s], 0.17 * s, 0.03 * s, robeDark, 5);
        addBox(0, headY - 0.02 * s, 0.155 * s, 0.20 * s, 0.22 * s, 0.04 * s, [14, 10, 18]);
        for (const side of [-1, 1]) {
            addBox(side * 0.055 * s, headY + 0.03 * s, 0.18 * s, 0.036 * s, 0.026 * s, 0.02 * s, [224, 96, 255], 0.95);
            const h0 = [side * 0.10 * s, headY + 0.16 * s, 0.02 * s];
            const h1 = [side * 0.24 * s, headY + 0.32 * s, -0.08 * s];
            addTube(h0, h1, 0.042 * s, 0.016 * s, hornCol, 4, 0.4);
        }
        for (let t = -1; t <= 1; t++) {
            const w = isDead ? 0 : Math.sin(time * 5.2 + t * 2.1) * 0.04 * s;
            addTube([t * 0.05 * s, headY - 0.08 * s, 0.16 * s], [t * 0.07 * s + w, headY - 0.22 * s, 0.20 * s], 0.024 * s, 0.008 * s, tentCol, 4, 0.5);
        }
        return tris;
    }

    // 4. THE TAXPAYER: Suspiciously human-proportioned satyr in grey trousers, necktie, clipboard & tiny horns
    if (mut === 'taxpayer') {
        const skinMain = isDead ? [138, 124, 112] : [228, 188, 158];
        const skinDark = isDead ? [110, 98, 88] : [196, 156, 126];
        const trouser  = [88, 94, 104];
        const shirtCol = [226, 226, 222];
        const tieCol   = [184, 38, 42];
        const pelvisY  = groundY + legH * 1.04 + idleBob;
        const chestY   = pelvisY + 0.50 * s;
        const headY    = chestY + 0.32 * s;
        // Blocky grey trousers & dress shoes/hooves
        for (const side of [-1, 1]) {
            const ph = side < 0 ? 0 : Math.PI;
            const stride = isWalking ? Math.sin(walkPhase + ph) * 0.20 * s : 0;
            addBox(side * 0.12 * s, groundY + legH * 0.52, stride * 0.5, 0.16 * s, legH * 0.92, 0.17 * s, trouser);
            addBox(side * 0.12 * s, groundY + 0.06 * s, 0.04 * s + stride, 0.13 * s, 0.09 * s, 0.20 * s, [38, 36, 38]);
        }
        addBox(0, pelvisY + 0.02 * s, 0, 0.40 * s, 0.18 * s, 0.24 * s, trouser);
        // Crisp white dress shirt + red necktie
        addBox(0, (pelvisY + chestY) * 0.5 + 0.04 * s, 0, 0.42 * s, 0.44 * s, 0.24 * s, shirtCol);
        addBox(0, chestY - 0.12 * s, 0.13 * s, 0.06 * s, 0.32 * s, 0.03 * s, tieCol);
        addTri([-0.03 * s, chestY - 0.28 * s, 0.145 * s], [0.03 * s, chestY - 0.28 * s, 0.145 * s], [0, chestY - 0.35 * s, 0.145 * s], tieCol);
        // Arms + Clipboard in right hand!
        for (const side of [-1, 1]) {
            const swing = isWalking ? Math.sin(walkPhase + (side < 0 ? Math.PI : 0)) * 0.16 * s : 0;
            const sh = [side * 0.25 * s, chestY, 0];
            const ha = [side * 0.25 * s, chestY - 0.36 * s, (side === 1 ? 0.20 : 0.05 + swing) * s];
            addTube(sh, ha, 0.065 * s, 0.055 * s, shirtCol, 4);
            addBox(ha[0], ha[1], ha[2], 0.07 * s, 0.07 * s, 0.07 * s, skinMain);
            if (side === 1) {
                // Wooden clipboard with tax form paper
                addBox(ha[0] + 0.02 * s, ha[1] + 0.04 * s, ha[2] + 0.06 * s, 0.20 * s, 0.26 * s, 0.03 * s, [136, 94, 54]);
                addBox(ha[0] + 0.02 * s, ha[1] + 0.04 * s, ha[2] + 0.08 * s, 0.16 * s, 0.21 * s, 0.015 * s, [242, 240, 232]);
            }
        }
        // Suspiciously human head with neat hair & tiny barely-visible nub horns
        addTube([0, chestY + 0.08 * s, 0], [0, headY - 0.10 * s, 0], 0.075 * s, 0.07 * s, skinDark, 5);
        addBox(0, headY, 0.01 * s, 0.25 * s, 0.28 * s, 0.24 * s, skinMain);
        addBox(0, headY + 0.12 * s, -0.01 * s, 0.27 * s, 0.09 * s, 0.26 * s, [68, 58, 52]);
        for (const side of [-1, 1]) {
            addBox(side * 0.06 * s, headY + 0.03 * s, 0.135 * s, 0.042 * s, 0.028 * s, 0.018 * s, [28, 28, 34]);
            // Tiny barely-visible horns!
            addTube([side * 0.07 * s, headY + 0.15 * s, 0.04 * s], [side * 0.09 * s, headY + 0.21 * s, 0.02 * s], 0.022 * s, 0.008 * s, hornCol, 4);
        }
        return tris;
    }

    // 5. DIOGENES GOAT (THE CYNIC): Goat-monk peeking out of overturned wooden barrel with dim crooked halo
    if (mut === 'diogenes') {
        const woodMain = [126, 82, 46];
        const woodDark = [88, 54, 28];
        const ironCol  = [62, 66, 72];
        const skinMain = isDead ? [138, 124, 112] : [224, 184, 148];
        const bY = groundY + 0.38 * s;
        // Overturned horizontal wooden barrel (staves + 2 iron hoops)
        addTube([0, bY, -0.52 * s], [0, bY, 0.34 * s], 0.42 * s, 0.46 * s, woodMain, 8);
        addTube([0, bY, -0.34 * s], [0, bY, -0.26 * s], 0.45 * s, 0.45 * s, ironCol, 8);
        addTube([0, bY, 0.16 * s], [0, bY, 0.24 * s], 0.47 * s, 0.47 * s, ironCol, 8);
        // Dark interior of open front barrel mouth
        addBox(0, bY, 0.32 * s, 0.62 * s, 0.62 * s, 0.06 * s, [24, 16, 12]);
        // Goat-monk torso & head peeking out the barrel opening
        const peekBob = isDead ? 0 : Math.sin(time * 2.0) * 0.03 * s;
        const headY = bY + 0.18 * s + peekBob;
        addBox(0, bY - 0.06 * s, 0.36 * s, 0.38 * s, 0.30 * s, 0.26 * s, woodDark);
        addBox(0, headY, 0.46 * s, 0.28 * s, 0.28 * s, 0.28 * s, coatMain);
        addBox(0, headY - 0.04 * s, 0.62 * s, 0.18 * s, 0.14 * s, 0.16 * s, coatDark);
        for (const side of [-1, 1]) {
            addBox(side * 0.09 * s, headY + 0.04 * s, 0.60 * s, 0.045 * s, 0.026 * s, 0.02 * s, [30, 24, 20]);
            addTube([side * 0.08 * s, headY + 0.14 * s, 0.44 * s], [side * 0.18 * s, headY + 0.30 * s, 0.34 * s], 0.042 * s, 0.015 * s, hornCol, 4);
            // Front hooves resting lazily on barrel rim
            addBox(side * 0.18 * s, bY - 0.24 * s, 0.44 * s, 0.11 * s, 0.09 * s, 0.14 * s, hoofCol);
        }
        // Shaggy cynic beard
        addTube([0, headY - 0.14 * s, 0.60 * s], [0, headY - 0.32 * s, 0.64 * s], 0.065 * s, 0.018 * s, coatDark, 4);
        // Dim, crooked golden halo tilted sideways!
        const hC = [0.06 * s, headY + 0.28 * s, 0.42 * s];
        for (let i = 0; i < 8; i++) {
            const a0 = (i / 8) * Math.PI * 2;
            const a1 = ((i + 1) / 8) * Math.PI * 2;
            let p0 = rotZ([Math.cos(a0) * 0.26 * s, 0, Math.sin(a0) * 0.26 * s], 0.38);
            let p1 = rotZ([Math.cos(a1) * 0.26 * s, 0, Math.sin(a1) * 0.26 * s], 0.38);
            addTube([hC[0] + p0[0], hC[1] + p0[1], hC[2] + p0[2]], [hC[0] + p1[0], hC[1] + p1[1], hC[2] + p1[2]], 0.022 * s, 0.022 * s, [196, 168, 72], 4, 0.42);
        }
        return tris;
    }

    // 6. BIBLICAL SERAPH: Floating horned core + 6 oversized rhythmically flapping wings dotted with pixel eyes
    if (mut === 'biblical_seraph') {
        const goldCol = isDead ? [142, 128, 92] : [255, 224, 96];
        const wingCol = isDead ? [156, 150, 138] : [248, 242, 224];
        const wingShd = isDead ? [120, 114, 102] : [228, 206, 146];
        const cY = groundY + 0.84 * s + (isDead ? 0 : Math.sin(time * 2.4) * 0.09);
        // Blazing horned core with central watching eye
        addBox(0, cY, 0, 0.34 * s, 0.38 * s, 0.34 * s, goldCol, 0.85);
        addBox(0, cY, 0.18 * s, 0.18 * s, 0.12 * s, 0.04 * s, [255, 255, 246], 1.0);
        addBox(0, cY, 0.205 * s, 0.07 * s, 0.09 * s, 0.03 * s, [255, 168, 32], 1.0);
        for (const side of [-1, 1]) {
            addTube([side * 0.12 * s, cY + 0.16 * s, 0], [side * 0.32 * s, cY + 0.44 * s, -0.06 * s], 0.05 * s, 0.015 * s, [255, 244, 162], 4, 0.9);
        }
        // 6 oversized rhythmically flapping wings (sweep in front of center core on beat!)
        const beat = isDead ? 0 : Math.sin(time * 3.8);
        const wingPairs = [
            { yOff:  0.26 * s, tilt:  0.55, span: 1.08 * s, phase: 0.0 },
            { yOff:  0.00 * s, tilt:  0.00, span: 1.24 * s, phase: 0.25 },
            { yOff: -0.24 * s, tilt: -0.52, span: 1.04 * s, phase: 0.5 }
        ];
        for (const wp of wingPairs) {
            const sweep = isDead ? 0.3 : Math.sin(time * 3.8 + wp.phase);
            // When sweep > 0.35 wings fold forward over center; when sweep < 0 they spread wide open!
            const fwdZ = sweep * 0.52 * s;
            const spread = (1.0 - Math.max(0, sweep) * 0.55) * wp.span;
            for (const side of [-1, 1]) {
                const root = [side * 0.16 * s, cY + wp.yOff, 0];
                const mid  = [side * spread * 0.55, cY + wp.yOff + wp.tilt * 0.42 * s, fwdZ * 0.7];
                const tip  = [side * spread, cY + wp.yOff + wp.tilt * 0.72 * s, fwdZ];
                const bot  = [side * spread * 0.52, cY + wp.yOff - 0.24 * s + wp.tilt * 0.22 * s, fwdZ * 0.6];
                addTri(root, mid, bot, wingCol, 0.45);
                addTri(mid, tip, bot, wingShd, 0.35);
                // Pixel eyes dotted across the wing surface
                const ex = (root[0] + mid[0] + tip[0]) / 3;
                const ey = (root[1] + mid[1] + bot[1]) / 3;
                const ez = (root[2] + tip[2]) * 0.5 + 0.04 * s;
                addBox(ex, ey, ez, 0.11 * s, 0.065 * s, 0.05 * s, [255, 252, 240], 0.95);
                addBox(ex, ey, ez + 0.025 * s, 0.045 * s, 0.045 * s, 0.03 * s, [42, 24, 16]);
            }
        }
        return tris;
    }

    // 7. THE DEMIURGE: Classic Gnostic serpentine/coiled Demiurge body with a GOAT HEAD,
    //    unblinking central eye, inside inverted dark-purple & gold rotating rings!
    if (mut === 'demiurge') {
        const purpDark = isDead ? [64, 54, 72] : [48, 20, 76];
        const purpGlow = isDead ? [92, 76, 104] : [132, 54, 198];
        const goldCol  = isDead ? [136, 122, 82] : [248, 204, 72];
        const goldEm   = isDead ? 0.1 : 0.88;
        const floatY   = isDead ? (groundY + 0.35) : (groundY + 0.58 + Math.sin(time * 1.9) * 0.08);
        const headY    = floatY + 0.54 * s;

        // Sinuous coiled serpentine Demiurge (Yaldabaoth) body with gilded ventral plates
        const coils = 8;
        let prevPt = null;
        for (let i = 0; i <= coils; i++) {
            const t = i / coils;
            const ang = t * Math.PI * 2.6 + (isDead ? 0 : time * 1.6);
            const r = (1 - t) * 0.34 * s;
            const pt = [Math.cos(ang) * r, floatY - 0.34 * s + t * 0.72 * s, Math.sin(ang) * r];
            if (prevPt) {
                const rad0 = (0.06 + t * 0.12) * s;
                const rad1 = (0.08 + t * 0.13) * s;
                addTube(prevPt, pt, rad0, rad1, i % 2 === 0 ? purpDark : purpGlow, 6, 0.25);
                addBox((prevPt[0] + pt[0]) * 0.5, (prevPt[1] + pt[1]) * 0.5, (prevPt[2] + pt[2]) * 0.5 + rad1 * 0.65, rad1 * 0.9, rad1 * 0.6, 0.04 * s, goldCol, 0.55);
            }
            prevPt = pt;
        }
        // Radiant archon mane/collar framing the Goat Head
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const p0 = [Math.cos(a) * 0.20 * s, headY - 0.10 * s, Math.sin(a) * 0.16 * s];
            const p1 = [Math.cos(a) * 0.42 * s, headY - 0.02 * s, Math.sin(a) * 0.26 * s];
            addTube(p0, p1, 0.036 * s, 0.012 * s, i % 2 === 0 ? goldCol : purpGlow, 4, 0.75);
        }
        // GOAT HEAD on the Demiurge (elongated caprine skull, sweeping dark-gold horns, single unblinking eye!)
        addBox(0, headY + 0.02 * s, 0.04 * s, 0.32 * s, 0.32 * s, 0.34 * s, purpDark, 0.22);
        addBox(0, headY - 0.06 * s, 0.26 * s, 0.20 * s, 0.16 * s, 0.24 * s, purpGlow, 0.25);
        addTube([0, headY - 0.16 * s, 0.26 * s], [0, headY - 0.34 * s, 0.30 * s], 0.06 * s, 0.014 * s, goldCol, 4, 0.5);
        // Single unblinking cosmic eye right on the brow/face
        addBox(0, headY + 0.06 * s, 0.23 * s, 0.18 * s, 0.11 * s, 0.05 * s, [255, 250, 232], 1.0);
        addBox(0, headY + 0.06 * s, 0.265 * s, 0.075 * s, 0.085 * s, 0.03 * s, [255, 196, 36], 1.0);
        addBox(0, headY + 0.06 * s, 0.285 * s, 0.028 * s, 0.075 * s, 0.02 * s, [18, 8, 28]);
        for (const side of [-1, 1]) {
            // Goat ears + grand curved archon horns
            addTri([side * 0.16 * s, headY + 0.04 * s, 0.02 * s], [side * 0.36 * s, headY - 0.02 * s, -0.04 * s], [side * 0.16 * s, headY - 0.06 * s, 0.02 * s], purpGlow, 0.25);
            const h0 = [side * 0.10 * s, headY + 0.16 * s, 0.04 * s];
            const h1 = [side * 0.28 * s, headY + 0.42 * s, -0.10 * s];
            const h2 = [side * 0.38 * s, headY + 0.30 * s, -0.34 * s];
            addTube(h0, h1, 0.056 * s, 0.038 * s, goldCol, 5, goldEm * 0.8);
            addTube(h1, h2, 0.038 * s, 0.014 * s, purpGlow, 4, 0.7);
        }
        // Inverted dark-purple and gold rotating cosmic rings
        if (!isDead) {
            const rcY = floatY + 0.22 * s;
            const specs = [
                { r: 0.96 * s, tx: 0.65, tz: -0.45, spd: -1.1, col: purpGlow, em: 0.8 },
                { r: 1.14 * s, tx: -0.58, tz: 0.52, spd: 0.85, col: goldCol, em: goldEm }
            ];
            for (const rs of specs) {
                const segs = 12;
                const spin = time * rs.spd;
                const rpt = (a) => {
                    let pt = [Math.cos(a) * rs.r, 0, Math.sin(a) * rs.r];
                    pt = rotX(pt, rs.tx);
                    pt = rotZ(pt, rs.tz);
                    return [pt[0], pt[1] + rcY, pt[2]];
                };
                for (let i = 0; i < segs; i++) {
                    addTube(rpt(spin + (i / segs) * Math.PI * 2), rpt(spin + ((i + 1) / segs) * Math.PI * 2), 0.026 * s, 0.026 * s, rs.col, 4, rs.em);
                }
            }
        }
        return tris;
    }

    // 9. NIRVANA: Ascending column of glowing golden low-poly rings!
    if (mut === 'nirvana') {
        const goldCol = [255, 232, 110];
        for (let r = 0; r < 5; r++) {
            const phase = (time * 0.9 + r * 0.2) % 1.0;
            const ry = groundY + 0.18 + phase * 1.55;
            const rad = (0.58 - phase * 0.34) * s;
            const segs = 10;
            for (let i = 0; i < segs; i++) {
                const a0 = time * (1.2 + r * 0.3) + (i / segs) * Math.PI * 2;
                const a1 = time * (1.2 + r * 0.3) + ((i + 1) / segs) * Math.PI * 2;
                addTube(
                    [Math.cos(a0) * rad, ry, Math.sin(a0) * rad],
                    [Math.cos(a1) * rad, ry, Math.sin(a1) * rad],
                    0.028 * s, 0.028 * s, goldCol, 4, 1.0
                );
            }
        }
        return tris;
    }

    if (mut === 'enlightened') {
        const skinMain = isDead ? [146, 134, 118] : [240, 204, 162];
        const skinDark = isDead ? [116, 106, 92] : [208, 168, 126];
        const sashCol  = isDead ? [132, 108, 72] : [238, 156, 32];
        const goldCol  = isDead ? [148, 132, 86] : [255, 224, 96];
        const goldEm   = isDead ? 0.05 : 0.90;
        // Distinct rich fur & garment color contrasted from human skin
        const furMain  = isDead ? coatMain : contrastFromSkin(coatMain, skinMain, 0.50);
        const furDark  = [Math.max(16, Math.round(furMain[0] * 0.74)), Math.max(14, Math.round(furMain[1] * 0.72)), Math.max(12, Math.round(furMain[2] * 0.70))];
        const floatY   = isDead ? (groundY + 0.14) : (groundY + 0.44 + Math.sin(time * 2.1) * 0.08);
        const waistY   = floatY + 0.14 * s;
        const chestY   = waistY + 0.44 * s;
        const headY    = chestY + 0.32 * s;

        // 1. CROSS-LEGGED GOAT LOWER HALF (BUDDHA LOTUS POSE)
        addBox(0, floatY + 0.04 * s, 0, 0.54 * s, 0.20 * s, 0.38 * s, furMain, 0.10);
        // Tufted goat tail resting behind
        addTube([0, floatY + 0.04 * s, -0.18 * s], [0, floatY + 0.10 * s, -0.34 * s], 0.055 * s, 0.025 * s, furDark, 4);
        // Left & right shaggy goat thighs splayed out, shins folded/crossed in front, cloven hooves resting on opposite thighs
        for (const side of [-1, 1]) {
            const hip   = [side * 0.18 * s, floatY + 0.02 * s, 0.02 * s];
            const knee  = [side * 0.50 * s, floatY - 0.02 * s, 0.22 * s];
            const ankle = [-side * 0.14 * s, floatY + (side < 0 ? 0.05 : 0.09) * s, 0.32 * s];
            addTube(hip, knee, 0.12 * s, 0.10 * s, furMain, 5, 0.08);
            addTube(knee, ankle, 0.095 * s, 0.072 * s, furDark, 5, 0.08);
            // Cloven hoof tucked cleanly into lotus pose
            addBox(ankle[0] - side * 0.04 * s, ankle[1] + 0.01 * s, ankle[2] + 0.03 * s, 0.11 * s, 0.08 * s, 0.12 * s, hoofCol);
            addBox(ankle[0] - side * 0.04 * s, ankle[1] + 0.05 * s, ankle[2] + 0.03 * s, 0.09 * s, 0.03 * s, 0.10 * s, goldCol, goldEm * 0.5);
        }

        // 2. MEDITATING HUMAN UPPER HALF + SAFFRON MONK SASH
        if (isDoe) {
            // Female Enlightened Goat: covered in a goat-colored wool top (contrasted from skin) + single PS1 wedge chest
            const topCol = furMain;
            const topDark = furDark;
            addTube([0, waistY, 0], [0, chestY, 0], 0.15 * s, 0.20 * s, topCol, 6, 0.10);
            addBox(0, chestY - 0.03 * s, 0.01 * s, 0.42 * s, 0.17 * s, 0.21 * s, topCol, 0.10);
            for (const side of [-1, 1]) {
                addBox(side * 0.13 * s, chestY + 0.06 * s, 0.01 * s, 0.075 * s, 0.08 * s, 0.19 * s, topDark, 0.10);
            }
            addChestWedge(chestY - 0.055 * s, 0.115 * s, 0.185 * s, 0.08 * s, 0.125 * s, topCol, topDark, 0.10);
        } else {
            addTube([0, waistY, 0], [0, chestY, 0], 0.18 * s, 0.23 * s, skinMain, 6, 0.08);
            addBox(0, chestY - 0.02 * s, 0.01 * s, 0.48 * s, 0.18 * s, 0.24 * s, skinMain, 0.08);
        }
        // Draped saffron monk sash across chest & waist
        addTube([-0.22 * s, chestY + 0.08 * s, 0.11 * s], [0.20 * s, waistY + 0.02 * s, 0.13 * s], 0.065 * s, 0.075 * s, sashCol, 5, 0.22);
        addTube([-0.22 * s, chestY + 0.08 * s, -0.09 * s], [0.20 * s, waistY + 0.02 * s, -0.10 * s], 0.065 * s, 0.075 * s, sashCol, 5, 0.18);
        addBox(0, waistY + 0.02 * s, 0.02 * s, 0.44 * s, 0.12 * s, 0.30 * s, sashCol, 0.18);

        // Arms bent gracefully in Buddha Dhyana meditation mudra (hands resting together in lap)
        for (const side of [-1, 1]) {
            const sh = [side * (isDoe ? 0.23 : 0.26) * s, chestY + 0.02 * s, 0.0];
            const el = [side * (isDoe ? 0.35 : 0.38) * s, waistY + 0.14 * s, 0.10 * s];
            const ha = [side * 0.08 * s, waistY + 0.08 * s, 0.28 * s];
            addTube(sh, el, (isDoe ? 0.060 : 0.070) * s, (isDoe ? 0.050 : 0.058) * s, skinMain, 5, 0.08);
            addTube(el, ha, (isDoe ? 0.048 : 0.056) * s, (isDoe ? 0.040 : 0.046) * s, skinDark, 5, 0.08);
            addBox(ha[0], ha[1], ha[2], 0.08 * s, 0.06 * s, 0.09 * s, skinMain, 0.12);
        }
        // Small radiant golden lotus orb hovering above cupped meditating palms
        if (!isDead) {
            const orbY = waistY + 0.18 * s + Math.sin(time * 3.5) * 0.025 * s;
            addBox(0, orbY, 0.28 * s, 0.09 * s, 0.09 * s, 0.09 * s, [255, 246, 178], 1.0);
        }

        // Serene human head, closed meditating eyes, glowing golden third-eye (urna), topknot & golden goat horns
        addTube([0, chestY + 0.06 * s, 0], [0, headY - 0.10 * s, 0], 0.08 * s, 0.075 * s, skinDark, 5, 0.08);
        addBox(0, headY, 0.02 * s, 0.26 * s, 0.29 * s, 0.25 * s, skinMain, 0.10);
        // Buddha topknot (ushnisha) + braided ponytail on female Enlightened Goats
        addBox(0, headY + 0.17 * s, 0.0, 0.14 * s, 0.10 * s, 0.14 * s, [68, 52, 42]);
        if (isDoe) {
            const bSway = isDead ? 0 : Math.sin(time * 2.2 + goat.seed) * 0.035 * s;
            const b0 = [0, headY + 0.05 * s, -0.13 * s];
            const b1 = [bSway, headY - 0.16 * s, -0.18 * s];
            const b2 = [bSway * 1.5, headY - 0.36 * s, -0.16 * s];
            addTube(b0, b1, 0.058 * s, 0.044 * s, [68, 52, 42], 4);
            addTube(b1, b2, 0.042 * s, 0.020 * s, [68, 52, 42], 4);
        }
        // Glowing golden third eye (urna)
        addBox(0, headY + 0.07 * s, 0.155 * s, 0.036 * s, 0.036 * s, 0.02 * s, goldCol, goldEm);
        addBox(0, headY - 0.01 * s, 0.155 * s, 0.042 * s, 0.065 * s, 0.045 * s, skinDark);
        for (const side of [-1, 1]) {
            // Peaceful closed meditating eyes
            addBox(side * 0.065 * s, headY + 0.02 * s, 0.152 * s, 0.058 * s, 0.016 * s, 0.018 * s, [52, 36, 24]);
            // Elongated serene ears
            addBox(side * 0.15 * s, headY - 0.02 * s, 0.0, 0.04 * s, 0.14 * s, 0.05 * s, skinDark);
            // Sweeping golden goat horns
            const h0 = [side * 0.08 * s, headY + 0.14 * s, 0.03 * s];
            const h1 = [side * 0.22 * s, headY + 0.34 * s, -0.04 * s];
            const h2 = [side * 0.30 * s, headY + 0.44 * s, -0.18 * s];
            addTube(h0, h1, 0.044 * s, 0.032 * s, goldCol, 5, goldEm * 0.75);
            addTube(h1, h2, 0.032 * s, 0.012 * s, [255, 246, 178], 4, goldEm * 0.9);
        }

        // 3. RADIANT GOLDEN HALO BEHIND HEAD (WITH SUNBURST SPOKES)
        const haloSegs = 12;
        const haloR = 0.36 * s;
        const haloC = [0, headY + 0.06 * s, -0.18 * s];
        const haloSpin = isDead ? 0 : time * 0.5;
        for (let i = 0; i < haloSegs; i++) {
            const a0 = haloSpin + (i / haloSegs) * Math.PI * 2;
            const a1 = haloSpin + ((i + 1) / haloSegs) * Math.PI * 2;
            const p0 = [haloC[0] + Math.cos(a0) * haloR, haloC[1] + Math.sin(a0) * haloR, haloC[2]];
            const p1 = [haloC[0] + Math.cos(a1) * haloR, haloC[1] + Math.sin(a1) * haloR, haloC[2]];
            addTube(p0, p1, 0.028 * s, 0.028 * s, goldCol, 4, goldEm);
            if (i % 2 === 0 && !isDead) {
                const rayOut = [haloC[0] + Math.cos(a0) * (haloR + 0.16 * s), haloC[1] + Math.sin(a0) * (haloR + 0.16 * s), haloC[2]];
                addTube(p0, rayOut, 0.018 * s, 0.006 * s, [255, 244, 152], 3, goldEm);
            }
        }

        // 4. SPINNING INTERLOCKING EZEKIEL / CELESTIAL RINGS WITH WATCHING EYES
        if (!isDead) {
            const ringCenterY = floatY + 0.48 * s;
            const ringSpecs = [
                { r: 0.90 * s, tiltX: 0.55, tiltZ: 0.35, speed: 0.9, eyes: 6 },
                { r: 1.08 * s, tiltX: -0.62, tiltZ: -0.42, speed: -0.65, eyes: 6 }
            ];
            for (const rs of ringSpecs) {
                const segs = 14;
                const spin = time * rs.speed;
                const ringPt = (ang) => {
                    let pt = [Math.cos(ang) * rs.r, 0, Math.sin(ang) * rs.r];
                    pt = rotX(pt, rs.tiltX);
                    pt = rotZ(pt, rs.tiltZ);
                    return [pt[0], pt[1] + ringCenterY, pt[2]];
                };
                for (let i = 0; i < segs; i++) {
                    const a0 = spin + (i / segs) * Math.PI * 2;
                    const a1 = spin + ((i + 1) / segs) * Math.PI * 2;
                    addTube(ringPt(a0), ringPt(a1), 0.024 * s, 0.024 * s, goldCol, 4, goldEm * 0.85);
                }
                for (let e = 0; e < rs.eyes; e++) {
                    const ea = spin + (e / rs.eyes) * Math.PI * 2;
                    const ep = ringPt(ea);
                    addBox(ep[0], ep[1], ep[2], 0.095 * s, 0.065 * s, 0.095 * s, [250, 246, 232], 0.9);
                    addBox(ep[0], ep[1], ep[2], 0.045 * s, 0.045 * s, 0.105 * s, [255, 196, 48], 0.95);
                }
            }
            // Subtle floating golden lotus-aura ring beneath the crossed legs
            const baseSegs = 10;
            const baseR = 0.62 * s;
            for (let i = 0; i < baseSegs; i++) {
                const a0 = -time * 0.7 + (i / baseSegs) * Math.PI * 2;
                const a1 = -time * 0.7 + ((i + 1) / baseSegs) * Math.PI * 2;
                addTube(
                    [Math.cos(a0) * baseR, floatY - 0.14 * s, Math.sin(a0) * baseR],
                    [Math.cos(a1) * baseR, floatY - 0.14 * s, Math.sin(a1) * baseR],
                    0.020 * s, 0.020 * s, [255, 214, 96], 3, 0.85
                );
            }
        }
        return tris;
    }

    // -------------------------------------------------------------------------
    // 1. FOUR (OR SIX ELDRITCH!) LOW-POLY LEGS & CLOVEN HOOVES
    // -------------------------------------------------------------------------
    const legPositions = [
        { sx: -1, sz:  1, phase: 0.0 },
        { sx:  1, sz:  1, phase: Math.PI },
        { sx: -1, sz: -1, phase: Math.PI },
        { sx:  1, sz: -1, phase: 0.0 }
    ];
    if (mut === 'six_legs') {
        legPositions.push({ sx: -1, sz: 0.0, phase: Math.PI * 0.5 });
        legPositions.push({ sx:  1, sz: 0.0, phase: Math.PI * 1.5 });
    }
    for (const lp of legPositions) {
        const stride = isWalking ? Math.sin(walkPhase + lp.phase) * 0.22 * s : (isDead ? 0 : Math.sin(time * dna.bobSpeed * 1.4 + lp.phase) * 0.035);
        const lift = isWalking ? Math.max(0, Math.cos(walkPhase + lp.phase)) * 0.14 * s : Math.max(0, stride * 1.4);
        const hipX = lp.sx * bodyW * (lp.sz === 0 ? 0.72 : 0.56);
        const hipZ = lp.sz * bodyLen * 0.34;
        const hipY = torsoY - bodyH * 0.42;
        const kneeY = groundY + legH * 0.46 + hoverY + lift * 0.55;
        const footY = groundY + 0.09 + hoverY + lift;
        const footZ = hipZ + stride;

        const legRad = Math.max(0.065, bodyW * 0.22);
        addTube([hipX, hipY, hipZ], [hipX, kneeY, (hipZ + footZ) * 0.5], legRad * 1.12, legRad * 0.85, coatMain, 4, coatEm);
        addTube([hipX, kneeY, (hipZ + footZ) * 0.5], [hipX, footY, footZ], legRad * 0.82, legRad * 0.68, coatDark, 4, coatEm);
        // Cloven dark hoof (or blazing bronze hoof for Ezekiel!)
        const hCol = (mut === 'seraph_wings' || mut === 'ophanim_wheels') ? [218, 162, 68] : hoofCol;
        addBox(hipX, footY - 0.05, footZ + 0.02, legRad * 1.45, 0.11, legRad * 1.7, hCol, mut === 'ophanim_wheels' ? 0.4 : 0);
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
            } else if (dna.coatType === 'gilded' && (i === 1 || i === 2 || r === 2)) {
                col = [242, 206, 98];
                em = 0.45;
            } else if (dna.coatType === 'abyssal' && ((r * 3 + i) % 3 === 0)) {
                col = [72, 224, 188];
                em = 0.55;
            } else if (i === 4) {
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

    // =========================================================================
    // UNIQUE GOAT BODY MUTATIONS (Ezekiel Body Eyes, 6 Wings, Wheels, Cthulhu!)
    // =========================================================================
    // A. BODY EYES ("Full of eyes round about" — embedded across BOTH flanks!)
    if ((mut === 'body_eyes' || mut === 'void_wings') && !isDead) {
        const eyeCol = mut === 'void_wings' ? [82, 245, 198] : [255, 212, 78];
        for (const side of [-1, 1]) {
            for (let e = -1; e <= 1; e++) {
                const ez = e * bodyLen * 0.25;
                const ey = torsoY + (e === 0 ? 0.06 : -0.02) * bodyH;
                const ex = side * (bodyW * 0.99);
                const eBlink = (Math.sin(time * 2.2 + e * 2.1 + side * 1.4) > 0.92) ? 0.16 : 1.0;
                const er = 0.13 * s;
                // Sclera oval on the flank
                addQuad(
                    [ex + side * 0.02, ey - er * 0.65 * eBlink, ez - er * 1.15],
                    [ex + side * 0.02, ey - er * 0.65 * eBlink, ez + er * 1.15],
                    [ex + side * 0.02, ey + er * 0.65 * eBlink, ez + er * 1.15],
                    [ex + side * 0.02, ey + er * 0.65 * eBlink, ez - er * 1.15],
                    [246, 240, 228], 0.55
                );
                // Glowing iris
                addQuad(
                    [ex + side * 0.04, ey - er * 0.45 * eBlink, ez - er * 0.58],
                    [ex + side * 0.04, ey - er * 0.45 * eBlink, ez + er * 0.58],
                    [ex + side * 0.04, ey + er * 0.45 * eBlink, ez + er * 0.58],
                    [ex + side * 0.04, ey + er * 0.45 * eBlink, ez - er * 0.58],
                    eyeCol, 0.85
                );
                // Dark slit pupil
                addQuad(
                    [ex + side * 0.055, ey - er * 0.36 * eBlink, ez - er * 0.16],
                    [ex + side * 0.055, ey - er * 0.36 * eBlink, ez + er * 0.16],
                    [ex + side * 0.055, ey + er * 0.36 * eBlink, ez + er * 0.16],
                    [ex + side * 0.055, ey + er * 0.36 * eBlink, ez - er * 0.16],
                    [16, 12, 22], 0
                );
            }
        }
    }

    // B. BOOK OF EZEKIEL: SIX SERAPHIM WINGS sprouting from back & shoulders!
    if (mut === 'seraph_wings' && !isDead) {
        const wingPairs = [
            { z:  bodyLen * 0.22, yOff: 0.25, span: 1.15, lift: 0.72, phase: 0.0 },
            { z:  0.0,            yOff: 0.12, span: 1.32, lift: 0.28, phase: 0.9 },
            { z: -bodyLen * 0.24, yOff: 0.02, span: 1.02, lift: -0.18, phase: 1.8 }
        ];
        for (const wp of wingPairs) {
            const flap = Math.sin(time * 3.0 + wp.phase) * 0.22;
            for (const side of [-1, 1]) {
                const root = [side * bodyW * 0.52, torsoY + bodyH * 0.70 + wp.yOff * s, wp.z];
                const mid  = [side * (bodyW * 0.52 + wp.span * 0.55 * s), root[1] + (wp.lift * 0.65 + flap) * s, wp.z - 0.12 * s];
                const tip  = [side * (bodyW * 0.52 + wp.span * s), root[1] + (wp.lift + flap * 1.4) * s, wp.z - 0.32 * s];
                const trail = [side * (bodyW * 0.45 + wp.span * 0.62 * s), root[1] + (wp.lift * 0.3 + flap * 0.8 - 0.28) * s, wp.z - 0.38 * s];
                addTri(root, mid, trail, [248, 240, 214], 0.55);
                addTri(mid, tip, trail, [252, 218, 118], 0.75);
            }
        }
    }

    // C. BOOK OF EZEKIEL: OPHANIM INTERLOCKING SPINNING EYE-WHEELS around torso!
    if (mut === 'ophanim_wheels' && !isDead) {
        const rWheel = Math.max(bodyLen * 0.88, 0.92 * s);
        const rimW = 0.13 * s;
        for (let w = 0; w < 2; w++) {
            const spin = time * (w === 0 ? 1.2 : -1.5);
            const segW = 10;
            for (let i = 0; i < segW; i++) {
                const a0 = (i / segW) * Math.PI * 2 + spin;
                const a1 = ((i + 1) / segW) * Math.PI * 2 + spin;
                const toW = (r, a) => {
                    let p = w === 0
                        ? [Math.cos(a) * r, Math.sin(a) * r, 0]
                        : [Math.cos(a) * r * 0.65, Math.sin(a) * r, Math.cos(a) * r * 0.76];
                    return [p[0], p[1] + torsoY + 0.08 * s, p[2]];
                };
                addQuad(toW(rWheel - rimW, a0), toW(rWheel, a0), toW(rWheel, a1), toW(rWheel - rimW, a1), [245, 204, 78], 0.85);
                // Eye gem studded on every other segment of the wheel!
                if (i % 2 === 0) {
                    const ec = toW(rWheel - rimW * 0.5, (a0 + a1) * 0.5);
                    addBox(ec[0], ec[1], ec[2], 0.09 * s, 0.09 * s, 0.09 * s, [250, 246, 232], 0.9);
                    addBox(ec[0], ec[1], ec[2] + 0.03 * s, 0.04 * s, 0.05 * s, 0.04 * s, [28, 16, 28], 0);
                }
            }
        }
    }

    // D. CTHULHU: ABYSSAL DORSAL FIN RIDGE (on six_legs or abyssal coat!)
    if ((mut === 'six_legs' || dna.coatType === 'abyssal') && !isDead) {
        for (let k = -2; k <= 2; k++) {
            const cz = k * bodyLen * 0.18;
            const cy = torsoY + bodyH * 0.86;
            const tip = [Math.sin(time * 3 + k) * 0.04 * s, cy + (0.28 - Math.abs(k) * 0.04) * s, cz - 0.10 * s];
            addTri([-0.06 * s, cy, cz + 0.06 * s], [0.06 * s, cy, cz + 0.06 * s], tip, [54, 184, 152], 0.55);
            addTri([0, cy, cz - 0.08 * s], [0, cy, cz + 0.08 * s], tip, [36, 118, 108], 0.45);
        }
    }

    // E. CTHULHU: ABYSSAL BAT-MEMBRANE VOID WINGS!
    if (mut === 'void_wings' && !isDead) {
        const flap = Math.sin(time * 2.5) * 0.24;
        for (const side of [-1, 1]) {
            const root = [side * bodyW * 0.48, torsoY + bodyH * 0.72, bodyLen * 0.08];
            const joint = [side * (bodyW * 0.5 + 0.65 * s), root[1] + (0.68 + flap) * s, -0.10 * s];
            const tip1  = [side * (bodyW * 0.5 + 1.25 * s), root[1] + (0.52 + flap * 1.4) * s, -0.35 * s];
            const tip2  = [side * (bodyW * 0.5 + 0.92 * s), root[1] + (-0.08 + flap * 0.9) * s, -0.42 * s];
            const tip3  = [side * (bodyW * 0.45 + 0.42 * s), root[1] + (-0.24 + flap * 0.5) * s, -0.35 * s];
            addTube(root, joint, 0.05 * s, 0.035 * s, [38, 62, 58], 4, 0.15);
            addTube(joint, tip1, 0.035 * s, 0.015 * s, [38, 62, 58], 4, 0.15);
            addTri(root, joint, tip3, [32, 86, 78], 0.28);
            addTri(joint, tip2, tip3, [26, 68, 66], 0.25);
            addTri(joint, tip1, tip2, [44, 124, 110], 0.35);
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
    if (dna.collarType === 'brass_bell' || dna.collarType === 'bronze_censer') {
        const bellSwing = isDead ? 0 : Math.sin(time * 3.4) * 0.05;
        const bTop = [bellSwing, cPos[1] - 0.04 * s, cPos[2] + cRad * 0.95];
        const bBot = [bellSwing * 1.5, cPos[1] - 0.24 * s, cPos[2] + cRad * 1.15];
        const emB = dna.collarType === 'bronze_censer' ? 0.75 : 0.25;
        addTube(bTop, bBot, 0.04 * s, 0.11 * s, dna.collarType === 'bronze_censer' ? [242, 188, 72] : bellCol, 4, emB);
    } else if (dna.collarType === 'floral_wreath') {
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const fx = Math.cos(a) * (cRad * 1.25);
            const fz = cPos[2] + Math.sin(a) * (cRad * 1.25);
            const flCol = i % 2 === 0 ? bellCol : [255, 224, 110];
            addTri([fx - 0.06 * s, cPos[1], fz], [fx + 0.06 * s, cPos[1], fz], [fx, cPos[1] + 0.10 * s, fz], flCol, 0.35);
        }
    } else if (dna.collarType === 'eldritch_sigil') {
        const rRad = cRad * 1.65;
        for (let i = 0; i < 8; i++) {
            const a0 = (i / 8) * Math.PI * 2 + time * 1.6;
            const a1 = ((i + 1) / 8) * Math.PI * 2 + time * 1.6;
            addTri(
                [Math.cos(a0) * rRad, cPos[1] + Math.sin(time * 2) * 0.05, cPos[2] + Math.sin(a0) * rRad],
                [Math.cos(a1) * rRad, cPos[1] + Math.sin(time * 2) * 0.05, cPos[2] + Math.sin(a1) * rRad],
                [Math.cos(a1) * rRad * 0.85, cPos[1] + 0.06 + Math.sin(time * 2) * 0.05, cPos[2] + Math.sin(a1) * rRad * 0.85],
                [82, 240, 194], 0.9
            );
        }
    }

    // -------------------------------------------------------------------------
    // 5. EXPRESSIVE LOW-POLY GOAT HEAD, EYES, EARS, BEARD/TENTACLES & HORNS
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

    // Cud-chewing lower jaw + Goat Beard OR Cthulhu Writhing Face Tentacles!
    const chew = isDead ? 0 : Math.abs(Math.sin(time * 3.4 + goat.seed)) * 0.06 * hs;
    const chin = [0, -0.38 * hs - chew, hs * 0.72];
    if ((mut === 'tentacle_beard' || mut === 'void_wings') && !isDead) {
        // CTHULHU: 5 writhing eldritch tentacles curling from chin & snout!
        const tCol = [54, 152, 132];
        const tTip = [110, 232, 194];
        for (let t = -2; t <= 2; t++) {
            const bx = t * 0.10 * hs;
            const p0 = [bx, chin[1] + 0.08 * hs, chin[2] + (1 - Math.abs(t) * 0.25) * 0.25 * hs];
            const w1 = Math.sin(time * 3.6 + t * 1.3) * 0.10 * s;
            const w2 = Math.cos(time * 3.2 + t * 1.7) * 0.14 * s;
            const p1 = [bx * 1.6 + w1, p0[1] - 0.22 * s, p0[2] + 0.12 * s];
            const p2 = [bx * 2.2 + w2, p1[1] - 0.22 * s, p1[2] + (t === 0 ? 0.14 : -0.06) * s];
            hTube(p0, p1, 0.052 * s, 0.036 * s, tCol, 4, 0.3);
            hTube(p1, p2, 0.036 * s, 0.012 * s, tTip, 4, 0.5);
        }
    } else {
        const beardLen = (dna.beardLen || 0.22) * s * (isBuck ? 1.35 : 0.65);
        const beardTip = [Math.sin(time * 2.5) * 0.02, chin[1] - beardLen, chin[2] - 0.06 * hs];
        hTri([-0.18 * hs, chin[1] + 0.08 * hs, chin[2] - 0.14 * hs], [0.18 * hs, chin[1] + 0.08 * hs, chin[2] - 0.14 * hs], beardTip, coatPat, coatEm);
        hTri([0, chin[1] + 0.06 * hs, chin[2] + 0.12 * hs], [0, chin[1] + 0.06 * hs, chin[2] - 0.22 * hs], beardTip, coatDark, coatEm);
    }

    // Classic Goat Eyes (Golden Amber Iris + Horizontal Black Pupil!)
    const blink = (!isDead && Math.sin(time * 1.8 + goat.seed * 0.1) > 0.95);
    const eyeH = blink ? 0.03 * hs : 0.15 * hs;
    for (const side of [-1, 1]) {
        const ex = side * hs * 0.56;
        const ey = hs * 0.16;
        const ez = hs * 0.28;
        hQuad(
            [ex, ey - eyeH, ez - 0.14 * hs],
            [ex + side * 0.03 * hs, ey - eyeH, ez + 0.14 * hs],
            [ex + side * 0.03 * hs, ey + eyeH, ez + 0.14 * hs],
            [ex, ey + eyeH, ez - 0.14 * hs],
            isDead ? [72, 68, 64] : (mut === 'void_wings' || mut === 'tentacle_beard' ? [96, 248, 202] : [244, 212, 92]),
            isDead ? 0 : 0.55
        );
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

    // Ears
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

    // Procedural 3D Goat Horns (Unique Goat Shapes — no plant bloom copy-pastes!)
    const hType = dna.hornType || 'curved';
    const hLen = (dna.hornLen || 0.48) * s * growth * (isBuck ? 1.25 : 0.80);
    const hSpr = (dna.hornSpread || 0.32);
    const hEm = Math.max(dna.hornGlow || 0, (hType === 'seraph_crown' || hType === 'abyssal_tendril') ? 0.65 : 0.05);

    if (hType !== 'none' && hLen > 0.06) {
        for (const side of [-1, 1]) {
            const hb = [side * hs * 0.28, hs * 0.52, -hs * 0.06];
            if (hType === 'nub') {
                hTube(hb, [hb[0] + side * 0.08 * s, hb[1] + hLen * 0.45, hb[2] - 0.05 * s], 0.06 * s, 0.02 * s, hornCol, 4, hEm);
            } else if (hType === 'curved' || hType === 'four_horn') {
                const p1 = [hb[0] + side * hLen * hSpr * 0.55, hb[1] + hLen * 0.62, hb[2] - hLen * 0.25];
                const p2 = [hb[0] + side * hLen * hSpr * 1.05, hb[1] + hLen * 0.86, hb[2] - hLen * 0.72];
                const p3 = [hb[0] + side * hLen * hSpr * 1.25, hb[1] + hLen * 0.68, hb[2] - hLen * 1.15];
                hTube(hb, p1, 0.075 * s, 0.06 * s, hornCol, 4, hEm);
                hTube(p1, p2, 0.06 * s, 0.042 * s, hornCol, 4, hEm);
                hTube(p2, p3, 0.042 * s, 0.015 * s, hornTip, 4, hEm);
                if (hType === 'four_horn') {
                    // Polycerate Jacob-goat second pair sweeping out the sides!
                    const b2 = [side * hs * 0.42, hs * 0.42, -hs * 0.02];
                    const q1 = [b2[0] + side * hLen * 0.55, b2[1] + hLen * 0.15, b2[2] - hLen * 0.15];
                    const q2 = [b2[0] + side * hLen * 0.82, b2[1] - hLen * 0.15, b2[2] + hLen * 0.22];
                    hTube(b2, q1, 0.065 * s, 0.045 * s, hornCol, 4, hEm);
                    hTube(q1, q2, 0.045 * s, 0.014 * s, hornTip, 4, hEm);
                }
            } else if (hType === 'lyre') {
                // Tall graceful S-curved lyre horns!
                const p1 = [hb[0] + side * hLen * 0.45, hb[1] + hLen * 0.52, hb[2] - hLen * 0.10];
                const p2 = [hb[0] + side * hLen * 0.25, hb[1] + hLen * 1.05, hb[2] - hLen * 0.28];
                const p3 = [hb[0] + side * hLen * 0.58, hb[1] + hLen * 1.38, hb[2] - hLen * 0.15];
                hTube(hb, p1, 0.075 * s, 0.055 * s, hornCol, 4, hEm);
                hTube(p1, p2, 0.055 * s, 0.038 * s, hornCol, 4, hEm);
                hTube(p2, p3, 0.038 * s, 0.012 * s, hornTip, 4, hEm);
            } else if (hType === 'ram_curl') {
                const p1 = [hb[0] + side * hLen * 0.45, hb[1] + hLen * 0.45, hb[2] - hLen * 0.30];
                const p2 = [hb[0] + side * hLen * 0.82, hb[1] - hLen * 0.05, hb[2] - hLen * 0.42];
                const p3 = [hb[0] + side * hLen * 0.78, hb[1] - hLen * 0.34, hb[2] + hLen * 0.05];
                const p4 = [hb[0] + side * hLen * 0.62, hb[1] - hLen * 0.16, hb[2] + hLen * 0.38];
                hTube(hb, p1, 0.11 * s, 0.095 * s, hornCol, 5, hEm);
                hTube(p1, p2, 0.095 * s, 0.08 * s, hornCol, 5, hEm);
                hTube(p2, p3, 0.08 * s, 0.06 * s, hornTip, 5, hEm);
                hTube(p3, p4, 0.06 * s, 0.025 * s, hornTip, 4, hEm);
            } else if (hType === 'spiral') {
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
                hTube(p1, [p1[0] + side * 0.16 * s, p1[1] + 0.36 * hLen, p1[2] + 0.22 * hLen], 0.038 * s, 0.015 * s, hornTip, 4, hEm);
                hTube(p2, [p2[0] + side * 0.24 * s, p2[1] + 0.28 * hLen, p2[2] + 0.10 * hLen], 0.03 * s, 0.012 * s, hornTip, 4, hEm);
            } else if (hType === 'seraph_crown') {
                // Blazing golden Book-of-Ezekiel sunburst crown horns!
                const gold = [252, 214, 86];
                const p1 = [hb[0] + side * hLen * 0.45, hb[1] + hLen * 0.92, hb[2] - hLen * 0.15];
                const p2 = [hb[0] + side * hLen * 0.18, hb[1] + hLen * 1.15, hb[2] + hLen * 0.10];
                hTube(hb, p1, 0.065 * s, 0.018 * s, gold, 4, 0.85);
                hTube([side * hs * 0.14, hs * 0.56, hs * 0.06], p2, 0.05 * s, 0.014 * s, [255, 240, 165], 4, 0.95);
            } else if (hType === 'abyssal_tendril') {
                // Cthulhu writhing tentacle horns!
                let cur = hb;
                for (let k = 1; k <= 4; k++) {
                    const t = k / 4;
                    const wave = Math.sin(time * 3.4 + k * 1.1 + side) * 0.14 * s;
                    const nxt = [
                        hb[0] + side * hLen * 0.55 * t + wave,
                        hb[1] + hLen * 1.05 * t,
                        hb[2] - hLen * 0.35 * t + Math.cos(time * 2.8 + k) * 0.10 * s
                    ];
                    hTube(cur, nxt, 0.08 * s * (1 - (k - 1) * 0.2), 0.08 * s * (1 - k * 0.22), k > 2 ? [96, 238, 198] : [42, 134, 118], 4, 0.65);
                    cur = nxt;
                }
            }
        }
    }

    // Transform head triangles into world goat space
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
    // 6. ORBITERS & EZEKIEL / ABYSSAL AURAS
    // -------------------------------------------------------------------------
    if (dna.orbiter !== 'none' && !isDead && growth > 0.35) {
        const count = dna.orbiter === 'eye_rings' ? 8 : 6;
        for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + time * (dna.orbiter === 'hay_motes' ? 0.6 : 1.15);
            const r = dna.orbiter === 'eye_rings' ? 1.25 : (0.95 + (i % 3) * 0.22);
            const y = torsoY + 0.35 + Math.sin(time * 1.9 + i * 1.4) * 0.40;
            const c = [Math.cos(a) * r, y, Math.sin(a) * r];
            const sz = 0.08;
            const oCol = dna.orbiter === 'butterflies' ? [255, 212, 118] :
                         dna.orbiter === 'hay_motes' ? [242, 224, 140] :
                         dna.orbiter === 'seraph_feathers' ? [255, 242, 184] :
                         dna.orbiter === 'void_spores' ? [82, 244, 196] :
                         [255, 218, 102];
            if (dna.orbiter === 'butterflies' || dna.orbiter === 'seraph_feathers') {
                const flap = Math.sin(time * 10 + i * 2) * sz;
                addTri(c, vAdd(c, [-sz * 1.5, flap, 0]), vAdd(c, [0, 0, sz]), oCol, 0.8);
                addTri(c, vAdd(c, [sz * 1.5, flap, 0]), vAdd(c, [0, 0, sz]), oCol, 0.8);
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

    projectAndDrawTris(tris, vx, vy, vw, vh, camDist, fov, cx, cy, rotAngleY, tiltX, yOffset = -0.18, sealSeams = false) {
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
        if (sealSeams) ctx.lineWidth = 1;
        for (let i = 0; i < projected.length; i++) {
            const p = projected[i];
            ctx.fillStyle = p.fill;
            ctx.beginPath();
            ctx.moveTo(p.s0x, p.s0y);
            ctx.lineTo(p.s1x, p.s1y);
            ctx.lineTo(p.s2x, p.s2y);
            ctx.closePath();
            ctx.fill();
            if (sealSeams) {
                ctx.strokeStyle = p.fill;
                ctx.stroke();
            }
        }
    }

    renderGoatOnPasture(goat, rotAngleY, tiltX, time, cx, cy, scaleSize = 48, walkPhase = null) {
        const tris = buildGoatGeometry(goat, time, walkPhase);
        this.projectAndDrawTris(tris, 0, 296, 320, 220, 4.35, scaleSize * 1.32, cx, cy, rotAngleY, tiltX, -0.14);
    }

    renderButcheredGoat3D(goat, time, state, cx, cy, scaleSize = 112) {
        // Freeze idle animation slightly so the carcass lies still on the butcher block
        const stillGoat = { ...goat, dead: false };
        const rawTris = buildGoatGeometry(stillGoat, time * 0.25, null);

        const dna = goat.dna;
        const growth = Math.max(0.08, Math.min(1.0, goat.growth ?? 1.0));
        const s = 0.48 + 0.52 * growth;
        const sil = dna.silhouette || 'standard';
        const lenMul = sil === 'pygmy' ? 0.80 : (sil === 'longneck' ? 0.96 : 1.0);
        const widMul = (sil === 'pygmy' ? 1.18 : (sil === 'longneck' ? 0.88 : 1.0)) * (dna.gender === 'buck' ? 1.08 : 0.96);
        const legMul = sil === 'pygmy' ? 0.68 : (sil === 'longneck' ? 1.15 : 1.0);
        const bodyLen = (dna.bodyLen || 1.05) * lenMul * s;
        const bodyW   = (dna.bodyWidth || 0.42) * widMul * s;
        const bodyH   = bodyW * 0.90;
        const legH    = (dna.legHeight || 0.64) * legMul * s;
        const torsoY  = -0.92 + legH + bodyH * 0.68;

        // 3D Z-plane cut boundaries aligned with exact torso polygon ring seams!
        // (+Z is head/left when rotAngleY = -PI/2; -Z is rump/right)
        const zCutHead   =  bodyLen * 0.44;
        const zCutRibs   =  0.0;
        const zCutHaunch = -bodyLen * 0.32;

        const skinProg = state.skinProgress || 0;
        const sepHead = state.sepHead || 0;
        const sepShoulder = state.sepShoulder || 0;
        const sepHaunch = state.sepHaunch || 0;
        const peelZ = (bodyLen * 0.56) - skinProg * (bodyLen * 1.24);

        const outTris = [];
        const addCap = (zPos, rx, ry, cyCap, shiftZ, shiftY, faceSign) => {
            const sides = 8;
            const center = [0, cyCap + shiftY, zPos + shiftZ];
            for (let i = 0; i < sides; i++) {
                const a0 = (i / sides) * Math.PI * 2;
                const a1 = ((i + 1) / sides) * Math.PI * 2;
                const p0 = [Math.cos(a0) * rx, cyCap + Math.sin(a0) * ry + shiftY, zPos + shiftZ];
                const p1 = [Math.cos(a1) * rx, cyCap + Math.sin(a1) * ry + shiftY, zPos + shiftZ];
                const b0 = [Math.cos(a0) * rx * 0.28, cyCap + Math.sin(a0) * ry * 0.28 + shiftY, zPos + shiftZ + faceSign * 0.015];
                const b1 = [Math.cos(a1) * rx * 0.28, cyCap + Math.sin(a1) * ry * 0.28 + shiftY, zPos + shiftZ + faceSign * 0.015];
                const bCenter = [0, cyCap + shiftY, zPos + shiftZ + faceSign * 0.018];
                // Outer crimson meat cross-section
                outTris.push({ v0: center, v1: faceSign > 0 ? p0 : p1, v2: faceSign > 0 ? p1 : p0, col: i % 2 === 0 ? [196, 38, 38] : [156, 22, 22], emissive: 0.12 });
                // Inner bright white bone marrow cross-section
                outTris.push({ v0: bCenter, v1: faceSign > 0 ? b0 : b1, v2: faceSign > 0 ? b1 : b0, col: [248, 238, 218], emissive: 0.20 });
            }
        };

        for (let i = 0; i < rawTris.length; i++) {
            const tr = rawTris[i];
            const cz = (tr.v0[2] + tr.v1[2] + tr.v2[2]) / 3;
            const cyT = (tr.v0[1] + tr.v1[1] + tr.v2[1]) / 3;
            const cxT = (tr.v0[0] + tr.v1[0] + tr.v2[0]) / 3;

            // Determine which anatomical primal cut this 3D triangle belongs to
            let dz = 0, dy = 0, roll = 0;
            if (cz > zCutHead) {
                dz = 0.44 * sepHead;
                dy = -0.14 * sepHead;
                roll = 0.24 * sepHead;
            } else if (cz > zCutRibs) {
                dz = 0.18 * sepShoulder;
                dy = -0.07 * sepShoulder;
            } else if (cz > zCutHaunch) {
                dz = 0;
                dy = 0.06 * sepHaunch;
            } else {
                dz = -0.34 * sepHaunch;
                dy = -0.06 * sepHaunch;
            }

            // Procedural 3D Meat & Rib Texture Overlay right onto the actual 3D goat mesh!
            // Keep eyes, golden wheels, hooves, and emissive mutations intact; retexture coat/torso/legs into raw meat!
            let col = tr.col;
            let em = tr.emissive;
            const isBodyZone = cz <= zCutHead + 0.06 && cyT > -0.82;
            const isSpecialFeature = em >= 0.42 || (col[0] < 55 && col[1] < 48 && col[2] < 42);
            if (skinProg > 0.01 && isBodyZone && !isSpecialFeature && cz >= peelZ) {
                if (skinProg < 0.99 && Math.abs(cz - peelZ) < 0.10) {
                    // Curled-back leather/hide underside right along the skinning knife edge!
                    col = [236, 200, 158];
                    em = 0.08;
                } else if (cyT > torsoY + bodyH * 0.54) {
                    // Pale pink/cream dorsal fat cap along the back & loin
                    col = [240, 198, 186];
                    em = 0.06;
                } else if (cz <= zCutRibs + 0.06 && cz >= zCutHaunch - 0.06 && Math.abs(cxT) > bodyW * 0.35 && cyT > torsoY - bodyH * 0.45 && (i % 3 === 0)) {
                    // Exposed creamy-white 3D ribcage bone facets across the flank!
                    col = [244, 234, 210];
                    em = 0.16;
                } else {
                    // Marbled crimson/ruby raw muscle facets
                    const hash = Math.abs(Math.sin(cz * 17.3 + cyT * 23.1 + cxT * 11.7));
                    if (hash > 0.78) col = [236, 166, 158];      // fat marbling streak
                    else if (hash > 0.38) col = [202, 44, 44];   // bright raw meat
                    else col = [148, 22, 22];                    // deep crimson muscle
                    em = 0.08;
                }
            }

            const xf = (v) => {
                let p = v;
                if (roll !== 0) {
                    const pivot = [0, torsoY + 0.1, zCutHead];
                    p = vAdd(rotX(vSub(p, pivot), roll), pivot);
                }
                return [p[0], p[1] - torsoY + dy, p[2] + dz];
            };
            outTris.push({ v0: xf(tr.v0), v1: xf(tr.v1), v2: xf(tr.v2), col, emissive: em });
        }

        // Inject 3D meat + bone cross-section caps onto separated cut planes!
        if (sepHead > 0.04) {
            addCap(zCutHead, bodyW * 0.44, bodyH * 0.44, bodyH * 0.28, 0.44 * sepHead, -0.14 * sepHead, -1);
            addCap(zCutHead, bodyW * 0.48, bodyH * 0.48, bodyH * 0.22, 0.18 * sepShoulder, -0.07 * sepShoulder, 1);
        }
        if (sepShoulder > 0.04) {
            addCap(zCutRibs, bodyW * 0.88, bodyH * 0.84, 0, 0.18 * sepShoulder, -0.07 * sepShoulder, -1);
            addCap(zCutRibs, bodyW * 0.88, bodyH * 0.84, 0, 0, 0.06 * sepHaunch, 1);
        }
        if (sepHaunch > 0.04) {
            addCap(zCutHaunch, bodyW * 0.86, bodyH * 0.82, 0, 0, 0.06 * sepHaunch, -1);
            addCap(zCutHaunch, bodyW * 0.86, bodyH * 0.82, 0, -0.34 * sepHaunch, -0.06 * sepHaunch, 1);
        }

        // Render side-on (-PI/2 so head +Z is left, rump -Z is right) with main body centered at (cx, cy)!
        this.projectAndDrawTris(outTris, 28, 116, 264, 244, 4.35, scaleSize * 1.24, cx, cy, -Math.PI / 2, 0.24, 0);
    }

    renderGoatWithBullseye3D(goat, time, bullseyePts, rotAngleY, tiltX, cx, cy, scaleSize = 112, walkPhase = null, centerOnTorso = false) {
        const rawTris = buildGoatGeometry(goat, time, walkPhase);
        const dna = goat.dna;
        const growth = Math.max(0.08, Math.min(1.0, goat.growth ?? 1.0));
        const s = 0.48 + 0.52 * growth;
        const sil = dna.silhouette || 'standard';
        const widMul = (sil === 'pygmy' ? 1.18 : (sil === 'longneck' ? 0.88 : 1.0)) * (dna.gender === 'buck' ? 1.08 : 0.96);
        const legMul = sil === 'pygmy' ? 0.68 : (sil === 'longneck' ? 1.15 : 1.0);
        const bodyW  = (dna.bodyWidth || 0.42) * widMul * s;
        const bodyH  = bodyW * 0.90;
        const legH   = (dna.legHeight || 0.64) * legMul * s;
        const torsoY = -0.92 + legH + bodyH * 0.68;

        const hasMarks = Array.isArray(bullseyePts) && bullseyePts.length > 0;
        let avgZ = 0, avgY = 0;
        if (hasMarks) {
            for (const p of bullseyePts) { avgZ += p.z; avgY += p.y; }
            avgZ /= bullseyePts.length;
            avgY /= bullseyePts.length;
        }

        const outTris = [];
        for (let i = 0; i < rawTris.length; i++) {
            const tr = rawTris[i];
            let col = tr.col;
            let em = tr.emissive;

            if (hasMarks) {
                const cz = (tr.v0[2] + tr.v1[2] + tr.v2[2]) / 3;
                const cyT = ((tr.v0[1] + tr.v1[1] + tr.v2[1]) / 3) - torsoY;
                // Check if this 3D polygon is touched by the player's painted red bullseye!
                let hitPaint = false;
                for (let j = 0; j < bullseyePts.length; j++) {
                    const dz = cz - bullseyePts[j].z;
                    const dy = cyT - bullseyePts[j].y;
                    if (dz * dz + dy * dy <= 0.036) { hitPaint = true; break; }
                }
                if (hitPaint) {
                    // Crisp red-white-red concentric bullseye shading centered on the painted mark!
                    const d = Math.hypot(cz - avgZ, cyT - avgY);
                    if (d < 0.09) { col = [232, 32, 32]; em = 0.25; }
                    else if (d < 0.17) { col = [248, 242, 232]; em = 0.20; }
                    else { col = [224, 34, 34]; em = 0.22; }
                }
            }

            if (centerOnTorso) {
                const xf = (v) => [v[0], v[1] - torsoY, v[2]];
                outTris.push({ v0: xf(tr.v0), v1: xf(tr.v1), v2: xf(tr.v2), col, emissive: em });
            } else {
                outTris.push({ v0: tr.v0, v1: tr.v1, v2: tr.v2, col, emissive: em });
            }
        }

        this.projectAndDrawTris(
            outTris, 0, 0, 320, 520,
            4.35, scaleSize * 1.24, cx, cy,
            rotAngleY, tiltX, centerOnTorso ? 0 : -0.14
        );
    }

    renderPumpShotgun3D(aimX, aimY, recoil = 0, pumpAnim = 0) {
        const tris = [];
        const addTri = (v0, v1, v2, col, emissive = 0) => tris.push({ v0, v1, v2, col, emissive });
        const addQuad = (a, b, c, d, col, em = 0) => { addTri(a, b, c, col, em); addTri(a, c, d, col, em); };
        const addCylZ = (cx, cy, z0, z1, r0, r1, sides, col, em = 0, frontCapCol = null) => {
            for (let i = 0; i < sides; i++) {
                const a0 = (i / sides) * Math.PI * 2 + Math.PI / sides;
                const a1 = ((i + 1) / sides) * Math.PI * 2 + Math.PI / sides;
                const c0 = Math.cos(a0), s0 = Math.sin(a0);
                const c1 = Math.cos(a1), s1 = Math.sin(a1);
                const p00 = [cx + c0 * r0, cy + s0 * r0, z0];
                const p10 = [cx + c1 * r0, cy + s1 * r0, z0];
                const p11 = [cx + c1 * r1, cy + s1 * r1, z1];
                const p01 = [cx + c0 * r1, cy + s0 * r1, z1];
                addQuad(p00, p10, p11, p01, col, em);
                // Watertight back & front end-caps so no hollow gaps ever appear!
                addTri([cx, cy, z0], p10, p00, col, em);
                addTri([cx, cy, z1], p01, p11, frontCapCol || col, em);
            }
        };

        const steelDark = [42, 48, 56];
        const steelMid  = [78, 88, 102];
        const steelHi   = [132, 146, 162];
        const woodMain  = [128, 74, 38];
        const woodDark  = [88, 48, 22];
        const brass     = [252, 214, 92];

        // Connected, overlapping 6-sided cylindrical pump shotgun mesh (pivot at shaft base z = 0)
        // 1. Wooden stock / shaft anchored along the bottom horizontal axis
        addCylZ(0, -0.02, -0.35, 0.75, 0.16, 0.145, 6, woodMain);
        // 2. Steel cylindrical receiver (overlaps stock & barrel)
        addCylZ(0, 0.02, 0.65, 1.35, 0.155, 0.145, 6, steelDark);
        // 3. Long 6-sided cylindrical steel barrel + dark bore cap
        addCylZ(0, 0.08, 1.20, 3.35, 0.095, 0.085, 6, steelMid, 0.04, [14, 16, 20]);
        // 4. Cylindrical under-barrel magazine tube
        addCylZ(0, -0.07, 1.20, 2.95, 0.072, 0.068, 6, steelDark, 0, steelMid);
        // 5. 6-sided cylindrical wooden pump forend (slides back on pumpAnim)
        const pumpSlide = Math.sin(pumpAnim * Math.PI) * 0.42;
        const pZ = 2.05 - pumpSlide;
        addCylZ(0, -0.07, pZ - 0.36, pZ + 0.36, 0.12, 0.12, 6, woodMain);
        addCylZ(0, -0.07, pZ - 0.13, pZ + 0.13, 0.127, 0.127, 6, woodDark);
        // 6. Brass front bead sight right at the muzzle tip
        addCylZ(0, 0.18, 3.24, 3.34, 0.028, 0.022, 5, brass, 0.75, brass);

        // Shaft base slides strictly along a horizontal axis at the bottom of the viewport
        const camDist = 1.85 + recoil * 0.22;
        const fov = 220;
        const yOff = 0;
        const gunCx = 160 + (aimX - 160) * 0.72;
        const gunCy = 384 + recoil * 12;

        // Solve yaw & pitch around the bottom shaft pivot so the muzzle tip follows (aimX, aimY)
        const vTip = [0, 0.18, 3.34];
        const targetTipX = aimX;
        const targetTipY = aimY + 10;
        let yaw = 0;
        let pitch = -0.45;
        for (let iter = 0; iter < 8; iter++) {
            let tp = rotY(vTip, yaw);
            tp = rotX(tp, pitch);
            const z = tp[2] + camDist;
            const tipX = gunCx + (tp[0] / z) * fov;
            const tipY = gunCy - (tp[1] / z) * fov;
            yaw += (targetTipX - tipX) * (z / (fov * 3.34)) * 0.85;
            pitch += (targetTipY - tipY) * (z / (fov * 3.34)) * 0.85;
            yaw = Math.max(-0.85, Math.min(0.85, yaw));
            pitch = Math.max(-1.25, Math.min(0.35, pitch));
        }
        pitch -= recoil * 0.22;

        this.projectAndDrawTris(tris, 18, 88, 284, 294, camDist, fov, gunCx, gunCy, yaw, pitch, yOff, true);
    }

    renderTetrahedronPellets3D(pellets, time = 0) {
        if (!pellets || !pellets.length) return;
        for (let i = 0; i < pellets.length; i++) {
            const p = pellets[i];
            const r = p.hit ? 0.22 : 0.16;
            // Regular 3D Tetrahedron vertices
            const v0 = [0, r, 0];
            const v1 = [r * 0.94, -r * 0.33, 0];
            const v2 = [-r * 0.47, -r * 0.33, r * 0.81];
            const v3 = [-r * 0.47, -r * 0.33, -r * 0.81];
            const colA = p.hit ? [232, 92, 72] : [132, 142, 156];
            const colB = p.hit ? [255, 204, 92] : [92, 102, 114];
            const em = p.hit ? 0.45 : 0.15;
            const tris = [
                { v0: v0, v1: v1, v2: v2, col: colA, emissive: em },
                { v0: v0, v1: v2, v2: v3, col: colB, emissive: em },
                { v0: v0, v1: v3, v2: v1, col: colA, emissive: em },
                { v0: v1, v1: v3, v2: v2, col: colB, emissive: em }
            ];
            const rot = time * 4.5 + i * 1.4;
            this.projectAndDrawTris(tris, 18, 88, 284, 294, 2.8, 72, Math.round(p.x), Math.round(p.y), rot, rot * 0.7, 0);
        }
    }

    createExplodingGoatChunks(goat, time = 0) {
        const rawTris = buildGoatGeometry(goat, time, null);
        // Group triangles into chunky 3D flying meat/coat/horn clusters!
        const chunks = [];
        const step = Math.max(2, Math.floor(rawTris.length / 32));
        for (let i = 0; i < rawTris.length; i += step) {
            const slice = rawTris.slice(i, i + step);
            let cx = 0, cy = 0, cz = 0;
            for (const tr of slice) {
                cx += (tr.v0[0] + tr.v1[0] + tr.v2[0]) / 3;
                cy += (tr.v0[1] + tr.v1[1] + tr.v2[1]) / 3;
                cz += (tr.v0[2] + tr.v1[2] + tr.v2[2]) / 3;
            }
            cx /= slice.length; cy /= slice.length; cz /= slice.length;
            const localTris = slice.map((tr, k) => ({
                v0: [tr.v0[0] - cx, tr.v0[1] - cy, tr.v0[2] - cz],
                v1: [tr.v1[0] - cx, tr.v1[1] - cy, tr.v1[2] - cz],
                v2: [tr.v2[0] - cx, tr.v2[1] - cy, tr.v2[2] - cz],
                // Turn half of the shattered goat polygons into raw minced red meat!
                col: k % 2 === 0 ? [188, 42, 46] : tr.col,
                emissive: k % 2 === 0 ? 0.12 : tr.emissive
            }));
            const ang = Math.random() * Math.PI * 2;
            const spd = 1.1 + Math.random() * 2.4;
            chunks.push({
                cx, cy, cz,
                vx: Math.cos(ang) * spd,
                vy: 1.4 + Math.random() * 2.6,
                vz: Math.sin(ang) * spd,
                rx: (Math.random() - 0.5) * 9,
                ry: (Math.random() - 0.5) * 9,
                tris: localTris
            });
        }
        return chunks;
    }

    renderExplodingGoat3D(chunks, explodeTime, rotAngleY, cx, cy, scaleSize = 58) {
        if (!chunks || !chunks.length) return;
        const outTris = [];
        const t = Math.min(2.2, explodeTime);
        const groundY = -0.92;
        for (let i = 0; i < chunks.length; i++) {
            const ch = chunks[i];
            const px = ch.cx + ch.vx * t;
            const pz = ch.cz + ch.vz * t;
            let py = ch.cy + ch.vy * t - 2.9 * t * t;
            if (py < groundY) {
                py = groundY + Math.abs(py - groundY) * 0.18;
            }
            const ax = ch.rx * t;
            const ay = ch.ry * t;
            for (const tr of ch.tris) {
                const xf = (v) => {
                    let p = rotX(v, ax);
                    p = rotY(p, ay);
                    return [p[0] + px, p[1] + py, p[2] + pz];
                };
                outTris.push({ v0: xf(tr.v0), v1: xf(tr.v1), v2: xf(tr.v2), col: tr.col, emissive: tr.emissive });
            }
        }
        this.projectAndDrawTris(outTris, 18, 88, 284, 294, 4.35, scaleSize * 1.24, cx, cy, rotAngleY, 0.14, -0.14);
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
            const mut = goat.dna.mutation || 'none';
            const isCthulhu = mut !== 'too_normal' && (['tentacle_beard', 'six_legs', 'void_wings'].includes(mut) || (goat.gen >= 7 && goat.gen < 10));
            const isEzekiel = mut !== 'too_normal' && !isCthulhu && (['body_eyes', 'seraph_wings', 'ophanim_wheels'].includes(mut) || (goat.gen >= 4 && goat.gen < 7));
            const isCosmic = isCthulhu || (mut !== 'too_normal' && goat.dna.chromaticShift > 0.35);
            const dusk = (Math.sin(time * 0.07 - 0.6) + 1) * 0.5;
            const sky = ctx.createLinearGradient(vx, vy, vx, vy + vh * 0.68);
            if (isShop) {
                sky.addColorStop(0, '#3b281c');
                sky.addColorStop(0.6, '#5c3c28');
                sky.addColorStop(1, '#7a5236');
            } else if (isCthulhu) {
                sky.addColorStop(0, '#0c1f24');
                sky.addColorStop(0.55, '#153b3c');
                sky.addColorStop(1, '#24524a');
            } else if (isEzekiel) {
                sky.addColorStop(0, '#4a2b1c');
                sky.addColorStop(0.55, '#8f5928');
                sky.addColorStop(1, '#e8be6b');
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
