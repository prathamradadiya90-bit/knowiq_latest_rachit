import {
  AgeModeId,
  AppLanguage,
  CognitiveAreaId,
  MatrixCell,
  QuestionItem,
  ScenarioCategory,
} from '../types/knowiq';
import { levelDefaultRating } from './eloEngine';
import { getGeneratorLocale } from './generatorLocales';
import {
  generateBalanceScale,
  generateCategorySort,
  generateLogicDeduction,
  generateRoverPath,
} from './interactiveGenerators';
import { SeededRng } from './seededRng';

const EXPLORER_PLUS: AgeModeId[] = ['explorer', 'teen', 'adult', 'classic', 'comfort'];

export function generateNumberSeries(
  seed: number,
  level: number,
  scenario?: ScenarioCategory,
  language: AppLanguage = 'en'
): QuestionItem {
  const loc = getGeneratorLocale(language);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  let seq: number[] = [];
  let answer = 0;
  let ruleText = '';

  if (lvl === 1) {
    const start = rng.nextIntRange(2, 12);
    const step = rng.nextIntRange(2, 7);
    seq = [0, 1, 2, 3].map((i) => start + i * step);
    answer = start + 4 * step;
    ruleText = `Each number adds ${step} (${seq[0]} + ${step} = ${seq[1]}, …). ${seq[3]} + ${step} = ${answer}.`;
  } else if (lvl === 2) {
    const start = rng.nextIntRange(2, 5);
    const ratio = rng.nextIntRange(2, 3);
    seq = [0, 1, 2, 3].map((i) => start * Math.pow(ratio, i));
    answer = seq[3] * ratio;
    ruleText = `Each number is multiplied by ${ratio}. ${seq[3]} × ${ratio} = ${answer}.`;
  } else if (lvl === 3) {
    const start = rng.nextIntRange(2, 10);
    const baseStep = rng.nextIntRange(2, 4);
    seq = [start];
    let step = baseStep;
    for (let i = 0; i < 3; i++) {
      seq.push(seq[seq.length - 1] + step);
      step += 2;
    }
    answer = seq[seq.length - 1] + step;
    ruleText = `The gap grows by +2 each step (+${baseStep}, +${baseStep + 2}, +${baseStep + 4}, +${step}). ${seq[seq.length - 1]} + ${step} = ${answer}.`;
  } else if (lvl === 4) {
    const start = rng.nextIntRange(10, 20);
    const up = rng.nextIntRange(4, 9);
    const down = rng.nextIntRange(1, 3);
    seq = [
      start,
      start + up,
      start + up - down,
      start + 2 * up - down,
      start + 2 * up - 2 * down,
    ];
    answer = seq[seq.length - 1] + up;
    ruleText = `Steps alternate +${up} and −${down}. After −${down} comes +${up}: ${seq[seq.length - 1]} + ${up} = ${answer}.`;
  } else {
    const a = rng.nextIntRange(2, 6);
    const b = rng.nextIntRange(3, 8);
    seq = [a, b];
    for (let i = 0; i < 3; i++) {
      seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
    }
    answer = seq[seq.length - 1] + seq[seq.length - 2];
    ruleText = `Each term is the sum of the previous two (${seq[seq.length - 2]} + ${seq[seq.length - 1]} = ${answer}).`;
  }

  const distractors: number[] = [];
  const deltas = rng.shuffled([-6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8]);
  for (const d of deltas) {
    const cand = answer + d;
    if (cand > 0 && cand !== answer && !distractors.includes(cand)) {
      distractors.push(cand);
    }
    if (distractors.length === 4) break;
  }
  const optionsInt = [...distractors, answer].sort((x, y) => x - y);
  const correctIndex = optionsInt.indexOf(answer);

  const seqStr = seq.join(', ');
  const stem = scenario
    ? loc.numberSeriesScenario(scenario, seqStr)
    : loc.numberSeriesDefault(seqStr);

  return {
    id: `gen_num_${lvl}_${seed}`,
    area: 'quantitative',
    scenarioCategory: scenario,
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'MULTIPLE_CHOICE',
    stem,
    options: optionsInt.map(String),
    correctIndex,
    explanationSteps: [loc.numberSeriesStepIntro, ruleText],
    hints: [loc.numberSeriesHint1, loc.numberSeriesHint2],
    generatorName: 'number_series',
    generatorSeed: seed,
    variantGroup: `vg_num_series_l${lvl}`,
    choiceReason: `Builds quantitative pattern tracking at Level ${lvl}`,
  };
}

