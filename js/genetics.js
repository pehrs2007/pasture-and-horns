// PASTURE & HORNS — Procedural Goat Genetics: Typical -> Folklore -> Ezekiel -> Cthulhu -> Typical?

export const COAT_TYPES = ['short', 'shaggy', 'spotted', 'belted', 'angora', 'striped', 'gilded', 'abyssal'];
export const HORN_TYPES = ['none', 'nub', 'curved', 'spiral', 'ram_curl', 'four_horn', 'lyre', 'antler', 'seraph_crown', 'abyssal_tendril'];
export const MUTATION_TYPES = [
    'none', 'body_eyes', 'seraph_wings', 'ophanim_wheels', 'tentacle_beard', 'six_legs', 'void_wings', 'too_normal',
    'satyr', 'enlightened',
    'moonshine_satyr', 'harpy_faun', 'cult_leader', 'taxpayer',
    'diogenes', 'biblical_seraph', 'demiurge', 'uber_goat', 'nirvana'
];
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

// Progression Arc: Typical Goat -> Folklore -> Radiant -> Cthulhu -> Typical Goat!
export const TIERS = [
    { minGen: 0,  name: 'Typical',  color: '#a8c295' },
    { minGen: 2,  name: 'Folklore', color: '#78d4a2' },
    { minGen: 4,  name: 'Radiant',  color: '#ffd66b' },
    { minGen: 7,  name: 'Cthulhu',  color: '#6ef0c8' },
    { minGen: 10, name: 'Typical?', color: '#efe7d6' }
];

// Display label overrides for internal trait IDs (keeps save-file IDs backward-compatible)
export const TRAIT_LABELS = {
    seraph_wings:    'angelic wings',
    ophanim_wheels:  'solar wheels',
    biblical_seraph: 'radiant angel',
    seraph_crown:    'solar crown',
    seraph_feathers: 'angel feathers'
};

export function formatTraitLabel(id) {
    const key = id || 'none';
    return TRAIT_LABELS[key] || key.replace(/_/g, ' ');
}

// Special Mutation Injections (ONLY obtainable from Rare Dealers for Meat + Gold!)
export const INJECTIONS = [
    { id: 'ocular_shot',   name: 'OCULAR SHOT',   short: 'OCULAR',   goldCost: 55,  color: '#ff94b2', mutation: 'body_eyes',      desc: 'INJECTS BODY EYES' },
    { id: 'seraph_shot',   name: 'ANGELIC SHOT',  short: 'ANGELIC',  goldCost: 75,  color: '#ffd66b', mutation: 'seraph_wings',   desc: 'INJECTS 6 WINGS' },
    { id: 'ophanim_shot',  name: 'SOLAR SHOT',    short: 'SOLAR',    goldCost: 90,  color: '#ffe48a', mutation: 'ophanim_wheels', desc: 'INJECTS EYE WHEELS' },
    { id: 'tentacle_shot', name: 'CTHULHU SHOT',  short: 'CTHULHU',  goldCost: 110, color: '#6ef0c8', mutation: 'tentacle_beard', desc: 'INJECTS TENTACLES' },
    { id: 'hexapod_shot',  name: 'HEXAPOD SHOT',  short: '6-LEGS',   goldCost: 120, color: '#5ce0d8', mutation: 'six_legs',       desc: 'INJECTS 6 LEGS+FIN' },
    { id: 'void_shot',     name: 'VOID SHOT',     short: 'VOID',     goldCost: 145, color: '#c98aff', mutation: 'void_wings',     desc: 'INJECTS VOID WINGS' },
    { id: 'normal_shot',   name: 'NORMALCY SHOT', short: 'NORMAL',   goldCost: 130, color: '#efe7d6', mutation: 'too_normal',     desc: 'RESETS TO TYPICAL' }
];

// Care items + Injections lookup (nothing is buyable directly in the storefront!)
export const TONICS = [
    { id: 'tin_cans',    name: 'TIN CANS',    short: 'CANS', price: 0, color: '#e88b6a', kind: 'feed',    desc: 'SNACKS FOR BILLY GOATS' },
    { id: 'growth_milk', name: 'GROWTH MILK', short: 'MILK', price: 0, color: '#78d4a2', kind: 'instant', desc: 'INSTANT FULL GROWN' },
    ...INJECTIONS.map(inj => ({ ...inj, price: inj.goldCost, kind: 'cross' }))
];

