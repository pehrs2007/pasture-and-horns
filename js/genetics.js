// PASTURE & HORNS — 30+ Parameter Procedural Goat Genetics, Archetypes, Care & Tonics

export const COAT_TYPES = ['short', 'shaggy', 'spotted', 'belted', 'angora', 'striped', 'crystal', 'nebula'];
export const HORN_TYPES = ['none', 'nub', 'curved', 'spiral', 'antler', 'crown', 'lantern', 'third_eye', 'crystal_spire', 'halo_horns', 'ram_curl'];
export const COLLAR_TYPES = ['rope', 'brass_bell', 'leather', 'floral_wreath', 'crystal_charm', 'floating_rune'];
export const ORBITER_TYPES = ['none', 'hay_motes', 'butterflies', 'clover_sparks', 'mini_moons', 'halo_rings'];
export const SILHOUETTES = ['standard', 'pygmy', 'longneck'];

// Distinct gameplay archetypes (not just rarities!)
export const GOAT_TYPES = {
    dairy:    { label: 'DAIRY',    color: '#82bf75', bonus: 'BALANCED CARE' },
    mountain: { label: 'MOUNTAIN', color: '#6ec4a8', bonus: 'HARDY / HATES OVERFEEDING' },
    billy:    { label: 'BILLY',    color: '#e86a6a', bonus: 'EATS TIN CANS! HIGH VALUE' },
    clover:   { label: 'CLOVER',   color: '#ffd66b', bonus: 'ADJ: FEEDS & CALMS BILLIES' },
    shepherd: { label: 'SHEPHERD', color: '#c98aff', bonus: 'ADJ: +60% GROWTH TO NEIGHBORS' },
    ram:      { label: 'RAM',      color: '#78d4e8', bonus: 'ADJ: AUTO-BREEDS EMPTY PENS' }
};

export const GENDERS = {
    buck: { label: 'BUCK', short: 'M', color: '#78c2ff', bonus: '+25% HORNS / +15% MEAT' },
    doe:  { label: 'DOE',  short: 'F', color: '#ff94c2', bonus: '+18% GROW / +MILK' }
};

export const TIERS = [
    { minGen: 0,  name: 'Barnyard',  color: '#a8c295' },
    { minGen: 2,  name: 'Pastoral',  color: '#78d4a2' },
    { minGen: 4,  name: 'Whimsical', color: '#6ec4e8' },
    { minGen: 6,  name: 'Arcane',    color: '#c98aff' },
    { minGen: 8,  name: 'Surreal',   color: '#ff94b2' },
    { minGen: 10, name: 'Cosmic',    color: '#ffd66b' }
];

// Farmstead Storefront Items (Care, Tonics, Catalysts)
export const TONICS = [
    { id: 'tin_cans',     name: 'TIN CANS',      short: 'CANS',   price: 10, color: '#e88b6a', kind: 'feed',    desc: 'SNACKS FOR BILLY GOATS' },
    { id: 'growth_milk',  name: 'GROWTH MILK',   short: 'MILK',   price: 18, color: '#78d4a2', kind: 'instant', desc: 'INSTANT FULL GROWN' },
    { id: 'wild_clover',  name: 'WILD CLOVER',   short: 'CLOVER', price: 24, color: '#a8e09b', kind: 'cross',   desc: 'BILLY/SHEPHERD/CLOVER' },
    { id: 'fey_salt',     name: 'FEY SALT LICK', short: 'FEY',    price: 30, color: '#6ec4e8', kind: 'cross',   desc: 'GLOW, LANTERNS & RAMS' },
    { id: 'ocular_curd',  name: 'OCULAR CURD',   short: 'OCULAR', price: 44, color: '#ff94b2', kind: 'cross',   desc: 'THIRD EYE & PULSE' },
    { id: 'astral_oats',  name: 'ASTRAL OATS',   short: 'ASTRAL', price: 58, color: '#c98aff', kind: 'cross',   desc: 'FLOAT, MOONS & HALOS' },
    { id: 'prism_fleece', name: 'PRISM FLEECE',  short: 'PRISM',  price: 48, color: '#ffd66b', kind: 'cross',   desc: 'CHROMA COAT & PATTERNS' },
    { id: 'relic_bell',   name: 'RELIC BELL',    short: 'BELL',   price: 36, color: '#e6a86a', kind: 'cross',   desc: 'WREATH, CRYSTAL & RUNE' }
];

