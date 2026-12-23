// PASTURE & HORNS — Procedural Goat Genetics: Typical -> Folklore -> Ezekiel -> Cthulhu -> Typical?

export const COAT_TYPES = ['short', 'shaggy', 'spotted', 'belted', 'angora', 'striped', 'gilded', 'abyssal'];
export const HORN_TYPES = ['none', 'nub', 'curved', 'spiral', 'ram_curl', 'four_horn', 'lyre', 'antler', 'seraph_crown', 'abyssal_tendril'];
export const MUTATION_TYPES = ['none', 'body_eyes', 'seraph_wings', 'ophanim_wheels', 'tentacle_beard', 'six_legs', 'void_wings', 'too_normal'];
export const COLLAR_TYPES = ['rope', 'brass_bell', 'leather', 'floral_wreath', 'bronze_censer', 'eldritch_sigil'];
export const ORBITER_TYPES = ['none', 'hay_motes', 'butterflies', 'seraph_feathers', 'eye_rings', 'void_spores'];
export const SILHOUETTES = ['standard', 'pygmy', 'longneck'];

export const GOAT_TYPES = {
    dairy:    { label: 'DAIRY',    color: '#82bf75', bonus: 'BALANCED CARE' },
    mountain: { label: 'MOUNTAIN', color: '#6ec4a8', bonus: 'HARDY / HATES OVERFEEDING' },
    billy:    { label: 'BILLY',    color: '#e86a6a', bonus: 'EATS TIN CANS! HIGH VALUE' },
    clover:   { label: 'CLOVER',   color: '#ffd66b', bonus: 'ADJ: FEEDS & CALMS BILLIES' },
    shepherd: { label: 'SHEPHERD', color: '#c98aff', bonus: 'ADJ: +60% GROWTH TO NEIGHBORS' },
    ram:      { label: 'RAM',      color: '#78d4e8', bonus: 'ADJ: FASTER HERD VITALITY' }
};

export const GENDERS = {
    buck: { label: 'BUCK', short: 'M', color: '#78c2ff', bonus: '+25% HORNS / +15% MEAT' },
    doe:  { label: 'DOE',  short: 'F', color: '#ff94c2', bonus: '+18% GROW / +MILK' }
};

// Progression Arc: Typical Goat -> Folklore -> Book of Ezekiel -> Cthulhu -> Typical Goat!
export const TIERS = [
    { minGen: 0,  name: 'Typical',  color: '#a8c295' },
    { minGen: 2,  name: 'Folklore', color: '#78d4a2' },
    { minGen: 4,  name: 'Ezekiel',  color: '#ffd66b' },
    { minGen: 7,  name: 'Cthulhu',  color: '#6ef0c8' },
    { minGen: 10, name: 'Typical?', color: '#efe7d6' }
];