function matrixCellKey(c: MatrixCell): string {
  return `${c.shape}_${c.count}_${c.fill}_${c.colorIndex}_${c.rotationDeg}`;
}

export function generateMatrix(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const loc = getGeneratorLocale(language);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const shapes = rng.shuffled(['circle', 'square', 'triangle', 'diamond'] as const).slice(0, 3);
  const fills = rng.shuffled(['solid', 'striped', 'outline'] as const);

  const cells: (MatrixCell | null)[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) {
        cells.push(null);
      } else {
        cells.push({
          shape: shapes[(r + c) % 3],
          count: lvl >= 3 ? (c % 3) + 1 : 1,
          fill: fills[r],
          colorIndex: r,
          rotationDeg: lvl >= 4 ? ((r + c) * 45) % 180 : 0,
        });
      }
    }
  }

  const answerCell: MatrixCell = {
    shape: shapes[(2 + 2) % 3],
    count: lvl >= 3 ? 3 : 1,
    fill: fills[2],
    colorIndex: 2,
    rotationDeg: lvl >= 4 ? (4 * 45) % 180 : 0,
  };

  // Build guaranteed-unique distractors via canonical cell key
  const candidatePool: MatrixCell[] = [
    { ...answerCell, shape: shapes[0] },
    { ...answerCell, shape: shapes[2] },
    { ...answerCell, fill: fills[0], colorIndex: 0 },
    { ...answerCell, fill: fills[1], colorIndex: 1 },
    { ...answerCell, count: lvl >= 3 ? 2 : 2 },
    { ...answerCell, fill: fills[1], colorIndex: 1, shape: shapes[0] },
    { ...answerCell, fill: fills[0], colorIndex: 0, shape: shapes[2] },
  ];

  const uniqueDistractors: MatrixCell[] = [];
  const seen = new Set<string>([matrixCellKey(answerCell)]);
  for (const cand of candidatePool) {
    const key = matrixCellKey(cand);
    if (!seen.has(key)) {
      seen.add(key);
      uniqueDistractors.push(cand);
    }
    if (uniqueDistractors.length === 4) break;
  }

  const rawOptions = [answerCell, ...uniqueDistractors];
  const order = rng.shuffled([0, 1, 2, 3, 4]);
  const shuffledCells = order.map((idx) => rawOptions[idx]);
  const correctIndex = order.indexOf(0);

  return {
    id: `gen_mat_${lvl}_${seed}`,
    area: 'fluid',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'PATTERN_MATRIX',
    stem: loc.matrixStem,
    options: shuffledCells.map((c) => `${c.count}× ${c.fill} ${c.shape}`),
    correctIndex,
    explanationSteps: [
      loc.matrixRowRule,
      lvl >= 3 ? loc.matrixColRuleCount : loc.matrixColRuleShape,
    ],
    hints: [loc.matrixHint1, loc.matrixHint2],
    generatorName: 'matrix_3x3',
    generatorSeed: seed,
    variantGroup: `vg_matrix_l${lvl}`,
    visualPayload: { kind: 'MatrixGrid', cells },
    optionVisualCells: shuffledCells,
    choiceReason: `Strengthens visual rule induction at Level ${lvl}`,
  };
}

function normalizePoints(pts: [number, number][]): [number, number][] {
  const minX = Math.min(...pts.map((p) => p[0]));
  const minY = Math.min(...pts.map((p) => p[1]));
  return pts
    .map(([x, y]): [number, number] => [x - minX, y - minY])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

// True clockwise rotation in SVG screen coordinates (x right, y down)
function rotatePointsCW(pts: [number, number][], angle: number): [number, number][] {
  const norm = ((angle % 360) + 360) % 360;
  const rotated = pts.map(([x, y]): [number, number] => {
    if (norm === 90) return [-y, x];
    if (norm === 180) return [-x, -y];
    if (norm === 270) return [y, -x];
    return [x, y];
  });
  return normalizePoints(rotated);
}

function mirrorPoints(pts: [number, number][]): [number, number][] {
  const maxX = Math.max(...pts.map((p) => p[0]));
  return normalizePoints(pts.map(([x, y]): [number, number] => [maxX - x, y]));
}

function shapeKey(pts: [number, number][]): string {
  return normalizePoints(pts)
    .map(([x, y]) => `${x}:${y}`)
    .join('|');
}

// 6 strictly chiral, orthogonally connected polyominoes (all 8 orientations guaranteed distinct)
const CHIRAL_POLYOMINOES: [number, number][][] = [
  // L-tetromino
  [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
  ],
  // F-pentomino
  [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ],
  // P-pentomino
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [0, 2],
  ],
  // Y-pentomino
  [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 1],
  ],
  // N-pentomino
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 2],
    [1, 3],
  ],
  // Long-L pentomino
  [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 3],
  ],
];

