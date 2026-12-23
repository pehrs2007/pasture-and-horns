// PASTURE & HORNS — Unified PS1 Canvas Pasture, Wooden Goat Pen, Adjacency & Barn Storefront
import {
    createStarterGoats, breedGoats, getTier, getWeirdnessScore,
    getGoatValue, getButcherYield, GOAT_TYPES, GENDERS, TONICS,
    COAT_TYPES, HORN_TYPES, MUTATION_TYPES, COLLAR_TYPES, ORBITER_TYPES, SILHOUETTES
} from './genetics.js';
import { PS1Renderer, applyPS1PostProcess } from './ps1renderer.js';
import { drawPixelText, drawPS1Box, drawPS1Button } from './pixelfont.js';
import { CozyAudio } from './cozyaudio.js';

const W = 320;
const H = 520;
const SAVE_KEY = 'pasture_horns_ps1_v2';
const MAX_PEN = 12;
const PEN_X = 17;
const PEN_Y = 308;
const PEN_COLS = 11;
const PEN_ROWS = 8;
const CELL_W = 26;
const CELL_H = 24;

const CUSTOMER_ORDERS = [
    {
        who: 'CHEF BROM', req: 'BILLY GOAT (+65%)', bonus: 0.65,
        match: (g) => !g.dead && g.dna.goatType === 'billy',
        npc: { hat: 'chef', robe: [236, 232, 224], trim: [195, 72, 66], beard: [120, 74, 44] }
    },
    {
        who: 'HERMIT ED', req: 'MOUNTAIN (+55%)', bonus: 0.55,
        match: (g) => !g.dead && (g.dna.goatType === 'mountain' || g.dna.stamina >= 0.72),
        npc: { hat: 'straw', robe: [122, 102, 76], trim: [90, 148, 92], glasses: true }
    },
    {
        who: 'CHEESEMAKER', req: 'CLOVER GOAT (+60%)', bonus: 0.60,
        match: (g) => !g.dead && g.dna.goatType === 'clover',
        npc: { hat: 'straw', robe: [222, 184, 72], trim: [52, 42, 34] }
    },
    {
        who: 'FLOCK SAGE', req: 'SHEPHERD (+65%)', bonus: 0.65,
        match: (g) => !g.dead && (g.dna.goatType === 'shepherd' || g.dna.hornType === 'antler'),
        npc: { hat: 'mushroom', hatCol: [176, 86, 138], robe: [82, 62, 108], trim: [190, 152, 225], beard: [228, 224, 214] }
    },
    {
        who: 'WIND WITCH', req: '4-HORN/LYRE (+65%)', bonus: 0.65,
        match: (g) => !g.dead && ['four_horn', 'lyre', 'spiral'].includes(g.dna.hornType),
        npc: { hat: 'witch', hatCol: [48, 84, 92], robe: [54, 104, 112], trim: [145, 224, 232] }
    },
    {
        who: 'NIGHT HERDER', req: 'EZEKIEL MUT (+75%)', bonus: 0.75,
        match: (g) => !g.dead && ['body_eyes', 'seraph_wings', 'ophanim_wheels'].includes(g.dna.mutation),
        npc: { hat: 'hood', hatCol: [42, 48, 56], robe: [38, 44, 52], trim: [242, 204, 86], glowEyes: [255, 220, 110] }
    },
    {
        who: 'THE WATCHER', req: 'BODY EYES (+85%)', bonus: 0.85,
        match: (g) => !g.dead && (g.dna.mutation === 'body_eyes' || g.dna.mutation === 'void_wings'),
        npc: { hat: 'hood', hatCol: [124, 38, 54], robe: [94, 28, 44], trim: [242, 178, 92], glowEyes: [255, 210, 96] }
    },
    {
        who: 'STARGAZER', req: 'CTHULHU MUT (+90%)', bonus: 0.90,
        match: (g) => !g.dead && ['tentacle_beard', 'six_legs', 'void_wings'].includes(g.dna.mutation),
        npc: { hat: 'wizard', hatCol: [28, 68, 72], robe: [24, 56, 62], trim: [96, 240, 198], beard: [185, 220, 215] }
    },
    {
        who: 'ROYAL HERDER', req: 'SERAPH CROWN (+65%)', bonus: 0.65,
        match: (g) => !g.dead && (g.dna.hornType === 'seraph_crown' || g.dna.collarType === 'bronze_censer'),
        npc: { hat: 'crown', robe: [138, 42, 74], trim: [242, 204, 56] }
    },
    {
        who: 'DR. WALTER', req: 'GEN 2+ ADULT (+45%)', bonus: 0.45,
        match: (g) => !g.dead && g.gen >= 2 && g.growth >= 0.99,
        npc: { hat: 'scientist', robe: [212, 214, 210], shirt: [158, 174, 184], trim: [156, 38, 38], hair: [204, 202, 198], glasses: true }
    },
    {
        who: 'THE BRIEFCASE', req: 'WEIRDNESS 50+ (+75%)', bonus: 0.75,
        match: (g) => !g.dead && (getWeirdnessScore(g.dna) >= 50 || g.dna.mutation === 'too_normal'),
        npc: { hat: 'cap', hatCol: [58, 64, 72], robe: [54, 62, 74], shirt: [195, 202, 208], trim: [36, 42, 58], skin: [204, 178, 162], glowEyes: [148, 224, 186] }
    },
    {
        who: 'GUARD BARNARD', req: 'ANY ADULT (+25%)', bonus: 0.25,
        match: (g) => !g.dead && g.growth >= 0.99,
        npc: { hat: 'cap', hatCol: [48, 62, 86], robe: [66, 86, 114], shirt: [176, 188, 198], trim: [32, 42, 62] }
    }
];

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
        this.shopPage = 0;
        this.discovered = new Set();

        this.goats = [];
        this.penWalls = this.defaultPenWalls();
        this.selectedId = null;
        this.parentAId = null;
        this.parentBId = null;
        this.coins = 40;
        this.inventory = this.defaultInventory();
        this.selectedBreedTonic = null;
        this.orders = [this.rollOrder(), this.rollOrder()];
        this.activeOrderIdx = 0;
        this.npcHappyTimer = 0;
        this.npcTalkTimer = 2.2;

        this.pendingKids = null;
        this.confirmRestart = false;
        this.butcherGame = null;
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
        this.orders = [this.rollOrder(), this.rollOrder()];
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
            tin_cans: 2,
            growth_milk: 1,
            wild_clover: 1,
            seraph_salt: 1,
            ocular_curd: 1,
            abyssal_oats: 0,
            prism_fleece: 0,
            humble_hay: 0
        };
    }

    rollOrder(excludeWho = null) {
        const genMax = this.goats.length ? Math.max(...this.goats.map(g => g.gen)) : 0;
        let pool = CUSTOMER_ORDERS.filter(o => o.who !== excludeWho);
        if (genMax < 2) {
            pool = pool.filter(o => !['THE WATCHER', 'STARGAZER', 'THE BRIEFCASE'].includes(o.who));
        }
        return pool[Math.floor(Math.random() * pool.length)];
    }

    loadState() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (raw) {
                const d = JSON.parse(raw);
                if (Array.isArray(d.goats) && d.goats.length > 0) {
                    this.goats = d.goats;
                    this.penWalls = Array.isArray(d.penWalls) ? new Set(d.penWalls) : this.defaultPenWalls();
                    this.ensureSlots();
                    this.ensurePenState();
                    this.selectedId = d.selectedId || this.goats[0].id;
                    this.parentAId = d.parentAId || this.goats[0].id;
                    this.parentBId = d.parentBId || (this.goats[1] ? this.goats[1].id : this.goats[0].id);
                    this.coins = typeof d.coins === 'number' ? d.coins : 40;
                    if (d.inventory) this.inventory = { ...this.inventory, ...d.inventory };
                    if (Array.isArray(d.discovered)) this.discovered = new Set(d.discovered);
                    return;
                }
            }
        } catch (_) {}
        this.goats = createStarterGoats();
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
            ramNeighbor: neighbors.find(n => n.dna.goatType === 'ram') || null,
            neighbors
        };
    }

    saveState() {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify({
                goats: this.goats,
                penWalls: Array.from(this.penWalls),
                selectedId: this.selectedId,
                parentAId: this.parentAId,
                parentBId: this.parentBId,
                coins: this.coins,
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

            if (this.pendingKids || this.confirmRestart || this.butcherGame) return;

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
            this.showToast('NO GROWTH MILK - BUY IN SHOP');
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
        const owned = TONICS.filter(s => s.kind === 'cross' && (this.inventory[s.id] || 0) > 0);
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
        const g = bg.goat;
        const yInfo = bg.yieldInfo;
        this.butcherGame = null;

        this.coins += yInfo.gold;
        if (yInfo.bonusId) {
            this.inventory[yInfo.bonusId] = (this.inventory[yInfo.bonusId] || 0) + 1;
        }
        this.goats = this.goats.filter(x => x.id !== g.id);
        this.selectedId = this.goats[0].id;
        this.ensureDistinctParents();
        this.audio.playCoin();
        const extra = yInfo.bonusId ? ` & ${yInfo.bonusLabel}` : '';
        this.showToast(`GRADE ${bg.grade}! +${yInfo.gold}G${extra}`);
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
                newlyFound.push(label.replace('_', ' '));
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

    pickKid(child) {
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

    sellToOrder(orderIdx) {
        const g = this.getSelected();
        if (g.locked) {
            this.showToast('GOAT IS LOCKED! UNLOCK IN BARN');
            return;
        }
        if (this.goats.length <= 2) {
            this.showToast('KEEP AT LEAST 2 GOATS TO BREED!');
            return;
        }
        const ord = this.orders[orderIdx];
        const baseVal = getGoatValue(g);
        const matched = ord.match(g);
        const earned = matched ? Math.round(baseVal * (1 + ord.bonus)) : baseVal;

        this.coins += earned;
        this.goats = this.goats.filter(x => x.id !== g.id);
        this.selectedId = this.goats[0].id;
        this.ensureDistinctParents();
        this.activeOrderIdx = orderIdx;
        this.npcHappyTimer = 1.4;
        this.orders[orderIdx] = this.rollOrder(this.orders[1 - orderIdx].who);
        this.audio.playCoin();
        this.showToast(matched ? `${ord.who} LOVED IT! +${earned}G` : `SOLD FOR +${earned}G`);
        this.saveState();
    }

    buyTonic(tonic) {
        if (this.coins < tonic.price) { this.showToast('NOT ENOUGH GOLD!'); return; }
        this.coins -= tonic.price;
        this.inventory[tonic.id] = (this.inventory[tonic.id] || 0) + 1;
        this.audio.playCoin();
        this.showToast(`BOUGHT ${tonic.short}!`);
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
        this.shopPage = 0;
        this.discovered = new Set();

        this.penWalls = this.defaultPenWalls();
        this.goats = createStarterGoats();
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
        this.orders = [this.rollOrder(), this.rollOrder()];
        this.activeOrderIdx = 0;
        this.npcHappyTimer = 0;
        this.npcTalkTimer = 2.2;

        this.pendingKids = null;
        this.confirmRestart = false;
        this.butcherGame = null;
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

        for (const g of this.goats) {
            if (g.dead) continue;
            const adj = this.getAdjacencyBonuses(g, comp);

            // 1. Hay fullness drains slowly over cozy intervals
            const stamina = g.dna.stamina ?? 0.45;
            const drainRate = 0.08 + (1.0 - stamina) * 0.17;
            g.fullness = Math.max(0, (g.fullness ?? 65) - drainRate * dt);

            // 2. Billy goat snacks (auto-fed if in same enclosure near a Clover goat!)
            if (g.dna.goatType === 'billy') {
                if (adj.calmsBilly) {
                    g.treats = Math.min(100, (g.treats ?? 80) + 2.4 * dt);
                } else {
                    g.treats = Math.max(0, (g.treats ?? 80) - 0.65 * dt);
                }
            }

            // 3. Health & Risk from Hunger, Overfeeding Bloat, or Billy Starvation
            const bloated = g.fullness > (g.dna.bloatLimit || 92);
            const hungry = g.fullness < 10;
            const cranky = g.dna.goatType === 'billy' && (g.treats ?? 80) < 10;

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

            if ((g.breedCooldown ?? 0) > 0) g.breedCooldown = Math.max(0, g.breedCooldown - dt);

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
                        g.courtTimer = (g.courtTimer || 0) + dt;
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

            // 6. Wall-Aware Walking inside the Grid Pen!
            if (!courting) {
                const dx = (g.targetX ?? g.penX) - g.penX;
                const dy = (g.targetY ?? g.penY) - g.penY;
                const dist = Math.hypot(dx, dy);
                if (dist > 3) {
                    const spd = g.dna.silhouette === 'pygmy' ? 24 : (g.dna.goatType === 'mountain' ? 16 : 20);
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
        if (this.autoSpin && !this.pendingKids && !this.butcherGame) this.rotY += dt * 0.34;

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
        drawPixelText(ctx, 'PASTURE & HORNS', 6, 7, '#e6c982');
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
            drawPS1Box(ctx, 166, 48, 148, 26, '#1f1914', activeOrd.match(sel) ? '#78d4a2' : '#e6c982');
            drawPixelText(ctx, activeOrd.who, 240, 52, '#ffd66b', 1, 'center');
            drawPixelText(ctx, activeOrd.req, 240, 63, activeOrd.match(sel) ? '#78d4a2' : '#efe7d6', 1, 'center');
            this.addHit(166, 48, 148, 140, () => {
                this.activeOrderIdx = 1 - this.activeOrderIdx;
                this.npcTalkTimer = 2.4;
                this.audio.playClick();
            });
        }

        // Falling golden hay particles!
        ctx.fillStyle = '#ebd06b';
        for (const p of this.hayParticles) ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 2);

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

        // Goat Nameplate, Gender & Archetype Badge
        const tier = getTier(sel.gen);
        const gtype = GOAT_TYPES[sel.dna.goatType] || GOAT_TYPES.dairy;
        const gsex = GENDERS[sel.dna.gender] || GENDERS.doe;
        drawPixelText(ctx, sel.dead ? `${sel.name} (GONE)` : `${sel.name} (${gsex.short})`, 8, 27, sel.dead ? '#e86a6a' : '#fff7e0');
        drawPixelText(ctx, `${gsex.label} ${gtype.label} - ${sel.latin}`, 8, 37, gsex.color);
        drawPixelText(ctx, `GEN ${sel.gen} ${tier.name}`, W - 8, 27, tier.color, 1, 'right');
        drawPixelText(ctx, `VAL ${getGoatValue(sel)}G`, W - 8, 37, '#ffd66b', 1, 'right');

        // Compact Care Bars at bottom of 3D Stage (Hay Fullness + Billy Treats/Growth)
        if (!sel.dead) {
            const full = Math.round(sel.fullness ?? 65);
            const lim = sel.dna.bloatLimit || 92;
            const fullCol = full > lim ? '#ff6b6b' : (full < 18 ? '#e6a86a' : '#78c46e');
            const fullLbl = full > lim ? 'BLOAT!' : (full < 18 ? 'HUNGRY!' : `HAY ${full}%`);
            drawPS1Box(ctx, 6, 224, 96, 16, '#1a1511', '#6e5e4d');
            ctx.fillStyle = fullCol;
            ctx.fillRect(9, 227, Math.floor(90 * (full / 100)), 10);
            // Safe-zone MAX HAY bloat-limit tick mark!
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
            { id: 'shop', label: 'SHOP' },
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
        else if (this.tab === 'shop') this.renderShopTab(ctx, sel);
        else if (this.tab === 'dna') this.renderDnaTab(ctx, sel);

        // 5. KIDS, BUTCHER MINIGAME & RESTART MODALS
        if (this.pendingKids) this.renderKidsModal(ctx);
        if (this.butcherGame) this.renderButcherMinigame(ctx);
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
        // Row 1: Care & Butcher Buttons (y: 278..304)
        if (sel.dead) {
            drawPS1Button(ctx, 8, 278, W - 16, 26, 'CLEAR PASSED GOAT', { bg: '#5c2424', hi: '#e86a6a' });
            this.addHit(8, 278, W - 16, 26, () => this.clearDeadGoat());
        } else {
            drawPS1Button(ctx, 8, 278, 52, 26, 'HAY', { bg: '#3e4722', hi: '#c9d96e' });
            this.addHit(8, 278, 52, 26, () => this.feedHaySelected());

            if (sel.dna.goatType === 'billy') {
                const cans = this.inventory.tin_cans || 0;
                drawPS1Button(ctx, 63, 278, 62, 26, `CANS X${cans}`, { bg: '#4f2929', hi: '#e88b6a', disabled: cans <= 0 });
                this.addHit(63, 278, 62, 26, () => this.feedTreatsSelected());
            } else {
                const comp = this.computePenComponents();
                const adj = this.getAdjacencyBonuses(sel, comp);
                const bonusTxt = adj.growthBoost ? '+SPD' : (adj.calmsBilly ? 'CLOVER' : 'HERD');
                drawPS1Box(ctx, 63, 278, 62, 26, '#1b1612', adj.growthBoost ? '#78d4a2' : '#42382e');
                drawPixelText(ctx, bonusTxt, 94, 288, adj.growthBoost ? '#78d4a2' : '#857b6a', 1, 'center');
            }

            const milkCount = this.inventory.growth_milk || 0;
            drawPS1Button(ctx, 128, 278, 62, 26, `MILK X${milkCount}`, {
                bg: '#24402d', hi: '#78d4a2', disabled: milkCount <= 0 || sel.growth >= 0.99
            });
            this.addHit(128, 278, 62, 26, () => this.useGrowthMilk());

            drawPS1Button(ctx, 193, 278, 62, 26, 'BUTCHER', {
                bg: '#592020', hi: '#e86a6a', textCol: '#ffd8d8',
                disabled: !!sel.locked || this.goats.length <= 2
            });
            this.addHit(193, 278, 62, 26, () => this.startButcherMinigame());

            drawPS1Button(ctx, 258, 278, 54, 26, sel.locked ? '*LOCK' : 'LOCK', {
                bg: sel.locked ? '#5c491e' : '#2b241d',
                hi: sel.locked ? '#ffd66b' : '#6e5e4d',
                textCol: sel.locked ? '#ffd66b' : '#bfb49d'
            });
            this.addHit(258, 278, 54, 26, () => {
                sel.locked = !sel.locked;
                this.audio.playClick();
                this.showToast(sel.locked ? 'LOCKED (SAFE FROM SALE/BUTCHER)' : 'UNLOCKED');
                this.saveState();
            });
        }

        // Row 2: Breeding Pairing Table (ONLY M + F can breed!)
        drawPS1Box(ctx, 8, 310, W - 16, 126, '#1b1612', '#5c4e40');
        drawPixelText(ctx, 'BREEDING PAIR (BUCK M + DOE F ONLY)', 15, 317, '#e6c982');

        const gA = this.getGoat(this.parentAId);
        const gB = this.getGoat(this.parentBId);
        const sA = GENDERS[gA.dna.gender] || GENDERS.doe;
        const sB = GENDERS[gB.dna.gender] || GENDERS.doe;
        const pairValidSex = gA.dna.gender !== gB.dna.gender;

        drawPS1Box(ctx, 15, 330, 136, 40, '#26211a', sA.color);
        drawPixelText(ctx, `A:${gA.name.slice(0, 11)}(${sA.short})`, 21, 336, sA.color);
        drawPixelText(ctx, gA.dead ? 'GONE' : (gA.growth >= 0.99 ? `GEN ${gA.gen} READY` : `KID ${Math.floor(gA.growth * 100)}%`), 21, 348, gA.growth >= 0.99 && !gA.dead ? '#d8ceb4' : '#ff94b2');
        drawPixelText(ctx, '[PICK IN PEN]', 21, 359, '#82bf75');
        this.addHit(15, 330, 136, 40, () => {
            this.tab = 'pen';
            this.penMode = 'pickA';
            this.audio.playClick();
            this.showToast('TAP ANY GOAT IN PEN FOR PARENT A');
        });

        drawPixelText(ctx, pairValidSex ? 'X' : '!', 160, 346, pairValidSex ? '#78d4a2' : '#ff6b6b', 1, 'center');

        drawPS1Box(ctx, 169, 330, 136, 40, '#26211a', sB.color);
        drawPixelText(ctx, `B:${gB.name.slice(0, 11)}(${sB.short})`, 175, 336, sB.color);
        drawPixelText(ctx, gB.dead ? 'GONE' : (gB.growth >= 0.99 ? `GEN ${gB.gen} READY` : `KID ${Math.floor(gB.growth * 100)}%`), 175, 348, gB.growth >= 0.99 && !gB.dead ? '#d8ceb4' : '#ff94b2');
        drawPixelText(ctx, '[PICK IN PEN]', 175, 359, '#cf7ea8');
        this.addHit(169, 330, 136, 40, () => {
            this.tab = 'pen';
            this.penMode = 'pickB';
            this.audio.playClick();
            this.showToast('TAP ANY GOAT IN PEN FOR PARENT B');
        });

        // Full-width Tonic Catalyst Selector (Offspring sex is always random 50/50!)
        const curTonicObj = TONICS.find(s => s.id === this.selectedBreedTonic);
        const tonicLabel = curTonicObj
            ? `TONIC: ${curTonicObj.short} (X${this.inventory[curTonicObj.id] || 0})`
            : 'TONIC: NONE (TAP TO ADD CATALYST)';
        drawPS1Button(ctx, 15, 378, 290, 22, tonicLabel, {
            bg: curTonicObj ? '#332440' : '#26201a',
            hi: curTonicObj ? curTonicObj.color : '#6e5e4d',
            textCol: curTonicObj ? curTonicObj.color : '#bfb49d'
        });
        this.addHit(15, 378, 290, 22, () => this.cycleBreedTonic());

        const gTypeInfo = GOAT_TYPES[sel.dna.goatType] || GOAT_TYPES.dairy;
        const gSexInfo = GENDERS[sel.dna.gender] || GENDERS.doe;
        drawPixelText(ctx, `${gSexInfo.label}: ${gSexInfo.bonus}`, 160, 408, gSexInfo.color, 1, 'center');
        drawPixelText(ctx, `${gTypeInfo.label} - STAMINA:${Math.round((sel.dna.stamina ?? 0.45) * 100)}% MAX HAY:${sel.dna.bloatLimit || 92}%`, 160, 421, '#a79e8c', 1, 'center');

        // Big BREED GOATS Button (requires 1 Buck M + 1 Doe F!)
        const canBreed = gA.id !== gB.id && pairValidSex && !gA.dead && !gB.dead && gA.growth >= 0.99 && gB.growth >= 0.99 && this.goats.length < MAX_PEN;
        drawPS1Button(ctx, 8, 444, W - 16, 36, pairValidSex ? 'BREED GOATS (M + F)' : 'NEED 1 BUCK (M) & 1 DOE (F)', {
            bg: '#8a5919', hi: '#ffd66b', textCol: '#fff7e0', disabled: !canBreed
        });
        this.addHit(8, 444, W - 16, 36, () => this.startBreed());

        drawPixelText(ctx, 'DRAG GOATS OR DRAW WALLS IN THE GRID PEN!', 160, 492, '#998e7a', 1, 'center');
        drawPixelText(ctx, 'BUCKS & DOES AUTO-BREED WHEN PENNED TOGETHER', 160, 504, '#7d7464', 1, 'center');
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
    // STOREFRONT TAB (Multiple Customer Orders + 8 Farmstead Tonics)
    // =========================================================================
    renderShopTab(ctx, sel) {
        drawPixelText(ctx, 'LIVESTOCK ORDERS (TAP TO SELL SELECTED)', 8, 276, '#e6c982');
        drawPS1Button(ctx, 256, 273, 56, 14, 'NEW', { bg: '#362d24', hi: '#8a7964' });
        this.addHit(256, 273, 56, 14, () => {
            this.orders = [this.rollOrder(), this.rollOrder()];
            this.audio.playClick();
        });

        const baseVal = getGoatValue(sel);
        this.orders.forEach((ord, idx) => {
            const ox = 8 + idx * 154;
            const oy = 290;
            const ow = 150, oh = 64;
            const matched = ord.match(sel);
            const offer = matched ? Math.round(baseVal * (1 + ord.bonus)) : baseVal;

            drawPS1Box(ctx, ox, oy, ow, oh, matched ? '#223827' : '#1b1612', this.activeOrderIdx === idx ? '#ffd66b' : (matched ? '#78d4a2' : '#6e5e4d'));
            drawPixelText(ctx, ord.who, ox + 6, oy + 6, '#ffd66b');
            drawPixelText(ctx, ord.req, ox + 6, oy + 18, matched ? '#78d4a2' : '#d8ceb4');
            this.addHit(ox, oy, ow, 32, () => {
                this.activeOrderIdx = idx;
                this.npcTalkTimer = 2.4;
                this.audio.playClick();
            });
            drawPS1Button(ctx, ox + 6, oy + 34, ow - 12, 23, matched ? `SELL ${offer}G!` : `SELL ${offer}G`, {
                bg: matched ? '#2c5434' : '#4f351c',
                hi: matched ? '#82e09b' : '#e6c982',
                disabled: this.goats.length <= 2
            });
            this.addHit(ox + 6, oy + 34, ow - 12, 23, () => this.sellToOrder(idx));
        });

        // Farmstead Supplies (2 pages of 4 items)
        drawPixelText(ctx, 'FARMSTEAD SUPPLIES', 8, 362, '#e6c982');
        drawPS1Button(ctx, 206, 358, 50, 16, 'PG 1', { active: this.shopPage === 0 });
        this.addHit(206, 358, 50, 16, () => { this.shopPage = 0; this.audio.playClick(); });
        drawPS1Button(ctx, 260, 358, 52, 16, 'PG 2', { active: this.shopPage === 1 });
        this.addHit(260, 358, 52, 16, () => { this.shopPage = 1; this.audio.playClick(); });

        const pageItems = TONICS.slice(this.shopPage * 4, this.shopPage * 4 + 4);
        pageItems.forEach((s, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const bx = 8 + col * 154;
            const by = 378 + row * 66;
            const bw = 150, bh = 62;
            const owned = this.inventory[s.id] || 0;
            const canBuy = this.coins >= s.price;

            drawPS1Box(ctx, bx, by, bw, bh, canBuy ? '#29221c' : '#1a1613', canBuy ? s.color : '#42382e');
            drawPixelText(ctx, s.name, bx + 6, by + 6, s.color);
            drawPixelText(ctx, `X${owned}`, bx + bw - 6, by + 6, '#cfc4a4', 1, 'right');
            drawPixelText(ctx, s.desc.slice(0, 22), bx + 6, by + 19, '#b5aa95');
            drawPS1Button(ctx, bx + 6, by + 34, bw - 12, 21, `BUY ${s.price}G`, {
                bg: canBuy ? '#4a3820' : '#201c18',
                hi: canBuy ? '#ffd66b' : '#42382e',
                disabled: !canBuy
            });
            this.addHit(bx, by, bw, bh, () => this.buyTonic(s));
        });
    }

    renderDnaTab(ctx, sel) {
        const totalTraits = Object.keys(GOAT_TYPES).length + MUTATION_TYPES.length + HORN_TYPES.length + COAT_TYPES.length + COLLAR_TYPES.length + ORBITER_TYPES.length + SILHOUETTES.length;
        drawPS1Button(ctx, 8, 274, 148, 18, 'GOAT GENOME', { active: this.dnaSubTab === 'genome' });
        this.addHit(8, 274, 148, 18, () => { this.dnaSubTab = 'genome'; this.audio.playClick(); });
        drawPS1Button(ctx, 162, 274, 150, 18, `LOG ${this.discovered.size}/${totalTraits}`, { active: this.dnaSubTab === 'log', hi: '#ffd66b' });
        this.addHit(162, 274, 150, 18, () => { this.dnaSubTab = 'log'; this.audio.playClick(); });

        if (this.dnaSubTab === 'log') {
            this.renderHerdLog(ctx);
            return;
        }

        const d = sel.dna;
        const weird = getWeirdnessScore(d);
        const gt = GOAT_TYPES[d.goatType] || GOAT_TYPES.dairy;
        const gs = GENDERS[d.gender] || GENDERS.doe;
        drawPixelText(ctx, `${sel.name} (W:${weird})`, 10, 296, '#e6c982');
        drawPixelText(ctx, `${gs.label} ${gt.label} / ${(d.silhouette || 'standard').toUpperCase()}`, 10, 307, gs.color);

        const pairs = [
            ['GENDER', gs.label],
            ['MUTATION', (d.mutation || 'none').replace('_', ' ').slice(0, 8)],
            ['STAMINA', `${Math.round((d.stamina ?? 0.45) * 100)}%`],
            ['MAX HAY', `${d.bloatLimit || 92}%`],
            ['BODY LEN', d.bodyLen.toFixed(2)],
            ['LEG HGT', d.legHeight.toFixed(2)],
            ['NECK LEN', d.neckLen.toFixed(2)],
            ['BEARD', d.beardLen.toFixed(2)],
            ['FLOAT', d.floatingGap > 0.03 ? d.floatingGap.toFixed(2) : 'NONE'],
            ['COAT', d.coatType.slice(0, 8)],
            ['COAT HUE', `${Math.round(d.coatHue)}`],
            ['PATTERN', `${Math.round(d.patternAmt * 100)}%`],
            ['HORNS', d.hornType.replace('_', ' ').slice(0, 8)],
            ['HORN LEN', d.hornLen.toFixed(2)],
            ['GLOW', `${Math.round(d.hornGlow * 100)}%`],
            ['CHROMA', `${Math.round(d.chromaticShift * 100)}%`],
            ['ORBITER', d.orbiter.replace('_', ' ').slice(0, 8)],
            ['COLLAR', d.collarType.replace('_', ' ').slice(0, 8)]
        ];

        pairs.forEach(([k, v], idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const x = 8 + col * 154;
            const y = 320 + row * 21;
            drawPS1Box(ctx, x, y, 150, 19, '#1b1612', '#42382e');
            drawPixelText(ctx, k, x + 5, y + 6, '#998e7a');
            drawPixelText(ctx, String(v), x + 145, y + 6, '#efe7d6', 1, 'right');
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
            drawPixelText(ctx, found ? label.replace('_', ' ') : '???', x + 75, y + 6, found ? '#e6ffd9' : '#63594d', 1, 'center');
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
                ? child.dna.mutation.replace('_', ' ').slice(0, 12)
                : child.dna.hornType.replace('_', ' ').slice(0, 12);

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

        // Peel X boundary: left of peelX is raw skinned meat, right of peelX still has woolly hide
        const peelX = 86 + bg.skinProgress * 176;
        const mut = bg.goat.dna.mutation || 'none';
        const coatCol = bg.coatCol;
        const coatDark = bg.coatDark;

        // Helper to draw hide overlay clipped to unskinned portion (x >= peelX)
        const drawHideOverlay = (rx, ry, rw, rh) => {
            if (bg.skinProgress >= 0.99) return;
            const startX = Math.max(rx, Math.round(peelX));
            const endX = rx + rw;
            if (endX <= startX) return;
            ctx.fillStyle = coatCol;
            ctx.fillRect(startX, ry, endX - startX, rh);
            ctx.fillStyle = coatDark;
            ctx.fillRect(startX, ry + rh - 10, endX - startX, 10);
            // Curled-back leather edge right at peelX while dragging!
            if (bg.skinProgress > 0.02 && startX <= rx + rw && startX >= rx) {
                ctx.fillStyle = '#e8c4a0';
                ctx.fillRect(startX - 3, ry + 1, 4, rh - 2);
                ctx.fillStyle = coatDark;
                ctx.fillRect(startX + 1, ry, 2, rh);
            }
        };

        // -----------------------------------------------------------------
        // PIECE 1: GOAT HEAD & HORNS (detaches & slides left on Cut 2)
        // -----------------------------------------------------------------
        {
            const dx = Math.round(-18 * bg.sepHead);
            const dy = Math.round(10 * bg.sepHead);
            const hx = 64 + dx, hy = 204 + dy;
            // Neck base connecting to shoulder
            ctx.fillStyle = bg.skinProgress >= 0.2 ? '#a62626' : coatDark;
            ctx.fillRect(hx + 28, hy + 10, 16, 30);
            // Horns
            ctx.fillStyle = bg.hornCol;
            ctx.fillRect(hx + 18, hy - 14, 6, 16);
            ctx.fillRect(hx + 22, hy - 20, 10, 7);
            ctx.fillRect(hx + 28, hy - 24, 8, 5);
            // Ear
            ctx.fillStyle = coatDark;
            ctx.fillRect(hx + 22, hy + 2, 10, 6);
            // Skull & Muzzle
            ctx.fillStyle = coatCol;
            ctx.fillRect(hx + 6, hy + 2, 28, 28);
            ctx.fillRect(hx - 4, hy + 14, 14, 16);
            ctx.fillStyle = coatDark;
            ctx.fillRect(hx - 4, hy + 24, 34, 6);
            // Closed X eye & nostril
            ctx.fillStyle = '#1f1612';
            ctx.fillRect(hx + 12, hy + 10, 2, 2);
            ctx.fillRect(hx + 16, hy + 10, 2, 2);
            ctx.fillRect(hx + 14, hy + 12, 2, 2);
            ctx.fillRect(hx + 12, hy + 14, 2, 2);
            ctx.fillRect(hx + 16, hy + 14, 2, 2);
            ctx.fillRect(hx - 1, hy + 19, 3, 2);
            // Beard (or Cthulhu tentacles!)
            if (mut === 'tentacle_beard' || mut === 'void_wings') {
                ctx.fillStyle = '#3c8f78';
                for (let t = 0; t < 3; t++) {
                    const wave = Math.round(Math.sin(this.time * 5 + t) * 2);
                    ctx.fillRect(hx + 2 + t * 5, hy + 30, 3, 14 + wave);
                }
            } else {
                ctx.fillStyle = coatDark;
                ctx.fillRect(hx + 4, hy + 30, 8, 10);
            }
            // Severed neck raw cross-section when beheaded!
            if (bg.sepHead > 0.05) {
                ctx.fillStyle = '#7d1717';
                ctx.fillRect(hx + 41, hy + 11, 6, 28);
                ctx.fillStyle = '#d44242';
                ctx.fillRect(hx + 42, hy + 13, 4, 24);
                ctx.fillStyle = '#f5ecd7';
                ctx.fillRect(hx + 43, hy + 21, 3, 6);
            }
            if (bg.cuts[1].done) {
                drawPixelText(ctx, 'HEAD', hx + 18, hy + 46, '#e6c982', 1, 'center');
            }
        }

        // -----------------------------------------------------------------
        // PIECE 2: FRONT SHOULDER / CHUCK (separates left-down on Cut 3)
        // -----------------------------------------------------------------
        {
            const dx = Math.round(-8 * bg.sepShoulder);
            const dy = Math.round(8 * bg.sepShoulder);
            const sx0 = 108 + dx, sy0 = 204 + dy, sw = 54, sh = 58;
            // Front leg & hoof
            ctx.fillStyle = bg.skinProgress >= 0.4 ? '#b83232' : coatDark;
            ctx.fillRect(sx0 + 14, sy0 + sh - 2, 12, 26);
            ctx.fillStyle = '#241c17';
            ctx.fillRect(sx0 + 13, sy0 + sh + 22, 14, 7);
            // Raw marbled shoulder meat
            ctx.fillStyle = '#8f1e1e';
            ctx.fillRect(sx0, sy0, sw, sh);
            ctx.fillStyle = '#c43b3b';
            ctx.fillRect(sx0 + 3, sy0 + 4, sw - 6, sh - 10);
            // Pale fat marbling & shoulder blade bone
            ctx.fillStyle = '#f0b8ae';
            ctx.fillRect(sx0 + 10, sy0 + 14, 28, 3);
            ctx.fillRect(sx0 + 16, sy0 + 30, 24, 2);
            ctx.fillStyle = '#f2e6cf';
            ctx.fillRect(sx0 + 14, sy0 + 20, 14, 6);
            // Unskinned hide overlay
            drawHideOverlay(sx0, sy0, sw, sh);
            // Exposed bone cross-sections when cut
            if (bg.sepHead > 0.05) {
                ctx.fillStyle = '#751515';
                ctx.fillRect(sx0, sy0 + 10, 5, 32);
                ctx.fillStyle = '#f5ecd7';
                ctx.fillRect(sx0 + 1, sy0 + 21, 3, 6);
            }
            if (bg.sepShoulder > 0.05) {
                ctx.fillStyle = '#751515';
                ctx.fillRect(sx0 + sw - 5, sy0 + 4, 5, sh - 8);
                ctx.fillStyle = '#f5ecd7';
                ctx.fillRect(sx0 + sw - 4, sy0 + 14, 3, 5);
                ctx.fillRect(sx0 + sw - 4, sy0 + 32, 3, 5);
            }
            if (bg.cuts[2].done) {
                drawPixelText(ctx, 'SHOULDER', sx0 + sw / 2, sy0 + sh + 34, '#ffd66b', 1, 'center');
            }
        }

        // -----------------------------------------------------------------
        // PIECE 3: RIB RACK & LOIN (middle cut with exposed white ribs!)
        // -----------------------------------------------------------------
        {
            const dx = 0;
            const dy = Math.round(-6 * bg.sepHaunch);
            const rx0 = 162 + dx, ry0 = 204 + dy, rw = 50, rh = 56;
            // Raw ribcage & loin meat
            ctx.fillStyle = '#8a1b1b';
            ctx.fillRect(rx0, ry0, rw, rh);
            ctx.fillStyle = '#bf3636';
            ctx.fillRect(rx0 + 2, ry0 + 6, rw - 4, rh - 10);
            // Pale top loin fat cap
            ctx.fillStyle = '#f2c8bc';
            ctx.fillRect(rx0 + 2, ry0 + 2, rw - 4, 5);
            // 5 curved white rib bones across the torso!
            for (let r = 0; r < 5; r++) {
                const rbx = rx0 + 6 + r * 9;
                ctx.fillStyle = '#f5ecd7';
                ctx.fillRect(rbx, ry0 + 12, 4, 34);
                ctx.fillStyle = '#d4c3a3';
                ctx.fillRect(rbx + 2, ry0 + 14, 2, 32);
            }
            // Body-eye mutation embedded right in the flank meat!
            if (mut === 'body_eyes' || mut === 'void_wings') {
                for (let e = 0; e < 2; e++) {
                    const ex = rx0 + 12 + e * 22, ey = ry0 + 26;
                    ctx.fillStyle = '#ffd66b';
                    ctx.fillRect(ex - 4, ey - 3, 9, 7);
                    ctx.fillStyle = '#17110d';
                    ctx.fillRect(ex - 1, ey - 2, 3, 5);
                }
            } else if (mut === 'seraph_wings' || mut === 'ophanim_wheels') {
                ctx.fillStyle = '#ffd66b';
                ctx.fillRect(rx0 + 10, ry0 - 6, 30, 5);
                ctx.fillStyle = '#fff5cc';
                ctx.fillRect(rx0 + 14, ry0 - 9, 22, 3);
            }
            // Unskinned hide overlay
            drawHideOverlay(rx0, ry0, rw, rh);
            // Exposed loin bone cross-sections
            if (bg.sepShoulder > 0.05) {
                ctx.fillStyle = '#701313';
                ctx.fillRect(rx0, ry0 + 4, 4, rh - 8);
                ctx.fillStyle = '#f5ecd7';
                ctx.fillRect(rx0 + 1, ry0 + 12, 2, 6);
            }
            if (bg.sepHaunch > 0.05) {
                ctx.fillStyle = '#701313';
                ctx.fillRect(rx0 + rw - 4, ry0 + 4, 4, rh - 8);
                ctx.fillStyle = '#f5ecd7';
                ctx.fillRect(rx0 + rw - 3, ry0 + 14, 2, 6);
            }
            if (bg.cuts[3].done) {
                drawPixelText(ctx, 'RIB RACK', rx0 + rw / 2, ry0 + rh + 12, '#ffd66b', 1, 'center');
            }
        }

        // -----------------------------------------------------------------
        // PIECE 4: HIND HAUNCH / LEG ROAST (separates right on Cut 4)
        // -----------------------------------------------------------------
        {
            const dx = Math.round(14 * bg.sepHaunch);
            const dy = Math.round(6 * bg.sepHaunch);
            const qx0 = 212 + dx, qy0 = 204 + dy, qw = 42, qh = 58;
            // Tail stub
            ctx.fillStyle = bg.skinProgress >= 0.9 ? '#b83232' : coatCol;
            ctx.fillRect(qx0 + qw - 2, qy0 + 6, 9, 6);
            // Hind leg & hoof
            ctx.fillStyle = bg.skinProgress >= 0.85 ? '#b83232' : coatDark;
            ctx.fillRect(qx0 + 18, qy0 + qh - 2, 12, 26);
            ctx.fillStyle = '#241c17';
            ctx.fillRect(qx0 + 17, qy0 + qh + 22, 14, 7);
            // Thick round haunch roast
            ctx.fillStyle = '#8f1d1d';
            ctx.fillRect(qx0, qy0, qw, qh);
            ctx.fillStyle = '#c93f3f';
            ctx.fillRect(qx0 + 3, qy0 + 5, qw - 6, qh - 10);
            ctx.fillStyle = '#f2c8bc';
            ctx.fillRect(qx0 + 4, qy0 + 2, qw - 8, 5);
            // Unskinned hide overlay
            drawHideOverlay(qx0, qy0, qw, qh);
            // Classic bone-in roast cross-section (white femur bone + marrow dot!)
            if (bg.sepHaunch > 0.05) {
                ctx.fillStyle = '#6e1212';
                ctx.fillRect(qx0, qy0 + 6, 8, qh - 12);
                ctx.fillStyle = '#d94545';
                ctx.fillRect(qx0 + 1, qy0 + 10, 6, qh - 20);
                ctx.fillStyle = '#fff5e0';
                ctx.fillRect(qx0 + 2, qy0 + 24, 5, 8);
                ctx.fillStyle = '#701313';
                ctx.fillRect(qx0 + 4, qy0 + 27, 2, 2);
            }
            if (bg.cuts[3].done) {
                drawPixelText(ctx, 'HAUNCH', qx0 + qw / 2, qy0 + qh + 34, '#ffd66b', 1, 'center');
            }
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

        // Draw chop & peel particles
        for (const p of bg.particles) {
            ctx.fillStyle = p.col;
            ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3);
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
            drawPS1Box(ctx, 28, 366, 264, 34, '#1b1612', '#ffd66b');
            drawPixelText(ctx, `MEAT & HIDE: +${bg.yieldInfo.gold}G`, W / 2, 372, '#ffd66b', 1, 'center');
            drawPixelText(ctx, `BONUS: ${bg.yieldInfo.bonusLabel}`, W / 2, 386, '#78d4a2', 1, 'center');

            drawPS1Button(ctx, 64, 406, 192, 28, `COLLECT +${bg.yieldInfo.gold}G`, { bg: '#2c5434', hi: '#82e09b', textCol: '#fff7e0' });
            this.addHit(64, 406, 192, 28, () => this.collectButcherReward());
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