let nextGoatId = 1;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export function getTier(gen) {
    let best = TIERS[0];
    for (const t of TIERS) if (gen >= t.minGen) best = t;
    return best;
}

export function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function generateGoatNames(dna) {
    const weird = getWeirdnessScore(dna);
    const adjMundane = ['Barn', 'Meadow', 'Cottage', 'Sweet', 'Humble', 'Clover', 'Hayseed', 'Paddock'];
    const adjPastoral = ['Velvet', 'Spiral', 'Gilded', 'Spotted', 'Alpine', 'Crimson', 'Silver', 'Crag'];
    const adjWhim    = ['Glowing', 'Bleating', 'Moonlit', 'Bouncing', 'Lantern', 'Fey', 'Singing', 'Misty'];
    const adjArcane  = ['Floating', 'Prismatic', 'Staring', 'Runic', 'Crystal', 'Phantom', 'Aether', 'Blinking'];
    const adjCosmic  = ['Eldritch', 'Astral', 'Nebula', 'Infinite', 'Celestial', 'Voidborn', 'Fractal', 'Oracle'];
    const adjPool = weird < 18 ? adjMundane : (weird < 38 ? adjPastoral : (weird < 62 ? adjWhim : (weird < 90 ? adjArcane : adjCosmic)));

    const nounsByType = {
        billy:    ['Billy', 'Gruff', 'Rammer', 'Headbutt', 'Chomper'],
        shepherd: ['Keeper', 'Nanny', 'Matron', 'Herder', 'Guide'],
        clover:   ['Clover', 'Daisy', 'Buttercup', 'Honeykid'],
        ram:      ['Buck', 'Charger', 'Leaper', 'Bighorn'],
        mountain: ['Ibex', 'Chamois', 'Cragkid', 'Pebble', 'Summit']
    };
    const nounsByHorn = {
        none:          ['Nanny', 'Kid', 'Wether', 'Bleater', 'Polled'],
        nub:           ['Pygmy', 'Nubbin', 'Pip', 'Sprout', 'Scruff'],
        curved:        ['Capra', 'Trotter', 'Hoof', 'Beardie'],
        spiral:        ['Markhor', 'Corkscrew', 'Twister', 'Spiralhorn'],
        antler:        ['Staggoat', 'Fawnhorn', 'Bramble', 'Mossbuck'],
        crown:         ['Monarch', 'Regent', 'Sovereign', 'Duke'],
        lantern:       ['Wispgoat', 'Glowhorn', 'Lanternkid', 'Emberhoof'],
        third_eye:     ['Gazer', 'Oculus', 'Seer', 'Watcher'],
        crystal_spire: ['Shardhorn', 'Prismkid', 'Geode', 'Facet'],
        halo_horns:    ['Solaris', 'Seraph', 'Halo-Kid', 'Aurelia'],
        ram_curl:      ['Bighorn', 'Batter', 'Hornbill', 'Titan']
    };

    const nounPool = (dna.goatType !== 'dairy' && Math.random() < 0.65)
        ? (nounsByType[dna.goatType] || nounsByHorn.none)
        : (nounsByHorn[dna.hornType] || nounsByHorn.none);
    const noun = pick(nounPool);
    const adj = pick(adjPool);
    const latPrefix = ['Capra', 'Hircus', 'Ibex', 'Aries', 'Lumi', 'Chroma', 'Oculi', 'Astro', 'Aether'];
    const latSuffix = ['domestica', 'montana', 'vorax', 'trifolium', 'lux', 'mirabilis', 'cosmos', 'oculata'];
    const pIdx = clamp(Math.floor(weird / 15), 0, latPrefix.length - 1);
    return { common: `${adj} ${noun}`, latin: `${latPrefix[pIdx]} ${pick(latSuffix)}` };
}