// Farmstead Storefront Items (Care & Unique Goat Mutation Tonics)
export const TONICS = [
    { id: 'tin_cans',     name: 'TIN CANS',     short: 'CANS',   price: 10, color: '#e88b6a', kind: 'feed',    desc: 'SNACKS FOR BILLY GOATS' },
    { id: 'growth_milk',  name: 'GROWTH MILK',  short: 'MILK',   price: 18, color: '#78d4a2', kind: 'instant', desc: 'INSTANT FULL GROWN' },
    { id: 'wild_clover',  name: 'WILD CLOVER',  short: 'CLOVER', price: 24, color: '#a8e09b', kind: 'cross',   desc: '4-HORN/BILLY/SHEPHERD' },
    { id: 'seraph_salt',  name: 'SERAPH SALT',  short: 'SERAPH', price: 34, color: '#ffd66b', kind: 'cross',   desc: '6 WINGS & EZEKIEL RING' },
    { id: 'ocular_curd',  name: 'OCULAR CURD',  short: 'OCULAR', price: 42, color: '#ff94b2', kind: 'cross',   desc: 'BLINKING BODY EYES!' },
    { id: 'abyssal_oats', name: 'ABYSSAL OATS', short: 'CTHULH', price: 56, color: '#6ef0c8', kind: 'cross',   desc: 'TENTACLES, 6 LEGS, MAW' },
    { id: 'prism_fleece', name: 'PRISM FLEECE', short: 'PRISM',  price: 48, color: '#c98aff', kind: 'cross',   desc: 'CHROMA COAT & GLOW' },
    { id: 'humble_hay',   name: 'HUMBLE HAY',   short: 'HUMBLE', price: 38, color: '#e6d8b5', kind: 'cross',   desc: 'BACK TO TYPICAL GOAT' }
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
    // Full-circle Gen 10+ Typical Goat!
    if (dna.mutation === 'too_normal') {
        const normalNames = ['Just A Goat', 'Regular Billy', 'Typical Capra', 'Plain Nanny', 'Normal Goat', 'Average Kid'];
        return { common: pick(normalNames), latin: 'Capra vulgaris' };
    }

    const weird = getWeirdnessScore(dna);
    const isCthulhu = ['tentacle_beard', 'six_legs', 'void_wings'].includes(dna.mutation) || dna.hornType === 'abyssal_tendril' || (dna.gen >= 7 && dna.gen < 10);
    const isEzekiel = ['body_eyes', 'seraph_wings', 'ophanim_wheels'].includes(dna.mutation) || dna.hornType === 'seraph_crown' || (dna.gen >= 4 && dna.gen < 7);

    const adjTypical  = ['Barn', 'Meadow', 'Cottage', 'Sweet', 'Humble', 'Clover', 'Hayseed', 'Paddock'];
    const adjFolklore = ['Velvet', 'Spiral', 'Gilded', 'Spotted', 'Alpine', 'Bramble', 'Silver', 'Crag'];
    const adjEzekiel  = ['Seraph', 'Ophanim', 'Brimstone', 'Many-Eyed', 'Radiant', 'Wheelborn', 'Prophet', 'Aureole'];
    const adjCthulhu  = ['Rlyeh', 'Abyssal', 'Tentacled', 'Deep-One', 'Sunken', 'Eldritch', 'Shoggoth', 'Dagon'];

    const adjPool = isCthulhu ? adjCthulhu : (isEzekiel ? adjEzekiel : (weird >= 22 ? adjFolklore : adjTypical));

    const nounsByMut = {
        body_eyes:      ['Watcher', 'Argus', 'Oculus', 'Flankseer'],
        seraph_wings:   ['Seraph', 'Cherub', 'Sixwing', 'Herald'],
        ophanim_wheels: ['Throne', 'Ophanim', 'Chariot', 'Wheel'],
        tentacle_beard: ['Cthulhu', 'Squidbeard', 'Maw', 'Kraken'],
        six_legs:       ['Crawler', 'Hexhoof', 'Skitter', 'Strider'],
        void_wings:     ['Starspawn', 'Leviathan', 'Nightgaunt', 'Abyss']
    };
    const nounsByType = {
        billy:    ['Billy', 'Gruff', 'Rammer', 'Headbutt', 'Chomper'],
        shepherd: ['Keeper', 'Nanny', 'Matron', 'Herder', 'Guide'],
        clover:   ['Clover', 'Daisy', 'Buttercup', 'Honeykid'],
        ram:      ['Buck', 'Charger', 'Leaper', 'Bighorn'],
        mountain: ['Ibex', 'Chamois', 'Cragkid', 'Pebble', 'Summit'],
        dairy:    ['Capra', 'Trotter', 'Hoof', 'Beardie', 'Nanny']
    };

    const nounPool = (dna.mutation && dna.mutation !== 'none' && nounsByMut[dna.mutation])
        ? nounsByMut[dna.mutation]
        : (nounsByType[dna.goatType] || nounsByType.dairy);
    const noun = pick(nounPool);
    const adj = pick(adjPool);

    const latPrefix = isCthulhu
        ? ['Cthulhu', 'Dagonis', 'Abyssus', 'Nyarla']
        : (isEzekiel ? ['Ezekiel', 'Seraphis', 'Ophanim', 'Cherub'] : ['Capra', 'Hircus', 'Ibex', 'Aries']);
    const latSuffix = isCthulhu
        ? ['rlyeh', 'tentacula', 'profundis', 'vorax']
        : (isEzekiel ? ['oculata', 'alata', 'rotae', 'gloria'] : ['domestica', 'montana', 'trifolium', 'cornuta']);
    return { common: `${adj} ${noun}`, latin: `${pick(latPrefix)} ${pick(latSuffix)}` };
}

