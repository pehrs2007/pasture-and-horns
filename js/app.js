// PASTURE & HORNS — Unified PS1 Canvas Pasture, Wooden Goat Pen, Adjacency & Barn Storefront
import {
    createStarterGoats, breedGoats, getTier, getWeirdnessScore,
    getGoatValue, GOAT_TYPES, TONICS,
    COAT_TYPES, HORN_TYPES, COLLAR_TYPES, ORBITER_TYPES, SILHOUETTES
} from './genetics.js';
import { PS1Renderer, applyPS1PostProcess } from './ps1renderer.js';
import { drawPixelText, drawPS1Box, drawPS1Button } from './pixelfont.js';
import { CozyAudio } from './cozyaudio.js';

const W = 320;
const H = 520;
const SAVE_KEY = 'pasture_horns_ps1_v1';
const COLS = 4;
const ROWS = 3;
const MAX_PEN = COLS * ROWS;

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
        who: 'WIND WITCH', req: 'RAM BREEDER (+65%)', bonus: 0.65,
        match: (g) => !g.dead && g.dna.goatType === 'ram',
        npc: { hat: 'witch', hatCol: [48, 84, 92], robe: [54, 104, 112], trim: [145, 224, 232] }
    },
    {
        who: 'NIGHT HERDER', req: 'GLOW HORNS (+60%)', bonus: 0.60,
        match: (g) => !g.dead && (g.dna.hornGlow > 0.25 || g.dna.hornType === 'lantern'),
        npc: { hat: 'hood', hatCol: [42, 48, 56], robe: [38, 44, 52], trim: [108, 212, 158], glowEyes: [120, 245, 168] }
    },
    {
        who: 'THE WATCHER', req: 'THIRD EYE (+85%)', bonus: 0.85,
        match: (g) => !g.dead && g.dna.hornType === 'third_eye',
        npc: { hat: 'hood', hatCol: [124, 38, 54], robe: [94, 28, 44], trim: [242, 178, 92], glowEyes: [255, 210, 96] }
    },
    {
        who: 'STARGAZER', req: 'ASTRAL/ORBIT (+80%)', bonus: 0.80,
        match: (g) => !g.dead && (g.dna.orbiter !== 'none' || g.dna.floatingGap > 0.04),
        npc: { hat: 'wizard', hatCol: [56, 46, 118], robe: [48, 40, 104], trim: [245, 208, 96], beard: [215, 220, 235] }
    },
    {
        who: 'ROYAL HERDER', req: 'RARE BELL (+65%)', bonus: 0.65,
        match: (g) => !g.dead && ['floral_wreath', 'crystal_charm', 'floating_rune'].includes(g.dna.collarType),
        npc: { hat: 'crown', robe: [138, 42, 74], trim: [242, 204, 56] }
    },
    {
        who: 'DR. WALTER', req: 'GEN 2+ ADULT (+45%)', bonus: 0.45,
        match: (g) => !g.dead && g.gen >= 2 && g.growth >= 0.99,
        npc: { hat: 'scientist', robe: [212, 214, 210], shirt: [158, 174, 184], trim: [156, 38, 38], hair: [204, 202, 198], glasses: true }
    },
    {
        who: 'THE BRIEFCASE', req: 'WEIRDNESS 50+ (+75%)', bonus: 0.75,
        match: (g) => !g.dead && getWeirdnessScore(g.dna) >= 50,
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
        this.penMode = 'inspect';  // 'inspect' | 'care' | 'pickA' | 'pickB' | 'move'
        this.dnaSubTab = 'genome'; // 'genome' | 'log'
        this.logPage = 0;
        this.moveSourceSlot = -1;
        this.shopPage = 0;
        this.discovered = new Set();

        this.goats = [];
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
        this.hitboxes = [];

        this.rotY = 0.65;
        this.tiltX = 0.20;
        this.autoSpin = true;
        this.time = 0;
        this.lastFrame = performance.now();
        this.hayCooldown = 0;
        this.toast = '';
        this.toastTimer = 0;
        this.hayParticles = [];

        this.loadState();
        this.ensureDistinctParents();
        for (const g of this.goats) this.registerDiscoveries(g, true);
        this.orders = [this.rollOrder(), this.rollOrder()];
        this.bindPointer();
        requestAnimationFrame((t) => this.loop(t));
    }

    defaultInventory() {
        return {
            tin_cans: 2,
            growth_milk: 1,
            wild_clover: 1,
            fey_salt: 1,
            ocular_curd: 0,
            astral_oats: 0,
            prism_fleece: 0,
            relic_bell: 0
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
                    this.ensureSlots();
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
        this.ensureSlots();
        this.selectedId = this.goats[0].id;
        this.parentAId = this.goats[0].id;
        this.parentBId = this.goats[1].id;
    }

    ensureDistinctParents() {
        if (this.goats.length < 2) return;
        if (!this.goats.some(g => g.id === this.parentAId)) this.parentAId = this.goats[0].id;
        if (!this.goats.some(g => g.id === this.parentBId) || this.parentBId === this.parentAId) {
            const other = this.goats.find(g => g.id !== this.parentAId);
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

    findFreeSlot(nearSlot = -1) {
        const used = new Set(this.goats.map(g => g.slot));
        if (nearSlot >= 0) {
            for (const s of this.getAdjacentSlots(nearSlot)) {
                if (!used.has(s)) return s;
            }
        }
        for (let s = 0; s < MAX_PEN; s++) if (!used.has(s)) return s;
        return -1;
    }

    getGoatAtSlot(slot) {
        return this.goats.find(g => g.slot === slot) || null;
    }

    getAdjacentSlots(slot) {
        const c = slot % COLS, r = Math.floor(slot / COLS);
        const res = [];
        if (c > 0) res.push(slot - 1);
        if (c < COLS - 1) res.push(slot + 1);
        if (r > 0) res.push(slot - COLS);
        if (r < ROWS - 1) res.push(slot + COLS);
        return res;
    }

    getAdjacencyBonuses(goat) {
        const neighbors = this.getAdjacentSlots(goat.slot)
            .map(s => this.getGoatAtSlot(s))
            .filter(n => n && !n.dead);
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
    // POINTER / TOUCH INPUT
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

        this.canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            this.audio.unlock();
            const pt = this.canvasCoords(e);
            downX = lastX = pt.x;
            downY = lastY = pt.y;
            this.canvas.setPointerCapture(e.pointerId);
            if (!this.pendingKids && !this.confirmRestart && pt.y >= 22 && pt.y <= 246) {
                draggingStage = true;
                this.autoSpin = false;
            }
        });

        this.canvas.addEventListener('pointermove', (e) => {
            if (!draggingStage) return;
            const pt = this.canvasCoords(e);
            this.rotY += (pt.x - lastX) * 0.024;
            this.tiltX = Math.max(-0.22, Math.min(0.85, this.tiltX + (pt.y - lastY) * 0.015));
            lastX = pt.x; lastY = pt.y;
        });

        const endPointer = (e) => {
            const pt = this.canvasCoords(e);
            const moved = Math.hypot(pt.x - downX, pt.y - downY);
            draggingStage = false;
            if (moved < 8) {
                for (let i = this.hitboxes.length - 1; i >= 0; i--) {
                    const hb = this.hitboxes[i];
                    if (pt.x >= hb.x && pt.x <= hb.x + hb.w && pt.y >= hb.y && pt.y <= hb.y + hb.h) {
                        hb.fn();
                        break;
                    }
                }
            }
        };
        this.canvas.addEventListener('pointerup', endPointer);
        this.canvas.addEventListener('pointercancel', () => { draggingStage = false; });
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

    startBreed() {
        if (this.goats.length >= MAX_PEN) {
            this.showToast('PEN FULL (12/12) - SELL IN SHOP');
            return;
        }
        const gA = this.getGoat(this.parentAId);
        const gB = this.getGoat(this.parentBId);
        if (gA.id === gB.id) { this.showToast('PARENTS A & B MUST BE DIFFERENT!'); return; }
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

    pickKid(child) {
        const slot = this.findFreeSlot();
        if (slot < 0) { this.showToast('PEN FULL!'); return; }
        child.slot = slot;
        child.growth = 0.08;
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
        this.moveSourceSlot = -1;
        this.shopPage = 0;
        this.discovered = new Set();

        this.goats = createStarterGoats();
        this.ensureSlots();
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
        this.rotY = 0.65;
        this.tiltX = 0.20;
        this.autoSpin = true;
        this.hayCooldown = 0;
        this.hayParticles = [];

        this.audio.playClick();
        this.showToast('STARTED FRESH FROM SCRATCH!');
        this.saveState();
    }

    // =========================================================================
    // SIMULATION LOOP (Cozy Intervals: Hay, Bloat, Billy Treats, Pen Adjacency!)
    // =========================================================================
    loop(now) {
        const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
        this.lastFrame = now;
        this.time += dt;

        for (const g of this.goats) {
            if (g.dead) continue;
            const adj = this.getAdjacencyBonuses(g);

            // 1. Hay fullness drains slowly over cozy intervals
            const stamina = g.dna.stamina ?? 0.45;
            const drainRate = 0.08 + (1.0 - stamina) * 0.17;
            g.fullness = Math.max(0, (g.fullness ?? 65) - drainRate * dt);

            // 2. Billy goat snacks (auto-fed if penned next to a Clover goat!)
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

            // 4. Growth (requires fullness >= 14, boosted +60% by adjacent Shepherd!)
            if (g.growth < 1.0 && g.fullness >= 14 && !bloated) {
                const dur = g.growDuration || 16;
                const mult = adj.growthBoost ? 1.6 : 1.0;
                g.growth = Math.min(1.0, g.growth + (dt / dur) * mult);
            }

            // 5. Ram Adjacency Bonus: occasionally hops fence to sire a free kid in an adjacent empty stall!
            if (g.dna.goatType === 'ram' && g.growth >= 0.99 && this.goats.length < MAX_PEN) {
                g.breedTimer = (g.breedTimer || 0) + dt;
                if (g.breedTimer > 28) {
                    g.breedTimer = 0;
                    const mate = adj.neighbors.find(n => n.growth >= 0.99);
                    const freeSlot = this.findFreeSlot(g.slot);
                    if (mate && freeSlot >= 0) {
                        const child = breedGoats(g, mate, null);
                        child.slot = freeSlot;
                        this.goats.push(child);
                        this.audio.playBreed(child.gen);
                        this.showToast(`FENCE HOP! ${child.name} BORN!`);
                        this.registerDiscoveries(child, false);
                        this.saveState();
                    }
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
        if (this.autoSpin && !this.pendingKids) this.rotY += dt * 0.34;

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

        // Goat Nameplate & Archetype Badge
        const tier = getTier(sel.gen);
        const gtype = GOAT_TYPES[sel.dna.goatType] || GOAT_TYPES.dairy;
        drawPixelText(ctx, sel.dead ? `${sel.name} (GONE)` : sel.name, 8, 27, sel.dead ? '#e86a6a' : '#fff7e0');
        drawPixelText(ctx, `${gtype.label} - ${sel.latin}`, 8, 37, gtype.color);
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
                this.moveSourceSlot = -1;
                this.audio.playClick();
            });
        });

        // 4. BOTTOM PANEL (y: 270..520)
        drawPS1Box(ctx, 0, 270, W, H - 270, '#221c17', '#5c4e40', '#0f0c09');

        if (this.tab === 'barn') this.renderBarnTab(ctx, sel);
        else if (this.tab === 'pen') this.renderPenTab(ctx);
        else if (this.tab === 'shop') this.renderShopTab(ctx, sel);
        else if (this.tab === 'dna') this.renderDnaTab(ctx, sel);

        // 5. KIDS & RESTART MODALS
        if (this.pendingKids) this.renderKidsModal(ctx);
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
        // Row 1: Care Buttons (y: 278..304)
        if (sel.dead) {
            drawPS1Button(ctx, 8, 278, W - 16, 26, 'CLEAR EMPTY PEN STALL', { bg: '#5c2424', hi: '#e86a6a' });
            this.addHit(8, 278, W - 16, 26, () => this.clearDeadGoat());
        } else {
            drawPS1Button(ctx, 8, 278, 72, 26, 'FEED HAY', { bg: '#3e4722', hi: '#c9d96e' });
            this.addHit(8, 278, 72, 26, () => this.feedHaySelected());

            if (sel.dna.goatType === 'billy') {
                const cans = this.inventory.tin_cans || 0;
                drawPS1Button(ctx, 84, 278, 76, 26, `CANS X${cans}`, { bg: '#4f2929', hi: '#e88b6a', disabled: cans <= 0 });
                this.addHit(84, 278, 76, 26, () => this.feedTreatsSelected());
            } else {
                const adj = this.getAdjacencyBonuses(sel);
                const bonusTxt = adj.growthBoost ? '+SPD' : (adj.calmsBilly ? 'CLOVER' : 'NO ADJ');
                drawPS1Box(ctx, 84, 278, 76, 26, '#1b1612', adj.growthBoost ? '#78d4a2' : '#42382e');
                drawPixelText(ctx, bonusTxt, 122, 288, adj.growthBoost ? '#78d4a2' : '#857b6a', 1, 'center');
            }

            const milkCount = this.inventory.growth_milk || 0;
            drawPS1Button(ctx, 164, 278, 86, 26, `MILK X${milkCount}`, {
                bg: '#24402d', hi: '#78d4a2', disabled: milkCount <= 0 || sel.growth >= 0.99
            });
            this.addHit(164, 278, 86, 26, () => this.useGrowthMilk());

            drawPS1Button(ctx, 254, 278, 58, 26, sel.locked ? '*LOCK' : 'LOCK', {
                bg: sel.locked ? '#5c491e' : '#2b241d',
                hi: sel.locked ? '#ffd66b' : '#6e5e4d',
                textCol: sel.locked ? '#ffd66b' : '#bfb49d'
            });
            this.addHit(254, 278, 58, 26, () => {
                sel.locked = !sel.locked;
                this.audio.playClick();
                this.showToast(sel.locked ? 'LOCKED (PROTECTED FROM SALE)' : 'UNLOCKED');
                this.saveState();
            });
        }

        // Row 2: Breeding Pairing Table (tap Parent A or B to pick directly from the Pen!)
        drawPS1Box(ctx, 8, 310, W - 16, 126, '#1b1612', '#5c4e40');
        drawPixelText(ctx, 'BREEDING PAIR (TAP A OR B TO PICK FROM PEN)', 15, 317, '#e6c982');

        const gA = this.getGoat(this.parentAId);
        const gB = this.getGoat(this.parentBId);

        drawPS1Box(ctx, 15, 330, 136, 40, '#26211a', '#82bf75');
        drawPixelText(ctx, `A: ${gA.name.slice(0, 14)}`, 21, 336, '#a8e09b');
        drawPixelText(ctx, gA.dead ? 'GONE' : (gA.growth >= 0.99 ? `GEN ${gA.gen} READY` : `KID ${Math.floor(gA.growth * 100)}%`), 21, 348, gA.growth >= 0.99 && !gA.dead ? '#d8ceb4' : '#ff94b2');
        drawPixelText(ctx, '[PICK IN PEN]', 21, 359, '#82bf75');
        this.addHit(15, 330, 136, 40, () => {
            this.tab = 'pen';
            this.penMode = 'pickA';
            this.audio.playClick();
            this.showToast('TAP ANY GOAT IN PEN FOR PARENT A');
        });

        drawPixelText(ctx, 'X', 160, 346, '#e6c982', 1, 'center');

        drawPS1Box(ctx, 169, 330, 136, 40, '#26211a', '#cf7ea8');
        drawPixelText(ctx, `B: ${gB.name.slice(0, 14)}`, 175, 336, '#f2a2cc');
        drawPixelText(ctx, gB.dead ? 'GONE' : (gB.growth >= 0.99 ? `GEN ${gB.gen} READY` : `KID ${Math.floor(gB.growth * 100)}%`), 175, 348, gB.growth >= 0.99 && !gB.dead ? '#d8ceb4' : '#ff94b2');
        drawPixelText(ctx, '[PICK IN PEN]', 175, 359, '#cf7ea8');
        this.addHit(169, 330, 136, 40, () => {
            this.tab = 'pen';
            this.penMode = 'pickB';
            this.audio.playClick();
            this.showToast('TAP ANY GOAT IN PEN FOR PARENT B');
        });

        // Tonic Catalyst Selector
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
        drawPixelText(ctx, gTypeInfo.bonus, 160, 408, gTypeInfo.color, 1, 'center');
        drawPixelText(ctx, `STAMINA:${Math.round((sel.dna.stamina ?? 0.45) * 100)}%  MAX HAY:${sel.dna.bloatLimit || 92}%`, 160, 421, '#a79e8c', 1, 'center');

        // Big BREED GOATS Button (y: 444..480)
        const canBreed = gA.id !== gB.id && !gA.dead && !gB.dead && gA.growth >= 0.99 && gB.growth >= 0.99 && this.goats.length < MAX_PEN;
        drawPS1Button(ctx, 8, 444, W - 16, 36, 'BREED GOATS', {
            bg: '#8a5919', hi: '#ffd66b', textCol: '#fff7e0', disabled: !canBreed
        });
        this.addHit(8, 444, W - 16, 36, () => this.startBreed());

        drawPixelText(ctx, 'MOVE GOATS IN THE PEN FOR ADJACENCY BONUSES!', 160, 492, '#998e7a', 1, 'center');
        drawPixelText(ctx, 'CLOVER FEEDS BILLIES - SHEPHERD SPEEDS GROWTH', 160, 504, '#7d7464', 1, 'center');
    }

    // =========================================================================
    // ACTUAL PS1 WOODEN-FENCED GOAT PEN (with Parent Picking & Move/Adjacency!)
    // =========================================================================
    renderPenTab(ctx) {
        // Mode buttons along top of pen (y: 274..294)
        const modes = [
            { id: 'inspect', label: 'VIEW' },
            { id: 'care',    label: 'CARE',  col: '#78d4a2' },
            { id: 'pickA',   label: 'A',     col: '#82bf75' },
            { id: 'pickB',   label: 'B',     col: '#cf7ea8' },
            { id: 'move',    label: 'MOVE',  col: '#ffd66b' }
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
                this.moveSourceSlot = -1;
                this.audio.playClick();
                if (m.id === 'care') this.showToast('TAP GOATS TO QUICK FEED HAY/CANS!');
            });
        });

        // Grassy Goat Pen Pasture Backing (y: 298..514)
        ctx.fillStyle = '#294020';
        ctx.fillRect(10, 298, W - 20, 214);
        // Subtle mowed pasture stripes & dirt border
        for (let s = 0; s < 6; s++) {
            ctx.fillStyle = s % 2 === 0 ? '#2f4a24' : '#263c1e';
            ctx.fillRect(12, 300 + s * 35, W - 24, 35);
        }

        // Top Wooden Fence Rail of the Pen
        ctx.fillStyle = '#855a37';
        ctx.fillRect(6, 296, W - 12, 2);
        ctx.fillStyle = '#634025';
        ctx.fillRect(6, 298, W - 12, 3);
        ctx.fillStyle = '#3b2414';
        ctx.fillRect(6, 301, W - 12, 1);

        // Left & Right Thick Wooden Fence Posts
        ctx.fillStyle = '#5c3c23';
        ctx.fillRect(4, 296, 8, 218);
        ctx.fillRect(W - 12, 296, 8, 218);
        ctx.fillStyle = '#855a37';
        ctx.fillRect(5, 296, 2, 218);
        ctx.fillRect(W - 11, 296, 2, 218);

        const rowH = 70;
        const cellW = 72;

        for (let r = 0; r < ROWS; r++) {
            const fenceY = 298 + (r + 1) * rowH - 8;

            // Render 4 paddock stalls inside this row of the Pen!
            for (let c = 0; c < COLS; c++) {
                const slot = r * COLS + c;
                const x = 14 + c * (cellW + 2);
                const y = 302 + r * rowH;
                const g = this.getGoatAtSlot(slot);

                // Subtle wooden divider rail between adjacent stalls
                if (c > 0) {
                    ctx.fillStyle = '#4f331d';
                    ctx.fillRect(x - 2, y + 6, 2, rowH - 16);
                }

                // Grassy paddock floor & little straw/clover flecks for empty stalls
                if (!g) {
                    ctx.fillStyle = '#36542a';
                    ctx.fillRect(x + 2, y + 2, cellW - 4, rowH - 12);
                    ctx.fillStyle = '#4e753c';
                    ctx.fillRect(x + 12 + (slot * 7) % 30, y + 18 + (slot * 11) % 24, 2, 3);
                    ctx.fillRect(x + 36 + (slot * 5) % 22, y + 28 + (slot * 9) % 18, 2, 3);
                }

                const isMoveSrc = this.penMode === 'move' && this.moveSourceSlot === slot;
                if (isMoveSrc) {
                    ctx.fillStyle = 'rgba(255, 214, 107, 0.25)';
                    ctx.fillRect(x, y, cellW, rowH - 10);
                }

                if (g) {
                    const isSel = g.id === this.selectedId;
                    if (isSel) {
                        ctx.strokeStyle = '#ffd66b';
                        ctx.strokeRect(x + 0.5, y + 0.5, cellW - 1, rowH - 11);
                    }
                    // Render mini 3D goat standing on grass inside the pen stall!
                    this.renderer.renderInViewport(g, 0.65 + slot * 0.4, 0.20, this.time, x + 2, y + 2, cellW - 4, 52, { isThumb: true });

                    // Status badges on goat
                    drawPixelText(ctx, `G${g.gen}`, x + 4, y + 4, '#ffd66b');
                    if (g.locked) drawPixelText(ctx, '*', x + 4, y + 13, '#ffd66b');
                    if (g.id === this.parentAId) drawPixelText(ctx, 'A', x + cellW - 10, y + 4, '#82bf75');
                    if (g.id === this.parentBId) drawPixelText(ctx, 'B', x + cellW - 10, y + 13, '#f2a2cc');

                    // Care / Adjacency alert badge
                    const adj = this.getAdjacencyBonuses(g);
                    if (g.dead) {
                        drawPixelText(ctx, 'GONE', x + cellW / 2, y + 44, '#ff6b6b', 1, 'center');
                    } else if (g.fullness > (g.dna.bloatLimit || 92)) {
                        drawPixelText(ctx, 'BLOAT', x + cellW / 2, y + 44, '#ff6b6b', 1, 'center');
                    } else if (g.fullness < 18) {
                        drawPixelText(ctx, 'HAY!', x + cellW / 2, y + 44, '#e6a86a', 1, 'center');
                    } else if (g.dna.goatType === 'billy' && (g.treats ?? 80) < 20) {
                        drawPixelText(ctx, 'CANS', x + cellW / 2, y + 44, '#e88b6a', 1, 'center');
                    } else if (adj.growthBoost) {
                        drawPixelText(ctx, '+SPD', x + 4, y + 44, '#78d4a2');
                    } else if (g.dna.goatType === 'clover') {
                        drawPixelText(ctx, 'CLV', x + 4, y + 44, '#ffd66b');
                    } else if (g.dna.goatType === 'shepherd') {
                        drawPixelText(ctx, 'SHP', x + 4, y + 44, '#c98aff');
                    } else if (g.dna.goatType === 'ram') {
                        drawPixelText(ctx, 'RAM', x + 4, y + 44, '#78d4e8');
                    }

                    // Tiny growth bar if still a kid
                    if (!g.dead && g.growth < 0.99) {
                        ctx.fillStyle = '#120e0a';
                        ctx.fillRect(x + 6, y + 53, cellW - 12, 4);
                        ctx.fillStyle = '#5eb878';
                        ctx.fillRect(x + 7, y + 54, Math.floor((cellW - 14) * g.growth), 2);
                    }
                } else if (this.penMode === 'move' && this.moveSourceSlot >= 0) {
                    drawPixelText(ctx, 'PLACE', x + cellW / 2, y + 26, '#ffd66b', 1, 'center');
                }

                // Hitbox for stall
                this.addHit(x, y, cellW, rowH - 8, () => this.onPenSlotTap(slot));
            }

            // Wooden Paddock Fence Rail with Vertical Fence Posts across the Pen!
            ctx.fillStyle = '#8c603a';
            ctx.fillRect(10, fenceY, W - 20, 2);
            ctx.fillStyle = '#664226';
            ctx.fillRect(10, fenceY + 2, W - 20, 4);
            ctx.fillStyle = '#3b2414';
            ctx.fillRect(10, fenceY + 6, W - 20, 2);

            // Fence posts at stall corners
            for (let c = 0; c <= COLS; c++) {
                const px = 11 + c * (cellW + 2);
                ctx.fillStyle = '#52341d';
                ctx.fillRect(px, fenceY - 3, 5, 11);
                ctx.fillStyle = '#996b42';
                ctx.fillRect(px + 1, fenceY - 2, 2, 9);
            }
        }

        // Living Adjacency Visuals across the Wooden Pen!
        const slotCenter = (s) => ({
            x: 14 + (s % COLS) * (cellW + 2) + cellW / 2,
            y: 302 + Math.floor(s / COLS) * rowH + 34
        });
        for (const g of this.goats) {
            if (g.dead) continue;
            const c0 = slotCenter(g.slot);
            const adjSlots = this.getAdjacentSlots(g.slot);
            if (g.dna.goatType === 'shepherd') {
                // Warm lavender/green nurture sparks drifting across the fence to neighbors!
                ctx.fillStyle = Math.sin(this.time * 4) > 0 ? '#c98aff' : '#78d4a2';
                for (const ns of adjSlots) {
                    const n = this.getGoatAtSlot(ns);
                    if (!n || n.dead) continue;
                    const c1 = slotCenter(ns);
                    for (let k = 1; k <= 5; k++) {
                        const t = k / 6;
                        const rx = Math.round(c0.x + (c1.x - c0.x) * t);
                        const ry = Math.round(c0.y + (c1.y - c0.y) * t + 14 + Math.sin(this.time * 3 + k) * 2);
                        ctx.fillRect(rx, ry, 2, 2);
                    }
                }
            } else if (g.dna.goatType === 'clover') {
                // Animated clover blossoms drifting from Clover goat -> adjacent Billy goat!
                for (const ns of adjSlots) {
                    const n = this.getGoatAtSlot(ns);
                    if (!n || n.dead || n.dna.goatType !== 'billy') continue;
                    const c1 = slotCenter(ns);
                    const prog = (this.time * 0.75 + g.slot * 0.3) % 1;
                    const fx = Math.round(c0.x + (c1.x - c0.x) * prog);
                    const fy = Math.round(c0.y + (c1.y - c0.y) * prog - Math.sin(prog * Math.PI) * 14);
                    ctx.fillStyle = '#78d4a2';
                    ctx.fillRect(fx, fy, 3, 3);
                    ctx.fillStyle = '#ffd66b';
                    ctx.fillRect(fx + 1, fy - 1, 1, 1);
                }
            } else if (g.dna.goatType === 'ram') {
                // Drifting golden sparks around Ram goat!
                ctx.fillStyle = '#ffd66b';
                for (let m = 0; m < 3; m++) {
                    const a = this.time * 1.8 + m * 2.1 + g.slot;
                    ctx.fillRect(Math.round(c0.x + Math.cos(a) * 22), Math.round(c0.y + Math.sin(a) * 14), 2, 2);
                }
            }
        }
    }

    onPenSlotTap(slot) {
        const g = this.getGoatAtSlot(slot);
        if (this.penMode === 'care') {
            if (!g) return;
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
        if (this.penMode === 'move') {
            if (this.moveSourceSlot < 0) {
                if (!g) return;
                this.moveSourceSlot = slot;
                this.audio.playClick();
                this.showToast('TAP DESTINATION PEN STALL');
            } else {
                const srcGoat = this.getGoatAtSlot(this.moveSourceSlot);
                if (srcGoat) {
                    if (g) g.slot = this.moveSourceSlot;
                    srcGoat.slot = slot;
                    this.audio.playGoatSelect();
                    this.showToast('MOVED GOAT IN PEN!');
                    this.saveState();
                }
                this.moveSourceSlot = -1;
            }
            return;
        }

        if (!g) return;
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
        const totalTraits = Object.keys(GOAT_TYPES).length + HORN_TYPES.length + COAT_TYPES.length + COLLAR_TYPES.length + ORBITER_TYPES.length + SILHOUETTES.length;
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
        drawPixelText(ctx, `${sel.name} (W:${weird})`, 10, 296, '#e6c982');
        drawPixelText(ctx, `${gt.label} / ${(d.silhouette || 'standard').toUpperCase()}`, 10, 307, gt.color);

        const pairs = [
            ['STAMINA', `${Math.round((d.stamina ?? 0.45) * 100)}%`],
            ['MAX HAY', `${d.bloatLimit || 92}%`],
            ['BODY LEN', d.bodyLen.toFixed(2)],
            ['LEG HGT', d.legHeight.toFixed(2)],
            ['NECK LEN', d.neckLen.toFixed(2)],
            ['BEARD', d.beardLen.toFixed(2)],
            ['EAR LEN', d.earLength.toFixed(2)],
            ['EAR DRP', d.earDroop.toFixed(2)],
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
            { title: 'HORNS & ODDITIES',        prefix: 'horn:', list: HORN_TYPES },
            { title: 'COATS & PATTERNS',        prefix: 'coat:', list: COAT_TYPES },
            { title: 'COLLARS, AURAS & BODIES', prefix: 'collar:', list: COLLAR_TYPES, extra: [
                ...ORBITER_TYPES.map(o => ['orb:' + o, o]),
                ...SILHOUETTES.map(s => ['sil:' + s, s])
            ] }
        ];
        const cat = categories[this.logPage % categories.length];
        drawPixelText(ctx, cat.title, 10, 298, '#ffd66b');
        drawPS1Button(ctx, 242, 294, 70, 16, `PG ${this.logPage + 1}/4`, { active: true });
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

            drawPS1Box(ctx, cx, cy, cw, ch, '#1b1612', tier.color);
            this.renderer.renderInViewport(
                { ...child, growth: 1.0 }, this.time * 0.9 + i, 0.22, this.time,
                cx + 4, cy + 4, cw - 8, 96, { isThumb: true }
            );
            drawPixelText(ctx, child.name.split(' ')[0].slice(0, 12), cx + cw / 2, cy + 106, tier.color, 1, 'center');
            drawPixelText(ctx, (child.name.split(' ')[1] || '').slice(0, 12), cx + cw / 2, cy + 117, '#fff7e0', 1, 'center');
            drawPixelText(ctx, gt.label, cx + cw / 2, cy + 132, gt.color, 1, 'center');
            drawPixelText(ctx, child.dna.hornType.replace('_', ' ').slice(0, 12), cx + cw / 2, cy + 144, '#bfb49d', 1, 'center');
            drawPixelText(ctx, `W:${getWeirdnessScore(child.dna)}`, cx + cw / 2, cy + 157, '#ffd66b', 1, 'center');

            this.addHit(cx, cy, cw, ch, () => this.pickKid(child));
        });

        drawPS1Button(ctx, 100, 348, 120, 24, 'CANCEL', { bg: '#472525', hi: '#a85252' });
        this.addHit(100, 348, 120, 24, () => { this.pendingKids = null; this.audio.playClick(); });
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