export function getWeirdnessScore(dna) {
    let score = dna.gen * 6;
    if (dna.floatingGap > 0.04) score += 20;
    if (dna.hornGlow > 0.25) score += 14;
    if (dna.chromaticShift > 0.12) score += 24;
    if (['third_eye', 'halo_horns', 'crystal_spire'].includes(dna.hornType)) score += 20;
    if (['antler', 'lantern', 'ram_curl', 'crown'].includes(dna.hornType)) score += 12;
    if (dna.goatType === 'billy' || dna.goatType === 'ram') score += 10;
    if (dna.orbiter !== 'none') score += 14;
    if (dna.collarType === 'floating_rune' || dna.collarType === 'crystal_charm') score += 16;
    if (dna.coatType === 'crystal' || dna.coatType === 'nebula') score += 14;
    if (dna.hornCurl > 0.65) score += 10;
    return Math.min(999, Math.round(score));
}

export function getGoatValue(goat) {
    if (goat.dead) return 2;
    const w = getWeirdnessScore(goat.dna);
    const maturity = goat.growth >= 0.99 ? 1.0 : 0.35;
    const typeMult = goat.dna.goatType === 'billy' ? 1.35 : (goat.dna.goatType === 'dairy' ? 1.0 : 1.18);
    const genderMult = goat.dna.gender === 'buck' ? 1.06 : 1.0;
    return Math.max(6, Math.round((10 + goat.gen * 8 + w * 0.65) * maturity * typeMult * genderMult));
}

export function getButcherYield(goat) {
    if (goat.dead) return { gold: 3, bonusId: null, bonusLabel: 'NONE' };
    const sizeFactor = ((goat.dna.bodyLen || 1.0) * (goat.dna.bodyWidth || 0.42)) / 0.44;
    const maturity = 0.45 + 0.55 * (goat.growth ?? 1.0);
    const genderMult = goat.dna.gender === 'buck' ? 1.15 : 1.0;
    const base = getGoatValue(goat);
    const gold = Math.max(8, Math.round((base * 0.78 + sizeFactor * 8) * maturity * genderMult));

    let bonusId = null;
    let bonusLabel = 'CHEVON & HIDE';
    if (goat.dna.gender === 'doe' && (goat.dna.goatType === 'dairy' || goat.dna.goatType === 'clover')) {
        bonusId = 'growth_milk';
        bonusLabel = '+1 GROWTH MILK';
    } else if (goat.dna.goatType === 'billy' || goat.dna.goatType === 'ram') {
        bonusId = 'tin_cans';
        bonusLabel = '+1 TIN CAN SCRAP';
    } else if (goat.gen >= 3 && Math.random() < 0.5) {
        bonusId = 'wild_clover';
        bonusLabel = '+1 WILD CLOVER';
    }
    return { gold, bonusId, bonusLabel };
}

export function getGrowDuration(gen) {
    return Math.min(34, 14 + gen * 2.2);
}

