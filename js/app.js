// PASTURE & HORNS — Unified PS1 Canvas Pasture, Wooden Goat Pen, 12-Slot Meat Fridge, Rare Dealers & Shooting Range
import {
    createStarterGoats, breedGoats, createSatyrGoat, createNormalRecruitGoat, getTier, getWeirdnessScore,
    getGoatValue, getButcherYield, createMeatCut, createMincedMeatCut, GOAT_TYPES, GENDERS, TONICS, INJECTIONS,
    COAT_TYPES, HORN_TYPES, MUTATION_TYPES, COLLAR_TYPES, ORBITER_TYPES, SILHOUETTES, formatTraitLabel
} from './genetics.js?v=radiant1';
import { PS1Renderer, applyPS1PostProcess } from './ps1renderer.js?v=hybrids1';
import { drawPixelText, drawPS1Box, drawPS1Button } from './pixelfont.js';
import { CozyAudio } from './cozyaudio.js?v=range1';

function drawPolyParticle(ctx, x, y, r, rot, sides, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    const n = Math.max(3, Math.min(5, sides || 3));
    for (let i = 0; i < n; i++) {
        const a = rot + (i / n) * Math.PI * 2;
        const rad = r * (i % 2 === 0 ? 1.15 : 0.78);
        const px = Math.round(x + Math.cos(a) * rad);
        const py = Math.round(y + Math.sin(a) * rad);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
}

const W = 320;
const H = 520;
const SAVE_KEY = 'pasture_horns_ps1_v3';
const MAX_PEN = 12;
const MAX_FRIDGE = 12;
const PEN_X = 17;
const PEN_Y = 308;
const PEN_COLS = 11;
const PEN_ROWS = 8;
const CELL_W = 26;
const CELL_H = 24;

// Regular Storefront Customers — they buy butchered GOAT MEAT from your 12-slot Fridge for Gold!
const MEAT_BUYERS = [
    {
        who: 'BUTCHER PETE', req: 'ANY MEAT (+20%)', bonus: 0.20,
        match: (m) => !!m,
        npc: { hat: 'cap', hatCol: [48, 62, 86], robe: [66, 86, 114], shirt: [176, 188, 198], trim: [32, 42, 62] }
    },
    {
        who: 'CHEF BROM', req: 'GRADE A/S (+60%)', bonus: 0.60,
        match: (m) => !!m && (m.grade === 'S' || m.grade === 'A'),
        npc: { hat: 'chef', robe: [236, 232, 224], trim: [195, 72, 66], beard: [120, 74, 44] }
    },
    {
        who: 'HERMIT ED', req: 'BUCK MEAT (+45%)', bonus: 0.45,
        match: (m) => !!m && m.gender === 'buck',
        npc: { hat: 'straw', robe: [122, 102, 76], trim: [90, 148, 92], glasses: true }
    },
    {
        who: 'TAVERN KEEP', req: 'BILLY MEAT (+60%)', bonus: 0.60,
        match: (m) => !!m && m.goatType === 'billy',
        npc: { hat: 'straw', robe: [222, 184, 72], trim: [52, 42, 34] }
    },
    {
        who: 'ROYAL COOK', req: 'GEN 2+ CUT (+55%)', bonus: 0.55,
        match: (m) => !!m && m.gen >= 2,
        npc: { hat: 'crown', robe: [138, 42, 74], trim: [242, 204, 56] }
    },
    {
        who: 'NIGHT HERDER', req: 'RADIANT CUT (+85%)', bonus: 0.85,
        match: (m) => !!m && ['body_eyes', 'seraph_wings', 'ophanim_wheels'].includes(m.mutation),
        npc: { hat: 'hood', hatCol: [42, 48, 56], robe: [38, 44, 52], trim: [242, 204, 86], glowEyes: [255, 220, 110] }
    },
    {
        who: 'STARGAZER', req: 'CTHULHU CUT (+95%)', bonus: 0.95,
        match: (m) => !!m && ['tentacle_beard', 'six_legs', 'void_wings'].includes(m.mutation),
        npc: { hat: 'wizard', hatCol: [28, 68, 72], robe: [24, 56, 62], trim: [96, 240, 198], beard: [185, 220, 215] }
    }
];

// Rare Storefront Dealers — NEVER pay gold; instead they demand MEAT + GOLD in trade for a Mutation Injection!
const RARE_DEALERS = [
    {
        isDealer: true, who: 'THE OCULIST', req: 'ANY MEAT + 55G', goldCost: 55,
        rewardId: 'ocular_shot', rewardShort: 'OCULAR SHOT', color: '#ff94b2',
        match: (m) => !!m,
        npc: { hat: 'hood', hatCol: [124, 38, 54], robe: [94, 28, 44], trim: [242, 178, 92], glowEyes: [255, 210, 96] }
    },
    {
        isDealer: true, who: 'ANGELIC BROKER', req: 'GRADE A/S + 75G', goldCost: 75,
        rewardId: 'seraph_shot', rewardShort: 'ANGELIC SHOT', color: '#ffd66b',
        match: (m) => !!m && (m.grade === 'S' || m.grade === 'A'),
        npc: { hat: 'crown', robe: [128, 78, 28], trim: [255, 224, 110], glowEyes: [255, 236, 150] }
    },
    {
        isDealer: true, who: 'SOLAR KEEPER', req: 'GRADE A/S + 90G', goldCost: 90,
        rewardId: 'ophanim_shot', rewardShort: 'SOLAR SHOT', color: '#ffe48a',
        match: (m) => !!m && (m.grade === 'S' || m.grade === 'A'),
        npc: { hat: 'hood', hatCol: [62, 48, 24], robe: [48, 38, 22], trim: [255, 212, 78], glowEyes: [255, 224, 96] }
    },
    {
        isDealer: true, who: 'DEEP FISHER', req: 'GEN 2+ CUT + 110G', goldCost: 110,
        rewardId: 'tentacle_shot', rewardShort: 'CTHULHU SHOT', color: '#6ef0c8',
        match: (m) => !!m && m.gen >= 2,
        npc: { hat: 'witch', hatCol: [24, 72, 76], robe: [20, 58, 66], trim: [96, 240, 198], glowEyes: [96, 240, 198] }
    },
    {
        isDealer: true, who: 'DR. WALTER', req: 'GEN 2+ CUT + 120G', goldCost: 120,
        rewardId: 'hexapod_shot', rewardShort: 'HEXAPOD SHOT', color: '#5ce0d8',
        match: (m) => !!m && m.gen >= 2,
        npc: { hat: 'scientist', robe: [212, 214, 210], shirt: [158, 174, 184], trim: [156, 38, 38], hair: [204, 202, 198], glasses: true }
    },
    {
        isDealer: true, who: 'THE WATCHER', req: 'RADIANT + 145G', goldCost: 145,
        rewardId: 'void_shot', rewardShort: 'VOID SHOT', color: '#c98aff',
        match: (m) => !!m && ['body_eyes', 'seraph_wings', 'ophanim_wheels'].includes(m.mutation),
        npc: { hat: 'wizard', hatCol: [56, 26, 82], robe: [38, 18, 62], trim: [201, 138, 255], glowEyes: [220, 160, 255] }
    },
    {
        isDealer: true, who: 'THE BRIEFCASE', req: 'MUTATED + 130G', goldCost: 130,
        rewardId: 'normal_shot', rewardShort: 'NORMALCY SHOT', color: '#efe7d6',
        match: (m) => !!m && m.mutation !== 'none' && m.mutation !== 'too_normal',
        npc: { hat: 'cap', hatCol: [58, 64, 72], robe: [54, 62, 74], shirt: [195, 202, 208], trim: [36, 42, 58], skin: [204, 178, 162], glowEyes: [148, 224, 186] }
    }
];

// Rednecks — ask to buy a live goat for their Shooting Range (and after 4 runs, offer you a Shotgun!)
const REDNECKS = [
    {
        isRedneck: true, who: 'CLETUS', req: 'LIVE GOAT (RANGE)', pay: 30, color: '#e88b5a',
        match: () => true,
        npc: { hat: 'cap', hatCol: [148, 52, 34], robe: [122, 64, 42], shirt: [186, 152, 108], trim: [58, 86, 128], beard: [112, 72, 38] }
    },
    {
        isRedneck: true, who: 'BOBBY RAY', req: 'LIVE GOAT (RANGE)', pay: 35, color: '#e88b5a',
        match: () => true,
        npc: { hat: 'straw', robe: [64, 88, 126], shirt: [192, 68, 58], trim: [142, 92, 52], beard: [146, 98, 52] }
    },
    {
        isRedneck: true, who: 'UNCLE EARL', req: 'LIVE GOAT (RANGE)', pay: 32, color: '#e88b5a',
        match: () => true,
        npc: { hat: 'cap', hatCol: [66, 94, 48], robe: [94, 76, 54], shirt: [198, 186, 146], trim: [146, 52, 42], beard: [188, 182, 172] }
    }
];

// Very Rare Event: Foreign guy wants to 'borrow' a goat (give him an F goat -> spawns a Satyr!)
const FOREIGN_GUY = {
    isForeignGuy: true,
    who: 'FOREIGN GUY',
    req: "WANTS TO 'BORROW' GOAT",
    color: '#e8a878',
    match: () => true,
    npc: {
        hat: 'fedora',
        hatCol: [56, 44, 38],
        robe: [76, 62, 92],
        shirt: [232, 224, 206],
        trim: [196, 62, 54],
        skin: [204, 158, 124],
        hair: [36, 28, 24],
        glasses: true
    }
};

class PS1GoatPastureGame {
    constructor() {
        this.canvas = document.getElementById('screen');
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
        this.renderer = new PS1Renderer(this.canvas);
        this.audio = new CozyAudio();

        this.enableDither = true;
        this.tab = 'barn';         // 'barn' | 'pen' | 'shop' | 'dna'
        this.penMode = 'inspect';  // 'inspect' | 'care' | 'pickA' | 'pickB' | 'wall'
        this.dnaSubTab = 'genome'; // 'genome' | 'log'
        this.logPage = 0;
        this.discovered = new Set();

        this.goats = [];
        this.fridge = [];          // 12-slot chilled meat locker for butchered goats!
        this.selectedMeatId = null;
        this.penWalls = this.defaultPenWalls();
        this.selectedId = null;
        this.parentAId = null;
        this.parentBId = null;
        this.coins = 40;
        this.inventory = this.defaultInventory();
        this.selectedBreedTonic = null;
        this.rangeCount = 0;       // Shooting range minigame runs completed (4 unlocks Shotgun!)
        this.hasShotgun = false;   // Unlocked from Rednecks after 4 range runs
        this.occultSoldCount = 0;  // Hidden counter: selling OCCULT MINCE turns buyers into robed cultists!
        this.sheriffHeat = 0;      // Local inspector/sheriff heat meter (spiked by harvesting The Taxpayer)
        this.nirvanaEffects = [];  // Ascending golden ring columns when Nirvana spawns!
        this.orders = [this.rollOrder(), this.rollOrder()];
        this.activeOrderIdx = 0;
        this.npcHappyTimer = 0;
        this.npcTalkTimer = 2.2;

        this.pendingKids = null;
        this.confirmRestart = false;
        this.butcherGame = null;
        this.butcherChoice = false;
        this.rangeGame = null;     // { phase: 'pick'|'paint'|'aim'|'result', ... }
        this.borrowModal = null;   // { orderIdx, ord }
        this.hitboxes = [];

        // Interactive dragging & wall painting state in Pen
        this.dragGoatId = null;
        this.dragMoved = false;
        this.wallDrawAction = null; // 'add' | 'remove' | null

        this.rotY = 0.65;
        this.tiltX = 0.20;
        this.autoSpin = true;
        this.time = 0;
        this.lastFrame = performance.now();
        this.hayCooldown = 0;
        this.toast = '';
        this.toastTimer = 0;
        this.hayParticles = [];
        this.loveHearts = [];

        this.loadState();
        this.ensureDistinctParents();
        for (const g of this.goats) this.registerDiscoveries(g, true);
        this.orders = this.rollStorefrontPair();
        this.bindPointer();
        requestAnimationFrame((t) => this.loop(t));
    }

    defaultPenWalls() {
        const s = new Set();
        for (let r = 0; r < PEN_ROWS; r++) s.add(`5,${r}`);
        return s;
    }

    defaultInventory() {
        return {
            tin_cans: 1,
            growth_milk: 1,
            golden_ring: 0,
            ocular_shot: 0,
            seraph_shot: 0,
            ophanim_shot: 0,
            tentacle_shot: 0,
            hexapod_shot: 0,
            void_shot: 0,
            normal_shot: 0
        };
    }

    getSelectedMeat() {
        if (!this.fridge.length) return null;
        return this.fridge.find(m => m.id === this.selectedMeatId) || this.fridge[0];
    }

    applyCultistShift(ord) {
        if (!ord || ord.isRedneck || ord.isForeignGuy) return ord;
        const c = this.occultSoldCount || 0;
        if (c <= 0) return ord;
        const chance = Math.min(1.0, c * 0.34);
        if (Math.random() > chance) return ord;
        const cultNames = ['SHUB ACOLYTE', 'ROBED CANTOR', 'DARK CHOIR', 'BLACK BROTHER', 'HIGH CULTIST'];
        const cultWho = cultNames[Math.floor(Math.random() * cultNames.length)];
        return {
            ...ord,
            who: cultWho,
            color: '#b478ff',
            isCultist: true,
            npc: {
                ...(ord.npc || {}),
                hat: 'hood',
                hatCol: [34, 20, 48],
                robe: [38, 22, 54],
                shirt: [26, 14, 38],
                trim: [148, 52, 186],
                glowEyes: [224, 96, 255]
            }
        };
    }

    rollOrder(excludeWho = null, allowSpecial = true) {
        const hasMutMeat = this.fridge.some(m => m.mutation && m.mutation !== 'none');
        const hasEzekiel = this.fridge.some(m => ['body_eyes', 'seraph_wings', 'ophanim_wheels'].includes(m.mutation));
        const genMax = Math.max(
            this.goats.length ? Math.max(...this.goats.map(g => g.gen)) : 0,
            this.fridge.length ? Math.max(...this.fridge.map(m => m.gen)) : 0
        );

        if (allowSpecial) {
            const roll = Math.random();
            // Very rare event (~6% chance): Foreign guy wants to 'borrow' a goat!
            const foreignChance = (excludeWho !== FOREIGN_GUY.who) ? 0.06 : 0;
            // Redneck visitor (~26% chance; or higher ~52% when ready to gift the Shotgun after 4 range runs!)
            const redneckChance = (this.rangeCount >= 4 && !this.hasShotgun) ? 0.52 : 0.26;
            if (roll < foreignChance) {
                return { ...FOREIGN_GUY };
            } else if (roll < foreignChance + redneckChance) {
                const rPool = REDNECKS.filter(r => r.who !== excludeWho);
                if (rPool.length) {
                    const rn = rPool[Math.floor(Math.random() * rPool.length)];
                    if (this.rangeCount >= 4 && !this.hasShotgun) {
                        return { ...rn, isShotgunOffer: true, req: 'OFFERS SHOTGUN!' };
                    }
                    return rn;
                }
            } else if (roll < foreignChance + redneckChance + 0.25) {
                // Rare Mutation Dealer (demands Meat + Gold for an Injection!)
                let dPool = RARE_DEALERS.filter(d => d.who !== excludeWho);
                if (!hasEzekiel) dPool = dPool.filter(d => d.rewardId !== 'void_shot');
                if (!hasMutMeat) dPool = dPool.filter(d => d.rewardId !== 'normal_shot');
                if (genMax < 2) dPool = dPool.filter(d => !['tentacle_shot', 'hexapod_shot'].includes(d.rewardId));
                if (dPool.length) return this.applyCultistShift(dPool[Math.floor(Math.random() * dPool.length)]);
            }
        }

        let pool = MEAT_BUYERS.filter(o => o.who !== excludeWho);
        if (genMax < 2 && !hasMutMeat) {
            pool = pool.filter(o => !['NIGHT HERDER', 'STARGAZER'].includes(o.who));
        }
        return this.applyCultistShift(pool[Math.floor(Math.random() * pool.length)]);
    }

    rollStorefrontPair() {
        const first = this.rollOrder(null, true);
        const isFirstSpecial = !!(first.isDealer || first.isRedneck || first.isForeignGuy);
        const second = this.rollOrder(first.who, !isFirstSpecial);
        return [first, second];
    }

    loadState() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                if (Array.isArray(d.goats) && d.goats.length > 0) {
                    this.goats = d.goats;
                    this.fridge = Array.isArray(d.fridge) ? d.fridge.slice(0, MAX_FRIDGE) : [];
                    this.selectedMeatId = d.selectedMeatId || (this.fridge[0] ? this.fridge[0].id : null);
                    this.penWalls = Array.isArray(d.penWalls) ? new Set(d.penWalls) : this.defaultPenWalls();
                    this.ensureSlots();
                    this.ensurePenState();
                    this.selectedId = d.selectedId || this.goats[0].id;
                    this.parentAId = d.parentAId || this.goats[0].id;
                    this.parentBId = d.parentBId || (this.goats[1] ? this.goats[1].id : this.goats[0].id);
                    this.coins = typeof d.coins === 'number' ? d.coins : 40;
                    this.rangeCount = typeof d.rangeCount === 'number' ? d.rangeCount : 0;
                    this.hasShotgun = !!d.hasShotgun;
                    this.occultSoldCount = typeof d.occultSoldCount === 'number' ? d.occultSoldCount : 0;
                    this.sheriffHeat = typeof d.sheriffHeat === 'number' ? d.sheriffHeat : 0;
                    if (d.inventory) this.inventory = { ...this.inventory, ...d.inventory };
                    if (Array.isArray(d.discovered)) this.discovered = new Set(d.discovered);
                    return;
                }
            }
        } catch (_) {}
        this.goats = createStarterGoats();
        this.fridge = [];
        this.selectedMeatId = null;
        this.rangeCount = 0;
        this.hasShotgun = false;
        this.occultSoldCount = 0;
        this.sheriffHeat = 0;
        this.penWalls = this.defaultPenWalls();
        this.ensureSlots();
        this.ensurePenState();
        this.selectedId = this.goats[0].id;
        this.parentAId = this.goats[0].id;
        this.parentBId = this.goats[1].id;
    }

    ensureDistinctParents() {
        if (this.goats.length < 2) return;
        if (!this.goats.some(g => g.id === this.parentAId)) this.parentAId = this.goats[0].id;
        if (!this.goats.some(g => g.id === this.parentBId) || this.parentBId === this.parentAId) {
            const pA = this.getGoat(this.parentAId);
            const oppGender = this.goats.find(g => g.id !== this.parentAId && g.dna.gender !== pA.dna.gender);
            const other = oppGender || this.goats.find(g => g.id !== this.parentAId);
            if (other) this.parentBId = other.id;
        }
    }

    ensureSlots() {
        const used = new Set();
        for (const g of this.goats) {
            if (typeof g.slot !== 'number' || g.slot < 0 || g.slot >= MAX_PEN || used.has(g.slot)) {
                for (let s = 0; s < MAX_PEN; s++) {
                    if (!used.has(s)) { g.slot = s; break; }
                }
            }
            used.add(g.slot);
        }
    }

    // --- Grid Pen Helpers ---
    cellKey(c, r) { return `${c},${r}`; }
    worldToCell(x, y) {
        return {
            c: Math.max(0, Math.min(PEN_COLS - 1, Math.floor((x - PEN_X) / CELL_W))),
            r: Math.max(0, Math.min(PEN_ROWS - 1, Math.floor((y - PEN_Y) / CELL_H)))
        };
    }
    cellToWorld(c, r) {
        return { x: PEN_X + (c + 0.5) * CELL_W, y: PEN_Y + (r + 0.5) * CELL_H };
    }
    isWallCell(c, r) {
        if (c < 0 || c >= PEN_COLS || r < 0 || r >= PEN_ROWS) return true;
        return this.penWalls.has(`${c},${r}`);
    }
    findNearestOpenCell(startC, startR) {
        const sc = Math.max(0, Math.min(PEN_COLS - 1, startC));
        const sr = Math.max(0, Math.min(PEN_ROWS - 1, startR));
        if (!this.isWallCell(sc, sr)) return { c: sc, r: sr };
        const q = [{ c: sc, r: sr }];
        const vis = new Set([`${sc},${sr}`]);
        const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
        while (q.length) {
            const cur = q.shift();
            for (const [dc, dr] of dirs) {
                const nc = cur.c + dc, nr = cur.r + dr;
                if (nc < 0 || nc >= PEN_COLS || nr < 0 || nr >= PEN_ROWS) continue;
                const k = `${nc},${nr}`;
                if (vis.has(k)) continue;
                if (!this.isWallCell(nc, nr)) return { c: nc, r: nr };
                vis.add(k);
                q.push({ c: nc, r: nr });
            }
        }
        return { c: 0, r: 0 };
    }
    computePenComponents() {
        const comp = new Int16Array(PEN_COLS * PEN_ROWS).fill(-1);
        let id = 0;
        const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
        for (let r = 0; r < PEN_ROWS; r++) {
            for (let c = 0; c < PEN_COLS; c++) {
                const idx = r * PEN_COLS + c;
                if (comp[idx] !== -1 || this.isWallCell(c, r)) continue;
                const q = [[c, r]];
                comp[idx] = id;
                while (q.length) {
                    const [cc, rr] = q.shift();
                    for (const [dc, dr] of dirs) {
                        const nc = cc + dc, nr = rr + dr;
                        if (nc < 0 || nc >= PEN_COLS || nr < 0 || nr >= PEN_ROWS) continue;
                        const nIdx = nr * PEN_COLS + nc;
                        if (comp[nIdx] !== -1 || this.isWallCell(nc, nr)) continue;
                        comp[nIdx] = id;
                        q.push([nc, nr]);
                    }
                }
                id++;
            }
        }
        return comp;
    }
    getNextStepBFS(fromC, fromR, toC, toR) {
        if (fromC === toC && fromR === toR) return null;
        const vis = new Uint8Array(PEN_COLS * PEN_ROWS);
        const parent = new Int16Array(PEN_COLS * PEN_ROWS).fill(-1);
        const startIdx = fromR * PEN_COLS + fromC;
        const goalIdx = toR * PEN_COLS + toC;
        const q = [startIdx];
        vis[startIdx] = 1;
        const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
        let found = false;
        while (q.length) {
            const cur = q.shift();
            if (cur === goalIdx) { found = true; break; }
            const cc = cur % PEN_COLS, rr = Math.floor(cur / PEN_COLS);
            for (const [dc, dr] of dirs) {
                const nc = cc + dc, nr = rr + dr;
                if (this.isWallCell(nc, nr)) continue;
                const nIdx = nr * PEN_COLS + nc;
                if (vis[nIdx]) continue;
                vis[nIdx] = 1;
                parent[nIdx] = cur;
                q.push(nIdx);
            }
        }
        if (!found) return null;
        let step = goalIdx;
        while (parent[step] !== -1 && parent[step] !== startIdx) {
            step = parent[step];
        }
        return { c: step % PEN_COLS, r: Math.floor(step / PEN_COLS) };
    }
    applyWallAt(c, r, action) {
        if (c < 0 || c >= PEN_COLS || r < 0 || r >= PEN_ROWS) return;
        const k = this.cellKey(c, r);
        if (action === 'add') {
            // Don't draw a wall directly on top of a goat
            const hasGoat = this.goats.some(g => {
                const gc = this.worldToCell(g.penX, g.penY);
                return gc.c === c && gc.r === r;
            });
            if (hasGoat) return;
            if (!this.penWalls.has(k)) {
                this.penWalls.add(k);
                this.audio.playClick();
            }
        } else if (action === 'remove') {
            if (this.penWalls.has(k)) {
                this.penWalls.delete(k);
                this.audio.playClick();
            }
        }
    }

    ensurePenState() {
        let buckIdx = 0;
        let doeIdx = 0;
        this.goats.forEach((g, idx) => {
            if (!g.dna.gender) g.dna.gender = idx % 2 === 0 ? 'buck' : 'doe';
            if (typeof g.penX !== 'number' || typeof g.penY !== 'number') {
                // Separate Bucks (left paddock cols 1..3) and Does (right paddock cols 7..9) by default!
                let c, r;
                if (g.dna.gender === 'buck') {
                    c = 1 + (buckIdx % 3);
                    r = 2 + Math.floor(buckIdx / 3) * 3;
                    buckIdx++;
                } else {
                    c = 7 + (doeIdx % 3);
                    r = 2 + Math.floor(doeIdx / 3) * 3;
                    doeIdx++;
                }
                const cell = this.findNearestOpenCell(c, r);
                const pos = this.cellToWorld(cell.c, cell.r);
                g.penX = pos.x;
                g.penY = pos.y;
            }
            if (typeof g.targetX !== 'number' || typeof g.targetY !== 'number') {
                g.targetX = g.penX;
                g.targetY = g.penY;
            }
            if (typeof g.penRotY !== 'number') g.penRotY = (Math.random() - 0.5) * Math.PI * 2;
            if (typeof g.penPause !== 'number') g.penPause = 0.5 + Math.random() * 2.0;
            if (typeof g.walkPhase !== 'number') g.walkPhase = Math.random() * Math.PI * 2;
            if (typeof g.breedCooldown !== 'number') g.breedCooldown = 6 + Math.random() * 6;
            if (typeof g.courtTimer !== 'number') g.courtTimer = 0;
        });
    }

    findFreeSlot() {
        const used = new Set(this.goats.map(g => g.slot));
        for (let s = 0; s < MAX_PEN; s++) if (!used.has(s)) return s;
        return -1;
    }

    getAdjacencyBonuses(goat, comp = null) {
        const gc = this.worldToCell(goat.penX ?? 160, goat.penY ?? 400);
        const myComp = comp ? comp[gc.r * PEN_COLS + gc.c] : -2;
        const neighbors = this.goats.filter(n => {
            if (n.id === goat.id || n.dead) return false;
            if (comp) {
                const nc = this.worldToCell(n.penX ?? 160, n.penY ?? 400);
                if (comp[nc.r * PEN_COLS + nc.c] !== myComp) return false;
            }
            return Math.hypot((n.penX ?? 160) - (goat.penX ?? 160), (n.penY ?? 400) - (goat.penY ?? 400)) < 94;
        });
        return {
            growthBoost: neighbors.some(n => n.dna.goatType === 'shepherd'),
            calmsBilly: neighbors.some(n => n.dna.goatType === 'clover'),
            seraphAura: neighbors.some(n => n.dna.mutation === 'biblical_seraph'),
            ramNeighbor: neighbors.find(n => n.dna.goatType === 'ram') || null,
            neighbors
        };
    }

    saveState() {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify({
                goats: this.goats,
                fridge: this.fridge,
                selectedMeatId: this.selectedMeatId,
                penWalls: Array.from(this.penWalls),
                selectedId: this.selectedId,
                parentAId: this.parentAId,
                parentBId: this.parentBId,
                coins: this.coins,
                rangeCount: this.rangeCount,
                hasShotgun: this.hasShotgun,
                occultSoldCount: this.occultSoldCount,
                sheriffHeat: this.sheriffHeat,
                inventory: this.inventory,
                discovered: Array.from(this.discovered)
            }));
        } catch (_) {}
    }

    getGoat(id) { return this.goats.find(g => g.id === id) || this.goats[0]; }
    getSelected() { return this.getGoat(this.selectedId); }

    showToast(msg) {
        this.toast = msg.toUpperCase();
        this.toastTimer = 2.8;
    }

    // =========================================================================
    // POINTER / TOUCH INPUT (3D Stage Orbit + Pen Goat Dragging + Wall Drawing!)
    // =========================================================================
    canvasCoords(e) {
        const r = this.canvas.getBoundingClientRect();
        return {
            x: (e.clientX - r.left) * (W / r.width),
            y: (e.clientY - r.top) * (H / r.height)
        };
    }

    initRangePaintTexture(rg) {
        if (!rg || !rg.goat) return;
        const size = 48;
        const paintCanvas = document.createElement('canvas');
        paintCanvas.width = size;
        paintCanvas.height = size;
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = size;
        maskCanvas.height = size;
        // Render exact 3D goat silhouette once onto low-res maskCanvas so paint only sticks on top of the goat
        const maskRenderer = new PS1Renderer(maskCanvas);
        maskRenderer.renderGoatWithBullseye3D(rg.goat, 0, [], -Math.PI / 2, 0.18, size / 2, size / 2, 196 * (size / 160), null, true);

        rg.paintSize = size;
        rg.paintCanvas = paintCanvas;
        rg.paintCtx = paintCanvas.getContext('2d');
        rg.paintCtx.imageSmoothingEnabled = false;
        rg.maskCanvas = maskCanvas;
        rg.lastPaintPt = null;
        rg.hasPainted = false;
    }

    addBullseyePaintAt(pt, isStart = false) {
        const rg = this.rangeGame;
        if (!rg || rg.phase !== 'paint') return;
        if (pt.x < 30 || pt.x > 290 || pt.y < 118 || pt.y > 350) return;
        if (!rg.paintCanvas) this.initRangePaintTexture(rg);

        // Map screen coords around goat center (160, 238) onto low-res 48x48 PS1 texture
        const size = rg.paintSize || 48;
        const tx = ((pt.x - (160 - 80)) / 160) * size;
        const ty = ((pt.y - (238 - 80)) / 160) * size;
        if (tx < 0 || tx > size || ty < 0 || ty > size) return;

        const pctx = rg.paintCtx;
        pctx.save();
        pctx.imageSmoothingEnabled = false;
        pctx.strokeStyle = '#e82020';
        pctx.fillStyle = '#e82020';
        pctx.lineWidth = 2;
        pctx.lineCap = 'round';
        pctx.lineJoin = 'round';
        if (isStart || !rg.lastPaintPt) {
            pctx.beginPath();
            pctx.arc(Math.round(tx), Math.round(ty), 1, 0, Math.PI * 2);
            pctx.fill();
            this.audio.playPaint();
        } else {
            pctx.beginPath();
            pctx.moveTo(Math.round(rg.lastPaintPt.x), Math.round(rg.lastPaintPt.y));
            pctx.lineTo(Math.round(tx), Math.round(ty));
            pctx.stroke();
            if (Math.hypot(tx - rg.lastPaintPt.x, ty - rg.lastPaintPt.y) > 1.5) this.audio.playPaint();
        }
        // Clip paint strictly to the 3D goat's silhouette
        pctx.globalCompositeOperation = 'destination-in';
        pctx.drawImage(rg.maskCanvas, 0, 0);
        pctx.restore();

        rg.lastPaintPt = { x: tx, y: ty };
        rg.hasPainted = true;
        if (rg.bullseyePts.length < 2) rg.bullseyePts.push({ z: 0, y: 0 });
    }

    bindPointer() {
        let draggingStage = false;
        let downX = 0, downY = 0, lastX = 0, lastY = 0;

        const inPenGrid = (pt) =>
            pt.x >= PEN_X && pt.x < PEN_X + PEN_COLS * CELL_W &&
            pt.y >= PEN_Y && pt.y < PEN_Y + PEN_ROWS * CELL_H;

        this.canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            this.audio.unlock();
            const pt = this.canvasCoords(e);
            downX = lastX = pt.x;
            downY = lastY = pt.y;
            this.canvas.setPointerCapture(e.pointerId);

            if (this.rangeGame) {
                const rg = this.rangeGame;
                if (rg.phase === 'paint' && pt.y >= 118 && pt.y <= 350 && pt.x >= 30 && pt.x <= 290) {
                    rg.painting = true;
                    this.addBullseyePaintAt(pt, true);
                    return;
                }
                if (rg.phase === 'aim') {
                    rg.aiming = true;
                    rg.targetX = pt.x;
                    rg.targetY = pt.y;
                    return;
                }
                return;
            }

            if (this.butcherGame && !this.butcherGame.done) {
                const bg = this.butcherGame;
                // Allow CANCEL button tap before first cut (y >= 384)
                if (bg.cutIdx === 0 && pt.y >= 382) return;
                bg.slicing = true;
                bg.cleaverX = pt.x;
                bg.cleaverY = pt.y;
                bg.trail = [{ x: pt.x, y: pt.y }];
                return;
            }

            if (this.pendingKids || this.confirmRestart || this.butcherGame || this.butcherChoice || this.rangeGame || this.borrowModal) return;

            if (pt.y >= 22 && pt.y <= 246) {
                draggingStage = true;
                this.autoSpin = false;
                return;
            }

            if (this.tab === 'pen' && inPenGrid(pt)) {
                if (this.penMode === 'wall') {
                    const { c, r } = this.worldToCell(pt.x, pt.y);
                    this.wallDrawAction = this.penWalls.has(this.cellKey(c, r)) ? 'remove' : 'add';
                    this.applyWallAt(c, r, this.wallDrawAction);
                    return;
                }
                // Pick up a goat to drag it around the pen!
                const sorted = [...this.goats].sort((a, b) => (b.penY || 0) - (a.penY || 0));
                for (const g of sorted) {
                    if (Math.hypot(pt.x - (g.penX ?? 0), pt.y - ((g.penY ?? 0) - 4)) <= 24) {
                        this.dragGoatId = g.id;
                        this.dragMoved = false;
                        break;
                    }
                }
            }
        });

        this.canvas.addEventListener('pointermove', (e) => {
            const pt = this.canvasCoords(e);
            if (this.rangeGame) {
                const rg = this.rangeGame;
                if (rg.phase === 'paint' && rg.painting) {
                    this.addBullseyePaintAt(pt, false);
                    return;
                }
                if (rg.phase === 'aim' && rg.aiming) {
                    rg.targetX = pt.x;
                    rg.targetY = pt.y;
                    return;
                }
                return;
            }
            if (this.butcherGame && this.butcherGame.slicing && !this.butcherGame.done) {
                const bg = this.butcherGame;
                bg.cleaverX = pt.x;
                bg.cleaverY = pt.y;
                bg.trail.push({ x: pt.x, y: pt.y });
                const cut = bg.cuts[bg.cutIdx];
                if (cut) {
                    if (cut.dir === 'h') {
                        // Real-time hide peeling as you drag left-to-right!
                        const prog = Math.max(0, Math.min(1, (pt.x - cut.x1) / Math.max(1, cut.x2 - cut.x1)));
                        if (prog > bg.skinProgress) {
                            bg.skinProgress = prog;
                            if (Math.random() < 0.45) {
                                bg.particles.push({
                                    x: pt.x, y: cut.y1 + (Math.random() - 0.5) * 18,
                                    vx: -18 - Math.random() * 28, vy: -22 - Math.random() * 24,
                                    col: bg.coatCol, life: 0.45
                                });
                            }
                        }
                        if (bg.skinProgress >= 0.92 && bg.trail.length >= 4) {
                            bg.skinProgress = 1.0;
                            this.finishButcherCut();
                        }
                    } else {
                        // Vertical cleaver slice: live crimson droplets & block stains while slicing through meat!
                        if (pt.y >= 190 && pt.y <= 275 && Math.random() < 0.5) {
                            bg.particles.push({
                                x: pt.x + (Math.random() - 0.5) * 6, y: pt.y,
                                vx: (Math.random() - 0.5) * 55, vy: -15 - Math.random() * 35,
                                col: Math.random() < 0.25 ? '#f2e8d5' : '#b82525', life: 0.45
                            });
                            if (bg.stains.length < 48 && Math.random() < 0.4) {
                                bg.stains.push({
                                    x: pt.x + (Math.random() - 0.5) * 16,
                                    y: pt.y + (Math.random() - 0.5) * 12,
                                    r: 2 + Math.floor(Math.random() * 4)
                                });
                            }
                        }
                        if (bg.trail.length >= 4) {
                            const ys = bg.trail.map(p => p.y);
                            const minY = Math.min(...ys), maxY = Math.max(...ys);
                            if (minY <= cut.y1 + 36 && maxY >= cut.y2 - 26) {
                                this.finishButcherCut();
                            }
                        }
                    }
                }
                return;
            }
            if (draggingStage) {
                this.rotY += (pt.x - lastX) * 0.024;
                this.tiltX = Math.max(-0.22, Math.min(0.85, this.tiltX + (pt.y - lastY) * 0.015));
                lastX = pt.x; lastY = pt.y;
                return;
            }
            if (this.wallDrawAction && this.tab === 'pen' && inPenGrid(pt)) {
                const { c, r } = this.worldToCell(pt.x, pt.y);
                this.applyWallAt(c, r, this.wallDrawAction);
                return;
            }
            if (this.dragGoatId !== null) {
                if (Math.hypot(pt.x - downX, pt.y - downY) >= 5) {
                    this.dragMoved = true;
                }
                if (this.dragMoved) {
                    const g = this.getGoat(this.dragGoatId);
                    if (g) {
                        g.penX = Math.max(PEN_X + 10, Math.min(PEN_X + PEN_COLS * CELL_W - 10, pt.x));
                        g.penY = Math.max(PEN_Y + 10, Math.min(PEN_Y + PEN_ROWS * CELL_H - 10, pt.y));
                        g.targetX = g.penX;
                        g.targetY = g.penY;
                        g.courtTimer = 0;
                    }
                }
            }
        });

        const endPointer = (e) => {
            const pt = this.canvasCoords(e);
            const moved = Math.hypot(pt.x - downX, pt.y - downY);
            draggingStage = false;

            if (this.rangeGame) {
                const rg = this.rangeGame;
                if (rg.phase === 'paint' && rg.painting) {
                    rg.painting = false;
                    rg.lastPaintPt = null;
                    return;
                }
                if (rg.phase === 'aim' && rg.aiming) {
                    rg.aiming = false;
                    this.fireShotgun();
                    return;
                }
            }

            if (this.butcherGame && this.butcherGame.slicing) {
                const bg = this.butcherGame;
                bg.slicing = false;
                if (!bg.done && bg.trail.length >= 3) {
                    const cut = bg.cuts[bg.cutIdx];
                    if (cut && cut.dir === 'h') {
                        const xs = bg.trail.map(p => p.x);
                        const span = Math.max(...xs) - Math.min(...xs);
                        if (span >= (cut.x2 - cut.x1) * 0.55 || bg.skinProgress >= 0.72) {
                            bg.skinProgress = 1.0;
                            this.finishButcherCut();
                            return;
                        }
                    } else if (cut) {
                        const ys = bg.trail.map(p => p.y);
                        const span = Math.max(...ys) - Math.min(...ys);
                        if (span >= (cut.y2 - cut.y1) * 0.55) {
                            this.finishButcherCut();
                            return;
                        }
                    }
                }
                bg.trail = [];
                if (moved >= 8) return;
            }

            if (this.wallDrawAction) {
                this.wallDrawAction = null;
                this.saveState();
                return;
            }

            if (this.dragGoatId !== null) {
                const g = this.getGoat(this.dragGoatId);
                const wasDragged = this.dragMoved;
                this.dragGoatId = null;
                this.dragMoved = false;
                if (wasDragged && g) {
                    const cell = this.worldToCell(g.penX, g.penY);
                    if (this.isWallCell(cell.c, cell.r)) {
                        const open = this.findNearestOpenCell(cell.c, cell.r);
                        const pos = this.cellToWorld(open.c, open.r);
                        g.penX = pos.x;
                        g.penY = pos.y;
                    }
                    g.targetX = g.penX;
                    g.targetY = g.penY;
                    g.penPause = 0.6;
                    this.selectedId = g.id;
                    this.audio.playGoatSelect();
                    this.saveState();
                    return;
                }
            }

            if (moved < 8) {
                for (let i = this.hitboxes.length - 1; i >= 0; i--) {
                    const hb = this.hitboxes[i];
                    if (pt.x >= hb.x && pt.x <= hb.x + hb.w && pt.y >= hb.y && pt.y <= hb.y + hb.h) {
                        hb.fn(pt);
                        break;
                    }
                }
            }
        };
        this.canvas.addEventListener('pointerup', endPointer);
        this.canvas.addEventListener('pointercancel', () => {
            draggingStage = false;
            this.dragGoatId = null;
            this.dragMoved = false;
            this.wallDrawAction = null;
            if (this.butcherGame) { this.butcherGame.slicing = false; this.butcherGame.trail = []; }
        });
    }

    addHit(x, y, w, h, fn) { this.hitboxes.push({ x, y, w, h, fn }); }

    // =========================================================================
    // ACTIONS (Hay, Tin Cans, Breeding, Pen, Storefront)
    // =========================================================================
    feedHaySelected() {
        const g = this.getSelected();
        if (g.dead) { this.showToast('GOAT HAS PASSED - CLEAR PEN'); return; }
        if (g.dna.mutation === 'taxpayer') {
            this.showToast('THE TAXPAYER REFUSES TO EAT GRASS!');
            this.audio.playClick();
            return;
        }
        if (this.hayCooldown > 0) return;
        this.hayCooldown = 0.8;
        this.audio.playHay();
        for (let i = 0; i < 12; i++) {
            this.hayParticles.push({
                x: 132 + Math.random() * 56, y: 78 + Math.random() * 34,
                vy: 46 + Math.random() * 44, life: 0.72
            });
        }
        g.fullness = Math.min(100, (g.fullness ?? 60) + 32);
        if (g.fullness > (g.dna.bloatLimit || 92)) {
            this.showToast('TOO FULL! GOAT IS BLOATED!');
        } else {
            this.showToast(`FED HAY! FULLNESS ${Math.round(g.fullness)}%`);
        }
        this.saveState();
    }

    feedTreatsSelected() {
        const g = this.getSelected();
        if (g.dead) return;
        if (g.dna.goatType !== 'billy') {
            this.showToast('ONLY BILLY GOATS EAT TIN CANS!');
            return;
        }
        if ((this.inventory.tin_cans || 0) <= 0) {
            this.showToast('NO CANS - BUY OR PEN NEXT TO CLOVER!');
            return;
        }
        this.inventory.tin_cans--;
        g.treats = Math.min(100, (g.treats ?? 50) + 45);
        g.health = Math.min(100, (g.health ?? 100) + 15);
        this.audio.playTonic();
        this.showToast(`CRUNCH! FED ${g.name}`);
        this.saveState();
    }

    useGrowthMilk() {
        const g = this.getSelected();
        if (g.dead) return;
        if ((this.inventory.growth_milk || 0) <= 0) {
            this.showToast('NO GROWTH MILK (DROP FROM DOE BUTCHER)');
            return;
        }
        if (g.growth >= 0.99) {
            this.showToast('ALREADY FULL GROWN');
            return;
        }
        this.inventory.growth_milk--;
        g.growth = 1.0;
        this.audio.playTonic();
        this.showToast('INSTANT FULL GROWN!');
        this.saveState();
    }

    clearDeadGoat() {
        const g = this.getSelected();
        if (!g.dead) return;
        if (this.goats.length <= 1) {
            const fresh = createStarterGoats()[0];
            fresh.slot = 0;
            this.goats = [fresh];
            this.selectedId = fresh.id;
            this.showToast('CLEARED PEN & WELCOMED BARNABY');
        } else {
            this.goats = this.goats.filter(x => x.id !== g.id);
            this.selectedId = this.goats[0].id;
            this.ensureDistinctParents();
            this.showToast('CLEARED PEN STALL');
        }
        this.audio.playClick();
        this.saveState();
    }

    cycleBreedTonic() {
        const owned = INJECTIONS.filter(s => (this.inventory[s.id] || 0) > 0);
        if (!owned.length) {
            this.selectedBreedTonic = null;
            this.showToast('NO INJECTIONS! TRADE RARE DEALERS IN SHOP');
            this.audio.playClick();
            return;
        }
        const opts = [null, ...owned.map(s => s.id)];
        const idx = opts.indexOf(this.selectedBreedTonic);
        this.selectedBreedTonic = opts[(idx + 1) % opts.length];
        this.audio.playClick();
    }

    startButcherMinigame() {
        const g = this.getSelected();
        if (g.dead) { this.showToast('GOAT ALREADY PASSED - CLEAR PEN'); return; }
        if (g.locked) { this.showToast('GOAT IS LOCKED! UNLOCK FIRST'); return; }
        if (this.goats.length <= 2) { this.showToast('KEEP AT LEAST 2 GOATS!'); return; }
        if (this.fridge.length >= MAX_FRIDGE) { this.showToast('FRIDGE FULL (12/12) - SELL MEAT IN SHOP!'); return; }
        const h = Math.round(g.dna.coatHue || 36);
        const s = Math.round((g.dna.coatSat ?? 0.32) * 100);
        const l = Math.round((g.dna.coatLit ?? 0.72) * 100);
        this.butcherGame = {
            goat: g,
            coatCol: `hsl(${h}, ${s}%, ${l}%)`,
            coatDark: `hsl(${h}, ${Math.min(100, s + 8)}%, ${Math.max(14, l - 22)}%)`,
            hornCol: g.dna.hornType === 'seraph_crown' ? '#ffd66b' : (g.dna.hornType === 'abyssal_tendril' ? '#45b89a' : '#cfc2a8'),
            cutIdx: 0,
            cuts: [
                { id: 'skin',     name: '1. SKIN HIDE',    dir: 'h', x1: 86,  y1: 234, x2: 242, y2: 234, done: false, grade: null, mult: 1.0 },
                { id: 'head',     name: '2. BEHEAD',       dir: 'v', x1: 108, y1: 176, x2: 108, y2: 298, done: false, grade: null, mult: 1.0 },
                { id: 'shoulder', name: '3. SPLIT RIBS',   dir: 'v', x1: 162, y1: 172, x2: 162, y2: 302, done: false, grade: null, mult: 1.0 },
                { id: 'haunch',   name: '4. CARVE HAUNCH', dir: 'v', x1: 212, y1: 174, x2: 212, y2: 300, done: false, grade: null, mult: 1.0 }
            ],
            skinProgress: 0,
            sepHead: 0,
            sepShoulder: 0,
            sepHaunch: 0,
            shake: 0,
            flash: 0,
            stains: [],
            slicing: false,
            cleaverX: 86,
            cleaverY: 234,
            trail: [],
            particles: [],
            done: false,
            grade: 'B',
            qualityMult: 1.0,
            yieldInfo: null
        };
        this.audio.playClick();
    }

    finishButcherCut() {
        const bg = this.butcherGame;
        if (!bg || bg.done) return;
        const cut = bg.cuts[bg.cutIdx];
        if (!cut) return;

        // Score accuracy along the dotted cut line (horizontal for skinning, vertical for chops)
        let errSum = 0;
        for (const p of bg.trail) {
            errSum += cut.dir === 'h' ? Math.abs(p.y - cut.y1) : Math.abs(p.x - cut.x1);
        }
        const avgErr = bg.trail.length ? (errSum / bg.trail.length) : 25;

        if (avgErr <= 12) {
            cut.grade = 'PERFECT!';
            cut.mult = 1.40;
            cut.col = '#ffd66b';
        } else if (avgErr <= 22) {
            cut.grade = 'CLEAN!';
            cut.mult = 1.15;
            cut.col = '#78d4a2';
        } else {
            cut.grade = 'ROUGH';
            cut.mult = 0.88;
            cut.col = '#e88b6a';
        }
        cut.done = true;
        bg.slicing = false;
        bg.trail = [];

        if (cut.dir === 'h') {
            bg.skinProgress = 1.0;
            bg.shake = 0.08;
            this.audio.playSkinPeel();
            for (let i = 0; i < 16; i++) {
                bg.particles.push({
                    x: cut.x1 + Math.random() * (cut.x2 - cut.x1),
                    y: cut.y1 + (Math.random() - 0.5) * 28,
                    vx: (Math.random() - 0.5) * 60,
                    vy: -25 - Math.random() * 40,
                    col: i % 3 === 0 ? bg.coatDark : bg.coatCol,
                    life: 0.6
                });
            }
        } else {
            bg.shake = 0.22;
            bg.flash = 0.14;
            this.audio.playButcher();
            // Add permanent crimson chop stains on the wooden butcher block!
            for (let i = 0; i < 8; i++) {
                bg.stains.push({
                    x: cut.x1 + (Math.random() - 0.5) * 22,
                    y: 205 + Math.random() * 68,
                    r: 3 + Math.floor(Math.random() * 5)
                });
            }
            // Spawn meat, bone chip & splatter particles along the cut!
            for (let i = 0; i < 18; i++) {
                bg.particles.push({
                    x: cut.x1 + (Math.random() - 0.5) * 14,
                    y: 196 + Math.random() * 76,
                    vx: (Math.random() - 0.5) * 85,
                    vy: -30 - Math.random() * 55,
                    col: i % 5 === 0 ? '#f5ecd7' : (i % 4 === 0 ? '#ffd66b' : '#c92a2a'),
                    life: 0.7
                });
            }
        }

        bg.cutIdx++;
        if (bg.cutIdx >= bg.cuts.length) {
            const avgMult = bg.cuts.reduce((acc, c) => acc + c.mult, 0) / bg.cuts.length;
            bg.qualityMult = avgMult;
            bg.grade = avgMult >= 1.30 ? 'S' : (avgMult >= 1.12 ? 'A' : (avgMult >= 0.96 ? 'B' : 'C'));
            bg.yieldInfo = getButcherYield(bg.goat, avgMult);
            bg.done = true;
            this.audio.playCoin();
        }
    }

    collectButcherReward() {
        const bg = this.butcherGame;
        if (!bg || !bg.done) return;
        if (this.fridge.length >= MAX_FRIDGE) {
            this.butcherGame = null;
            this.showToast('FRIDGE FULL (12/12) - SELL MEAT FIRST!');
            return;
        }
        const g = bg.goat;
        const yInfo = bg.yieldInfo;
        const meat = createMeatCut(g, bg.grade, bg.qualityMult);
        this.butcherGame = null;

        this.fridge.push(meat);
        this.selectedMeatId = meat.id;
        if (yInfo.bonusId) {
            this.inventory[yInfo.bonusId] = (this.inventory[yInfo.bonusId] || 0) + 1;
        }
        this.goats = this.goats.filter(x => x.id !== g.id);
        this.selectedId = this.goats[0].id;
        this.ensureDistinctParents();
        this.audio.playCoin();
        const extra = yInfo.bonusId ? ` & ${yInfo.bonusLabel}` : '';
        this.showToast(`FRIDGED ${meat.cutTag} (${meat.grade})${extra}`);
        this.saveState();
    }

    startBreed() {
        if (this.goats.length >= MAX_PEN) {
            this.showToast('PEN FULL (12/12) - SELL OR BUTCHER');
            return;
        }
        const gA = this.getGoat(this.parentAId);
        const gB = this.getGoat(this.parentBId);
        if (gA.id === gB.id) { this.showToast('PARENTS A & B MUST BE DIFFERENT!'); return; }
        if (gA.dna.gender === gB.dna.gender) { this.showToast('ONLY BUCK (M) + DOE (F) CAN BREED!'); return; }
        if (gA.dead || gB.dead) { this.showToast('CANNOT BREED PASSED GOATS!'); return; }
        if (gA.growth < 0.99 || gB.growth < 0.99) { this.showToast('WAIT FOR PARENTS TO GROW UP!'); return; }

        let tonic = this.selectedBreedTonic;
        if (tonic && (this.inventory[tonic] || 0) > 0) {
            this.inventory[tonic]--;
            if (this.inventory[tonic] <= 0) this.selectedBreedTonic = null;
        } else {
            tonic = null;
        }

        this.pendingKids = [
            breedGoats(gA, gB, tonic),
            breedGoats(gA, gB, tonic),
            breedGoats(gA, gB, tonic)
        ];
        this.audio.playBreed(this.pendingKids[0].gen);
        this.saveState();
    }

    registerDiscoveries(goat, silent = false) {
        const d = goat.dna;
        const keys = [
            ['type:' + d.goatType, d.goatType],
            ['mut:' + (d.mutation || 'none'), d.mutation || 'none'],
            ['horn:' + d.hornType, d.hornType],
            ['coat:' + d.coatType, d.coatType],
            ['collar:' + d.collarType, d.collarType],
            ['orb:' + d.orbiter, d.orbiter],
            ['sil:' + (d.silhouette || 'standard'), d.silhouette || 'standard']
        ];
        const newlyFound = [];
        for (const [k, label] of keys) {
            if (!this.discovered.has(k)) {
                this.discovered.add(k);
                newlyFound.push(formatTraitLabel(label));
            }
        }
        if (!silent && newlyFound.length > 0) {
            const reward = newlyFound.length * 15;
            this.coins += reward;
            this.audio.playCoin();
            this.showToast(`NEW TRAIT: ${newlyFound[0]}! +${reward}G`);
        }
    }

    spawnKidInPen(child, nearGoat = null) {
        let cell;
        if (nearGoat) {
            const nc = this.worldToCell(nearGoat.penX, nearGoat.penY);
            cell = this.findNearestOpenCell(nc.c, nc.r);
        } else {
            const prefC = child.dna.gender === 'buck' ? (1 + Math.floor(Math.random() * 3)) : (7 + Math.floor(Math.random() * 3));
            const prefR = 1 + Math.floor(Math.random() * 6);
            cell = this.findNearestOpenCell(prefC, prefR);
        }
        const pos = this.cellToWorld(cell.c, cell.r);
        child.penX = pos.x;
        child.penY = pos.y;
        child.targetX = pos.x;
        child.targetY = pos.y;
        child.penRotY = (Math.random() - 0.5) * Math.PI * 2;
        child.penPause = 0.6;
        child.walkPhase = 0;
        child.breedCooldown = 14 + Math.random() * 8;
        child.courtTimer = 0;
    }

    handleNirvanaSpawn(child, nearGoat = null) {
        this.inventory.golden_ring = (this.inventory.golden_ring || 0) + 1;
        this.registerDiscoveries(child, false);
        const px = nearGoat ? nearGoat.penX : 160;
        const py = nearGoat ? nearGoat.penY : 380;
        this.nirvanaEffects.push({ x: px, y: py, life: 2.6, maxLife: 2.6 });
        this.audio.playTonic();
        this.showToast('NIRVANA ASCENDED! +1 FLOATING GOLDEN RING!');
        this.saveState();
    }

    pickKid(child) {
        if (child.dna.mutation === 'nirvana') {
            this.pendingKids = null;
            this.handleNirvanaSpawn(child, null);
            return;
        }
        const slot = this.findFreeSlot();
        if (slot < 0) { this.showToast('PEN FULL!'); return; }
        child.slot = slot;
        child.growth = 0.08;
        this.spawnKidInPen(child, null);
        this.goats.push(child);
        this.selectedId = child.id;
        this.pendingKids = null;
        this.autoSpin = true;
        this.tab = 'barn';
        this.audio.playGoatSelect();
        this.showToast(`PUT ${child.name} IN THE PEN!`);
        this.registerDiscoveries(child, false);
        this.saveState();
    }

    openButcherOrChoice() {
        const g = this.getSelected();
        if (g.dead) { this.showToast('GOAT ALREADY PASSED - CLEAR PEN'); return; }
        if (g.locked) { this.showToast('GOAT IS LOCKED! UNLOCK FIRST'); return; }
        if (g.dna.mutation === 'nirvana') { this.showToast('NIRVANA CANNOT BE BUTCHERED!'); return; }
        if (this.goats.length <= 2) { this.showToast('KEEP AT LEAST 2 GOATS!'); return; }
        if (this.fridge.length >= MAX_FRIDGE) { this.showToast('FRIDGE FULL (12/12) - SELL MEAT IN SHOP!'); return; }
        if (this.hasShotgun) {
            this.butcherChoice = true;
            this.audio.playClick();
        } else {
            this.startButcherMinigame();
        }
    }

    startRedneckRange(orderIdx) {
        const ord = this.orders[orderIdx];
        if (!ord || !ord.isRedneck) return;
        if (ord.isShotgunOffer) {
            this.hasShotgun = true;
            this.activeOrderIdx = orderIdx;
            this.npcHappyTimer = 1.8;
            const other = this.orders[1 - orderIdx];
            this.orders[orderIdx] = this.rollOrder(other.who, !(other.isDealer || other.isRedneck || other.isForeignGuy));
            this.audio.playTonic();
            this.showToast('SHOTGUN UNLOCKED! USE WHEN BUTCHERING!');
            this.saveState();
            return;
        }
        const avail = this.goats.filter(g => !g.dead && !g.locked && g.dna.mutation !== 'nirvana');
        if (this.goats.length <= 2 || !avail.length) {
            this.showToast('NEED 3+ UNLOCKED GOATS FOR THE RANGE!');
            return;
        }
        if (this.fridge.length >= MAX_FRIDGE) {
            this.showToast('FRIDGE FULL (12/12) - SELL MEAT FIRST!');
            return;
        }
        this.rangeGame = {
            phase: 'pick',
            orderIdx,
            redneck: ord,
            fromButcher: false,
            goat: null,
            bullseyePts: [],
            painting: false
        };
        this.audio.playClick();
    }

    startButcherRange(goat) {
        this.butcherChoice = false;
        this.rangeGame = {
            phase: 'paint',
            orderIdx: -1,
            redneck: null,
            fromButcher: true,
            goat,
            bullseyePts: [],
            painting: false
        };
        this.audio.playClick();
    }

    enterRangeAim() {
        const rg = this.rangeGame;
        if (!rg || !rg.goat) return;
        if (rg.bullseyePts.length === 0) {
            this.showToast('DRAW A RED BULLSEYE ON THE GOAT FIRST!');
            return;
        }
        const mut = rg.goat.dna.mutation || 'none';
        rg.phase = 'aim';
        rg.timer = mut === 'demiurge' ? 3.7 : 7.0;
        rg.aiming = false;
        rg.aimX = 120 + Math.random() * 80;
        rg.aimY = mut === 'harpy_faun' ? 156 : (204 + Math.random() * 36);
        rg.targetX = rg.aimX;
        rg.targetY = rg.aimY;
        // Start drifting immediately from the very first frame!
        rg.vx = (Math.random() < 0.5 ? -1 : 1) * (46 + Math.random() * 32);
        rg.vy = (Math.random() - 0.5) * 34;
        rg.driftSeed = Math.random() * 100;
        rg.goatX = mut === 'diogenes' ? 160 : (70 + Math.random() * 180);
        rg.goatY = mut === 'harpy_faun' ? 148 : 226;
        rg.goatVx = mut === 'diogenes' ? 0 : (Math.random() < 0.5 ? -1 : 1) * (mut === 'harpy_faun' ? 105 : (68 + Math.random() * 44));
        rg.goatVy = mut === 'harpy_faun' ? 54 : 0;
        rg.dirTimer = 0.45 + Math.random() * 0.65;
        rg.walkPhase = 0;
        rg.invertSteer = false;
        rg.wingBlocked = false;
        rg.moonshineBlast = false;
        rg.pellets = [];
        rg.smoke = [];
        rg.explodeChunks = null;
        rg.explodeTime = 0;
        rg.pumpAnim = 0;
        rg.flash = 0;
        rg.recoil = 0;
        rg.hits = 0;
        rg.bullseyeHit = false;
        this.audio.playClick();
    }

    fireShotgun() {
        const rg = this.rangeGame;
        if (!rg || rg.phase !== 'aim') return;
        const mut = rg.goat ? (rg.goat.dna.mutation || 'none') : 'none';
        rg.phase = 'result';
        rg.aiming = false;
        rg.flash = 0.22;
        rg.recoil = 1.0;
        rg.pumpAnim = 0;
        rg.explodeTime = 0;
        rg.wingBlocked = false;
        rg.moonshineBlast = false;
        this.audio.playShotgun();

        // Biblical Seraph: 6 oversized wings obscure center hitbox during wing beat!
        const seraphShielded = mut === 'biblical_seraph' && Math.sin(this.time * 3.8) > 0.35;

        // Fire 5 tetrahedron pellets with low bloom around the front bead sight!
        const spreadR = 13;
        rg.pellets = [];
        let hits = 0;
        let bullseyeHit = false;
        for (let i = 0; i < 5; i++) {
            const ang = Math.random() * Math.PI * 2;
            const rad = Math.sqrt(Math.random()) * spreadR;
            const px = rg.aimX + Math.cos(ang) * rad;
            const py = rg.aimY + Math.sin(ang) * rad;
            const dx = px - rg.goatX;
            const dy = py - (rg.goatY - 8);
            let hit = Math.abs(dx) <= 22 && Math.abs(dy) <= 18;
            if (hit && seraphShielded) {
                hit = false;
                rg.wingBlocked = true;
            }
            if (hit) {
                hits++;
                if (Math.hypot(dx, dy) <= 10) bullseyeHit = true;
            }
            rg.pellets.push({ x: px, y: py, hit });
        }
        rg.hits = hits;
        rg.bullseyeHit = bullseyeHit;

        // If hit, shatter the actual 3D goat mesh into exploding 3D chunks!
        if (hits > 0 && rg.goat) {
            rg.explodeChunks = this.renderer.createExplodingGoatChunks(rg.goat, this.time);
            // Moonshine Satyr: oversized orange/yellow low-poly flash-burst explosion!
            if (mut === 'moonshine_satyr') {
                rg.flash = 0.48;
                rg.moonshineBlast = true;
                for (let b = 0; b < 24; b++) {
                    const ba = (b / 24) * Math.PI * 2 + Math.random() * 0.3;
                    const bs = 48 + Math.random() * 95;
                    rg.smoke.push({
                        x: rg.goatX, y: rg.goatY - 8,
                        vx: Math.cos(ba) * bs, vy: Math.sin(ba) * bs - 22,
                        r: 7 + Math.random() * 9,
                        rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 9,
                        sides: 3 + (b % 3),
                        col: b % 3 === 0 ? '#fff29c' : (b % 3 === 1 ? '#ff9824' : '#ff4d1a'),
                        life: 0.9 + Math.random() * 0.5
                    });
                }
            }
        }

        // Polygonal muzzle smoke shards
        for (let i = 0; i < 14; i++) {
            rg.smoke.push({
                x: rg.aimX + (Math.random() - 0.5) * 20,
                y: rg.aimY + 12 + (Math.random() - 0.5) * 14,
                vx: (Math.random() - 0.5) * 38,
                vy: -18 - Math.random() * 28,
                r: 4 + Math.random() * 6,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 5,
                sides: 3 + Math.floor(Math.random() * 3),
                life: 0.75 + Math.random() * 0.4
            });
        }
    }

    finishRangeResult() {
        const rg = this.rangeGame;
        if (!rg || rg.phase !== 'result') return;
        const hit = rg.hits > 0;
        const g = rg.goat;
        const redneck = rg.redneck;
        const orderIdx = rg.orderIdx;
        this.rangeGame = null;

        this.rangeCount = (this.rangeCount || 0) + 1;

        if (hit && g) {
            const mut = g.dna.mutation || 'none';
            const meat = createMincedMeatCut(g, rg.bullseyeHit);
            if (this.fridge.length < MAX_FRIDGE) {
                this.fridge.push(meat);
                this.selectedMeatId = meat.id;
            }
            this.goats = this.goats.filter(x => x.id !== g.id);
            this.selectedId = this.goats[0].id;
            this.ensureDistinctParents();

            let extraMsg = '';
            if (mut === 'taxpayer') {
                this.sheriffHeat = (this.sheriffHeat || 0) + 35;
                const pen = Math.min(this.coins, 25);
                this.coins -= pen;
                extraMsg = ` HEAT+35 -${pen}G!`;
            } else if (mut === 'diogenes') {
                this.coins += 18;
                this.inventory.tin_cans = (this.inventory.tin_cans || 0) + 1;
                extraMsg = ' +18G SCRAP +1 CAN!';
            }

            if (redneck) {
                this.coins += redneck.pay;
                this.npcHappyTimer = 1.6;
                if (orderIdx >= 0 && this.orders[orderIdx]) {
                    const other = this.orders[1 - orderIdx];
                    this.orders[orderIdx] = this.rollOrder(other.who, !(other.isDealer || other.isRedneck || other.isForeignGuy));
                }
                this.audio.playCoin();
                this.showToast(`${meat.cutTag} STORED! +${redneck.pay}G${extraMsg}`);
            } else {
                this.audio.playCoin();
                this.showToast(`${meat.cutTag} (LEADED)!${extraMsg}`);
            }
        } else {
            if (redneck && orderIdx >= 0 && this.orders[orderIdx]) {
                const other = this.orders[1 - orderIdx];
                this.orders[orderIdx] = this.rollOrder(other.who, !(other.isDealer || other.isRedneck));
            }
            this.showToast('MISSED! GOAT RAN BACK TO PEN!');
        }

        if (this.rangeCount === 4 && !this.hasShotgun) {
            this.showToast('REDNECKS NOW OFFER A SHOTGUN IN SHOP!');
            this.orders = this.rollStorefrontPair();
        }
        this.saveState();
    }

    startForeignBorrow(orderIdx) {
        const ord = this.orders[orderIdx];
        if (!ord || !ord.isForeignGuy) return;
        const avail = this.goats.filter(g => !g.dead);
        if (!avail.length) {
            this.showToast('NO LIVING GOATS TO LEND!');
            return;
        }
        this.borrowModal = { orderIdx, ord };
        this.audio.playClick();
    }

    completeForeignBorrow(goat) {
        const bm = this.borrowModal;
        if (!bm || !goat) return;
        if (goat.dna.gender === 'doe') {
            const freeSlot = this.findFreeSlot();
            if (freeSlot < 0) {
                this.showToast('PEN FULL (12/12) - MAKE ROOM FIRST!');
                return;
            }
            const satyr = createSatyrGoat(goat);
            satyr.slot = freeSlot;
            this.spawnKidInPen(satyr, goat);
            this.goats.push(satyr);
            this.selectedId = satyr.id;
            this.registerDiscoveries(satyr, false);
            this.audio.playBreed(satyr.gen);
            this.showToast(`HE RETURNED HER... A SATYR SPAWNED!`);
        } else {
            this.coins += 10;
            this.audio.playCoin();
            this.showToast(`RETURNED HIM: "NOT MY TYPE." +10G`);
        }

        const idx = bm.orderIdx;
        if (idx >= 0 && this.orders[idx]) {
            const other = this.orders[1 - idx];
            this.orders[idx] = this.rollOrder(other.who, !(other.isDealer || other.isRedneck || other.isForeignGuy));
        }
        this.activeOrderIdx = idx;
        this.npcHappyTimer = 1.6;
        this.borrowModal = null;
        this.saveState();
    }

    sellGoldenRing() {
        if ((this.inventory.golden_ring || 0) <= 0) return;
        this.inventory.golden_ring--;
        this.coins += 500;
        this.npcHappyTimer = 1.8;
        this.audio.playCoin();
        this.showToast('SOLD FLOATING GOLDEN RING! +500G!');
        this.saveState();
    }

    sellToOrder(orderIdx) {
        const ord = this.orders[orderIdx];
        if (ord && ord.isForeignGuy) {
            this.startForeignBorrow(orderIdx);
            return;
        }
        if (ord && ord.isRedneck) {
            this.startRedneckRange(orderIdx);
            return;
        }
        const meat = this.getSelectedMeat();
        if (!meat) {
            this.showToast('FRIDGE EMPTY! BUTCHER A GOAT IN BARN');
            return;
        }
        const matched = ord.match(meat);
        const wasOccult = !!(meat.isOccult || meat.mutation === 'cult_leader');

        if (ord.isDealer) {
            // RARE DEALER: Demands matching MEAT + GOLD in exchange for a special Mutation Injection!
            if (!matched) {
                this.showToast(`DEALER WANTS: ${ord.req}`);
                return;
            }
            if (this.coins < ord.goldCost) {
                this.showToast(`NEED ${ord.goldCost}G + MEAT FOR ${ord.rewardShort}!`);
                return;
            }
            this.coins -= ord.goldCost;
            this.fridge = this.fridge.filter(m => m.id !== meat.id);
            this.selectedMeatId = this.fridge[0] ? this.fridge[0].id : null;
            this.inventory[ord.rewardId] = (this.inventory[ord.rewardId] || 0) + 1;
            if (wasOccult) this.occultSoldCount = (this.occultSoldCount || 0) + 1;
            this.activeOrderIdx = orderIdx;
            this.npcHappyTimer = 1.6;
            const other = this.orders[1 - orderIdx];
            this.orders[orderIdx] = this.rollOrder(other.who, !(other.isDealer || other.isRedneck || other.isForeignGuy));
            this.audio.playTonic();
            this.showToast(`TRADED FOR +1 ${ord.rewardShort}!`);
            this.saveState();
            return;
        }

        // REGULAR MEAT BUYER: Pays Gold for butchered meat from the Fridge!
        const earned = matched ? Math.round(meat.value * (1 + ord.bonus)) : meat.value;
        this.coins += earned;
        this.fridge = this.fridge.filter(m => m.id !== meat.id);
        this.selectedMeatId = this.fridge[0] ? this.fridge[0].id : null;
        if (wasOccult) this.occultSoldCount = (this.occultSoldCount || 0) + 1;
        this.activeOrderIdx = orderIdx;
        this.npcHappyTimer = 1.4;
        const other = this.orders[1 - orderIdx];
        this.orders[orderIdx] = this.rollOrder(other.who, !(other.isDealer || other.isRedneck || other.isForeignGuy));
        this.audio.playCoin();
        this.showToast(matched ? `${ord.who} LOVED IT! +${earned}G` : `SOLD MEAT FOR +${earned}G`);
        this.saveState();
    }

    restartGame() {
        try {
            localStorage.removeItem(SAVE_KEY);
        } catch (_) {}

        this.tab = 'barn';
        this.penMode = 'inspect';
        this.dnaSubTab = 'genome';
        this.logPage = 0;
        this.discovered = new Set();

        this.penWalls = this.defaultPenWalls();
        this.goats = createStarterGoats();
        this.fridge = [];
        this.selectedMeatId = null;
        this.rangeCount = 0;
        this.hasShotgun = false;
        this.occultSoldCount = 0;
        this.sheriffHeat = 0;
        this.nirvanaEffects = [];
        this.ensureSlots();
        this.ensurePenState();
        this.selectedId = this.goats[0].id;
        this.parentAId = this.goats[0].id;
        this.parentBId = this.goats[1] ? this.goats[1].id : this.goats[0].id;
        this.ensureDistinctParents();
        for (const g of this.goats) this.registerDiscoveries(g, true);

        this.coins = 40;
        this.inventory = this.defaultInventory();
        this.selectedBreedTonic = null;
        this.orders = this.rollStorefrontPair();
        this.activeOrderIdx = 0;
        this.npcHappyTimer = 0;
        this.npcTalkTimer = 2.2;

        this.pendingKids = null;
        this.confirmRestart = false;
        this.butcherGame = null;
        this.butcherChoice = false;
        this.rangeGame = null;
        this.borrowModal = null;
        this.dragGoatId = null;
        this.dragMoved = false;
        this.wallDrawAction = null;
        this.rotY = 0.65;
        this.tiltX = 0.20;
        this.autoSpin = true;
        this.hayCooldown = 0;
        this.hayParticles = [];
        this.loveHearts = [];

        this.audio.playClick();
        this.showToast('STARTED FRESH FROM SCRATCH!');
        this.saveState();
    }

    // =========================================================================
    // SIMULATION LOOP (Care, Wall-Aware Walking & Buck-Doe Auto-Breeding!)
    // =========================================================================
    wantsToBreed(g) {
        if (!g || g.dead || g.growth < 0.99) return false;
        const bloated = g.fullness > (g.dna.bloatLimit || 92);
        return !bloated && (g.fullness ?? 65) >= 28 && (g.health ?? 100) >= 70 && (g.breedCooldown ?? 0) <= 0;
    }

    loop(now) {
        const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
        this.lastFrame = now;
        this.time += dt;

        const comp = this.computePenComponents();
        const sameEnclosure = (a, b) => {
            const ca = this.worldToCell(a.penX, a.penY);
            const cb = this.worldToCell(b.penX, b.penY);
            const idA = comp[ca.r * PEN_COLS + ca.c];
            return idA >= 0 && idA === comp[cb.r * PEN_COLS + cb.c];
        };

        const hasUberGoat = this.goats.some(x => !x.dead && x.dna.mutation === 'uber_goat');
        const breedSpeedMult = hasUberGoat ? 2.1 : 1.0;

        for (const g of this.goats) {
            if (g.dead) continue;
            const adj = this.getAdjacencyBonuses(g, comp);
            const mut = g.dna.mutation || 'none';
            g._seraphBoost = !!adj.seraphAura;

            // 1. Hay fullness drains slowly over cozy intervals (Diogenes & Taxpayer have special rules!)
            if (mut === 'diogenes') {
                // Diogenes Goat (The Cynic): Zero feed/upkeep cost; thrives indefinitely on scrap!
                g.fullness = Math.max(82, g.fullness ?? 82);
                g.treats = Math.max(85, g.treats ?? 85);
                g.health = 100;
            } else if (mut === 'taxpayer') {
                // The Taxpayer: Refuses grass (stays self-fed on paperwork) & deducts Zoning Fine!
                g.fullness = 72;
                g._fineTimer = (g._fineTimer || 14) - dt;
                if (g._fineTimer <= 0) {
                    g._fineTimer = 18;
                    const fine = Math.min(this.coins, 5);
                    if (fine > 0) {
                        this.coins -= fine;
                        this.showToast(`TAXPAYER ZONING FINE: -${fine}G`);
                    }
                }
            } else {
                const stamina = g.dna.stamina ?? 0.45;
                const drainRate = 0.08 + (1.0 - stamina) * 0.17;
                g.fullness = Math.max(0, (g.fullness ?? 65) - drainRate * dt);
            }

            // Moonshine Satyr: Converts scrap/cheap feed into passive "Suspicious Hooch" income!
            if (mut === 'moonshine_satyr') {
                g._hoochTimer = (g._hoochTimer || 9) - dt;
                if (g._hoochTimer <= 0) {
                    g._hoochTimer = 11;
                    if ((this.inventory.tin_cans || 0) > 1) {
                        this.inventory.tin_cans--;
                        this.coins += 14;
                    } else {
                        this.coins += 7;
                    }
                }
            }
            // Cult Leader (Shub-Goat): Periodically recruits a free Normal Goat if pen space available!
            if (mut === 'cult_leader' && this.goats.length < MAX_PEN) {
                g._recruitTimer = (g._recruitTimer || 22) - dt;
                if (g._recruitTimer <= 0) {
                    g._recruitTimer = 28;
                    const freeSlot = this.findFreeSlot();
                    if (freeSlot >= 0) {
                        const rec = createNormalRecruitGoat();
                        rec.slot = freeSlot;
                        this.spawnKidInPen(rec, g);
                        this.goats.push(rec);
                        this.audio.playGoatSelect();
                        this.showToast(`CULT RECRUITED ${rec.name}!`);
                        this.saveState();
                    }
                }
            }
            // The Demiurge: Generates high passive cosmic income!
            if (mut === 'demiurge') {
                g._demiTimer = (g._demiTimer || 11) - dt;
                if (g._demiTimer <= 0) {
                    g._demiTimer = 14;
                    this.coins += 12;
                }
            }

            // 2. Billy goat snacks (auto-fed if in same enclosure near a Clover goat!)
            if (g.dna.goatType === 'billy' && mut !== 'diogenes') {
                if (adj.calmsBilly) {
                    g.treats = Math.min(100, (g.treats ?? 80) + 2.4 * dt);
                } else {
                    g.treats = Math.max(0, (g.treats ?? 80) - 0.65 * dt);
                }
            }

            // 3. Health & Risk from Hunger, Overfeeding Bloat, or Billy Starvation
            const bloated = mut !== 'diogenes' && g.fullness > (g.dna.bloatLimit || 92);
            const hungry = mut !== 'diogenes' && mut !== 'taxpayer' && g.fullness < 10;
            const cranky = mut !== 'diogenes' && g.dna.goatType === 'billy' && (g.treats ?? 80) < 10;

            if (bloated || hungry || cranky) {
                const dmg = bloated ? 3.8 : (hungry ? 1.0 : 2.0);
                g.health = Math.max(0, (g.health ?? 100) - dmg * dt);
                if (g.health <= 0) {
                    g.dead = true;
                    this.showToast(`${g.name} ${bloated ? 'GOT BLOAT!' : (cranky ? 'RAN OFF (NO CANS)!' : 'STARVED!')}`);
                }
            } else {
                g.health = Math.min(100, (g.health ?? 100) + 1.5 * dt);
            }

            // 4. Growth (requires fullness >= 14, boosted +60% by nearby Shepherd & +18% for Does!)
            if (g.growth < 1.0 && g.fullness >= 14 && !bloated) {
                const dur = g.growDuration || 16;
                const mult = (adj.growthBoost ? 1.6 : 1.0) * (g.dna.gender === 'doe' ? 1.18 : 1.0);
                g.growth = Math.min(1.0, g.growth + (dt / dur) * mult);
            }

            if ((g.breedCooldown ?? 0) > 0) g.breedCooldown = Math.max(0, g.breedCooldown - dt * breedSpeedMult);

            // Skip movement/breeding while player is actively dragging this goat
            if (this.dragGoatId === g.id && this.dragMoved) {
                g._walking = false;
                continue;
            }

            // 5. Automatic Breeding: willing Bucks & Does in the SAME enclosure seek each other & breed!
            let courting = false;
            if (g.dna.gender === 'buck' && this.wantsToBreed(g) && this.goats.length < MAX_PEN) {
                // Find closest willing Doe in the same enclosed pen
                let bestDoe = null;
                let bestD = Infinity;
                for (const d of this.goats) {
                    if (d.dna.gender !== 'doe' || !this.wantsToBreed(d)) continue;
                    if (!sameEnclosure(g, d)) continue;
                    const distD = Math.hypot(d.penX - g.penX, d.penY - g.penY);
                    if (distD < bestD) { bestD = distD; bestDoe = d; }
                }
                if (bestDoe) {
                    if (bestD < 42) {
                        // Close enough — court with rising hearts!
                        courting = true;
                        g._walking = false;
                        g.courtTimer = (g.courtTimer || 0) + dt * (hasUberGoat ? 1.8 : 1.0);
                        const lookA = Math.atan2(bestDoe.penX - g.penX, bestDoe.penY - g.penY);
                        g.penRotY = lookA;
                        if (Math.random() < dt * 3.5) {
                            this.loveHearts.push({
                                x: (g.penX + bestDoe.penX) * 0.5 + (Math.random() - 0.5) * 14,
                                y: (g.penY + bestDoe.penY) * 0.5 - 16,
                                vy: -18 - Math.random() * 10,
                                life: 0.95
                            });
                        }
                        if (g.courtTimer >= 2.2) {
                            g.courtTimer = 0;
                            g.breedCooldown = 24 + Math.random() * 12;
                            bestDoe.breedCooldown = 24 + Math.random() * 12;
                            const freeSlot = this.findFreeSlot();
                            if (freeSlot >= 0) {
                                const child = breedGoats(g, bestDoe, null);
                                if (child.dna.mutation === 'nirvana') {
                                    this.handleNirvanaSpawn(child, bestDoe);
                                } else {
                                    child.slot = freeSlot;
                                    this.spawnKidInPen(child, bestDoe);
                                    this.goats.push(child);
                                    this.audio.playBreed(child.gen);
                                    const gs = GENDERS[child.dna.gender] || GENDERS.doe;
                                    this.showToast(`NEW KID! ${child.name} (${gs.short}) BORN!`);
                                    this.registerDiscoveries(child, false);
                                    this.saveState();
                                }
                            }
                        }
                    } else {
                        // Gently walk toward the willing Doe using grid BFS!
                        g.courtTimer = Math.max(0, (g.courtTimer || 0) - dt);
                        const myCell = this.worldToCell(g.penX, g.penY);
                        const doeCell = this.worldToCell(bestDoe.penX, bestDoe.penY);
                        const nxt = this.getNextStepBFS(myCell.c, myCell.r, doeCell.c, doeCell.r);
                        if (nxt) {
                            const wp = this.cellToWorld(nxt.c, nxt.r);
                            g.targetX = wp.x;
                            g.targetY = wp.y;
                            g.penPause = 0;
                        }
                    }
                } else {
                    g.courtTimer = 0;
                }
            }

            // 6. Wall-Aware Walking inside the Grid Pen! (Harpy Faun hops/hovers much faster; Diogenes stays cozy!)
            if (!courting) {
                const dx = (g.targetX ?? g.penX) - g.penX;
                const dy = (g.targetY ?? g.penY) - g.penY;
                const dist = Math.hypot(dx, dy);
                if (dist > 3 && mut !== 'diogenes') {
                    const baseSpd = g.dna.silhouette === 'pygmy' ? 24 : (g.dna.goatType === 'mountain' ? 16 : 20);
                    const spd = mut === 'harpy_faun' ? baseSpd * 1.95 : baseSpd;
                    const step = Math.min(dist, spd * dt);
                    const nx = g.penX + (dx / dist) * step;
                    const ny = g.penY + (dy / dist) * step;
                    const nc = this.worldToCell(nx, ny);
                    if (!this.isWallCell(nc.c, nc.r)) {
                        g.penX = nx;
                        g.penY = ny;
                        const desiredRot = Math.atan2(dx, dy);
                        let diff = ((desiredRot - (g.penRotY || 0) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
                        g.penRotY = (g.penRotY || 0) + diff * Math.min(1, dt * 6);
                        g.walkPhase = (g.walkPhase || 0) + dt * 7.5;
                        g._walking = true;
                    } else {
                        // Hit a drawn fence wall — stop & pick a new reachable cell!
                        g.targetX = g.penX;
                        g.targetY = g.penY;
                        g.penPause = 0.2;
                        g._walking = false;
                    }
                } else {
                    g._walking = false;
                    g.penPause = (g.penPause ?? 1.5) - dt;
                    if (g.penPause <= 0) {
                        // Pick a random adjacent open grid cell so goats smoothly roam their enclosure
                        const cur = this.worldToCell(g.penX, g.penY);
                        const opts = [];
                        for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) {
                            const tc = cur.c + dc, tr = cur.r + dr;
                            if (!this.isWallCell(tc, tr)) {
                                // Prevent diagonal corner-cutting through walls
                                if (dc !== 0 && dr !== 0 && (this.isWallCell(cur.c + dc, cur.r) || this.isWallCell(cur.c, cur.r + dr))) continue;
                                opts.push({ c: tc, r: tr });
                            }
                        }
                        if (opts.length > 0) {
                            const pickC = opts[Math.floor(Math.random() * opts.length)];
                            const wp = this.cellToWorld(pickC.c, pickC.r);
                            g.targetX = wp.x + (Math.random() - 0.5) * 8;
                            g.targetY = wp.y + (Math.random() - 0.5) * 6;
                        }
                        g.penPause = 1.0 + Math.random() * 2.4;
                    }
                }
            }
        }

        // Gentle herd separation (wall-safe)
        for (let i = 0; i < this.goats.length; i++) {
            const a = this.goats[i];
            if (a.dead || (this.dragGoatId === a.id && this.dragMoved)) continue;
            for (let j = i + 1; j < this.goats.length; j++) {
                const b = this.goats[j];
                if (b.dead || (this.dragGoatId === b.id && this.dragMoved)) continue;
                const sx = a.penX - b.penX;
                const sy = a.penY - b.penY;
                const d = Math.hypot(sx, sy) || 0.01;
                if (d < 22) {
                    const push = (22 - d) * 0.5 * dt;
                    const ax = a.penX + (sx / d) * push, ay = a.penY + (sy / d) * push;
                    const ac = this.worldToCell(ax, ay);
                    if (!this.isWallCell(ac.c, ac.r)) { a.penX = ax; a.penY = ay; }
                    const bx = b.penX - (sx / d) * push, by = b.penY - (sy / d) * push;
                    const bc = this.worldToCell(bx, by);
                    if (!this.isWallCell(bc.c, bc.r)) { b.penX = bx; b.penY = by; }
                }
            }
        }

        if (this.hayCooldown > 0) this.hayCooldown -= dt;
        if (this.toastTimer > 0) this.toastTimer -= dt;
        if (this.npcHappyTimer > 0) this.npcHappyTimer -= dt;
        if (this.npcTalkTimer > 0) this.npcTalkTimer -= dt;
        for (let i = this.hayParticles.length - 1; i >= 0; i--) {
            const p = this.hayParticles[i];
            p.y += p.vy * dt; p.life -= dt;
            if (p.life <= 0) this.hayParticles.splice(i, 1);
        }
        for (let i = this.loveHearts.length - 1; i >= 0; i--) {
            const h = this.loveHearts[i];
            h.y += h.vy * dt; h.life -= dt;
            if (h.life <= 0) this.loveHearts.splice(i, 1);
        }
        for (let i = this.nirvanaEffects.length - 1; i >= 0; i--) {
            this.nirvanaEffects[i].life -= dt;
            if (this.nirvanaEffects[i].life <= 0) this.nirvanaEffects.splice(i, 1);
        }
        if (this.butcherGame) {
            const bg = this.butcherGame;
            if (bg.shake > 0) bg.shake = Math.max(0, bg.shake - dt);
            if (bg.flash > 0) bg.flash = Math.max(0, bg.flash - dt);
            if (bg.cuts[1]?.done) bg.sepHead = Math.min(1, bg.sepHead + dt * 5.5);
            if (bg.cuts[2]?.done) bg.sepShoulder = Math.min(1, bg.sepShoulder + dt * 5.5);
            if (bg.cuts[3]?.done) bg.sepHaunch = Math.min(1, bg.sepHaunch + dt * 5.5);
            const pts = bg.particles;
            for (let i = pts.length - 1; i >= 0; i--) {
                const p = pts[i];
                p.vy += 120 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.life -= dt;
                if (p.life <= 0) pts.splice(i, 1);
            }
        }
        if (this.rangeGame) {
            const rg = this.rangeGame;
            if (rg.phase === 'aim') {
                const mut = rg.goat ? (rg.goat.dna.mutation || 'none') : 'none';
                // Countdown timer -> auto-fires when elapsed!
                rg.timer = Math.max(0, rg.timer - dt);
                if (rg.timer <= 0) {
                    this.fireShotgun();
                } else {
                    if (mut === 'diogenes') {
                        // Diogenes: Stationary target sitting in its barrel!
                        rg.goatVx = 0;
                        rg.goatY = 226;
                    } else if (mut === 'harpy_faun') {
                        // Harpy Faun: Erratic skeet-shooting flight across the upper skybox!
                        rg.dirTimer -= dt;
                        if (rg.dirTimer <= 0) {
                            rg.goatVx = (Math.random() < 0.5 ? -1 : 1) * (92 + Math.random() * 68);
                            rg.goatVy = (Math.random() - 0.5) * 110;
                            rg.dirTimer = 0.28 + Math.random() * 0.45;
                        }
                        rg.goatX += rg.goatVx * dt;
                        rg.goatY += (rg.goatVy || 0) * dt;
                        if (rg.goatX < 44) { rg.goatX = 44; rg.goatVx = Math.abs(rg.goatVx); }
                        if (rg.goatX > 276) { rg.goatX = 276; rg.goatVx = -Math.abs(rg.goatVx); }
                        if (rg.goatY < 118) { rg.goatY = 118; rg.goatVy = Math.abs(rg.goatVy || 40); }
                        if (rg.goatY > 186) { rg.goatY = 186; rg.goatVy = -Math.abs(rg.goatVy || 40); }
                        rg.walkPhase += dt * 12;
                    } else {
                        // Standard horizon sprint (+ Uber-Goat active sidestep away from crosshair!)
                        rg.dirTimer -= dt;
                        if (rg.dirTimer <= 0) {
                            const spd = 62 + Math.random() * 68;
                            rg.goatVx = (Math.random() < 0.5 ? -1 : 1) * spd;
                            rg.dirTimer = 0.35 + Math.random() * 0.70;
                        }
                        if (mut === 'uber_goat') {
                            const distAim = rg.goatX - rg.aimX;
                            if (Math.abs(distAim) < 42 || rg.timer < 1.2) {
                                const dodgeDir = distAim >= 0 ? 1 : -1;
                                rg.goatVx = dodgeDir * (rg.timer < 1.2 ? 155 : 118);
                            }
                        }
                        rg.goatX += rg.goatVx * dt;
                        if (rg.goatX < 46) { rg.goatX = 46; rg.goatVx = Math.abs(rg.goatVx); }
                        if (rg.goatX > 274) { rg.goatX = 274; rg.goatVx = -Math.abs(rg.goatVx); }
                        rg.walkPhase += dt * (Math.abs(rg.goatVx) * 0.16);
                        rg.goatY = 226 - Math.abs(Math.sin(rg.walkPhase)) * 5;
                    }

                    // The Demiurge: momentarily inverts touch/mouse steering for 0.5s during 3.7s countdown!
                    rg.invertSteer = (mut === 'demiurge' && rg.timer <= 2.3 && rg.timer >= 1.8);

                    // Organic hand-sway drift from the very start + extra-slippery momentum physics!
                    const swayX = Math.sin(this.time * 2.3 + rg.driftSeed) * 34 + Math.cos(this.time * 1.1 + rg.driftSeed) * 20;
                    const swayY = Math.cos(this.time * 1.9 + rg.driftSeed) * 22;
                    rg.vx += swayX * dt;
                    rg.vy += swayY * dt;
                    if (rg.aiming) {
                        const accel = rg.invertSteer ? -15 : 15;
                        rg.vx += (rg.targetX - rg.aimX) * accel * dt;
                        rg.vy += (rg.targetY - rg.aimY) * accel * dt;
                    }
                    const damp = Math.pow(0.28, dt); // low friction = glides & overshoots!
                    rg.vx *= damp;
                    rg.vy *= damp;
                    rg.aimX += rg.vx * dt;
                    rg.aimY += rg.vy * dt;
                    if (rg.aimX < 28) { rg.aimX = 28; rg.vx = Math.abs(rg.vx) * 0.5; }
                    if (rg.aimX > 292) { rg.aimX = 292; rg.vx = -Math.abs(rg.vx) * 0.5; }
                    if (rg.aimY < 130) { rg.aimY = 130; rg.vy = Math.abs(rg.vy) * 0.5; }
                    if (rg.aimY > 316) { rg.aimY = 316; rg.vy = -Math.abs(rg.vy) * 0.5; }
                }
            } else if (rg.phase === 'result') {
                rg.explodeTime = (rg.explodeTime || 0) + dt;
                if (rg.flash > 0) rg.flash = Math.max(0, rg.flash - dt);
                if (rg.recoil > 0) rg.recoil = Math.max(0, rg.recoil - dt * 3.8);
                else if (rg.pumpAnim < 1.0) rg.pumpAnim = Math.min(1.0, rg.pumpAnim + dt * 2.8);
                for (let i = rg.smoke.length - 1; i >= 0; i--) {
                    const sm = rg.smoke[i];
                    sm.x += sm.vx * dt;
                    sm.y += sm.vy * dt;
                    sm.rot = (sm.rot || 0) + (sm.vr || 2) * dt;
                    sm.r += dt * 7;
                    sm.life -= dt;
                    if (sm.life <= 0) rg.smoke.splice(i, 1);
                }
            }
        }
        if (this.autoSpin && !this.pendingKids && !this.butcherGame && !this.rangeGame) this.rotY += dt * 0.34;

        this.renderFrame();
        requestAnimationFrame((t) => this.loop(t));
    }

    // =========================================================================
    // UNIFIED PS1 CANVAS RENDERER
    // =========================================================================
    renderFrame() {
        const ctx = this.ctx;
        this.hitboxes = [];
        ctx.fillStyle = '#1b1612';
        ctx.fillRect(0, 0, W, H);

        // 1. TOP BAR (y: 0..22)
        drawPS1Box(ctx, 0, 0, W, 22, '#241e19', '#6e5e4d', '#0f0c09');
        const hasDemiurge = this.goats.some(x => !x.dead && x.dna.mutation === 'demiurge');
        let hdrText = 'PASTURE & HORNS';
        if (hasDemiurge && Math.sin(this.time * 1.9) > 0.72) {
            const garbles = ['P4STUR3 & H0RNS', 'Y4LD4B4OTH', 'M4T3R1A & H0RNS', 'BL1ND M4K3R'];
            hdrText = garbles[Math.floor(this.time * 5) % garbles.length];
        }
        drawPixelText(ctx, hdrText, 6, 7, hasDemiurge && hdrText !== 'PASTURE & HORNS' ? '#c978ff' : '#e6c982');
        if ((this.sheriffHeat || 0) > 0) {
            drawPixelText(ctx, `H:${this.sheriffHeat}`, 142, 7, '#ff6b6b', 1, 'right');
        }
        drawPixelText(ctx, `${this.coins}G`, 194, 7, '#ffd66b', 1, 'right');

        drawPS1Button(ctx, 200, 3, 36, 16, 'RST', { bg: '#4a2323', hi: '#c96b6b', textCol: '#ffd4d4' });
        this.addHit(200, 3, 36, 16, () => { this.confirmRestart = true; this.audio.playClick(); });
        drawPS1Button(ctx, 239, 3, 38, 16, 'CRT', { active: this.enableDither });
        this.addHit(239, 3, 38, 16, () => { this.enableDither = !this.enableDither; this.audio.playClick(); });
        drawPS1Button(ctx, 280, 3, 36, 16, this.audio.muted ? 'OFF' : 'SND', { active: !this.audio.muted });
        this.addHit(280, 3, 36, 16, () => { this.audio.toggleMute(); });

        // 2. 3D PS1 VIEWPORT (y: 22..246)
        const sel = this.getSelected();
        const activeOrd = this.orders[this.activeOrderIdx] || this.orders[0];
        this.renderer.renderInViewport(sel, this.rotY, this.tiltX, this.time, 0, 22, W, 224, {
            isShop: this.tab === 'shop',
            npcStyle: this.tab === 'shop' ? activeOrd.npc : null,
            npcHappy: this.npcHappyTimer,
            npcTalk: this.npcTalkTimer
        });
        if (this.tab === 'shop' && activeOrd) {
            const selMeat = this.getSelectedMeat();
            const isMatch = activeOrd.match(selMeat);
            const isSpecial = !!(activeOrd.isDealer || activeOrd.isRedneck || activeOrd.isForeignGuy);
            const borderCol = isSpecial ? (activeOrd.color || '#c98aff') : (isMatch ? '#78d4a2' : '#e6c982');
            const bgCol = activeOrd.isDealer ? '#261830' : (activeOrd.isForeignGuy ? '#2b1f29' : (activeOrd.isRedneck ? '#2e1d15' : '#1f1914'));
            drawPS1Box(ctx, 162, 46, 152, 30, bgCol, borderCol);
            const titleTxt = activeOrd.isDealer
                ? `DEALER: ${activeOrd.who.slice(0, 11)}`
                : (activeOrd.isForeignGuy
                    ? 'RARE: FOREIGN GUY'
                    : (activeOrd.isRedneck ? `RANGE: ${activeOrd.who.slice(0, 11)}` : activeOrd.who));
            drawPixelText(ctx, titleTxt, 238, 50, isSpecial ? borderCol : '#ffd66b', 1, 'center');
            const subTxt = activeOrd.isDealer
                ? `OFFERS ${activeOrd.rewardShort}`
                : (activeOrd.isForeignGuy
                    ? "WANTS TO 'BORROW' GOAT"
                    : (activeOrd.isShotgunOffer ? 'OFFERS SHOTGUN!' : activeOrd.req));
            drawPixelText(ctx, subTxt, 238, 62, (isMatch || activeOrd.isRedneck || activeOrd.isForeignGuy) ? '#78d4a2' : '#efe7d6', 1, 'center');
            this.addHit(162, 46, 152, 140, () => {
                this.activeOrderIdx = 1 - this.activeOrderIdx;
                this.npcTalkTimer = 2.4;
                this.audio.playClick();
            });
        }

        // Falling golden hay polygon wisps!
        for (let i = 0; i < this.hayParticles.length; i++) {
            const p = this.hayParticles[i];
            drawPolyParticle(ctx, p.x, p.y, 2.8, this.time * 5 + i, 3, '#ebd06b');
        }

        // Drifting clover sparkles if Clover goat or Billy next to Clover!
        if (!sel.dead && (sel.dna.goatType === 'clover' || (sel.dna.goatType === 'billy' && this.getAdjacencyBonuses(sel).calmsBilly))) {
            for (let i = 0; i < 3; i++) {
                const fx = 160 + Math.cos(this.time * 2.8 + i * 2.1) * 44;
                const fy = 112 + Math.sin(this.time * 4.0 + i * 1.7) * 24;
                ctx.fillStyle = '#78d4a2';
                ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
                ctx.fillStyle = '#ffd66b';
                ctx.fillRect(Math.round(fx) + 1, Math.round(fy) - 1, 1, 1);
            }
        }

        // Goat Nameplate, Gender & Tier Badge
        const tier = getTier(sel.gen);
        const gtype = GOAT_TYPES[sel.dna.goatType] || GOAT_TYPES.dairy;
        const gsex = GENDERS[sel.dna.gender] || GENDERS.doe;
        drawPixelText(ctx, sel.dead ? `${sel.name} (GONE)` : `${sel.name} (${gsex.short})`, 8, 27, sel.dead ? '#e86a6a' : '#fff7e0');
        drawPixelText(ctx, `${gsex.label} ${gtype.label}`, 8, 37, gsex.color);
        drawPixelText(ctx, `GEN ${sel.gen} ${tier.name}`, W - 8, 27, tier.color, 1, 'right');

        // Compact Care Bars at bottom of 3D Stage (Hay Fullness + Billy Treats/Growth)
        if (!sel.dead) {
            const full = Math.round(sel.fullness ?? 65);
            const lim = sel.dna.bloatLimit || 92;
            const fullCol = full > lim ? '#ff6b6b' : (full < 18 ? '#e6a86a' : '#78c46e');
            const fullLbl = full > lim ? 'BLOAT!' : (full < 18 ? 'HUNGRY!' : `HAY ${full}%`);
            drawPS1Box(ctx, 6, 224, 96, 16, '#1a1511', '#6e5e4d');
            ctx.fillStyle = fullCol;
            ctx.fillRect(9, 227, Math.floor(90 * (full / 100)), 10);
            const limX = 9 + Math.floor(90 * (lim / 100));
            ctx.fillStyle = '#ff6b6b';
            ctx.fillRect(limX, 225, 2, 14);
            drawPixelText(ctx, fullLbl, 54, 229, '#fff7e0', 1, 'center');

            if (sel.dna.goatType === 'billy') {
                const tr = Math.round(sel.treats ?? 80);
                drawPS1Box(ctx, 106, 224, 96, 16, '#1a1511', '#6e5e4d');
                ctx.fillStyle = tr < 20 ? '#ff6b6b' : '#e88b6a';
                ctx.fillRect(109, 227, Math.floor(90 * (tr / 100)), 10);
                drawPixelText(ctx, tr < 20 ? 'CANS!' : `CANS ${tr}%`, 154, 229, '#fff7e0', 1, 'center');
            }

            if (sel.growth < 0.99) {
                const gx = sel.dna.goatType === 'billy' ? 206 : 106;
                const gw = sel.dna.goatType === 'billy' ? 108 : 112;
                drawPS1Box(ctx, gx, 224, gw, 16, '#1a1511', '#6e5e4d');
                ctx.fillStyle = '#5eb878';
                ctx.fillRect(gx + 3, 227, Math.floor((gw - 6) * sel.growth), 10);
                drawPixelText(ctx, `KID ${Math.floor(sel.growth * 100)}%`, gx + gw / 2, 229, '#fff7e0', 1, 'center');
            }
        }

        // 3. PS1 TAB BAR (y: 246..270)
        const tabs = [
            { id: 'barn', label: 'BARN' },
            { id: 'pen',  label: `PEN ${this.goats.length}` },
            { id: 'shop', label: `SHOP ${this.fridge.length}` },
            { id: 'dna',  label: 'DNA' }
        ];
        tabs.forEach((t, i) => {
            const tx = i * 80;
            drawPS1Button(ctx, tx, 246, 80, 24, t.label, { active: this.tab === t.id });
            this.addHit(tx, 246, 80, 24, () => {
                this.tab = t.id;
                if (t.id === 'pen') this.penMode = 'inspect';
                if (t.id === 'shop') this.npcTalkTimer = 2.4;
                this.audio.playClick();
            });
        });

        // 4. BOTTOM PANEL (y: 270..520)
        drawPS1Box(ctx, 0, 270, W, H - 270, '#221c17', '#5c4e40', '#0f0c09');

        if (this.tab === 'barn') this.renderBarnTab(ctx, sel);
        else if (this.tab === 'pen') this.renderPenTab(ctx);
        else if (this.tab === 'shop') this.renderShopTab(ctx);
        else if (this.tab === 'dna') this.renderDnaTab(ctx, sel);

        // 5. MODALS (KIDS, BUTCHER CHOICE, BUTCHER BLOCK, SHOOTING RANGE, RESTART)
        if (this.pendingKids) this.renderKidsModal(ctx);
        if (this.butcherChoice) this.renderButcherChoiceModal(ctx);
        if (this.butcherGame) this.renderButcherMinigame(ctx);
        if (this.rangeGame) this.renderRangeGame(ctx);
        if (this.borrowModal) this.renderBorrowModal(ctx);
        if (this.confirmRestart) this.renderRestartModal(ctx);

        // 6. TOAST
        if (this.toastTimer > 0 && this.toast) {
            drawPS1Box(ctx, 12, 198, W - 24, 20, '#1e1812', '#e6c982');
            drawPixelText(ctx, this.toast, W / 2, 205, '#fff6dc', 1, 'center');
        }

        // 7. FULL-SCREEN PS1 BAYER DITHER + SCANLINES
        applyPS1PostProcess(ctx, W, H, this.enableDither);
    }

    renderBarnTab(ctx, sel) {
        // Row 1: Only currently relevant action buttons (zero unused placeholders!)
        if (sel.dead) {
            drawPS1Button(ctx, 8, 278, W - 16, 26, 'CLEAR PASSED GOAT', { bg: '#5c2424', hi: '#e86a6a' });
            this.addHit(8, 278, W - 16, 26, () => this.clearDeadGoat());
        } else {
            const btns = [
                { label: 'HAY', bg: '#3e4722', hi: '#c9d96e', fn: () => this.feedHaySelected() }
            ];
            if (sel.dna.goatType === 'billy') {
                const cans = this.inventory.tin_cans || 0;
                btns.push({ label: `CANS X${cans}`, bg: '#4f2929', hi: '#e88b6a', disabled: cans <= 0, fn: () => this.feedTreatsSelected() });
            }
            const milkCount = this.inventory.growth_milk || 0;
            if (sel.growth < 0.99 && milkCount > 0) {
                btns.push({ label: `MILK X${milkCount}`, bg: '#24402d', hi: '#78d4a2', fn: () => this.useGrowthMilk() });
            }
            btns.push({
                label: this.hasShotgun ? 'BUTCHER*' : 'BUTCHER',
                bg: '#592020', hi: '#e86a6a', textCol: '#ffd8d8',
                disabled: !!sel.locked || this.goats.length <= 2,
                fn: () => this.openButcherOrChoice()
            });
            btns.push({
                label: sel.locked ? '*LOCK' : 'LOCK',
                bg: sel.locked ? '#5c491e' : '#2b241d',
                hi: sel.locked ? '#ffd66b' : '#6e5e4d',
                textCol: sel.locked ? '#ffd66b' : '#bfb49d',
                fn: () => {
                    sel.locked = !sel.locked;
                    this.audio.playClick();
                    this.showToast(sel.locked ? 'LOCKED (SAFE FROM BUTCHER)' : 'UNLOCKED');
                    this.saveState();
                }
            });

            const gap = 4;
            const bw = Math.floor((W - 16 - gap * (btns.length - 1)) / btns.length);
            btns.forEach((b, i) => {
                const bx = 8 + i * (bw + gap);
                const w = (i === btns.length - 1) ? (W - 8 - bx) : bw;
                drawPS1Button(ctx, bx, 278, w, 26, b.label, b);
                this.addHit(bx, 278, w, 26, b.fn);
            });
        }

        // Row 2: Breeding Pairing Table (ONLY M + F can breed!)
        drawPS1Box(ctx, 8, 312, W - 16, 102, '#1b1612', '#5c4e40');
        drawPixelText(ctx, 'BREEDING PAIR (BUCK M + DOE F)', 15, 319, '#e6c982');

        const gA = this.getGoat(this.parentAId);
        const gB = this.getGoat(this.parentBId);
        const sA = GENDERS[gA.dna.gender] || GENDERS.doe;
        const sB = GENDERS[gB.dna.gender] || GENDERS.doe;
        const pairValidSex = gA.dna.gender !== gB.dna.gender;

        drawPS1Box(ctx, 15, 333, 136, 40, '#26211a', sA.color);
        drawPixelText(ctx, `A:${gA.name.slice(0, 11)}(${sA.short})`, 21, 339, sA.color);
        drawPixelText(ctx, gA.dead ? 'GONE' : (gA.growth >= 0.99 ? `GEN ${gA.gen} READY` : `KID ${Math.floor(gA.growth * 100)}%`), 21, 351, gA.growth >= 0.99 && !gA.dead ? '#d8ceb4' : '#ff94b2');
        drawPixelText(ctx, '[PICK IN PEN]', 21, 362, '#82bf75');
        this.addHit(15, 333, 136, 40, () => {
            this.tab = 'pen';
            this.penMode = 'pickA';
            this.audio.playClick();
            this.showToast('TAP ANY GOAT IN PEN FOR PARENT A');
        });

        drawPixelText(ctx, pairValidSex ? 'X' : '!', 160, 349, pairValidSex ? '#78d4a2' : '#ff6b6b', 1, 'center');

        drawPS1Box(ctx, 169, 333, 136, 40, '#26211a', sB.color);
        drawPixelText(ctx, `B:${gB.name.slice(0, 11)}(${sB.short})`, 175, 339, sB.color);
        drawPixelText(ctx, gB.dead ? 'GONE' : (gB.growth >= 0.99 ? `GEN ${gB.gen} READY` : `KID ${Math.floor(gB.growth * 100)}%`), 175, 351, gB.growth >= 0.99 && !gB.dead ? '#d8ceb4' : '#ff94b2');
        drawPixelText(ctx, '[PICK IN PEN]', 175, 362, '#cf7ea8');
        this.addHit(169, 333, 136, 40, () => {
            this.tab = 'pen';
            this.penMode = 'pickB';
            this.audio.playClick();
            this.showToast('TAP ANY GOAT IN PEN FOR PARENT B');
        });

        // Full-width Mutation Injection Selector
        const curTonicObj = INJECTIONS.find(s => s.id === this.selectedBreedTonic);
        const ownedInjCount = INJECTIONS.reduce((acc, s) => acc + (this.inventory[s.id] || 0), 0);
        const tonicLabel = curTonicObj
            ? `INJECT: ${curTonicObj.name} (X${this.inventory[curTonicObj.id] || 0})`
            : (ownedInjCount > 0 ? `INJECTION: NONE (${ownedInjCount} OWNED)` : 'INJECTION: NONE (RARE DEALERS)');
        drawPS1Button(ctx, 15, 381, 290, 24, tonicLabel, {
            bg: curTonicObj ? '#332440' : '#26201a',
            hi: curTonicObj ? curTonicObj.color : '#6e5e4d',
            textCol: curTonicObj ? curTonicObj.color : '#bfb49d'
        });
        this.addHit(15, 381, 290, 24, () => this.cycleBreedTonic());

        // Big BREED GOATS Button (requires 1 Buck M + 1 Doe F!)
        const canBreed = gA.id !== gB.id && pairValidSex && !gA.dead && !gB.dead && gA.growth >= 0.99 && gB.growth >= 0.99 && this.goats.length < MAX_PEN;
        drawPS1Button(ctx, 8, 424, W - 16, 40, pairValidSex ? 'BREED GOATS (M + F)' : 'NEED 1 BUCK (M) & 1 DOE (F)', {
            bg: '#8a5919', hi: '#ffd66b', textCol: '#fff7e0', disabled: !canBreed
        });
        this.addHit(8, 424, W - 16, 40, () => this.startBreed());
    }

    // =========================================================================
    // GRID PS1 GOAT PEN (Drag Goats, Draw Fence Walls, Buck-Doe Auto-Breeding!)
    // =========================================================================
    renderPenTab(ctx) {
        // Mode buttons along top of pen (y: 274..294)
        const modes = [
            { id: 'inspect', label: 'DRAG' },
            { id: 'care',    label: 'CARE',  col: '#78d4a2' },
            { id: 'pickA',   label: 'A',     col: '#82bf75' },
            { id: 'pickB',   label: 'B',     col: '#cf7ea8' },
            { id: 'wall',    label: 'WALL',  col: '#ffd66b' }
        ];
        modes.forEach((m, i) => {
            const mx = 8 + i * 61;
            drawPS1Button(ctx, mx, 274, 59, 20, m.label, {
                active: this.penMode === m.id,
                hi: m.col || '#7d6b56',
                textCol: this.penMode === m.id ? '#fff7e0' : (m.col || '#d8ceb4')
            });
            this.addHit(mx, 274, 59, 20, () => {
                this.penMode = m.id;
                this.audio.playClick();
                if (m.id === 'inspect') this.showToast('DRAG GOATS OR TAP TO SELECT!');
                if (m.id === 'care') this.showToast('TAP GOATS TO FEED HAY/CANS!');
                if (m.id === 'wall') this.showToast('DRAG ON GRID TO DRAW/ERASE FENCE WALLS!');
            });
        });

        // 1. Grid Grassy Pasture Pen (11 x 8 cells: x: 17..303, y: 308..500)
        const gridW = PEN_COLS * CELL_W;
        const gridH = PEN_ROWS * CELL_H;
        ctx.fillStyle = '#263e1d';
        ctx.fillRect(10, 298, W - 20, 212);

        for (let r = 0; r < PEN_ROWS; r++) {
            for (let c = 0; c < PEN_COLS; c++) {
                const cx = PEN_X + c * CELL_W;
                const cy = PEN_Y + r * CELL_H;
                // Subtle checkered meadow turf
                ctx.fillStyle = (c + r) % 2 === 0 ? '#345727' : '#2d4c22';
                ctx.fillRect(cx, cy, CELL_W, CELL_H);

                // Grid lines (subtle normally, crisper in WALL drawing mode!)
                ctx.strokeStyle = this.penMode === 'wall' ? 'rgba(255, 224, 130, 0.28)' : 'rgba(20, 34, 14, 0.25)';
                ctx.strokeRect(cx + 0.5, cy + 0.5, CELL_W - 1, CELL_H - 1);

                // Occasional tiny pixel grass tuft / flower
                if ((c * 7 + r * 13) % 5 === 0 && !this.penWalls.has(`${c},${r}`)) {
                    ctx.fillStyle = '#4f7d3a';
                    ctx.fillRect(cx + 6, cy + 12, 2, 3);
                    if ((c + r) % 4 === 0) {
                        ctx.fillStyle = '#fff0a8';
                        ctx.fillRect(cx + 7, cy + 11, 2, 2);
                    }
                }
            }
        }

        // 2. Outer Perimeter Wooden Fence
        ctx.fillStyle = '#855a37';
        ctx.fillRect(6, 298, W - 12, 2);
        ctx.fillStyle = '#634025';
        ctx.fillRect(6, 300, W - 12, 4);
        ctx.fillStyle = '#3b2414';
        ctx.fillRect(6, 304, W - 12, 2);
        for (let px = 14; px <= W - 16; px += 48) {
            ctx.fillStyle = '#52341d';
            ctx.fillRect(px, 296, 5, 11);
            ctx.fillStyle = '#996b42';
            ctx.fillRect(px + 1, 297, 2, 9);
        }
        // Left & Right side fence posts
        ctx.fillStyle = '#5c3c23';
        ctx.fillRect(6, 298, 9, 212);
        ctx.fillRect(W - 15, 298, 9, 212);
        ctx.fillStyle = '#855a37';
        ctx.fillRect(7, 298, 2, 212);
        ctx.fillRect(W - 14, 298, 2, 212);

        // Subtle BUCKS / DOES paddock signs along the top rail
        drawPixelText(ctx, 'BUCKS', 80, 299, '#78c2ff', 1, 'center');
        drawPixelText(ctx, 'DOES', 240, 299, '#ff94c2', 1, 'center');

        // 3. Drawable Grid Wooden Fence Walls (auto-connecting posts & rails!)
        for (const key of this.penWalls) {
            const [c, r] = key.split(',').map(Number);
            const x = PEN_X + c * CELL_W;
            const y = PEN_Y + r * CELL_H;
            const midX = x + Math.floor(CELL_W / 2);
            const midY = y + Math.floor(CELL_H / 2);

            const hasL = c === 0 || this.penWalls.has(`${c - 1},${r}`);
            const hasR = c === PEN_COLS - 1 || this.penWalls.has(`${c + 1},${r}`);
            const hasU = r === 0 || this.penWalls.has(`${c},${r - 1}`);
            const hasD = r === PEN_ROWS - 1 || this.penWalls.has(`${c},${r + 1}`);

            // Soft fence shadow on grass
            ctx.fillStyle = 'rgba(14, 20, 10, 0.35)';
            ctx.fillRect(x + 2, y + CELL_H - 5, CELL_W - 4, 4);

            // Connecting horizontal wooden rails
            if (hasL) {
                ctx.fillStyle = '#7d5432'; ctx.fillRect(x, midY - 4, Math.floor(CELL_W / 2), 3);
                ctx.fillStyle = '#634025'; ctx.fillRect(x, midY + 2, Math.floor(CELL_W / 2), 3);
            }
            if (hasR) {
                ctx.fillStyle = '#7d5432'; ctx.fillRect(midX, midY - 4, Math.ceil(CELL_W / 2), 3);
                ctx.fillStyle = '#634025'; ctx.fillRect(midX, midY + 2, Math.ceil(CELL_W / 2), 3);
            }
            // Connecting vertical wooden rails
            if (hasU) {
                ctx.fillStyle = '#7d5432'; ctx.fillRect(midX - 3, y, 6, Math.floor(CELL_H / 2));
                ctx.fillStyle = '#996b42'; ctx.fillRect(midX - 2, y, 2, Math.floor(CELL_H / 2));
            }
            if (hasD) {
                ctx.fillStyle = '#634025'; ctx.fillRect(midX - 3, midY, 6, Math.ceil(CELL_H / 2));
                ctx.fillStyle = '#855a37'; ctx.fillRect(midX - 2, midY, 2, Math.ceil(CELL_H / 2));
            }
            // Chunky center wooden fence post
            ctx.fillStyle = '#3b2414';
            ctx.fillRect(midX - 4, midY - 8, 9, 16);
            ctx.fillStyle = '#6e492b';
            ctx.fillRect(midX - 3, midY - 7, 7, 14);
            ctx.fillStyle = '#a3754a';
            ctx.fillRect(midX - 2, midY - 7, 2, 12);
        }

        // 4. Living Enclosure-Aware Proximity Adjacency Visuals!
        const comp = this.computePenComponents();
        for (const g of this.goats) {
            if (g.dead) continue;
            const adj = this.getAdjacencyBonuses(g, comp);
            if (g.dna.goatType === 'shepherd') {
                ctx.fillStyle = Math.sin(this.time * 4) > 0 ? '#c98aff' : '#78d4a2';
                for (const n of adj.neighbors) {
                    for (let k = 1; k <= 4; k++) {
                        const t = k / 5;
                        const rx = Math.round(g.penX + (n.penX - g.penX) * t);
                        const ry = Math.round(g.penY + (n.penY - g.penY) * t + Math.sin(this.time * 3 + k) * 3);
                        ctx.fillRect(rx, ry, 2, 2);
                    }
                }
            } else if (g.dna.goatType === 'clover') {
                for (const n of adj.neighbors) {
                    if (n.dna.goatType !== 'billy') continue;
                    const prog = (this.time * 0.75 + g.id * 0.3) % 1;
                    const fx = Math.round(g.penX + (n.penX - g.penX) * prog);
                    const fy = Math.round(g.penY + (n.penY - g.penY) * prog - Math.sin(prog * Math.PI) * 14);
                    ctx.fillStyle = '#78d4a2';
                    ctx.fillRect(fx, fy, 3, 3);
                    ctx.fillStyle = '#ffd66b';
                    ctx.fillRect(fx + 1, fy - 1, 1, 1);
                }
            }
            // Cult Leader: small low-poly stone altar prop in the pasture!
            if (g.dna.mutation === 'cult_leader') {
                const ax = Math.round(Math.max(PEN_X + 18, Math.min(PEN_X + PEN_COLS * CELL_W - 18, (g.penX || 120) - 24)));
                const ay = Math.round(Math.max(PEN_Y + 18, Math.min(PEN_Y + PEN_ROWS * CELL_H - 12, (g.penY || 380) + 6)));
                ctx.fillStyle = '#524b59';
                ctx.fillRect(ax - 9, ay - 3, 18, 8);
                ctx.fillStyle = '#746c7d';
                ctx.fillRect(ax - 7, ay - 7, 14, 5);
                ctx.fillStyle = Math.sin(this.time * 6) > 0 ? '#c978ff' : '#ff6b9d';
                ctx.fillRect(ax - 2, ay - 10, 4, 3);
            }
            // Biblical Seraph: golden aura boosting adjacent goats!
            if (g.dna.mutation === 'biblical_seraph') {
                ctx.strokeStyle = 'rgba(255, 224, 96, 0.55)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.ellipse(Math.round(g.penX), Math.round(g.penY + 6), 34 + Math.sin(this.time * 3) * 4, 14, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
        // Nirvana ascending golden low-poly ring columns fading out into empty pasture slot!
        for (const ne of this.nirvanaEffects) {
            const p = 1 - (ne.life / ne.maxLife);
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - p);
            ctx.strokeStyle = '#ffe478';
            ctx.lineWidth = 2;
            for (let k = 0; k < 4; k++) {
                const ry = Math.round(ne.y - p * 54 - k * 11);
                const rx = Math.max(4, Math.round((16 - k * 2) * (1 - p * 0.4)));
                ctx.beginPath();
                ctx.ellipse(Math.round(ne.x), ry, rx, Math.max(2, Math.round(rx * 0.38)), 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }

        // 5. Depth-sorted Walking 3D Goats (dragged goat renders lifted on top!)
        const sorted = [...this.goats].sort((a, b) => {
            if (this.dragMoved && a.id === this.dragGoatId) return 1;
            if (this.dragMoved && b.id === this.dragGoatId) return -1;
            return (a.penY || 400) - (b.penY || 400);
        });
        for (const g of sorted) {
            const gx = Math.round(g.penX ?? 160);
            const gy = Math.round(g.penY ?? 400);
            const isSel = g.id === this.selectedId;
            const isDragged = this.dragMoved && this.dragGoatId === g.id;
            const liftY = isDragged ? 9 : 0;

            // Ground shadow under hooves
            ctx.fillStyle = 'rgba(14, 22, 10, 0.42)';
            ctx.beginPath();
            ctx.ellipse(gx, gy + 10, isDragged ? 11 : 13, isDragged ? 4 : 5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Selection / Drag ring on the grass
            if (isSel || isDragged) {
                ctx.strokeStyle = isDragged ? '#78d4a2' : '#ffd66b';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.ellipse(gx, gy + 10, 15, 5, 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Render 3D low-poly goat directly onto the grass!
            this.renderer.renderGoatOnPasture(
                g, g.penRotY ?? 0.65, 0.28, this.time,
                gx, gy - 2 - liftY, 38, g._walking ? g.walkPhase : null
            );

            // Compact overhead badge: Gen + Gender (M/F) + Parent A/B
            const gsex = GENDERS[g.dna.gender] || GENDERS.doe;
            let tag = `G${g.gen}${gsex.short}`;
            if (g.id === this.parentAId) tag += ' A';
            if (g.id === this.parentBId) tag += ' B';
            if (g.locked) tag = '*' + tag;
            drawPixelText(ctx, tag, gx, gy - 26 - liftY, gsex.color, 1, 'center');

            // Care alert below hooves if needed
            if (g.dead) {
                drawPixelText(ctx, 'GONE', gx, gy + 13, '#ff6b6b', 1, 'center');
            } else if (g.fullness > (g.dna.bloatLimit || 92)) {
                drawPixelText(ctx, 'BLOAT', gx, gy + 13, '#ff6b6b', 1, 'center');
            } else if (g.fullness < 18) {
                drawPixelText(ctx, 'HAY!', gx, gy + 13, '#e6a86a', 1, 'center');
            } else if (g.dna.goatType === 'billy' && (g.treats ?? 80) < 20) {
                drawPixelText(ctx, 'CANS', gx, gy + 13, '#e88b6a', 1, 'center');
            } else if (g.growth < 0.99) {
                ctx.fillStyle = '#120e0a';
                ctx.fillRect(gx - 12, gy + 13, 24, 3);
                ctx.fillStyle = '#5eb878';
                ctx.fillRect(gx - 11, gy + 14, Math.floor(22 * g.growth), 1);
            }

            if (this.penMode !== 'wall') {
                this.addHit(gx - 18, gy - 22, 36, 36, () => this.onPenGoatTap(g));
            }
        }

        // 6. Floating Pink Pixel Hearts when Bucks & Does court/auto-breed!
        for (const h of this.loveHearts) {
            const hx = Math.round(h.x), hy = Math.round(h.y);
            ctx.fillStyle = '#ff6b9d';
            ctx.fillRect(hx - 2, hy, 2, 2);
            ctx.fillRect(hx + 1, hy, 2, 2);
            ctx.fillRect(hx - 2, hy + 2, 5, 2);
            ctx.fillRect(hx - 1, hy + 4, 3, 1);
            ctx.fillRect(hx, hy + 5, 1, 1);
        }

        // 7. Front Wooden Fence Rail enclosing the bottom of the Pen!
        const botY = PEN_Y + gridH + 2;
        ctx.fillStyle = '#8c603a';
        ctx.fillRect(6, botY, W - 12, 2);
        ctx.fillStyle = '#664226';
        ctx.fillRect(6, botY + 2, W - 12, 5);
        ctx.fillStyle = '#3b2414';
        ctx.fillRect(6, botY + 7, W - 12, 2);
        for (let px = 14; px <= W - 16; px += 48) {
            ctx.fillStyle = '#52341d';
            ctx.fillRect(px, botY - 4, 5, 13);
            ctx.fillStyle = '#996b42';
            ctx.fillRect(px + 1, botY - 3, 2, 11);
        }
    }

    onPenGoatTap(g) {
        if (!g || this.penMode === 'wall') return;
        if (this.penMode === 'care') {
            this.selectedId = g.id;
            if (g.dead) {
                this.clearDeadGoat();
            } else if (g.dna.goatType === 'billy' && (g.treats ?? 80) < 55 && (this.inventory.tin_cans || 0) > 0) {
                this.feedTreatsSelected();
            } else {
                this.feedHaySelected();
            }
            return;
        }

        this.selectedId = g.id;
        this.autoSpin = true;

        if (this.penMode === 'pickA') {
            if (g.id === this.parentBId) {
                this.showToast('ALREADY PARENT B! PICK ANOTHER');
                this.audio.playClick();
                return;
            }
            this.parentAId = g.id;
            this.penMode = 'inspect';
            this.tab = 'barn';
            this.audio.playGoatSelect();
            this.showToast(`PARENT A: ${g.name}`);
        } else if (this.penMode === 'pickB') {
            if (g.id === this.parentAId) {
                this.showToast('ALREADY PARENT A! PICK ANOTHER');
                this.audio.playClick();
                return;
            }
            this.parentBId = g.id;
            this.penMode = 'inspect';
            this.tab = 'barn';
            this.audio.playGoatSelect();
            this.showToast(`PARENT B: ${g.name}`);
        } else {
            this.audio.playGoatSelect();
        }
        this.saveState();
    }

    // =========================================================================
    // STOREFRONT TAB (Meat Buyers, Rare Dealers, Rednecks & 12-Slot Meat Fridge)
    // =========================================================================
    renderShopTab(ctx) {
        const selMeat = this.getSelectedMeat();

        drawPixelText(ctx, 'MEAT STOREFRONT', 8, 276, '#e6c982');
        drawPS1Button(ctx, 252, 273, 60, 14, 'NEXT', { bg: '#362d24', hi: '#8a7964' });
        this.addHit(252, 273, 60, 14, () => {
            this.orders = this.rollStorefrontPair();
            this.npcTalkTimer = 2.4;
            this.audio.playClick();
        });

        this.orders.forEach((ord, idx) => {
            const ox = 8 + idx * 154;
            const oy = 290;
            const ow = 150, oh = 68;
            const matched = ord.match(selMeat);
            const isSelOrd = this.activeOrderIdx === idx;

            if (ord.isForeignGuy) {
                // VERY RARE EVENT: Foreign guy wants to 'borrow' a goat!
                const canLend = this.goats.some(g => !g.dead);
                drawPS1Box(ctx, ox, oy, ow, oh, '#2b1f29', isSelOrd ? '#ffd66b' : ord.color);
                drawPixelText(ctx, 'RARE:FOREIGN GUY', ox + 5, oy + 5, ord.color);
                drawPixelText(ctx, "WANTS TO 'BORROW'", ox + 5, oy + 16, '#ffd66b');
                drawPixelText(ctx, 'A GOAT (TRUST ME)', ox + 5, oy + 27, '#d8ceb4');
                this.addHit(ox, oy, ow, 38, () => {
                    this.activeOrderIdx = idx;
                    this.npcTalkTimer = 2.4;
                    this.audio.playClick();
                });
                drawPS1Button(ctx, ox + 5, oy + 41, ow - 10, 22, 'LEND GOAT', {
                    bg: '#59334d',
                    hi: '#e8a878',
                    textCol: '#fff7e0',
                    disabled: !canLend
                });
                this.addHit(ox + 5, oy + 41, ow - 10, 22, () => this.sellToOrder(idx));
            } else if (ord.isRedneck) {
                // REDNECK: Buys a live goat for the Shooting Range, or offers a Shotgun after 4 runs!
                const isGift = !!ord.isShotgunOffer;
                const canRange = isGift || (this.goats.length > 2 && this.fridge.length < MAX_FRIDGE);
                drawPS1Box(ctx, ox, oy, ow, oh, isGift ? '#382a16' : '#2e1d15', isSelOrd ? '#ffd66b' : ord.color);
                drawPixelText(ctx, `RANGE:${ord.who.slice(0, 10)}`, ox + 5, oy + 5, ord.color);
                if (isGift) {
                    drawPixelText(ctx, '4 RUNS DONE!', ox + 5, oy + 16, '#78d4a2');
                    drawPixelText(ctx, 'FREE SHOTGUN!', ox + 5, oy + 27, '#ffd66b');
                } else {
                    drawPixelText(ctx, 'SHOOTING RANGE', ox + 5, oy + 16, '#ffd66b');
                    drawPixelText(ctx, `+${ord.pay}G + MINCED`, ox + 5, oy + 27, '#d8ceb4');
                }
                this.addHit(ox, oy, ow, 38, () => {
                    this.activeOrderIdx = idx;
                    this.npcTalkTimer = 2.4;
                    this.audio.playClick();
                });
                drawPS1Button(ctx, ox + 5, oy + 41, ow - 10, 22, isGift ? 'CLAIM SHOTGUN!' : 'PICK GOAT', {
                    bg: isGift ? '#6b4914' : '#5e2c1a',
                    hi: isGift ? '#ffd66b' : '#e88b5a',
                    textCol: '#fff7e0',
                    disabled: !canRange
                });
                this.addHit(ox + 5, oy + 41, ow - 10, 22, () => this.sellToOrder(idx));
            } else if (ord.isDealer) {
                // RARE MUTATION DEALER: Demands Meat + Gold in trade for an Injection!
                const canTrade = !!selMeat && matched && this.coins >= ord.goldCost;
                drawPS1Box(ctx, ox, oy, ow, oh, canTrade ? '#301d3d' : '#22152b', isSelOrd ? '#ffd66b' : ord.color);
                drawPixelText(ctx, `RARE:${ord.who.slice(0, 10)}`, ox + 5, oy + 5, ord.color);
                drawPixelText(ctx, `GET ${ord.rewardShort}`, ox + 5, oy + 16, '#ffd66b');
                drawPixelText(ctx, ord.req.slice(0, 21), ox + 5, oy + 27, matched ? '#78d4a2' : '#d8ceb4');
                this.addHit(ox, oy, ow, 38, () => {
                    this.activeOrderIdx = idx;
                    this.npcTalkTimer = 2.4;
                    this.audio.playClick();
                });
                drawPS1Button(ctx, ox + 5, oy + 41, ow - 10, 22, canTrade ? `TRADE -${ord.goldCost}G` : `MEAT+${ord.goldCost}G`, {
                    bg: canTrade ? '#54266e' : '#261a2e',
                    hi: canTrade ? ord.color : '#594266',
                    textCol: canTrade ? '#fff7e0' : '#9c8aa8',
                    disabled: !canTrade
                });
                this.addHit(ox + 5, oy + 41, ow - 10, 22, () => this.sellToOrder(idx));
            } else {
                // REGULAR MEAT BUYER: Pays Gold for selected Fridge Meat!
                const offer = selMeat ? (matched ? Math.round(selMeat.value * (1 + ord.bonus)) : selMeat.value) : 0;
                drawPS1Box(ctx, ox, oy, ow, oh, matched ? '#223827' : '#1b1612', isSelOrd ? '#ffd66b' : (matched ? '#78d4a2' : '#6e5e4d'));
                drawPixelText(ctx, ord.who, ox + 6, oy + 6, '#ffd66b');
                drawPixelText(ctx, ord.req, ox + 6, oy + 19, matched ? '#78d4a2' : '#d8ceb4');
                this.addHit(ox, oy, ow, 38, () => {
                    this.activeOrderIdx = idx;
                    this.npcTalkTimer = 2.4;
                    this.audio.playClick();
                });
                drawPS1Button(ctx, ox + 6, oy + 40, ow - 12, 23, selMeat ? (matched ? `SELL ${offer}G!` : `SELL ${offer}G`) : 'NO MEAT', {
                    bg: matched ? '#2c5434' : '#4f351c',
                    hi: matched ? '#82e09b' : '#e6c982',
                    disabled: !selMeat
                });
                this.addHit(ox + 6, oy + 40, ow - 12, 23, () => this.sellToOrder(idx));
            }
        });

        // 12-SLOT CHILLED MEAT FRIDGE (y: 364..512)
        drawPixelText(ctx, `MEAT FRIDGE (${this.fridge.length}/${MAX_FRIDGE})`, 8, 365, '#9ee6ff');
        const ringCount = this.inventory.golden_ring || 0;
        if (ringCount > 0) {
            drawPS1Button(ctx, 174, 361, 138, 15, `GOLD RING x${ringCount} +500G`, { bg: '#6b4d12', hi: '#ffe478', textCol: '#fff8d6' });
            this.addHit(174, 361, 138, 15, () => this.sellGoldenRing());
        } else if (selMeat) {
            const leadTxt = selMeat.leaded ? ' LEADED' : '';
            drawPixelText(ctx, `${selMeat.cutTag}${leadTxt} ${selMeat.value}G`, W - 8, 365, selMeat.leaded ? '#c79ea8' : selMeat.color, 1, 'right');
        }

        drawPS1Box(ctx, 8, 378, 304, 134, '#131f27', '#6ca4bf', '#0a1116');
        ctx.fillStyle = '#253b4a';
        ctx.fillRect(12, 422, 296, 2);
        ctx.fillRect(12, 464, 296, 2);

        const cols = 4, slotW = 70, slotH = 38, gapX = 4, gapY = 4;
        for (let i = 0; i < MAX_FRIDGE; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const fx = 14 + col * (slotW + gapX);
            const fy = 383 + row * (slotH + gapY);
            const meat = this.fridge[i];

            if (meat) {
                const isSel = selMeat && selMeat.id === meat.id;
                drawPS1Box(ctx, fx, fy, slotW, slotH, isSel ? '#243c4d' : '#182833', isSel ? '#ffd66b' : meat.color);

                if (meat.minced) {
                    // Speckled minced/leaded meat pile icon with grey lead pellets!
                    ctx.fillStyle = '#5c2c38';
                    ctx.fillRect(fx + 5, fy + 6, 18, 12);
                    ctx.fillStyle = meat.color || '#a35262';
                    ctx.fillRect(fx + 6, fy + 7, 16, 10);
                    ctx.fillStyle = '#7c8794'; // lead pellet specks!
                    ctx.fillRect(fx + 8, fy + 9, 2, 2);
                    ctx.fillRect(fx + 14, fy + 12, 2, 2);
                    ctx.fillRect(fx + 17, fy + 8, 2, 2);
                } else {
                    // Chunky pixel-art butchered steak cut icon
                    ctx.fillStyle = '#6e1414';
                    ctx.fillRect(fx + 5, fy + 6, 18, 12);
                    ctx.fillStyle = meat.color;
                    ctx.fillRect(fx + 6, fy + 7, 16, 10);
                    ctx.fillStyle = '#f5ecd7';
                    ctx.fillRect(fx + 9, fy + 10, 4, 4);
                    ctx.fillStyle = '#f0b8ae';
                    ctx.fillRect(fx + 15, fy + 9, 5, 2);
                }

                const topTag = meat.leaded ? 'LEAD' : meat.grade;
                const gCol = meat.leaded ? '#a7b4c4' : (meat.grade === 'S' ? '#ffd66b' : (meat.grade === 'A' ? '#78d4a2' : '#cfc4a4'));
                drawPixelText(ctx, topTag, fx + slotW - 5, fy + 5, gCol, 1, 'right');
                drawPixelText(ctx, `${meat.value}G`, fx + slotW - 5, fy + 15, '#ffd66b', 1, 'right');
                drawPixelText(ctx, meat.name.slice(0, 8), fx + 5, fy + 26, meat.leaded ? '#d9b8c2' : '#e6f4ff');

                this.addHit(fx, fy, slotW, slotH, () => {
                    this.selectedMeatId = meat.id;
                    this.audio.playClick();
                });
            } else {
                drawPS1Box(ctx, fx, fy, slotW, slotH, '#0e171e', '#1e303d');
            }
        }
    }

    renderDnaTab(ctx, sel) {
        const totalTraits = Object.keys(GOAT_TYPES).length + MUTATION_TYPES.length + HORN_TYPES.length + COAT_TYPES.length + COLLAR_TYPES.length + ORBITER_TYPES.length + SILHOUETTES.length;
        drawPS1Button(ctx, 8, 274, 148, 18, 'TRAITS', { active: this.dnaSubTab === 'genome' });
        this.addHit(8, 274, 148, 18, () => { this.dnaSubTab = 'genome'; this.audio.playClick(); });
        drawPS1Button(ctx, 162, 274, 150, 18, `LOG ${this.discovered.size}/${totalTraits}`, { active: this.dnaSubTab === 'log', hi: '#ffd66b' });
        this.addHit(162, 274, 150, 18, () => { this.dnaSubTab = 'log'; this.audio.playClick(); });

        if (this.dnaSubTab === 'log') {
            this.renderHerdLog(ctx);
            return;
        }

        const d = sel.dna;
        const gt = GOAT_TYPES[d.goatType] || GOAT_TYPES.dairy;
        const gs = GENDERS[d.gender] || GENDERS.doe;
        drawPixelText(ctx, `${sel.name} (GEN ${sel.gen})`, 10, 298, '#e6c982');

        const pairs = [
            ['GENDER',   gs.label],
            ['BREED',    gt.label],
            ['MUTATION', formatTraitLabel(d.mutation || 'none').slice(0, 10)],
            ['HORNS',    formatTraitLabel(d.hornType).slice(0, 10)],
            ['COAT',     formatTraitLabel(d.coatType).slice(0, 10)],
            ['BODY',     formatTraitLabel(d.silhouette || 'standard').slice(0, 10)],
            ['COLLAR',   formatTraitLabel(d.collarType).slice(0, 10)],
            ['ORBITER',  formatTraitLabel(d.orbiter).slice(0, 10)]
        ];

        pairs.forEach(([k, v], idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const x = 8 + col * 154;
            const y = 316 + row * 26;
            drawPS1Box(ctx, x, y, 150, 22, '#1b1612', '#42382e');
            drawPixelText(ctx, k, x + 6, y + 7, '#998e7a');
            drawPixelText(ctx, String(v), x + 144, y + 7, '#efe7d6', 1, 'right');
        });
    }

    renderHerdLog(ctx) {
        const categories = [
            { title: 'GOAT BREEDS (+15G EACH)', prefix: 'type:', list: Object.keys(GOAT_TYPES) },
            { title: 'BODY MUTATIONS (+15G)',   prefix: 'mut:',  list: MUTATION_TYPES },
            { title: 'HORNS & CROWNS',          prefix: 'horn:', list: HORN_TYPES },
            { title: 'COATS & PATTERNS',        prefix: 'coat:', list: COAT_TYPES },
            { title: 'COLLARS, AURAS & BODIES', prefix: 'collar:', list: COLLAR_TYPES, extra: [
                ...ORBITER_TYPES.map(o => ['orb:' + o, o]),
                ...SILHOUETTES.map(s => ['sil:' + s, s])
            ] }
        ];
        const cat = categories[this.logPage % categories.length];
        drawPixelText(ctx, cat.title, 10, 298, '#ffd66b');
        drawPS1Button(ctx, 242, 294, 70, 16, `PG ${(this.logPage % categories.length) + 1}/${categories.length}`, { active: true });
        this.addHit(242, 294, 70, 16, () => {
            this.logPage = (this.logPage + 1) % categories.length;
            this.audio.playClick();
        });

        const entries = cat.list.map(x => [cat.prefix + x, x]).concat(cat.extra || []);
        entries.forEach(([key, label], idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const x = 8 + col * 154;
            const y = 316 + row * 22;
            if (y > 496) return;
            const found = this.discovered.has(key);
            drawPS1Box(ctx, x, y, 150, 20, found ? '#233326' : '#181410', found ? '#78d4a2' : '#3a3128');
            drawPixelText(ctx, found ? formatTraitLabel(label) : '???', x + 75, y + 6, found ? '#e6ffd9' : '#63594d', 1, 'center');
        });
    }

    renderKidsModal(ctx) {
        ctx.fillStyle = 'rgba(12, 9, 7, 0.84)';
        ctx.fillRect(0, 0, W, H);
        drawPS1Box(ctx, 10, 114, W - 20, 272, '#241e19', '#e6c982', '#0d0a08');
        const newGen = this.pendingKids[0].gen;
        drawPixelText(ctx, `GEN ${newGen} GOAT KIDS BORN!`, W / 2, 126, '#ffd66b', 1, 'center');
        drawPixelText(ctx, 'TAP ONE TO PLACE IN YOUR PEN', W / 2, 139, '#cfc4a4', 1, 'center');

        this.pendingKids.forEach((child, i) => {
            const cw = 92, ch = 176;
            const cx = 18 + i * 96;
            const cy = 156;
            const tier = getTier(child.gen);
            const gt = GOAT_TYPES[child.dna.goatType] || GOAT_TYPES.dairy;
            const gs = GENDERS[child.dna.gender] || GENDERS.doe;
            const mut = child.dna.mutation && child.dna.mutation !== 'none'
                ? formatTraitLabel(child.dna.mutation).slice(0, 13)
                : formatTraitLabel(child.dna.hornType).slice(0, 13);

            drawPS1Box(ctx, cx, cy, cw, ch, '#1b1612', tier.color);
            this.renderer.renderInViewport(
                { ...child, growth: 1.0 }, this.time * 0.9 + i, 0.22, this.time,
                cx + 4, cy + 4, cw - 8, 92, { isThumb: true }
            );
            drawPixelText(ctx, gs.label, cx + cw / 2, cy + 8, gs.color, 1, 'center');
            drawPixelText(ctx, child.name.split(' ')[0].slice(0, 12), cx + cw / 2, cy + 102, tier.color, 1, 'center');
            drawPixelText(ctx, (child.name.split(' ')[1] || '').slice(0, 12), cx + cw / 2, cy + 113, '#fff7e0', 1, 'center');
            drawPixelText(ctx, gt.label, cx + cw / 2, cy + 128, gt.color, 1, 'center');
            drawPixelText(ctx, mut, cx + cw / 2, cy + 141, child.dna.mutation && child.dna.mutation !== 'none' ? '#ff9ee0' : '#bfb49d', 1, 'center');
            drawPixelText(ctx, `W:${getWeirdnessScore(child.dna)} (${gs.short})`, cx + cw / 2, cy + 155, '#ffd66b', 1, 'center');

            this.addHit(cx, cy, cw, ch, () => this.pickKid(child));
        });

        drawPS1Button(ctx, 100, 348, 120, 24, 'CANCEL', { bg: '#472525', hi: '#a85252' });
        this.addHit(100, 348, 120, 24, () => { this.pendingKids = null; this.audio.playClick(); });
    }

    renderButcherMinigame(ctx) {
        const bg = this.butcherGame;
        if (!bg) return;

        ctx.fillStyle = 'rgba(12, 9, 7, 0.90)';
        ctx.fillRect(0, 0, W, H);
        this.addHit(0, 0, W, H, () => {});

        const sx = bg.shake > 0 ? Math.round((Math.random() - 0.5) * 8 * (bg.shake / 0.22)) : 0;
        const sy = bg.shake > 0 ? Math.round((Math.random() - 0.5) * 8 * (bg.shake / 0.22)) : 0;

        drawPS1Box(ctx, 16, 76, 288, 366, '#241e19', '#e86a6a', '#0d0a08');
        drawPixelText(ctx, `BUTCHER BLOCK: ${bg.goat.name.slice(0, 12)}`, W / 2, 86, '#ff8a8a', 1, 'center');

        const activeCut = bg.cuts[bg.cutIdx];
        if (!bg.done && activeCut) {
            const verb = activeCut.dir === 'h' ? 'SLICE RIGHT' : 'CHOP DOWN';
            drawPixelText(ctx, `${verb}: ${activeCut.name}`, W / 2, 100, '#ffd66b', 1, 'center');
        } else {
            drawPixelText(ctx, `GRADE ${bg.grade} - PRIME CUTS!`, W / 2, 100, '#ffd66b', 1, 'center');
        }

        ctx.save();
        ctx.translate(sx, sy);

        // Rustic PS1 wooden butcher's block
        const bx = 28, by = 116, bw = 264, bh = 244;
        drawPS1Box(ctx, bx, by, bw, bh, '#6e4b2e', '#9e7049', '#2b1c10');
        ctx.fillStyle = '#5a3c23';
        for (let py = by + 18; py < by + bh - 6; py += 22) {
            ctx.fillRect(bx + 4, py, bw - 8, 2);
        }
        ctx.fillStyle = '#7d5636';
        for (let py = by + 20; py < by + bh - 6; py += 22) {
            ctx.fillRect(bx + 4, py, bw - 8, 1);
        }
        // Corner iron bolts
        ctx.fillStyle = '#332922';
        for (const [rx, ry] of [[bx + 6, by + 6], [bx + bw - 11, by + 6], [bx + 6, by + bh - 11], [bx + bw - 11, by + bh - 11]]) {
            ctx.fillRect(rx, ry, 5, 5);
        }

        // Permanent crimson stains & cleaver score marks on the wood block
        for (const st of bg.stains) {
            ctx.fillStyle = 'rgba(112, 18, 18, 0.72)';
            ctx.fillRect(Math.round(st.x - st.r), Math.round(st.y - st.r * 0.7), st.r * 2, Math.max(2, Math.round(st.r * 1.4)));
            ctx.fillStyle = 'rgba(168, 30, 30, 0.55)';
            ctx.fillRect(Math.round(st.x - st.r * 0.5), Math.round(st.y - st.r * 0.4), Math.max(2, st.r), Math.max(2, st.r));
        }
        for (let i = 1; i < bg.cuts.length; i++) {
            const c = bg.cuts[i];
            if (c.done) {
                ctx.fillStyle = '#3a150e';
                ctx.fillRect(c.x1 - 1, c.y1 + 4, 2, c.y2 - c.y1 - 8);
            }
        }

        // Rolled Goat Hide placed in top-left corner once skinned!
        if (bg.skinProgress >= 0.99) {
            const hx = 40, hy = 126;
            ctx.fillStyle = '#2b1b10';
            ctx.fillRect(hx - 1, hy - 1, 44, 18);
            ctx.fillStyle = bg.coatCol;
            ctx.fillRect(hx, hy, 42, 16);
            ctx.fillStyle = bg.coatDark;
            ctx.fillRect(hx, hy + 10, 42, 6);
            // Rolled spiral ends + twine tie
            ctx.fillStyle = '#e8c4a0';
            ctx.fillRect(hx + 2, hy + 3, 4, 10);
            ctx.fillRect(hx + 36, hy + 3, 4, 10);
            ctx.fillStyle = '#d9c39a';
            ctx.fillRect(hx + 19, hy - 1, 4, 18);
            drawPixelText(ctx, 'HIDE', hx + 21, hy + 19, '#e6c982', 1, 'center');
        }

        // Render the ACTUAL 3D GOAT MODEL (1.75x larger!) centered on its main body at (160, 238)
        ctx.save();
        ctx.beginPath();
        ctx.rect(bx + 2, by + 2, bw - 4, bh - 4);
        ctx.clip();
        this.renderer.renderButcheredGoat3D(bg.goat, this.time, bg, 160, 238, 196);
        ctx.restore();

        // Labels under each physically separated 3D cut
        if (bg.cuts[1].done) drawPixelText(ctx, 'HEAD',     76,  332, '#e6c982', 1, 'center');
        if (bg.cuts[2].done) drawPixelText(ctx, 'SHOULDER', 132, 344, '#ffd66b', 1, 'center');
        if (bg.cuts[3].done) {
            drawPixelText(ctx, 'RIB RACK', 186, 332, '#ffd66b', 1, 'center');
            drawPixelText(ctx, 'HAUNCH',   240, 344, '#ffd66b', 1, 'center');
        }

        // Draw grade badges for completed cuts & pulsing guide for active cut
        for (let i = 0; i < bg.cuts.length; i++) {
            const c = bg.cuts[i];
            if (c.done) {
                if (c.dir === 'h') {
                    drawPixelText(ctx, `SKIN: ${c.grade}`, 182, 134, c.col || '#ffd66b', 1, 'center');
                } else {
                    drawPixelText(ctx, c.grade, c.x1, 152 + (i % 2) * 11, c.col || '#ffd66b', 1, 'center');
                }
            } else if (i === bg.cutIdx && !bg.done) {
                const pulse = Math.sin(this.time * 9) > 0;
                ctx.fillStyle = pulse ? '#ffd66b' : '#ffffff';
                if (c.dir === 'h') {
                    // Horizontal dotted skinning guide
                    for (let dx = c.x1; dx < c.x2; dx += 10) {
                        ctx.fillRect(dx, c.y1 - 1, 5, 2);
                    }
                    // Animated rightward arrow
                    const ax = Math.floor(c.x1 + 10 + ((this.time * 110) % Math.max(20, c.x2 - c.x1 - 24)));
                    ctx.fillStyle = '#ffd66b';
                    ctx.fillRect(ax, c.y1 - 4, 2, 8);
                    ctx.fillRect(ax + 2, c.y1 - 2, 2, 4);
                    ctx.fillRect(ax + 4, c.y1 - 1, 2, 2);
                } else {
                    // Vertical dotted chop guide
                    for (let dy = c.y1; dy < c.y2; dy += 10) {
                        ctx.fillRect(c.x1 - 1, dy, 2, 5);
                    }
                    // Animated downward arrow
                    const ay = Math.floor(c.y1 + 8 + ((this.time * 92) % Math.max(20, c.y2 - c.y1 - 20)));
                    ctx.fillStyle = '#ffd66b';
                    ctx.fillRect(c.x1 - 4, ay, 8, 2);
                    ctx.fillRect(c.x1 - 2, ay + 2, 4, 2);
                    ctx.fillRect(c.x1 - 1, ay + 4, 2, 2);
                }

                // START & END markers
                ctx.fillStyle = '#78d4a2';
                ctx.fillRect(c.x1 - 5, c.y1 - 5, 10, 10);
                ctx.fillStyle = '#1d4a2d';
                ctx.fillRect(c.x1 - 3, c.y1 - 3, 6, 6);
                drawPixelText(ctx, 'START', c.x1, c.y1 - 16, '#78d4a2', 1, 'center');

                ctx.fillStyle = '#ff7a7a';
                ctx.fillRect(c.x2 - 5, c.y2 - 5, 10, 10);
                ctx.fillStyle = '#5c1a1a';
                ctx.fillRect(c.x2 - 3, c.y2 - 3, 6, 6);
                drawPixelText(ctx, 'END', c.x2, c.dir === 'h' ? c.y2 - 16 : c.y2 + 8, '#ff7a7a', 1, 'center');
            }
        }

        // Draw active swipe trail
        if (bg.slicing && bg.trail.length > 1) {
            ctx.strokeStyle = activeCut && activeCut.dir === 'h' ? '#fff3c4' : '#ffffff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bg.trail[0].x, bg.trail[0].y);
            for (let i = 1; i < bg.trail.length; i++) {
                ctx.lineTo(bg.trail[i].x, bg.trail[i].y);
            }
            ctx.stroke();
        }

        // Draw tool: Skinning Knife (Step 1) or Heavy Butcher's Cleaver (Steps 2-4)
        if (!bg.done && activeCut) {
            const cx = Math.round(bg.slicing ? bg.cleaverX : activeCut.x1 + (activeCut.dir === 'h' ? 0 : 14));
            const cy = Math.round(bg.slicing ? bg.cleaverY : activeCut.y1 - 6 + Math.sin(this.time * 6) * 3);
            if (activeCut.dir === 'h') {
                // Curved Skinning Knife
                ctx.fillStyle = '#cfd8e3';
                ctx.fillRect(cx - 12, cy - 3, 16, 4);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(cx - 14, cy - 1, 16, 2);
                ctx.fillStyle = '#4a2b14';
                ctx.fillRect(cx + 4, cy - 4, 11, 6);
                ctx.fillStyle = '#7a4926';
                ctx.fillRect(cx + 5, cy - 3, 9, 4);
            } else {
                // Heavy Butcher's Cleaver (crimson edge after cuts!)
                ctx.fillStyle = '#7a8796';
                ctx.fillRect(cx - 12, cy - 10, 22, 14);
                ctx.fillStyle = '#cfd8e3';
                ctx.fillRect(cx - 11, cy - 9, 20, 11);
                ctx.fillStyle = bg.cutIdx >= 2 ? '#c92a2a' : '#ffffff';
                ctx.fillRect(cx - 11, cy + 1, 20, 2);
                ctx.fillStyle = '#241e19';
                ctx.fillRect(cx - 8, cy - 7, 3, 3);
                ctx.fillStyle = '#472812';
                ctx.fillRect(cx + 10, cy - 8, 12, 6);
                ctx.fillStyle = '#7a4926';
                ctx.fillRect(cx + 11, cy - 7, 10, 4);
            }
        }

        // Draw chop & peel random geometric shard particles
        for (let i = 0; i < bg.particles.length; i++) {
            const p = bg.particles[i];
            drawPolyParticle(ctx, p.x, p.y, 2.8 + (i % 3) * 0.6, this.time * 9 + i * 1.7, 3 + (i % 3), p.col);
        }

        // Brief impact flash inside chopping block
        if (bg.flash > 0) {
            ctx.fillStyle = `rgba(255, 220, 210, ${(bg.flash / 0.14) * 0.32})`;
            ctx.fillRect(bx, by, bw, bh);
        }

        ctx.restore();

        // Footer controls / summary
        if (!bg.done) {
            const hint = activeCut && activeCut.dir === 'h'
                ? `STEP ${bg.cutIdx + 1}/4 - DRAG KNIFE LEFT TO RIGHT`
                : `STEP ${bg.cutIdx + 1}/4 - CHOP CLEAVER TOP TO BOTTOM`;
            drawPixelText(ctx, hint, W / 2, 370, '#cfc4a4', 1, 'center');
            if (bg.cutIdx === 0) {
                drawPS1Button(ctx, 100, 396, 120, 28, 'CANCEL', { bg: '#362d24', hi: '#8a7964' });
                this.addHit(100, 396, 120, 28, () => { this.butcherGame = null; this.audio.playClick(); });
            } else {
                drawPixelText(ctx, 'FINISH DRESSING THE CARCASS!', W / 2, 404, '#e6c982', 1, 'center');
            }
        } else {
            drawPS1Box(ctx, 28, 366, 264, 34, '#1b1612', '#9ee6ff');
            drawPixelText(ctx, `MEAT CUT VAL: ${bg.yieldInfo.gold}G (GRADE ${bg.grade})`, W / 2, 372, '#ffd66b', 1, 'center');
            drawPixelText(ctx, `BONUS: ${bg.yieldInfo.bonusLabel}`, W / 2, 386, '#78d4a2', 1, 'center');

            drawPS1Button(ctx, 56, 406, 208, 28, `STORE IN FRIDGE (${this.fridge.length + 1}/${MAX_FRIDGE})`, { bg: '#1e4254', hi: '#9ee6ff', textCol: '#e6f7ff' });
            this.addHit(56, 406, 208, 28, () => this.collectButcherReward());
        }
    }

    renderButcherChoiceModal(ctx) {
        const g = this.getSelected();
        ctx.fillStyle = 'rgba(12, 9, 7, 0.86)';
        ctx.fillRect(0, 0, W, H);
        this.addHit(0, 0, W, H, () => {});

        drawPS1Box(ctx, 20, 168, W - 40, 162, '#241e19', '#e88b5a', '#0d0a08');
        drawPixelText(ctx, `BUTCHER: ${g.name.slice(0, 12)}`, W / 2, 184, '#ffd66b', 1, 'center');
        drawPixelText(ctx, 'CHOOSE METHOD', W / 2, 198, '#cfc4a4', 1, 'center');

        drawPS1Button(ctx, 36, 218, W - 72, 30, 'CLEAVER BLOCK (PRIME CUTS)', { bg: '#592020', hi: '#e86a6a', textCol: '#fff2f2' });
        this.addHit(36, 218, W - 72, 30, () => {
            this.butcherChoice = false;
            this.startButcherMinigame();
        });

        drawPS1Button(ctx, 36, 254, W - 72, 30, 'SHOTGUN RANGE (MINCED/LEAD)', { bg: '#5e2c1a', hi: '#e88b5a', textCol: '#fff7e0' });
        this.addHit(36, 254, W - 72, 30, () => this.startButcherRange(g));

        drawPS1Button(ctx, 100, 292, 120, 24, 'CANCEL', { bg: '#362d24', hi: '#8a7964' });
        this.addHit(100, 292, 120, 24, () => { this.butcherChoice = false; this.audio.playClick(); });
    }

    renderBorrowModal(ctx) {
        const bm = this.borrowModal;
        if (!bm) return;

        ctx.fillStyle = 'rgba(12, 9, 7, 0.90)';
        ctx.fillRect(0, 0, W, H);
        this.addHit(0, 0, W, H, () => {});

        drawPS1Box(ctx, 14, 72, 292, 376, '#261c24', '#e8a878', '#0d0a08');
        drawPixelText(ctx, "FOREIGN GUY WANTS TO 'BORROW'", W / 2, 84, '#e8a878', 1, 'center');
        drawPixelText(ctx, 'PICK A GOAT TO LEND HIM...', W / 2, 98, '#ffd66b', 1, 'center');

        const avail = this.goats.filter(g => !g.dead);
        avail.slice(0, 10).forEach((g, i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const gx = 24 + col * 138;
            const gy = 118 + row * 56;
            const gs = GENDERS[g.dna.gender] || GENDERS.doe;
            drawPS1Box(ctx, gx, gy, 132, 50, '#1b1612', gs.color);
            drawPixelText(ctx, `${g.name.slice(0, 11)}(${gs.short})`, gx + 6, gy + 8, gs.color);
            drawPixelText(ctx, `GEN ${g.gen} ${(GOAT_TYPES[g.dna.goatType] || GOAT_TYPES.dairy).label}`, gx + 6, gy + 22, '#cfc4a4');
            drawPixelText(ctx, '[LEND GOAT]', gx + 6, gy + 35, '#ffd66b');
            this.addHit(gx, gy, 132, 50, () => this.completeForeignBorrow(g));
        });

        drawPS1Button(ctx, 100, 410, 120, 26, 'NO THANKS', { bg: '#362d24', hi: '#8a7964' });
        this.addHit(100, 410, 120, 26, () => { this.borrowModal = null; this.audio.playClick(); });
    }

    renderRangeGame(ctx) {
        const rg = this.rangeGame;
        if (!rg) return;

        ctx.fillStyle = 'rgba(12, 9, 7, 0.90)';
        ctx.fillRect(0, 0, W, H);
        this.addHit(0, 0, W, H, () => {});

        // PHASE 1: PICK A GOAT FROM PEN
        if (rg.phase === 'pick') {
            drawPS1Box(ctx, 14, 72, 292, 376, '#241e19', '#e88b5a', '#0d0a08');
            drawPixelText(ctx, `${rg.redneck.who}'S SHOOTING RANGE`, W / 2, 84, '#e88b5a', 1, 'center');
            drawPixelText(ctx, `PICK A GOAT (+${rg.redneck.pay}G + MINCED)`, W / 2, 98, '#ffd66b', 1, 'center');

            const avail = this.goats.filter(g => !g.dead && !g.locked);
            avail.slice(0, 10).forEach((g, i) => {
                const col = i % 2;
                const row = Math.floor(i / 2);
                const gx = 24 + col * 138;
                const gy = 118 + row * 56;
                const gs = GENDERS[g.dna.gender] || GENDERS.doe;
                drawPS1Box(ctx, gx, gy, 132, 50, '#1b1612', gs.color);
                drawPixelText(ctx, `${g.name.slice(0, 11)}(${gs.short})`, gx + 6, gy + 8, gs.color);
                drawPixelText(ctx, `GEN ${g.gen} ${(GOAT_TYPES[g.dna.goatType] || GOAT_TYPES.dairy).label}`, gx + 6, gy + 22, '#cfc4a4');
                drawPixelText(ctx, '[SELECT]', gx + 6, gy + 35, '#ffd66b');
                this.addHit(gx, gy, 132, 50, () => {
                    rg.goat = g;
                    rg.phase = 'paint';
                    this.audio.playGoatSelect();
                });
            });

            drawPS1Button(ctx, 100, 410, 120, 26, 'CANCEL', { bg: '#362d24', hi: '#8a7964' });
            this.addHit(100, 410, 120, 26, () => { this.rangeGame = null; this.audio.playClick(); });
            return;
        }

        // PHASE 2: PAINT HIGH-RES RED BULLSEYE TEXTURE DIRECTLY ON TOP OF THE 3D GOAT
        if (rg.phase === 'paint') {
            drawPS1Box(ctx, 16, 76, 288, 366, '#241e19', '#e86a6a', '#0d0a08');
            drawPixelText(ctx, `PAINT BULLSEYE: ${rg.goat.name.slice(0, 10)}`, W / 2, 86, '#ff7a7a', 1, 'center');
            drawPixelText(ctx, 'DRAW RED BULLSEYE ON GOAT', W / 2, 100, '#ffd66b', 1, 'center');

            const bx = 28, by = 116, bw = 264, bh = 236;
            drawPS1Box(ctx, bx, by, bw, bh, '#3c4a32', '#7a8a64', '#1d2417');
            ctx.save();
            ctx.beginPath();
            ctx.rect(bx + 2, by + 2, bw - 4, bh - 4);
            ctx.clip();
            this.renderer.renderGoatWithBullseye3D(rg.goat, this.time * 0.2, [], -Math.PI / 2, 0.18, 160, 238, 196, null, true);
            if (rg.paintCanvas) {
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(rg.paintCanvas, 160 - 80, 238 - 80, 160, 160);
            }
            ctx.restore();

            const hasPaint = !!rg.hasPainted;
            drawPixelText(ctx, hasPaint ? 'TARGET PAINTED! READY FOR RANGE' : 'DRAW A RED BULLSEYE ON ITS SIDE', W / 2, 362, hasPaint ? '#78d4a2' : '#cfc4a4', 1, 'center');

            drawPS1Button(ctx, 28, 386, 76, 28, 'CLEAR', { bg: '#362d24', hi: '#8a7964', disabled: !hasPaint });
            this.addHit(28, 386, 76, 28, () => {
                if (rg.paintCtx) rg.paintCtx.clearRect(0, 0, rg.paintCanvas.width, rg.paintCanvas.height);
                rg.hasPainted = false;
                rg.lastPaintPt = null;
                rg.bullseyePts = [];
                this.audio.playClick();
            });

            drawPS1Button(ctx, 110, 386, 116, 28, 'TO RANGE!', { bg: '#2c5434', hi: '#82e09b', textCol: '#fff7e0', disabled: !hasPaint });
            this.addHit(110, 386, 116, 28, () => this.enterRangeAim());

            drawPS1Button(ctx, 232, 386, 60, 28, 'BACK', { bg: '#4a2323', hi: '#c96b6b' });
            this.addHit(232, 386, 60, 28, () => { this.rangeGame = null; this.audio.playClick(); });
            return;
        }

        // PHASE 3 & 4: HORIZON SHOOTING RANGE + SLIPPERY SHOTGUN AIMING + RESULT
        const rMut = rg.goat ? (rg.goat.dna.mutation || 'none') : 'none';
        const demiGlitch = rMut === 'demiurge' && rg.phase === 'aim' && (rg.invertSteer || Math.sin(this.time * 17) > 0.65);
        drawPS1Box(ctx, 10, 62, 300, 396, '#241e19', demiGlitch ? '#c978ff' : '#e88b5a', '#0d0a08');
        drawPixelText(ctx, demiGlitch ? 'SH00T1NG R4NG3' : 'SHOOTING RANGE', 20, 72, demiGlitch ? '#c978ff' : '#e88b5a');
        if (rg.phase === 'aim') {
            const tCol = rg.invertSteer ? '#c978ff' : (rg.timer <= 2.0 ? '#ff6b6b' : '#ffd66b');
            drawPixelText(ctx, rg.invertSteer ? 'INV3RT3D!' : `TIME: ${rg.timer.toFixed(1)}S`, 300, 72, tCol, 1, 'right');
        } else {
            drawPixelText(ctx, rg.hits > 0 ? `HIT! ${rg.hits}/5` : (rg.wingBlocked ? 'WING BLOCKED!' : 'MISSED!'), 300, 72, rg.hits > 0 ? '#78d4a2' : '#ff6b6b', 1, 'right');
        }

        const rx = 18, ry = 88, rw = 284, rh = 294;
        ctx.save();
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.clip();

        // Sky
        const sky = ctx.createLinearGradient(rx, ry, rx, 224);
        sky.addColorStop(0, '#4f86b8');
        sky.addColorStop(0.65, '#8cb8cc');
        sky.addColorStop(1, '#dfd6a8');
        ctx.fillStyle = sky;
        ctx.fillRect(rx, ry, rw, 138);

        // Distant pine treeline hills along horizon
        ctx.fillStyle = '#385936';
        ctx.beginPath();
        ctx.moveTo(rx, 226);
        ctx.lineTo(rx + 42, 188);
        ctx.lineTo(rx + 96, 206);
        ctx.lineTo(rx + 158, 182);
        ctx.lineTo(rx + 224, 204);
        ctx.lineTo(rx + 284, 186);
        ctx.lineTo(rx + 284, 226);
        ctx.closePath();
        ctx.fill();

        // Dirt berm & wooden horizon fence
        ctx.fillStyle = '#6b4d32';
        ctx.fillRect(rx, 218, rw, 14);
        ctx.fillStyle = '#4f351e';
        for (let fx = rx + 12; fx < rx + rw; fx += 38) {
            ctx.fillRect(fx, 210, 4, 16);
        }
        ctx.fillRect(rx, 214, rw, 2);

        // Foreground pasture range field
        const grass = ctx.createLinearGradient(rx, 230, rx, ry + rh);
        grass.addColorStop(0, '#5a823c');
        grass.addColorStop(0.5, '#3d5c28');
        grass.addColorStop(1, '#263b18');
        ctx.fillStyle = grass;
        ctx.fillRect(rx, 230, rw, rh - 142);

        // The 3D Goat running randomly along the Horizon — or EXPLODING in 3D mesh chunks when shot!
        const gRotY = rMut === 'diogenes' ? Math.PI : (rg.goatVx >= 0 ? Math.PI / 2 : -Math.PI / 2);
        if (!(rg.phase === 'result' && rg.hits > 0)) {
            this.renderer.renderGoatWithBullseye3D(
                rg.goat, this.time, [],
                gRotY, 0.14, Math.round(rg.goatX), Math.round(rg.goatY), 58,
                rg.phase === 'aim' ? rg.walkPhase : null, false
            );
            // Composite the player's low-res PS1 bullseye texture right on top of the running goat
            if (rg.paintCanvas && rg.hasPainted) {
                const texScale = 58 / 196;
                const drawSz = Math.round(160 * texScale);
                ctx.save();
                ctx.imageSmoothingEnabled = false;
                ctx.translate(Math.round(rg.goatX), Math.round(rg.goatY - 5));
                if (rg.goatVx >= 0) ctx.scale(-1, 1);
                ctx.drawImage(rg.paintCanvas, -drawSz / 2, -drawSz / 2, drawSz, drawSz);
                ctx.restore();
            }
        } else if (rg.explodeChunks) {
            this.renderer.renderExplodingGoat3D(
                rg.explodeChunks, rg.explodeTime || 0, gRotY,
                Math.round(rg.goatX), Math.round(rg.goatY), 58
            );
        }

        // Diogenes deadpan HUD quip when aimed at!
        if (rg.phase === 'aim' && rMut === 'diogenes' && Math.hypot(rg.aimX - rg.goatX, rg.aimY - rg.goatY) < 52) {
            drawPS1Box(ctx, 56, 152, 208, 18, '#1e1812', '#ffd66b');
            drawPixelText(ctx, '"STEP OUT OF MY SUNLIGHT"', 160, 158, '#fff6dc', 1, 'center');
        }
        // Biblical Seraph wing-beat timing indicator
        if (rg.phase === 'aim' && rMut === 'biblical_seraph') {
            const shielded = Math.sin(this.time * 3.8) > 0.35;
            drawPixelText(ctx, shielded ? 'WINGS SHIELDED!' : 'CORE OPEN - FIRE!', 160, 100, shielded ? '#ff8a8a' : '#ffe478', 1, 'center');
        }

        // Low-bloom reticle around the shotgun front sight
        if (rg.phase === 'aim') {
            ctx.strokeStyle = rg.invertSteer ? '#c978ff' : (rg.aiming ? '#ffd66b' : 'rgba(255, 240, 200, 0.75)');
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(Math.round(rg.aimX), Math.round(rg.aimY), 13, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#ff4d4d';
            ctx.fillRect(Math.round(rg.aimX) - 1, Math.round(rg.aimY) - 1, 2, 2);
        }

        // 5 3D Lead Tetrahedron Pellets!
        if (rg.phase === 'result' && rg.pellets) {
            this.renderer.renderTetrahedronPellets3D(rg.pellets, this.time);
        }

        // Muzzle flash (plus oversized orange/yellow Moonshine Satyr flash-burst explosion!)
        if (rg.phase === 'result' && rg.flash > 0) {
            const fScale = rg.flash / (rg.moonshineBlast ? 0.48 : 0.22);
            drawPolyParticle(ctx, rg.aimX, rg.aimY + 10, 26 * fScale, this.time * 18, 5, '#fff5b8');
            drawPolyParticle(ctx, rg.aimX, rg.aimY + 10, 15 * fScale, -this.time * 22, 4, '#ff8c38');
            if (rg.moonshineBlast) {
                drawPolyParticle(ctx, rg.goatX, rg.goatY - 8, 68 * fScale, this.time * 11, 5, '#ff881a');
                drawPolyParticle(ctx, rg.goatX, rg.goatY - 8, 44 * fScale, -this.time * 16, 4, '#fff29c');
            }
        }

        // Rising polygonal smoke & blast shards
        if (rg.smoke) {
            for (const sm of rg.smoke) {
                const a = Math.max(0, Math.min(0.82, sm.life));
                const col = sm.col ? sm.col : `rgba(215, 212, 205, ${Math.min(0.65, a)})`;
                drawPolyParticle(ctx, sm.x, sm.y, sm.r, sm.rot || 0, sm.sides || 4, col);
            }
        }

        // Actual 3D Low-Poly PS1 Pump-Action Shotgun Mesh!
        this.renderer.renderPumpShotgun3D(rg.aimX, rg.aimY, rg.recoil || 0, rg.pumpAnim || 0);

        ctx.restore();
        ctx.strokeStyle = '#8a7964';
        ctx.lineWidth = 2;
        ctx.strokeRect(rx, ry, rw, rh);

        // Footer instructions or result button
        if (rg.phase === 'aim') {
            drawPixelText(ctx, 'HOLD & STEER SHOTGUN - RELEASE TO FIRE!', W / 2, 392, '#ffd66b', 1, 'center');
            drawPixelText(ctx, '5 PELLETS - FIRES AUTOMATICALLY AT 0.0S', W / 2, 408, '#cfc4a4', 1, 'center');
        } else {
            if (rg.hits > 0) {
                const payTxt = rg.redneck ? ` +${rg.redneck.pay}G` : '';
                drawPixelText(ctx, `MINCED GOAT (LEADED)${rg.bullseyeHit ? ' - BULLSEYE!' : ''}`, W / 2, 392, '#d9b8c2', 1, 'center');
                drawPS1Button(ctx, 48, 412, 224, 30, `STORE MINCED MEAT${payTxt}`, { bg: '#1e4254', hi: '#9ee6ff', textCol: '#e6f7ff' });
                this.addHit(48, 412, 224, 30, () => this.finishRangeResult());
            } else {
                const missMsg = rg.wingBlocked ? 'ANGELIC WINGS BLOCKED THE SHOT!' : 'ALL 5 PELLETS MISSED! GOAT ESCAPED!';
                drawPixelText(ctx, missMsg, W / 2, 392, '#ff8a8a', 1, 'center');
                drawPS1Button(ctx, 80, 412, 160, 30, 'BACK TO FARM', { bg: '#362d24', hi: '#8a7964' });
                this.addHit(80, 412, 160, 30, () => this.finishRangeResult());
            }
        }
    }

    renderRestartModal(ctx) {
        ctx.fillStyle = 'rgba(12, 9, 7, 0.84)';
        ctx.fillRect(0, 0, W, H);
        this.addHit(0, 0, W, H, () => {});

        drawPS1Box(ctx, 24, 186, W - 48, 124, '#241e19', '#e86a6a', '#0d0a08');
        drawPixelText(ctx, 'RESTART FROM SCRATCH?', W / 2, 204, '#ffd66b', 1, 'center');
        drawPixelText(ctx, 'WIPES ALL GOATS, GOLD & LOG', W / 2, 224, '#cfc4a4', 1, 'center');
        drawPixelText(ctx, 'AND RESETS STARTER PEN', W / 2, 238, '#a79e8c', 1, 'center');

        drawPS1Button(ctx, 40, 266, 112, 28, 'RESTART', { bg: '#6b2222', hi: '#ff7a7a', textCol: '#fff2f2' });
        this.addHit(40, 266, 112, 28, () => this.restartGame());

        drawPS1Button(ctx, 168, 266, 112, 28, 'CANCEL', { bg: '#362d24', hi: '#8a7964' });
        this.addHit(168, 266, 112, 28, () => { this.confirmRestart = false; this.audio.playClick(); });
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.game = new PS1GoatPastureGame();
});