export function generateRotation(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const loc = getGeneratorLocale(language);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const pool = lvl <= 2 ? CHIRAL_POLYOMINOES.slice(0, 3) : CHIRAL_POLYOMINOES;
  const base = normalizePoints(rng.pick(pool));
  const deg = rng.pick([90, 180, 270]);

  const targetRotated = rotatePointsCW(base, deg);
  const mirroredBase = mirrorPoints(base);

  // Build strictly deduplicated distractors (mirrors + wrong angles)
  const distractorCandidates: [number, number][][] = [
    mirrorPoints(targetRotated),
    rotatePointsCW(mirroredBase, (deg + 90) % 360),
    rotatePointsCW(base, (deg + 90) % 360),
    rotatePointsCW(base, (deg + 180) % 360),
    rotatePointsCW(base, (deg + 270) % 360),
    rotatePointsCW(mirroredBase, deg),
    rotatePointsCW(mirroredBase, (deg + 180) % 360),
    rotatePointsCW(mirroredBase, (deg + 270) % 360),
  ];

  const seen = new Set<string>([shapeKey(targetRotated)]);
  const uniqueDistractors: [number, number][][] = [];
  for (const cand of distractorCandidates) {
    const key = shapeKey(cand);
    if (!seen.has(key)) {
      seen.add(key);
      uniqueDistractors.push(cand);
    }
    if (uniqueDistractors.length === 4) break;
  }

  const candidates = [targetRotated, ...uniqueDistractors];
  const order = rng.shuffled([0, 1, 2, 3, 4]);
  const orderedShapes = order.map((idx) => candidates[idx]);
  const correctIndex = order.indexOf(0);

  return {
    id: `gen_rot_${lvl}_${seed}`,
    area: 'visual_spatial',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'ROTATION_CHOICE',
    stem: loc.rotationStem(deg),
    options: ['A', 'B', 'C', 'D', 'E'].map((l) => loc.tileLabel(l)),
    correctIndex,
    explanationSteps: [
      loc.rotationExplain1(deg),
      loc.rotationExplain2(String.fromCharCode(65 + correctIndex)),
    ],
    hints: [loc.rotationHint1(deg), loc.rotationHint2],
    generatorName: 'polyomino_rotation',
    generatorSeed: seed,
    variantGroup: `vg_rotation_l${lvl}`,
    visualPayload: {
      kind: 'PolyominoRotation',
      targetShape: base,
      rotatedDegree: deg,
      optionShapes: orderedShapes,
    },
    choiceReason: 'Practises accurate mental rotation without mirror confusion',
  };
}

export function generateMemoryGrid(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const loc = getGeneratorLocale(language);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const gridSize = lvl <= 2 ? 3 : 4;
  const count = lvl === 1 ? 3 : lvl === 2 ? 4 : lvl === 3 ? 5 : lvl === 4 ? 6 : 7;
  const allIndices = Array.from({ length: gridSize * gridSize }, (_, i) => i);
  const chosen = rng.shuffled(allIndices).slice(0, count).sort((a, b) => a - b);
  const flashMillis =
    lvl === 1 ? 2400 : lvl === 2 ? 2200 : lvl === 3 ? 2100 : lvl === 4 ? 1950 : 1800;

  return {
    id: `gen_mem_${lvl}_${seed}`,
    area: 'short_term',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'MEMORY_GRID',
    stem: loc.memoryGridStem(count),
    options: [],
    correctIndex: 0,
    openAnswer: chosen.join(','),
    explanationSteps: [
      loc.memoryGridExplain1(count, chosen.map((i) => i + 1).join(', ')),
      loc.memoryGridExplain2,
    ],
    hints: [loc.memoryGridHint1, loc.memoryGridHint2],
    generatorName: 'memory_grid',
    generatorSeed: seed,
    variantGroup: `vg_memory_grid_l${lvl}`,
    visualPayload: { kind: 'MemoryGrid', gridSize, highlightedCells: chosen, flashMillis },
    choiceReason: 'Trains short-term spatial recall',
  };
}