export function createStarterGoats() {
    const mk = (slot, seed, name, latin, overrides) => ({
        id: nextGoatId++,
        slot,
        seed,
        gen: 0,
        name,
        latin,
        parents: null,
        growth: 1.0,
        growDuration: 14,
        fullness: 68,     // Hay / grazing fullness (replaces hydration)
        treats: 80,       // Tin cans / snacks for Billy goats (replaces hunger)
        health: 100,
        dead: false,
        breedTimer: 0,
        dna: {
            gen: 0,
            gender: 'doe',
            goatType: 'dairy',
            silhouette: 'standard',
            stamina: 0.45,       // 0.15 (hungry) .. 0.95 (mountain hardy)
            bloatLimit: 92,      // > this starts bloat!
            bodyLen: 1.05,
            bodyWidth: 0.42,
            legHeight: 0.64,
            neckLen: 0.48,
            headSize: 0.34,
            earLength: 0.28,
            earDroop: 0.25,
            beardLen: 0.22,
            tailLen: 0.24,
            floatingGap: 0.0,

            coatType: 'short',
            coatHue: 36,
            coatSat: 24,
            coatLight: 78,
            patternHue: 28,
            patternAmt: 0.15,
            shagginess: 0.2,

            hornType: 'curved',
            hornLen: 0.48,
            hornSpread: 0.32,
            hornCurl: 0.25,
            hornHue: 34,
            hornGlow: 0.0,
            chromaticShift: 0.0,
            orbiter: 'none',

            bobSpeed: 1.5,
            bobAmp: 0.04,
            breathPulse: 0.0,

            collarType: 'brass_bell',
            collarHue: 18,
            bellHue: 46,
            ...overrides
        }
    });

    return [
        mk(0, 1011, 'Barnaby Dairy', 'Capra domestica', {
            gender: 'buck', goatType: 'dairy', stamina: 0.45, bloatLimit: 92,
            coatType: 'spotted', coatHue: 38, coatSat: 16, coatLight: 86, patternHue: 24, patternAmt: 0.45,
            hornType: 'curved', collarType: 'brass_bell'
        }),
        mk(1, 2027, 'Clover Belle', 'Capra trifolium', {
            gender: 'doe', goatType: 'clover', silhouette: 'standard', stamina: 0.38, bloatLimit: 95,
            coatType: 'belted', coatHue: 30, coatSat: 38, coatLight: 66, patternHue: 44, patternAmt: 0.55,
            earLength: 0.42, earDroop: 0.72, beardLen: 0.14,
            hornType: 'nub', hornLen: 0.24, collarType: 'floral_wreath', collarHue: 118, bellHue: 52,
            orbiter: 'hay_motes'
        }),
        mk(2, 3049, 'Crag Pebble', 'Capra montana', {
            gender: 'doe', goatType: 'mountain', silhouette: 'pygmy', stamina: 0.88, bloatLimit: 78,
            bodyLen: 0.86, bodyWidth: 0.48, legHeight: 0.46, neckLen: 0.38,
            coatType: 'shaggy', coatHue: 210, coatSat: 14, coatLight: 58, shagginess: 0.72,
            hornType: 'curved', hornLen: 0.56, hornHue: 30, collarType: 'rope'
        }),
        mk(4, 4099, 'Old Gruff', 'Capra vorax', {
            gender: 'buck', goatType: 'billy', stamina: 0.30, bloatLimit: 98,
            bodyLen: 1.15, bodyWidth: 0.46, legHeight: 0.68, beardLen: 0.46,
            coatType: 'short', coatHue: 22, coatSat: 42, coatLight: 36, patternHue: 14,
            hornType: 'ram_curl', hornLen: 0.72, hornSpread: 0.52, hornCurl: 0.72, hornHue: 38,
            collarType: 'leather', collarHue: 8
        })
    ];
}