export const HYBRID_MINCE_DROPS = {
    moonshine_satyr: { cutTag: 'FLAMBEED MINCE',  short: 'FLAMBE',   mult: 1.45, color: '#ff8a3d' },
    harpy_faun:      { cutTag: 'AIRBORNE MINCE',  short: 'AIRBORNE', mult: 1.35, color: '#8ed4ff' },
    cult_leader:     { cutTag: 'OCCULT MINCE',    short: 'OCCULT',   mult: 1.42, color: '#b478ff', isOccult: true },
    taxpayer:        { cutTag: 'BUREAUCRATIC',    short: 'TAXMINCE', mult: 1.25, color: '#b5bcc4' },
    diogenes:        { cutTag: 'CYNICAL MINCE',   short: 'CYNICAL',  mult: 1.30, color: '#c9a26b' },
    biblical_seraph: { cutTag: 'RADIANT MINCE',   short: 'RADIANT',  mult: 1.55, color: '#ffe27a' },
    demiurge:        { cutTag: 'MINCED REALITY',  short: 'REALITY',  mult: 1.75, color: '#c978ff' },
    uber_goat:       { cutTag: 'TRANSCENDENT',    short: 'UBERMINC', mult: 1.80, color: '#fff0a8' }
};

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

export function isCanEaterGoat(dna) {
    return !!dna && dna.goatType === 'billy';
}

export function isWingedGoat(dna) {
    if (!dna) return false;
    return ['seraph_wings', 'harpy_faun', 'biblical_seraph'].includes(dna.mutation);
}

export function isCthulhuGoat(dna) {
    if (!dna) return false;
    return ['tentacle_beard', 'six_legs', 'void_wings', 'cult_leader', 'demiurge'].includes(dna.mutation) ||
        dna.hornType === 'abyssal_tendril' ||
        (dna.gen >= 7 && dna.gen < 10 && !['too_normal', 'satyr', 'enlightened', 'nirvana'].includes(dna.mutation));
}

export function isEzekielGoat(dna) {
    if (!dna) return false;
    return ['body_eyes', 'seraph_wings', 'ophanim_wheels', 'biblical_seraph'].includes(dna.mutation) ||
        dna.hornType === 'seraph_crown' ||
        (dna.gen >= 4 && dna.gen < 7 && !['too_normal', 'satyr', 'enlightened', 'nirvana'].includes(dna.mutation));
}