export function generateWorkingMemoryOrder(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const loc = getGeneratorLocale(language);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const count = lvl <= 2 ? 4 : lvl <= 4 ? 5 : 6;
  const digitPool = ['2', '3', '4', '5', '6', '7', '8', '9'];
  const seq = rng.shuffled(digitPool).slice(0, count);
  const reverse = lvl >= 2;
  const expected = reverse ? [...seq].reverse() : [...seq].sort((a, b) => Number(a) - Number(b));
  const stem = reverse
    ? loc.wmReverseStem(seq.join(' · '))
    : loc.wmAscStem(seq.join(' · '));

  return {
    id: `gen_wm_${lvl}_${seed}`,
    area: 'working_memory',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'ORDER_SEQUENCE',
    stem,
    options: [],
    correctIndex: 0,
    openAnswer: expected.join(','),
    explanationSteps: [
      loc.wmExplainOrig(seq.join(' → ')),
      reverse
        ? loc.wmExplainRev(expected.join(' → '))
        : loc.wmExplainAsc(expected.join(' → ')),
    ],
    hints: [
      reverse ? loc.wmHintReverse(seq[seq.length - 1]) : loc.wmHintAsc(expected[0]),
      loc.wmHint2,
    ],
    generatorName: 'working_memory_order',
    generatorSeed: seed,
    variantGroup: `vg_wm_order_l${lvl}`,
    visualPayload: {
      kind: 'Sequence',
      itemsToOrder: rng.shuffled(seq),
      expectedOrder: expected,
      reverseInstruction: reverse,
    },
    choiceReason: 'Challenges holding and transforming a sequence in working memory',
  };
}

export function generateSymbolSearch(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const loc = getGeneratorLocale(language);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const symbols = ['★', '✦', '◆', '▲', '●', '❖', '⬢', '✸'];
  const target = rng.pick(symbols);
  const decoys = symbols.filter((s) => s !== target);
  const gridSize = lvl >= 3 ? 16 : 12;
  const targetCount = lvl >= 3 ? rng.nextIntRange(4, 5) : rng.nextIntRange(3, 4);
  const targetIndices = rng
    .shuffled(Array.from({ length: gridSize }, (_, i) => i))
    .slice(0, targetCount)
    .sort((a, b) => a - b);
  const gridSymbols = Array.from({ length: gridSize }, (_, idx) =>
    targetIndices.includes(idx) ? target : rng.pick(decoys)
  );

  return {
    id: `gen_spd_${lvl}_${seed}`,
    area: 'processing_speed',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'SYMBOL_SEARCH',
    stem: loc.symbolSearchStem(target),
    options: [],
    correctIndex: 0,
    openAnswer: targetIndices.join(','),
    explanationSteps: [
      loc.symbolSearchExplain1(targetCount, target, gridSize),
      loc.symbolSearchExplain2,
    ],
    hints: [loc.symbolSearchHint1, loc.symbolSearchHint2(targetCount, target)],
    generatorName: 'symbol_search',
    generatorSeed: seed,
    variantGroup: `vg_symbol_search_l${lvl}`,
    visualPayload: {
      kind: 'SymbolSearch',
      targetSymbol: target,
      gridSymbols,
      targetIndices,
    },
    choiceReason: 'Practises fast, accurate visual scanning',
  };
}