export function breedGoats(gA, gB, tonicId = null, genderBias = null) {
    const a = gA.dna;
    const b = gB.dna;
    const gen = Math.max(gA.gen, gB.gen) + 1;
    const naturalWeird = clamp((gen - 1) / 11, 0.0, 1.1);
    const rareNaturalHit = () => Math.random() < (0.045 + naturalWeird * 0.10);

    const mixNum = (va, vb, lo, hi, scale = 0.18) => {
        const base = lerp(va, vb, rand(0.25, 0.75));
        const mut = (Math.random() < 0.32 + naturalWeird * 0.25) ? rand(-1, 1) * (hi - lo) * scale : 0;
        return clamp(base + mut, lo, hi);
    };
    const mixHue = (ha, hb, drift) => {
        let diff = ((hb - ha + 540) % 360) - 180;
        let h = ha + diff * rand(0.25, 0.75);
        if (Math.random() < 0.38) h += rand(-drift, drift);
        return ((h % 360) + 360) % 360;
    };

    let gender = (genderBias === 'buck' || genderBias === 'doe')
        ? genderBias
        : (Math.random() < 0.5 ? 'buck' : 'doe');
    let goatType = Math.random() < 0.5 ? a.goatType : b.goatType;
    let silhouette = Math.random() < 0.5 ? (a.silhouette || 'standard') : (b.silhouette || 'standard');
    if (Math.random() < 0.18) silhouette = pick(SILHOUETTES);
    let coatType = Math.random() < 0.5 ? a.coatType : b.coatType;
    let hornType = Math.random() < 0.5 ? a.hornType : b.hornType;
    let collarType = Math.random() < 0.5 ? a.collarType : b.collarType;
    let orbiter = Math.random() < 0.5 ? a.orbiter : b.orbiter;

    if (Math.random() < 0.18) {
        coatType = pick(['short', 'shaggy', 'spotted', 'belted', 'angora', 'striped']);
    }
    if (Math.random() < 0.20 && hornType !== 'ram_curl') {
        hornType = pick(['nub', 'curved', 'spiral', 'antler']);
    }
    if (Math.random() < 0.14) collarType = pick(['rope', 'brass_bell', 'leather', 'floral_wreath']);

    let stamina = mixNum(a.stamina ?? 0.45, b.stamina ?? 0.45, 0.15, 0.95, 0.22);
    let bloatLimit = Math.round(mixNum(a.bloatLimit ?? 90, b.bloatLimit ?? 90, 74, 99, 0.20));

    const dna = {
        gen,
        gender,
        goatType,
        silhouette,
        stamina,
        bloatLimit,
        bodyLen: mixNum(a.bodyLen, b.bodyLen, 0.78, 1.38, 0.22),
        bodyWidth: mixNum(a.bodyWidth, b.bodyWidth, 0.32, 0.58, 0.22),
        legHeight: mixNum(a.legHeight, b.legHeight, 0.38, 0.92, 0.24),
        neckLen: mixNum(a.neckLen, b.neckLen, 0.34, 0.85, 0.24),
        headSize: mixNum(a.headSize, b.headSize, 0.28, 0.44, 0.20),
        earLength: mixNum(a.earLength, b.earLength, 0.18, 0.54, 0.25),
        earDroop: mixNum(a.earDroop, b.earDroop, -0.25, 0.95, 0.28),
        beardLen: mixNum(a.beardLen, b.beardLen, 0.08, 0.58, 0.26),
        tailLen: mixNum(a.tailLen, b.tailLen, 0.14, 0.42, 0.22),
        floatingGap: mixNum(a.floatingGap, b.floatingGap, 0.0, 0.42, 0.14),

        coatType,
        coatHue: mixHue(a.coatHue, b.coatHue, gen < 2 ? 22 : 65 + naturalWeird * 80),
        coatSat: mixNum(a.coatSat, b.coatSat, 10, gen < 2 ? 48 : 88, 0.24),
        coatLight: mixNum(a.coatLight, b.coatLight, 24, 88, 0.22),
        patternHue: mixHue(a.patternHue, b.patternHue, gen < 2 ? 30 : 120),
        patternAmt: mixNum(a.patternAmt, b.patternAmt, 0.0, 0.95, 0.24),
        shagginess: mixNum(a.shagginess, b.shagginess, 0.05, 0.95, 0.22),

        hornType,
        hornLen: mixNum(a.hornLen, b.hornLen, 0.22, 1.05, 0.25),
        hornSpread: mixNum(a.hornSpread, b.hornSpread, 0.18, 0.72, 0.24),
        hornCurl: mixNum(a.hornCurl, b.hornCurl, 0.05, 0.95, 0.26),
        hornHue: mixHue(a.hornHue, b.hornHue, gen < 2 ? 32 : 130),
        hornGlow: mixNum(a.hornGlow, b.hornGlow, 0.0, 1.0, 0.15),
        chromaticShift: mixNum(a.chromaticShift, b.chromaticShift, 0.0, 1.0, 0.12),
        orbiter,

        bobSpeed: mixNum(a.bobSpeed, b.bobSpeed, 0.9, 3.0, 0.22),
        bobAmp: mixNum(a.bobAmp, b.bobAmp, 0.02, 0.12, 0.22),
        breathPulse: mixNum(a.breathPulse, b.breathPulse, 0.0, 0.18, 0.15),

        collarType,
        collarHue: mixHue(a.collarHue, b.collarHue, gen < 2 ? 24 : 85),
        bellHue: mixHue(a.bellHue, b.bellHue, gen < 2 ? 24 : 110)
    };

    // Rare natural magical & archetype mutations
    if (rareNaturalHit()) {
        const roll = Math.random();
        if (roll < 0.24) {
            dna.goatType = pick(['shepherd', 'ram', 'billy', 'clover']);
            if (dna.goatType === 'billy') dna.hornType = 'ram_curl';
            if (dna.goatType === 'shepherd') dna.hornType = 'antler';
        } else if (roll < 0.48) {
            dna.hornType = pick(['antler', 'lantern', 'crown']);
            dna.hornGlow = Math.max(dna.hornGlow, rand(0.35, 0.75));
            dna.orbiter = pick(['hay_motes', 'butterflies', 'clover_sparks']);
        } else if (roll < 0.72 && gen >= 2) {
            dna.hornType = 'third_eye';
            dna.breathPulse = Math.max(dna.breathPulse, rand(0.06, 0.14));
        } else if (gen >= 3) {
            dna.hornType = pick(['crystal_spire', 'halo_horns']);
            dna.coatType = pick(['crystal', 'nebula']);
            dna.floatingGap = Math.max(dna.floatingGap, rand(0.14, 0.32));
            dna.orbiter = pick(['mini_moons', 'halo_rings']);
        }
    }

    // Tonic Catalysts
    if (tonicId === 'wild_clover') {
        dna.goatType = pick(['billy', 'shepherd', 'clover', 'ram']);
        if (dna.goatType === 'billy') { dna.hornType = 'ram_curl'; dna.bloatLimit = 96; dna.beardLen = Math.max(0.4, dna.beardLen); }
        if (dna.goatType === 'shepherd') { dna.hornType = 'antler'; dna.bloatLimit = 98; dna.stamina = 0.28; }
        if (dna.goatType === 'clover') { dna.collarType = 'floral_wreath'; dna.orbiter = 'butterflies'; }
        if (dna.goatType === 'ram') { dna.hornType = 'spiral'; dna.orbiter = 'clover_sparks'; }
    } else if (tonicId === 'fey_salt') {
        dna.hornType = pick(['lantern', 'antler', 'crown']);
        dna.hornGlow = Math.max(dna.hornGlow, rand(0.55, 0.95));
        dna.orbiter = pick(['butterflies', 'clover_sparks', 'hay_motes']);
        if (Math.random() < 0.5) dna.goatType = pick(['ram', 'shepherd', 'clover']);
    } else if (tonicId === 'ocular_curd') {
        dna.hornType = 'third_eye';
        dna.hornGlow = Math.max(dna.hornGlow, 0.55);
        dna.breathPulse = Math.max(dna.breathPulse, rand(0.08, 0.16));
    } else if (tonicId === 'astral_oats') {
        dna.hornType = pick(['crystal_spire', 'halo_horns']);
        dna.coatType = pick(['crystal', 'nebula']);
        dna.floatingGap = Math.max(dna.floatingGap, rand(0.18, 0.36));
        dna.orbiter = pick(['mini_moons', 'halo_rings']);
        dna.hornGlow = Math.max(dna.hornGlow, 0.75);
    } else if (tonicId === 'prism_fleece') {
        dna.chromaticShift = Math.max(dna.chromaticShift, rand(0.55, 1.0));
        dna.patternAmt = Math.max(dna.patternAmt, rand(0.70, 1.0));
        dna.coatSat = 88;
    } else if (tonicId === 'relic_bell') {
        dna.collarType = pick(['floral_wreath', 'crystal_charm', 'floating_rune']);
        dna.collarHue = rand(0, 360);
        dna.bellHue = (dna.collarHue + rand(40, 160)) % 360;
    }

    // Keep mountain/billy/shepherd care stats aligned with archetype
    if (dna.goatType === 'mountain') {
        dna.stamina = Math.max(0.78, dna.stamina);
        dna.bloatLimit = Math.min(82, dna.bloatLimit);
    } else if (dna.goatType === 'shepherd' || dna.goatType === 'billy') {
        dna.bloatLimit = Math.max(95, dna.bloatLimit);
    }

    const names = generateGoatNames(dna);
    return {
        id: nextGoatId++,
        slot: -1,
        seed: Math.floor(Math.random() * 999999),
        gen,
        name: names.common,
        latin: names.latin,
        parents: [gA.name, gB.name],
        growth: 0.08,
        growDuration: getGrowDuration(gen),
        fullness: 68,
        treats: 80,
        health: 100,
        dead: false,
        breedTimer: 0,
        dna
    };
}