export function getWeirdnessScore(dna) {
    if (dna.mutation === 'too_normal') return 0; // Full circle back to 0 weirdness!
    let score = dna.gen * 6;
    if (dna.floatingGap > 0.04) score += 20;
    if (dna.hornGlow > 0.25) score += 14;
    if (dna.chromaticShift > 0.12) score += 22;
    if (['body_eyes', 'seraph_wings', 'ophanim_wheels'].includes(dna.mutation)) score += 26;
    if (['tentacle_beard', 'six_legs', 'void_wings'].includes(dna.mutation)) score += 36;
    if (['four_horn', 'seraph_crown', 'abyssal_tendril'].includes(dna.hornType)) score += 18;
    if (['antler', 'ram_curl', 'lyre'].includes(dna.hornType)) score += 10;
    if (dna.orbiter !== 'none') score += 14;
    if (dna.collarType === 'eldritch_sigil' || dna.collarType === 'bronze_censer') score += 14;
    if (dna.coatType === 'gilded' || dna.coatType === 'abyssal') score += 14;
    return Math.min(999, Math.round(score));
}

export function getGoatValue(goat) {
    if (goat.dead) return 2;
    const w = getWeirdnessScore(goat.dna);
    const maturity = goat.growth >= 0.99 ? 1.0 : 0.35;
    const typeMult = goat.dna.goatType === 'billy' ? 1.35 : (goat.dna.goatType === 'dairy' ? 1.0 : 1.18);
    const genderMult = goat.dna.gender === 'buck' ? 1.06 : 1.0;
    // Gen 10+ "too_normal" goats still sell for legendary value because they completed the cosmic loop!
    const normalBonus = goat.dna.mutation === 'too_normal' ? 110 : 0;
    return Math.max(6, Math.round((10 + goat.gen * 9 + w * 0.65 + normalBonus) * maturity * typeMult * genderMult));
}