const PAIRS_THEMES: { name: string; pairs: [string, string][] }[] = [
  {
    name: 'Nature & Earth',
    pairs: [
      ['Sun', 'Solar'],
      ['River', 'Delta'],
      ['Seed', 'Sprout'],
      ['Volcano', 'Magma'],
      ['Glacier', 'Iceberg'],
      ['Tide', 'Moon'],
      ['Pollen', 'Hive'],
      ['Cloud', 'Rain'],
    ],
  },
  {
    name: 'Science & Instruments',
    pairs: [
      ['Compass', 'Direction'],
      ['Thermometer', 'Temperature'],
      ['Barometer', 'Pressure'],
      ['Lens', 'Focus'],
      ['Telescope', 'Stars'],
      ['Prism', 'Spectrum'],
      ['Magnet', 'Poles'],
      ['Pendulum', 'Rhythm'],
    ],
  },
  {
    name: 'World & Landmarks',
    pairs: [
      ['Japan', 'Tokyo'],
      ['Egypt', 'Cairo'],
      ['France', 'Paris'],
      ['Brazil', 'Amazon'],
      ['Nepal', 'Everest'],
      ['Italy', 'Rome'],
      ['Kenya', 'Nairobi'],
      ['Greece', 'Athens'],
    ],
  },
  {
    name: 'Craft & Everyday',
    pairs: [
      ['Key', 'Lock'],
      ['Anchor', 'Harbor'],
      ['Brush', 'Canvas'],
      ['Needle', 'Thread'],
      ['Quill', 'Ink'],
      ['Oar', 'Canoe'],
      ['Baton', 'Orchestra'],
      ['Bridge', 'Canyon'],
    ],
  },
];

export function generateLongTermPairs(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const loc = getGeneratorLocale(language);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const theme = rng.pick(PAIRS_THEMES);
  const pairCount = lvl >= 3 ? 4 : 3;
  const chosen = rng.shuffled(theme.pairs).slice(0, pairCount);
  const leftItems = chosen.map((p) => p[0]);
  const rightItems = rng.shuffled(chosen.map((p) => p[1]));
  const correctPairs: Record<number, number> = {};
  chosen.forEach((pair, idx) => {
    correctPairs[idx] = rightItems.indexOf(pair[1]);
  });

  return {
    id: `gen_ltm_${lvl}_${seed}`,
    area: 'long_term',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'PAIRS_MATCH',
    stem: loc.pairsStem(theme.name),
    options: [],
    correctIndex: 0,
    openAnswer: Object.entries(correctPairs)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([k, v]) => `${k}:${v}`)
      .join(','),
    explanationSteps: chosen.map(([a, b]) => loc.pairsConnect(a, b)),
    hints: [loc.pairsHint1, loc.pairsHint2],
    generatorName: 'pairs_match',
    generatorSeed: seed,
    variantGroup: `vg_pairs_l${lvl}`,
    visualPayload: { kind: 'Pairs', leftItems, rightItems, correctPairs },
    choiceReason: 'Strengthens associative recall across rich knowledge domains',
  };
}