export function generateGoatNames(dna) {
    const specialNames = {
        moonshine_satyr: { pool: ['Moonshine Satyr', 'Stillhand Pan', 'Hooch Faun', 'Copperjug Satyr'], latin: 'Capra destillata' },
        harpy_faun:      { pool: ['Harpy Faun', 'Skyhoof Satyr', 'Gale Faun', 'Talon Piper'],         latin: 'Capra harpyia' },
        cult_leader:     { pool: ['Cult Leader', 'Shub-Goat', 'Black-Hood Faun', 'Coven Pan'],        latin: 'Capra shubniggurath' },
        taxpayer:        { pool: ['The Taxpayer', 'Zoning Billy', 'Audit Satyr', 'Form-1040 Faun'],   latin: 'Capra fiscalis' },
        diogenes:        { pool: ['Diogenes Goat', 'The Cynic', 'Barrel Monk', 'Tub Sage'],           latin: 'Capra cynicus' },
        biblical_seraph: { pool: ['Angelic Sovereign', 'Radiant Sixwing', 'Solar Herald', 'Aureole Oculus'], latin: 'Capra solaris' },
        demiurge:        { pool: ['The Demiurge', 'Yaldabaoth Goat', 'Archon Capra', 'Blind Maker'],  latin: 'Capra demiurgos' },
        uber_goat:       { pool: ['The Uber-Goat', 'Gilded Pan', 'Apex Satyr', 'Over-Capra'],         latin: 'Capra superbia' },
        nirvana:         { pool: ['Nirvana', 'Pure Ascension', 'Golden Void'],                        latin: 'Capra nirvana' }
    };
    if (specialNames[dna.mutation]) {
        const s = specialNames[dna.mutation];
        return { common: pick(s.pool), latin: s.latin };
    }
    if (dna.mutation === 'enlightened') {
        const names = ['Enlightened Goat', 'Bodhisattva Capra', 'Nirvana Billy', 'Lotus Radiant', 'Awakened One'];
        return { common: pick(names), latin: 'Capra illuminata' };
    }
    if (dna.mutation === 'satyr') {
        const first = ['Pan', 'Faunus', 'Silenus', 'Marsyas', 'Bramble', 'Piper'];
        const last = ['Satyr', 'Faun', 'Woodkin', 'Hoofman'];
        return { common: `${pick(first)} ${pick(last)}`, latin: 'Capra satyrus' };
    }
    // Full-circle Gen 10+ Typical Goat!
    if (dna.mutation === 'too_normal') {
        const normalNames = ['Just A Goat', 'Regular Billy', 'Typical Capra', 'Plain Nanny', 'Normal Goat', 'Average Kid'];
        return { common: pick(normalNames), latin: 'Capra vulgaris' };
    }

    const weird = getWeirdnessScore(dna);
    const isCthulhu = isCthulhuGoat(dna);
    const isEzekiel = isEzekielGoat(dna);

    const adjTypical  = ['Barn', 'Meadow', 'Cottage', 'Sweet', 'Humble', 'Clover', 'Hayseed', 'Paddock'];
    const adjFolklore = ['Velvet', 'Spiral', 'Gilded', 'Spotted', 'Alpine', 'Bramble', 'Silver', 'Crag'];
    const adjRadiant  = ['Angelic', 'Solar', 'Radiant', 'Many-Eyed', 'Celestial', 'Wheelborn', 'Luminous', 'Aureole'];
    const adjCthulhu  = ['Rlyeh', 'Abyssal', 'Tentacled', 'Deep-One', 'Sunken', 'Eldritch', 'Shoggoth', 'Dagon'];

    const adjPool = isCthulhu ? adjCthulhu : (isEzekiel ? adjRadiant : (weird >= 22 ? adjFolklore : adjTypical));

    const nounsByMut = {
        body_eyes:      ['Watcher', 'Argus', 'Oculus', 'Flankseer'],
        seraph_wings:   ['Angel', 'Sunwing', 'Sixwing', 'Herald'],
        ophanim_wheels: ['Halo', 'Corona', 'Sunwheel', 'Wheel'],
        tentacle_beard: ['Cthulhu', 'Squidbeard', 'Maw', 'Kraken'],
        six_legs:       ['Crawler', 'Hexhoof', 'Skitter', 'Strider'],
        void_wings:     ['Starspawn', 'Voidwing', 'Nightgaunt', 'Abyss']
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
        : (isEzekiel ? ['Solaris', 'Angelica', 'Radiantia', 'Caelestis'] : ['Capra', 'Hircus', 'Ibex', 'Aries']);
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
    const hybridWeird = {
        satyr: 32, enlightened: 95,
        moonshine_satyr: 54, harpy_faun: 58, cult_leader: 78, taxpayer: 48,
        diogenes: 82, biblical_seraph: 118, demiurge: 145, uber_goat: 128, nirvana: 250
    };
    if (hybridWeird[dna.mutation]) score += hybridWeird[dna.mutation];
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
    const specialBonuses = {
        satyr: 55, too_normal: 110, enlightened: 180,
        moonshine_satyr: 95, harpy_faun: 105, cult_leader: 135, taxpayer: 70,
        diogenes: 130, biblical_seraph: 210, demiurge: 260, uber_goat: 240, nirvana: 500
    };
    const specialBonus = specialBonuses[goat.dna.mutation] || 0;
    const seraphAuraMult = goat._seraphBoost ? 1.25 : 1.0;
    return Math.max(6, Math.round((10 + goat.gen * 9 + w * 0.65 + specialBonus) * maturity * typeMult * genderMult * seraphAuraMult));
}

export function getButcherYield(goat, qualityMult = 1.0) {
    if (goat.dead) return { gold: 3, bonusId: null, bonusLabel: 'NONE' };
    const sizeFactor = ((goat.dna.bodyLen || 1.0) * (goat.dna.bodyWidth || 0.42)) / 0.44;
    const maturity = 0.45 + 0.55 * (goat.growth ?? 1.0);
    const genderMult = goat.dna.gender === 'buck' ? 1.15 : 1.0;
    const base = getGoatValue(goat);
    const gold = Math.max(10, Math.round((base * 0.90 + sizeFactor * 9) * maturity * genderMult * qualityMult));

    // Only farm-care bonuses drop from clean butchering — mutations come from Rare Dealer injections!
    let bonusId = null;
    let bonusLabel = 'CHEVON & HIDE';
    if (goat.dna.gender === 'doe' && (goat.dna.goatType === 'dairy' || goat.dna.goatType === 'clover') && qualityMult >= 1.10) {
        bonusId = 'growth_milk';
        bonusLabel = '+1 GROWTH MILK';
    } else if ((goat.dna.goatType === 'billy' || goat.dna.goatType === 'ram') && qualityMult >= 1.10) {
        bonusId = 'tin_cans';
        bonusLabel = '+1 TIN CANS';
    }
    return { gold, bonusId, bonusLabel };
}

let nextMeatId = 1;
export function createMeatCut(goat, grade, qualityMult = 1.0) {
    const yInfo = getButcherYield(goat, qualityMult);
    const mut = goat.dna.mutation || 'none';
    const isEzekiel = ['body_eyes', 'seraph_wings', 'ophanim_wheels'].includes(mut);
    const isCthulhu = ['tentacle_beard', 'six_legs', 'void_wings'].includes(mut);
    let cutTag = 'CHEVON';
    let color = '#d45555';
    const specialCuts = {
        enlightened:     ['NIRVANA CUT', '#ffe878'],
        satyr:           ['FAUN CUT', '#e8a878'],
        moonshine_satyr: ['HOOCH CUT', '#ff9c4a'],
        harpy_faun:      ['SKYFAUN CUT', '#8ed4ff'],
        cult_leader:     ['OCCULT CUT', '#b478ff'],
        taxpayer:        ['AUDIT CUT', '#b5bcc4'],
        diogenes:        ['CYNIC CUT', '#c9a26b'],
        biblical_seraph: ['RADIANT CUT', '#ffe27a'],
        demiurge:        ['ARCHON CUT', '#c978ff'],
        uber_goat:       ['UBER CUT', '#fff0a8']
    };
    if (specialCuts[mut]) { [cutTag, color] = specialCuts[mut]; }
    else if (isCthulhu) { cutTag = 'VOID CUT'; color = '#6ef0c8'; }
    else if (isEzekiel) { cutTag = 'ANGELIC CUT'; color = '#ffd66b'; }
    else if (mut === 'too_normal') { cutTag = 'PURE CUT'; color = '#efe7d6'; }
    else if (grade === 'S') { cutTag = 'PRIME CUT'; color = '#ff9482'; }
    else if (goat.dna.goatType === 'billy') { cutTag = 'BILLY CUT'; color = '#e88b6a'; }

    return {
        id: Date.now() + (nextMeatId++),
        name: goat.name.split(' ')[0].slice(0, 8),
        cutTag,
        grade,
        value: yInfo.gold,
        gen: goat.gen,
        goatType: goat.dna.goatType,
        gender: goat.dna.gender,
        mutation: mut,
        weirdness: getWeirdnessScore(goat.dna),
        color,
        minced: false,
        leaded: false,
        isOccult: mut === 'cult_leader'
    };
}

export function createMincedMeatCut(goat, bullseyeHit = false) {
    const mult = bullseyeHit ? 1.25 : 0.92;
    const yInfo = getButcherYield(goat, mult);
    const mut = goat.dna.mutation || 'none';
    const custom = HYBRID_MINCE_DROPS[mut];
    const cutTag = custom ? custom.cutTag : 'MINCED';
    const shortTag = custom ? custom.short : 'MINCED';
    const valMult = custom ? custom.mult : 0.95;
    const color = custom ? custom.color : '#a36c7a';
    return {
        id: Date.now() + (nextMeatId++),
        name: shortTag,
        cutTag,
        grade: bullseyeHit ? 'A' : 'B',
        value: Math.max(10, Math.round(yInfo.gold * valMult)),
        gen: goat.gen,
        goatType: goat.dna.goatType,
        gender: goat.dna.gender,
        mutation: mut,
        weirdness: getWeirdnessScore(goat.dna),
        color,
        minced: true,
        leaded: true,
        isOccult: !!(custom && custom.isOccult)
    };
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
    if (Math.random() < 0.14) silhouette = pick(SILHOUETTES);

    // Mutations are rare and recessive: harder to pass down naturally!
    const aMut = a.mutation || 'none';
    const bMut = b.mutation || 'none';
    let mutation = 'none';
    if (aMut !== 'none' && bMut !== 'none') {
        mutation = Math.random() < 0.65 ? (Math.random() < 0.5 ? aMut : bMut) : 'none';
    } else if (aMut !== 'none' || bMut !== 'none') {
        mutation = Math.random() < 0.30 ? (aMut !== 'none' ? aMut : bMut) : 'none';
    }

    let coatType = Math.random() < 0.5 ? a.coatType : b.coatType;
    let hornType = Math.random() < 0.5 ? a.hornType : b.hornType;
    let collarType = Math.random() < 0.5 ? a.collarType : b.collarType;
    let orbiter = Math.random() < 0.5 ? a.orbiter : b.orbiter;

    if (Math.random() < 0.14) coatType = pick(['short', 'shaggy', 'spotted', 'belted', 'angora', 'striped']);
    if (Math.random() < 0.14 && hornType !== 'ram_curl') hornType = pick(['nub', 'curved', 'spiral', 'lyre', 'antler']);
    if (Math.random() < 0.10) collarType = pick(['rope', 'brass_bell', 'leather', 'floral_wreath']);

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
        floatingGap: mixNum(a.floatingGap, b.floatingGap, 0.0, 0.40, 0.12),

        coatType,
        coatHue: mixHue(a.coatHue, b.coatHue, gen < 2 ? 20 : 48 + naturalWeird * 50),
        coatSat: mixNum(a.coatSat, b.coatSat, 10, gen < 2 ? 44 : 82, 0.22),
        coatLight: mixNum(a.coatLight, b.coatLight, 24, 88, 0.20),
        patternHue: mixHue(a.patternHue, b.patternHue, gen < 2 ? 26 : 90),
        patternAmt: mixNum(a.patternAmt, b.patternAmt, 0.0, 0.95, 0.22),
        shagginess: mixNum(a.shagginess, b.shagginess, 0.05, 0.95, 0.20),

        hornType,
        hornLen: mixNum(a.hornLen, b.hornLen, 0.22, 1.05, 0.24),
        hornSpread: mixNum(a.hornSpread, b.hornSpread, 0.18, 0.72, 0.22),
        hornCurl: mixNum(a.hornCurl, b.hornCurl, 0.05, 0.95, 0.24),
        hornHue: mixHue(a.hornHue, b.hornHue, gen < 2 ? 28 : 90),
        hornGlow: mixNum(a.hornGlow, b.hornGlow, 0.0, 1.0, 0.10),
        chromaticShift: mixNum(a.chromaticShift, b.chromaticShift, 0.0, 1.0, 0.08),
        orbiter,

        bobSpeed: mixNum(a.bobSpeed, b.bobSpeed, 0.9, 3.0, 0.20),
        bobAmp: mixNum(a.bobAmp, b.bobAmp, 0.02, 0.12, 0.20),
        breathPulse: mixNum(a.breathPulse, b.breathPulse, 0.0, 0.18, 0.12),

        collarType,
        collarHue: mixHue(a.collarHue, b.collarHue, gen < 2 ? 22 : 70),
        bellHue: mixHue(a.bellHue, b.bellHue, gen < 2 ? 22 : 90)
    };

    // Ultra-rare spontaneous mutations (mutations primarily come from Rare Dealer Injections!)
    if (gen >= 2 && gen < 4 && Math.random() < 0.12) {
        dna.hornType = pick(['four_horn', 'lyre', 'antler', 'spiral']);
        if (Math.random() < 0.25) dna.goatType = pick(['shepherd', 'ram', 'billy', 'clover']);
    } else if (gen >= 4 && gen < 7 && Math.random() < 0.04) {
        dna.mutation = pick(['body_eyes', 'seraph_wings', 'ophanim_wheels']);
        dna.hornType = pick(['seraph_crown', 'four_horn', 'lyre']);
        dna.hornGlow = Math.max(dna.hornGlow, rand(0.45, 0.85));
        dna.coatType = Math.random() < 0.5 ? 'gilded' : dna.coatType;
        dna.collarType = 'bronze_censer';
        dna.orbiter = pick(['seraph_feathers', 'eye_rings']);
        if (dna.mutation === 'ophanim_wheels') dna.floatingGap = Math.max(dna.floatingGap, rand(0.14, 0.28));
    } else if (gen >= 7 && gen < 10 && Math.random() < 0.05) {
        dna.mutation = pick(['tentacle_beard', 'six_legs', 'void_wings']);
        dna.hornType = pick(['abyssal_tendril', 'four_horn', 'ram_curl']);
        dna.coatType = 'abyssal';
        dna.coatHue = rand(150, 215);
        dna.coatSat = rand(40, 72);
        dna.coatLight = rand(24, 42);
        dna.collarType = 'eldritch_sigil';
        dna.orbiter = pick(['void_spores', 'eye_rings']);
        dna.breathPulse = Math.max(dna.breathPulse, rand(0.06, 0.14));
        dna.floatingGap = Math.max(dna.floatingGap, rand(0.10, 0.26));
    } else if (gen >= 10 && !tonicId && Math.random() < 0.07) {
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

    // Special Rare-Dealer Mutation Injections (guaranteed mutation delivery!)
    if (tonicId === 'ocular_shot') {
        dna.mutation = 'body_eyes';
        dna.hornGlow = Math.max(dna.hornGlow, 0.55);
        dna.breathPulse = Math.max(dna.breathPulse, rand(0.06, 0.14));
        dna.orbiter = 'eye_rings';
    } else if (tonicId === 'seraph_shot') {
        dna.mutation = 'seraph_wings';
        dna.hornType = 'seraph_crown';
        dna.coatType = 'gilded';
        dna.hornGlow = Math.max(dna.hornGlow, rand(0.65, 0.95));
        dna.collarType = 'bronze_censer';
        dna.orbiter = 'seraph_feathers';
        dna.floatingGap = Math.max(dna.floatingGap, rand(0.12, 0.22));
    } else if (tonicId === 'ophanim_shot') {
        dna.mutation = 'ophanim_wheels';
        dna.hornType = 'seraph_crown';
        dna.coatType = 'gilded';
        dna.hornGlow = Math.max(dna.hornGlow, rand(0.70, 0.98));
        dna.collarType = 'bronze_censer';
        dna.orbiter = 'eye_rings';
        dna.floatingGap = Math.max(dna.floatingGap, rand(0.16, 0.28));
    } else if (tonicId === 'tentacle_shot') {
        dna.mutation = 'tentacle_beard';
        dna.hornType = 'abyssal_tendril';
        dna.coatType = 'abyssal';
        dna.coatHue = rand(152, 205);
        dna.coatSat = 56;
        dna.coatLight = 30;
        dna.collarType = 'eldritch_sigil';
        dna.orbiter = 'void_spores';
        dna.breathPulse = Math.max(dna.breathPulse, 0.10);
    } else if (tonicId === 'hexapod_shot') {
        dna.mutation = 'six_legs';
        dna.hornType = pick(['abyssal_tendril', 'four_horn']);
        dna.coatType = 'abyssal';
        dna.coatHue = rand(160, 212);
        dna.coatSat = 52;
        dna.coatLight = 28;
        dna.collarType = 'eldritch_sigil';
        dna.orbiter = 'void_spores';
    } else if (tonicId === 'void_shot') {
        dna.mutation = 'void_wings';
        dna.hornType = 'abyssal_tendril';
        dna.coatType = 'abyssal';
        dna.coatHue = rand(165, 225);
        dna.coatSat = 64;
        dna.coatLight = 26;
        dna.collarType = 'eldritch_sigil';
        dna.orbiter = 'void_spores';
        dna.floatingGap = Math.max(dna.floatingGap, rand(0.14, 0.28));
        dna.breathPulse = Math.max(dna.breathPulse, 0.12);
    } else if (tonicId === 'normal_shot') {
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
        dna.breathPulse = 0;
        dna.orbiter = 'none';
        dna.collarType = 'brass_bell';
    }

    // =========================================================================
    // SATYR & ENLIGHTENED HYBRID BREEDING MATRIX (order-independent!)
    // =========================================================================
    if (!tonicId) {
        const isSat = (x) => x.mutation === 'satyr';
        const isEnl = (x) => x.mutation === 'enlightened';
        const matchPair = (fnA, fnB) => (fnA(a) && fnB(b)) || (fnB(a) && fnA(b));

        if (matchPair(isEnl, isEnl)) {
            // 9. Enlightened + Enlightened -> NIRVANA
            dna.mutation = 'nirvana';
            dna.hornType = 'seraph_crown';
            dna.coatType = 'gilded';
            dna.coatHue = 46; dna.coatSat = 70; dna.coatLight = 84;
            dna.hornGlow = 1.0; dna.floatingGap = 0.35; dna.orbiter = 'eye_rings';
        } else if (matchPair(isEnl, isSat)) {
            // 8. Enlightened + Satyr -> THE UBER-GOAT
            dna.mutation = 'uber_goat';
            dna.hornType = 'seraph_crown';
            dna.coatType = 'gilded';
            dna.coatHue = 42; dna.coatSat = 60; dna.coatLight = 62;
            dna.hornHue = 46; dna.hornGlow = 0.92; dna.floatingGap = 0.16;
            dna.orbiter = 'seraph_feathers';
        } else if (matchPair(isEnl, isWingedGoat)) {
            // 6. Enlightened + Winged -> BIBLICAL SERAPH
            dna.mutation = 'biblical_seraph';
            dna.hornType = 'seraph_crown';
            dna.coatType = 'gilded';
            dna.coatHue = 44; dna.coatSat = 66; dna.coatLight = 78;
            dna.hornGlow = 0.98; dna.floatingGap = 0.28; dna.orbiter = 'seraph_feathers';
        } else if (matchPair(isEnl, isCthulhuGoat)) {
            // 7. Enlightened + Cthulhu -> THE DEMIURGE
            dna.mutation = 'demiurge';
            dna.hornType = 'abyssal_tendril';
            dna.coatType = 'abyssal';
            dna.coatHue = 276; dna.coatSat = 56; dna.coatLight = 30;
            dna.hornHue = 45; dna.hornGlow = 0.95; dna.floatingGap = 0.28;
            dna.collarType = 'eldritch_sigil'; dna.orbiter = 'eye_rings';
        } else if (matchPair(isEnl, isCanEaterGoat)) {
            // 5. Enlightened + Can-Eater -> DIOGENES GOAT (THE CYNIC)
            dna.mutation = 'diogenes';
            dna.goatType = 'billy';
            dna.coatType = 'shaggy';
            dna.coatHue = 32; dna.coatSat = 34; dna.coatLight = 54;
            dna.hornGlow = 0.35; dna.floatingGap = 0.0;
        } else if (matchPair(isSat, isSat)) {
            // 4. Satyr + Satyr -> THE TAXPAYER
            dna.mutation = 'taxpayer';
            dna.coatType = 'short';
            dna.coatHue = 212; dna.coatSat = 12; dna.coatLight = 46;
            dna.hornType = 'nub'; dna.hornLen = 0.22; dna.hornGlow = 0.0;
            dna.floatingGap = 0.0;
        } else if (matchPair(isSat, isWingedGoat)) {
            // 2. Satyr + Winged -> HARPY FAUN
            dna.mutation = 'harpy_faun';
            dna.hornType = 'lyre';
            dna.coatType = 'shaggy';
            dna.hornGlow = 0.35; dna.floatingGap = 0.14;
            dna.orbiter = 'seraph_feathers';
        } else if (matchPair(isSat, isCthulhuGoat)) {
            // 3. Satyr + Cthulhu -> CULT LEADER (SHUB-GOAT)
            dna.mutation = 'cult_leader';
            dna.coatType = 'abyssal';
            dna.coatHue = 268; dna.coatSat = 42; dna.coatLight = 26;
            dna.hornType = 'ram_curl'; dna.hornGlow = 0.45;
            dna.collarType = 'eldritch_sigil'; dna.orbiter = 'void_spores';
        } else if (matchPair(isSat, isEzekielGoat)) {
            // Satyr + Ezekiel -> THE ENLIGHTENED GOAT
            dna.mutation = 'enlightened';
            dna.hornType = 'seraph_crown';
            dna.coatType = 'gilded';
            dna.coatHue = 42; dna.coatSat = 52; dna.coatLight = 76;
            dna.hornHue = 44; dna.hornGlow = 0.96; dna.floatingGap = 0.24;
            dna.orbiter = 'eye_rings'; dna.collarType = 'bronze_censer';
        } else if (matchPair(isSat, isCanEaterGoat)) {
            // 1. Satyr + Can-Eater -> MOONSHINE SATYR
            dna.mutation = 'moonshine_satyr';
            dna.goatType = 'billy';
            dna.coatType = 'shaggy';
            dna.coatHue = 26; dna.coatSat = 44; dna.coatLight = 42;
            dna.hornGlow = 0.22; dna.floatingGap = 0.0;
        }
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

export function createSatyrGoat(motherGoat) {
    const m = motherGoat ? motherGoat.dna : {};
    const gen = Math.max(1, (motherGoat ? motherGoat.gen : 0) + 1);
    const dna = {
        gen,
        gender: Math.random() < 0.5 ? 'buck' : 'doe',
        goatType: m.goatType || 'billy',
        silhouette: 'standard',
        mutation: 'satyr',
        stamina: m.stamina ?? 0.60,
        bloatLimit: m.bloatLimit ?? 92,
        bodyLen: 0.96,
        bodyWidth: 0.42,
        legHeight: 0.72,
        neckLen: 0.44,
        headSize: 0.34,
        earLength: 0.26,
        earDroop: 0.0,
        beardLen: 0.28,
        tailLen: 0.24,
        floatingGap: 0.0,
        coatType: m.coatType || 'shaggy',
        coatHue: m.coatHue ?? 28,
        coatSat: m.coatSat ?? 36,
        coatLight: m.coatLight ?? 46,
        patternHue: m.patternHue ?? 20,
        patternAmt: 0.25,
        shagginess: 0.72,
        hornType: (m.hornType && m.hornType !== 'none') ? m.hornType : 'ram_curl',
        hornLen: Math.max(0.50, m.hornLen || 0.58),
        hornSpread: 0.44,
        hornCurl: 0.65,
        hornHue: m.hornHue ?? 34,
        hornGlow: 0.12,
        chromaticShift: 0.0,
        orbiter: 'none',
        bobSpeed: 1.8,
        bobAmp: 0.04,
        breathPulse: 0.0,
        collarType: 'floral_wreath',
        collarHue: 112,
        bellHue: 48
    };
    const names = generateGoatNames(dna);
    return {
        id: nextGoatId++,
        slot: -1,
        seed: Math.floor(Math.random() * 999999),
        gen,
        name: names.common,
        latin: names.latin,
        parents: ['Foreign Guy', motherGoat ? motherGoat.name : 'Doe'],
        growth: 0.32,
        growDuration: getGrowDuration(gen),
        fullness: 75,
        treats: 85,
        health: 100,
        dead: false,
        dna
    };
}

export function createNormalRecruitGoat() {
    const dna = {
        gen: 0,
        gender: Math.random() < 0.5 ? 'buck' : 'doe',
        goatType: pick(['dairy', 'mountain', 'clover', 'billy']),
        silhouette: 'standard',
        mutation: 'none',
        stamina: rand(0.38, 0.68),
        bloatLimit: 92,
        bodyLen: rand(0.95, 1.12),
        bodyWidth: rand(0.38, 0.46),
        legHeight: rand(0.58, 0.70),
        neckLen: 0.46,
        headSize: 0.34,
        earLength: 0.28,
        earDroop: rand(0.1, 0.5),
        beardLen: rand(0.14, 0.32),
        tailLen: 0.24,
        floatingGap: 0.0,
        coatType: pick(['short', 'spotted', 'belted', 'shaggy']),
        coatHue: rand(22, 44),
        coatSat: rand(14, 38),
        coatLight: rand(44, 84),
        patternHue: rand(18, 40),
        patternAmt: 0.35,
        shagginess: 0.3,
        hornType: pick(['nub', 'curved', 'spiral']),
        hornLen: rand(0.32, 0.54),
        hornSpread: 0.32,
        hornCurl: 0.25,
        hornHue: 34,
        hornGlow: 0.0,
        chromaticShift: 0.0,
        orbiter: 'none',
        bobSpeed: 1.5,
        bobAmp: 0.04,
        breathPulse: 0.0,
        collarType: 'rope',
        collarHue: 24,
        bellHue: 46
    };
    const names = generateGoatNames(dna);
    return {
        id: nextGoatId++,
        slot: -1,
        seed: Math.floor(Math.random() * 999999),
        gen: 0,
        name: names.common,
        latin: names.latin,
        parents: ['Cult Recruit', 'Meadow'],
        growth: 0.55,
        growDuration: 14,
        fullness: 70,
        treats: 80,
        health: 100,
        dead: false,
        dna
    };
}