export function getButcherYield(goat, qualityMult = 1.0) {
    if (goat.dead) return { gold: 3, bonusId: null, bonusLabel: 'NONE' };
    const sizeFactor = ((goat.dna.bodyLen || 1.0) * (goat.dna.bodyWidth || 0.42)) / 0.44;
    const maturity = 0.45 + 0.55 * (goat.growth ?? 1.0);
    const genderMult = goat.dna.gender === 'buck' ? 1.15 : 1.0;
    const base = getGoatValue(goat);
    const gold = Math.max(8, Math.round((base * 0.80 + sizeFactor * 8) * maturity * genderMult * qualityMult));

    let bonusId = null;
    let bonusLabel = 'CHEVON & HIDE';
    if (['tentacle_beard', 'six_legs', 'void_wings'].includes(goat.dna.mutation)) {
        bonusId = 'abyssal_oats';
        bonusLabel = '+1 ABYSSAL OATS';
    } else if (['body_eyes', 'seraph_wings', 'ophanim_wheels'].includes(goat.dna.mutation)) {
        bonusId = 'seraph_salt';
        bonusLabel = '+1 SERAPH SALT';
    } else if (goat.dna.gender === 'doe' && (goat.dna.goatType === 'dairy' || goat.dna.goatType === 'clover')) {
        bonusId = 'growth_milk';
        bonusLabel = '+1 GROWTH MILK';
    } else if (goat.dna.goatType === 'billy' || goat.dna.goatType === 'ram') {
        bonusId = 'tin_cans';
        bonusLabel = '+1 TIN CAN SCRAP';
    } else if (qualityMult >= 1.25) {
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
        fullness: 68,
        treats: 80,
        health: 100,
        dead: false,
        dna: {
            gen: 0,
            gender: 'doe',
            goatType: 'dairy',
            silhouette: 'standard',
            mutation: 'none',
            stamina: 0.45,
            bloatLimit: 92,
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

export function breedGoats(gA, gB, tonicId = null) {
    const a = gA.dna;
    const b = gB.dna;
    const gen = Math.max(gA.gen, gB.gen) + 1;
    const naturalWeird = clamp((gen - 1) / 9, 0.0, 1.0);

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

    // Always strictly random 50/50 Buck or Doe
    const gender = Math.random() < 0.5 ? 'buck' : 'doe';
    let goatType = Math.random() < 0.5 ? a.goatType : b.goatType;
    let silhouette = Math.random() < 0.5 ? (a.silhouette || 'standard') : (b.silhouette || 'standard');
    if (Math.random() < 0.18) silhouette = pick(SILHOUETTES);
    let mutation = Math.random() < 0.5 ? (a.mutation || 'none') : (b.mutation || 'none');
    let coatType = Math.random() < 0.5 ? a.coatType : b.coatType;
    let hornType = Math.random() < 0.5 ? a.hornType : b.hornType;
    let collarType = Math.random() < 0.5 ? a.collarType : b.collarType;
    let orbiter = Math.random() < 0.5 ? a.orbiter : b.orbiter;

    if (Math.random() < 0.18) coatType = pick(['short', 'shaggy', 'spotted', 'belted', 'angora', 'striped']);
    if (Math.random() < 0.20 && hornType !== 'ram_curl') hornType = pick(['nub', 'curved', 'spiral', 'lyre', 'antler']);
    if (Math.random() < 0.14) collarType = pick(['rope', 'brass_bell', 'leather', 'floral_wreath']);

    let stamina = mixNum(a.stamina ?? 0.45, b.stamina ?? 0.45, 0.15, 0.95, 0.22);
    let bloatLimit = Math.round(mixNum(a.bloatLimit ?? 90, b.bloatLimit ?? 90, 74, 99, 0.20));

    const dna = {
        gen,
        gender,
        goatType,
        silhouette,
        mutation,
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
        floatingGap: mixNum(a.floatingGap, b.floatingGap, 0.0, 0.40, 0.14),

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

    // Natural Era Progression:
    // Gen 2-3: Folklore (4-horns, spiral, antlers)
    // Gen 4-6: Book of Ezekiel (Body Eyes, 6 Seraphim Wings, Ophanim Spinning Eye-Wheels!)
    // Gen 7-9: Cthulhu (Tentacle Beard, 6 Spider/Abyssal Legs, Void Membrane Wings, Abyssal Tendrils!)
    // Gen 10+: Full-Circle Back to Typical Goat!
    if (gen >= 2 && gen < 4 && Math.random() < 0.30) {
        dna.hornType = pick(['four_horn', 'lyre', 'antler', 'spiral']);
        if (Math.random() < 0.35) dna.goatType = pick(['shepherd', 'ram', 'billy', 'clover']);
    } else if (gen >= 4 && gen < 7 && Math.random() < 0.55) {
        dna.mutation = pick(['body_eyes', 'seraph_wings', 'ophanim_wheels']);
        dna.hornType = pick(['seraph_crown', 'four_horn', 'lyre']);
        dna.hornGlow = Math.max(dna.hornGlow, rand(0.45, 0.85));
        dna.coatType = Math.random() < 0.5 ? 'gilded' : dna.coatType;
        dna.collarType = 'bronze_censer';
        dna.orbiter = pick(['seraph_feathers', 'eye_rings']);
        if (dna.mutation === 'ophanim_wheels') dna.floatingGap = Math.max(dna.floatingGap, rand(0.14, 0.28));
    } else if (gen >= 7 && gen < 10 && Math.random() < 0.65) {
        dna.mutation = pick(['tentacle_beard', 'six_legs', 'void_wings']);
        dna.hornType = pick(['abyssal_tendril', 'four_horn', 'ram_curl']);
        dna.coatType = 'abyssal';
        dna.coatHue = rand(150, 215); // Deep sea green / teal / slate!
        dna.coatSat = rand(40, 72);
        dna.coatLight = rand(24, 42);
        dna.collarType = 'eldritch_sigil';
        dna.orbiter = pick(['void_spores', 'eye_rings']);
        dna.breathPulse = Math.max(dna.breathPulse, rand(0.06, 0.14));
        dna.floatingGap = Math.max(dna.floatingGap, rand(0.10, 0.26));
    } else if (gen >= 10 && !tonicId) {
        // FULL CIRCLE: Transcended madness so far it loops right back to an impeccably Typical Goat!
        dna.mutation = 'too_normal';
        dna.silhouette = 'standard';
        dna.coatType = pick(['short', 'spotted', 'belted']);
        dna.coatHue = rand(28, 42);
        dna.coatSat = rand(14, 30);
        dna.coatLight = rand(68, 86);
        dna.hornType = 'curved';
        dna.hornLen = 0.46;
        dna.hornGlow = 0;
        dna.chromaticShift = 0;
        dna.floatingGap = 0;
        dna.breathPulse = 0;
        dna.orbiter = 'none';
        dna.collarType = 'brass_bell';
    }

    // Tonic Catalysts (override/steer mutations!)
    if (tonicId === 'wild_clover') {
        dna.goatType = pick(['billy', 'shepherd', 'clover', 'ram']);
        dna.hornType = pick(['four_horn', 'ram_curl', 'antler']);
        if (dna.goatType === 'billy') { dna.bloatLimit = 96; dna.beardLen = Math.max(0.4, dna.beardLen); }
    } else if (tonicId === 'seraph_salt') {
        dna.mutation = pick(['seraph_wings', 'ophanim_wheels']);
        dna.hornType = 'seraph_crown';
        dna.coatType = 'gilded';
        dna.hornGlow = Math.max(dna.hornGlow, rand(0.65, 0.95));
        dna.collarType = 'bronze_censer';
        dna.orbiter = pick(['seraph_feathers', 'eye_rings']);
        dna.floatingGap = Math.max(dna.floatingGap, rand(0.14, 0.28));
    } else if (tonicId === 'ocular_curd') {
        dna.mutation = 'body_eyes';
        dna.hornGlow = Math.max(dna.hornGlow, 0.50);
        dna.breathPulse = Math.max(dna.breathPulse, rand(0.06, 0.14));
        dna.orbiter = 'eye_rings';
    } else if (tonicId === 'abyssal_oats') {
        dna.mutation = pick(['tentacle_beard', 'six_legs', 'void_wings']);
        dna.hornType = 'abyssal_tendril';
        dna.coatType = 'abyssal';
        dna.coatHue = rand(152, 205);
        dna.coatSat = 56;
        dna.coatLight = 30;
        dna.collarType = 'eldritch_sigil';
        dna.orbiter = 'void_spores';
        dna.breathPulse = Math.max(dna.breathPulse, 0.10);
    } else if (tonicId === 'prism_fleece') {
        dna.chromaticShift = Math.max(dna.chromaticShift, rand(0.55, 1.0));
        dna.patternAmt = Math.max(dna.patternAmt, rand(0.70, 1.0));
        dna.coatSat = 88;
    } else if (tonicId === 'humble_hay') {
        dna.mutation = 'too_normal';
        dna.silhouette = 'standard';
        dna.coatType = 'short';
        dna.coatHue = 36;
        dna.coatSat = 20;
        dna.coatLight = 80;
        dna.hornType = 'curved';
        dna.hornGlow = 0;
        dna.chromaticShift = 0;
        dna.floatingGap = 0;
        dna.orbiter = 'none';
        dna.collarType = 'brass_bell';
    }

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
        dna
    };
}