export function generateArithmeticChallenge(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const loc = getGeneratorLocale(language);
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  let stem = '';
  let answer = 0;
  let ruleText = '';
  let hint1 = '';

  if (lvl === 1) {
    const a = rng.nextIntRange(12, 36);
    const b = rng.nextIntRange(8, 25);
    const c = rng.nextIntRange(3, 12);
    answer = a + b - c;
    stem = loc.arithL1(a, b, c);
    ruleText = `${a} + ${b} = ${a + b}, ${a + b} − ${c} = ${answer}.`;
    hint1 = `${a} + ${b} = ${a + b}, then − ${c}.`;
  } else if (lvl === 2) {
    const packs = rng.nextIntRange(4, 9);
    const perPack = rng.nextIntRange(6, 12);
    const bonus = rng.nextIntRange(3, 14);
    answer = packs * perPack + bonus;
    stem = loc.arithL2(packs, perPack, bonus);
    ruleText = `(${packs} × ${perPack}) + ${bonus} = ${packs * perPack} + ${bonus} = ${answer}.`;
    hint1 = `(${packs} × ${perPack}) + ${bonus}`;
  } else if (lvl === 3) {
    // Guarantee exact integer percentage discount (zero rounding error)
    const pct = rng.pick([10, 20, 25, 50]);
    const unit = pct === 25 ? 20 : 10;
    const price = rng.nextIntRange(3, 9) * unit;
    const save = (price * pct) / 100;
    answer = price - save;
    stem = loc.arithL3(price, pct);
    ruleText = `${pct}% × ${price} = ${save}; ${price} − ${save} = ${answer}.`;
    hint1 = `${pct}% of ${price} = ${save}`;
  } else if (lvl === 4) {
    const x = rng.nextIntRange(5, 16);
    const m = rng.nextIntRange(3, 6);
    const k = rng.nextIntRange(4, 15);
    const total = m * x + k;
    answer = x;
    stem = loc.arithL4(m, k, total);
    ruleText = `${total} − ${k} = ${m * x}; ${m * x} ÷ ${m} = ${answer}.`;
    hint1 = `${total} − ${k} = ${m * x}`;
  } else if (seed % 2 === 0) {
    // Level 5A: Varied speeds divisible by 6 with exact integer fractional-hour distance
    const speed = rng.pick([36, 42, 48, 54, 60, 66, 72, 78, 84, 90]);
    const hours = rng.nextIntRange(2, 5);
    const extraMin = rng.pick([10, 20, 30, 40, 50]);
    const partialDist = (speed * extraMin) / 60;
    answer = speed * hours + partialDist;
    stem = loc.arithL5Speed(speed, hours, extraMin);
    ruleText = `${speed} × ${hours} = ${speed * hours}, + (${speed} × ${extraMin}/60 = ${partialDist}) = ${answer}.`;
    hint1 = `${speed} × ${hours} + (${speed} × ${extraMin}/60)`;
  } else {
    // Level 5B: Clean proportional rate reasoning
    const ratePerMin = rng.nextIntRange(4, 9);
    const t1 = rng.nextIntRange(4, 8);
    const liters1 = ratePerMin * t1;
    const t2 = t1 + rng.nextIntRange(5, 11);
    answer = ratePerMin * t2;
    stem = loc.arithL5Rate(liters1, t1, t2);
    ruleText = `${liters1} ÷ ${t1} = ${ratePerMin}; ${ratePerMin} × ${t2} = ${answer}.`;
    hint1 = `${liters1} ÷ ${t1} = ${ratePerMin} / min`;
  }

  const distractors: number[] = [];
  const deltas = rng.shuffled([-12, -8, -6, -4, -2, 2, 4, 6, 8, 10, 12]);
  for (const delta of deltas) {
    const cand = answer + delta;
    if (cand > 0 && cand !== answer && !distractors.includes(cand)) {
      distractors.push(cand);
    }
    if (distractors.length === 4) break;
  }
  const optionsInt = [...distractors, answer].sort((a, b) => a - b);
  const correctIndex = optionsInt.indexOf(answer);

  return {
    id: `gen_arith_${lvl}_${seed}`,
    area: 'quantitative',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'MULTIPLE_CHOICE',
    stem,
    options: optionsInt.map(String),
    correctIndex,
    explanationSteps: [loc.arithStepIntro, ruleText],
    hints: [hint1, loc.arithHintEstimate],
    generatorName: 'arithmetic_challenge',
    generatorSeed: seed,
    variantGroup: `vg_arith_l${lvl}`,
    choiceReason: `Builds mental arithmetic agility at Intensity Level ${lvl}`,
  };
}

export function generateForArea(
  area: CognitiveAreaId,
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem | null {
  const absSeed = Math.abs(seed);
  switch (area) {
    case 'quantitative':
      if (absSeed % 3 === 0) return generateBalanceScale(seed, level, language);
      if (absSeed % 3 === 1) return generateArithmeticChallenge(seed, level, language);
      return generateNumberSeries(seed, level, undefined, language);
    case 'fluid':
      return generateMatrix(seed, level, language);
    case 'visual_spatial':
      return absSeed % 2 === 0
        ? generateRoverPath(seed, level, language)
        : generateRotation(seed, level, language);
    case 'short_term':
      return generateMemoryGrid(seed, level, language);
    case 'working_memory':
      return generateWorkingMemoryOrder(seed, level, language);
    case 'processing_speed':
      return generateSymbolSearch(seed, level, language);
    case 'long_term':
      return generateLongTermPairs(seed, level, language);
    case 'logic':
      return absSeed % 2 === 0 ? generateLogicDeduction(seed, level, language) : null;
    case 'verbal':
    case 'creativity':
    case 'crystallized':
      return absSeed % 3 === 0 ? generateCategorySort(seed, level, area, language) : null;
    default:
      return null;
  }
}
