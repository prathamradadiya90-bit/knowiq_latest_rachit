import {
  AgeModeId,
  AppLanguage,
  CognitiveAreaId,
  QuestionItem,
  RoverCommand,
  RoverDirection,
} from '../types/knowiq';
import { levelDefaultRating } from './eloEngine';
import { SeededRng } from './seededRng';

const EXPLORER_PLUS: AgeModeId[] = ['explorer', 'teen', 'adult', 'classic', 'comfort'];

/**
 * 1. Interactive Balance Scale (Quantitative & Algebraic Reasoning)
 * Player adds/removes weight chips on the right pan until leftWeight === rightBase + sum(selectedChips).
 * Guaranteed exact solvability because the target is constructed directly from a valid chip subset!
 */
export function generateBalanceScale(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));

  const chipPool =
    lvl <= 2
      ? [1, 2, 3, 5, 7, 10]
      : lvl === 3
        ? [2, 3, 5, 7, 9, 12]
        : [3, 4, 6, 8, 11, 15];

  const subsetSize = lvl === 1 ? 2 : lvl <= 3 ? 3 : 3;
  const solutionChips = rng.shuffled(chipPool).slice(0, subsetSize);
  const neededDelta = solutionChips.reduce((a, b) => a + b, 0);

  const rightBaseWeight = lvl <= 2 ? rng.nextIntRange(2, 8) : rng.nextIntRange(6, 18);
  const leftTargetWeight = rightBaseWeight + neededDelta;

  let leftExpression = `${leftTargetWeight}`;
  let explainStep1 = `The left pan weighs ${leftTargetWeight}, and the right pan starts at ${rightBaseWeight}.`;
  if (lvl === 2) {
    const partA = rng.nextIntRange(5, Math.max(6, Math.floor(leftTargetWeight / 2)));
    const partB = leftTargetWeight - partA;
    leftExpression = `${partA} + ${partB}`;
    explainStep1 = `Left pan total: ${partA} + ${partB} = ${leftTargetWeight}.`;
  } else if (lvl === 3) {
    const mult = rng.pick([2, 3]);
    const base = Math.floor(leftTargetWeight / mult);
    const rem = leftTargetWeight - base * mult;
    leftExpression = rem > 0 ? `${mult} × ${base} + ${rem}` : `${mult} × ${base}`;
    explainStep1 = `Left pan total: ${leftExpression} = ${leftTargetWeight}.`;
  } else if (lvl >= 4) {
    const bonus = rng.nextIntRange(4, 12);
    const totalBeforeSub = leftTargetWeight + bonus;
    const half = Math.floor(totalBeforeSub / 2);
    const other = totalBeforeSub - half;
    leftExpression = `(${half} + ${other}) − ${bonus}`;
    explainStep1 = `Left pan total: (${half} + ${other}) − ${bonus} = ${totalBeforeSub} − ${bonus} = ${leftTargetWeight}.`;
  }

  return {
    id: `gen_bal_${lvl}_${seed}`,
    area: 'quantitative',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'BALANCE_SCALE',
    stem: `Balance the scale! Add weight chips to the right pan so both sides equal ${lvl === 1 ? leftTargetWeight : 'the exact same weight'}.`,
    options: [],
    correctIndex: 0,
    openAnswer: String(leftTargetWeight),
    explanationSteps: [
      explainStep1,
      `Right pan needed +${neededDelta} more (${rightBaseWeight} + ${neededDelta} = ${leftTargetWeight}), e.g. [${solutionChips.sort((a, b) => a - b).join(' + ')}].`,
    ],
    hints: [
      `First find the total on the left pan (${leftExpression}).`,
      `Subtract the right pan's base (${rightBaseWeight}) from the left total: you need +${neededDelta}.`,
    ],
    generatorName: 'balance_scale',
    generatorSeed: seed,
    variantGroup: `vg_balance_scale_l${lvl}`,
    visualPayload: {
      kind: 'BalanceScale',
      leftExpression,
      leftTargetWeight,
      rightBaseWeight,
      weightChips: chipPool,
      maxChips: 4,
    },
    choiceReason: 'Builds tactile algebraic balance and mental decomposition',
  };
}

/**
 * 2. Interactive 3×3 Logic Deduction Grid (Einstein-style mini elimination board)
 * Generates a guaranteed-unique 3×3 bijection with 3 crisp deductive clues.
 */
const LOGIC_THEMES: {
  title: string;
  rows: string[];
  cols: string[];
  verb: string;
}[] = [
  {
    title: 'Space Crew',
    rows: ['Aria', 'Bram', 'Cora'],
    cols: ['Mars', 'Europa', 'Titan'],
    verb: 'explored',
  },
  {
    title: 'Art Studio',
    rows: ['Dev', 'Elena', 'Finn'],
    cols: ['Cobalt', 'Amber', 'Jade'],
    verb: 'painted with',
  },
  {
    title: 'Science Fair',
    rows: ['Gita', 'Hugo', 'Iris'],
    cols: ['Solar', 'Magnet', 'Optics'],
    verb: 'built the',
  },
  {
    title: 'Music Trio',
    rows: ['Jaya', 'Kai', 'Lina'],
    cols: ['Violin', 'Flute', 'Cello'],
    verb: 'played the',
  },
  {
    title: 'Expedition Pack',
    rows: ['Milo', 'Nadia', 'Omar'],
    cols: ['Compass', 'Lantern', 'Map'],
    verb: 'carried the',
  },
];

export function generateLogicDeduction(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const theme = rng.pick(LOGIC_THEMES);

  // Choose a random permutation mapping row index -> col index
  const perm = rng.shuffled([0, 1, 2]);
  const rows = theme.rows;
  const cols = theme.cols;

  // Build 3 crisp clues that ALWAYS uniquely pin down `perm`!
  // Pattern A (Levels 1-2): 1 direct match + 2 negative eliminations
  // Pattern B (Levels 3-5): 3 pure negative eliminations (requires full matrix cross-out!)
  const rOrder = rng.shuffled([0, 1, 2]);
  const [r0, r1, r2] = rOrder;
  const c0 = perm[r0];
  const c1 = perm[r1];
  const c2 = perm[r2];

  let clues: string[];
  let explainSteps: string[];

  if (lvl <= 2) {
    clues = [
      `${rows[r0]} ${theme.verb} ${cols[c0]}.`,
      `${rows[r1]} did NOT choose ${cols[c2]}.`,
      `${rows[r2]} did NOT choose ${cols[c0]} or ${cols[c1]}.`,
    ];
    clues = rng.shuffled(clues);
    explainSteps = [
      `Clue directly locks ${rows[r0]} → ${cols[c0]}.`,
      `Since ${rows[r1]} did not take ${cols[c2]} (and ${cols[c0]} is taken), ${rows[r1]} → ${cols[c1]}, leaving ${rows[r2]} → ${cols[c2]}.`,
    ];
  } else {
    // 3 pure elimination clues that uniquely solve the 3×3 bijection:
    // Row r0 != c1 and r0 != c2  (forces r0 -> c0)
    // Row r1 != c2               (combined with c0 taken, forces r1 -> c1, and r2 -> c2)
    clues = rng.shuffled([
      `${rows[r0]} never ${theme.verb} ${cols[c1]}.`,
      `${rows[r0]} never ${theme.verb} ${cols[c2]}.`,
      `${rows[r1]} never ${theme.verb} ${cols[c2]}.`,
    ]);
    explainSteps = [
      `${rows[r0]} ruled out both ${cols[c1]} and ${cols[c2]}, so ${rows[r0]} must match ${cols[c0]}.`,
      `With ${cols[c0]} taken and ${rows[r1]} ruling out ${cols[c2]}, ${rows[r1]} → ${cols[c1]} and ${rows[r2]} → ${cols[c2]}.`,
    ];
  }

  return {
    id: `gen_loggrid_${lvl}_${seed}`,
    area: 'logic',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'LOGIC_DEDUCTION',
    stem: `${theme.title} Deduction: Use the 3 clues to place one ✓ in every row and column.`,
    options: [],
    correctIndex: 0,
    openAnswer: perm.join(','),
    explanationSteps: explainSteps,
    hints: [
      `Look for the person ruled out of two options — that forces their exact match first!`,
      `${rows[r0]} matches ${cols[c0]}. Now cross out that column for everyone else.`,
    ],
    generatorName: 'logic_deduction',
    generatorSeed: seed,
    variantGroup: `vg_logic_deduction_l${lvl}`,
    visualPayload: {
      kind: 'LogicDeduction',
      rowLabels: rows,
      colLabels: cols,
      clues,
      solutionRowToCol: perm,
    },
    choiceReason: 'Trains pure deductive elimination with zero guesswork',
  };
}

/**
 * 3. Interactive Spatial Rover Path Trace (Visual-Spatial & Mental Simulation)
 * Starts a rover on a 4×4 or 5×5 coordinate board facing N/E/S/W.
 * Player mentally follows turn + move commands and taps the final destination tile.
 */
const DIR_ORDER: RoverDirection[] = ['N', 'E', 'S', 'W'];
const DIR_VEC: Record<RoverDirection, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

function turnDir(dir: RoverDirection, turn: 'RIGHT' | 'LEFT'): RoverDirection {
  const idx = DIR_ORDER.indexOf(dir);
  return DIR_ORDER[(idx + (turn === 'RIGHT' ? 1 : 3)) % 4];
}

export function generateRoverPath(
  seed: number,
  level: number,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const gridSize = lvl <= 2 ? 4 : 5;

  let x = rng.nextIntRange(1, gridSize - 2);
  let y = rng.nextIntRange(1, gridSize - 2);
  const startIndex = y * gridSize + x;
  const startDir: RoverDirection = rng.pick(DIR_ORDER);
  let dir = startDir;

  const targetMoves = lvl === 1 ? 2 : lvl === 2 ? 3 : lvl === 3 ? 3 : 4;
  const commands: RoverCommand[] = [];
  const pathIndices: number[] = [startIndex];

  for (let m = 0; m < targetMoves; m++) {
    // Check how many steps forward are available in current direction
    const canMoveIn = (d: RoverDirection): number => {
      const [dx, dy] = DIR_VEC[d];
      let maxS = 0;
      while (
        x + dx * (maxS + 1) >= 0 &&
        x + dx * (maxS + 1) < gridSize &&
        y + dy * (maxS + 1) >= 0 &&
        y + dy * (maxS + 1) < gridSize &&
        maxS < 2
      ) {
        maxS++;
      }
      return maxS;
    };

    if (m > 0) {
      // Pick a turn (RIGHT or LEFT) that has room to move forward
      const rightD = turnDir(dir, 'RIGHT');
      const leftD = turnDir(dir, 'LEFT');
      const rightRoom = canMoveIn(rightD);
      const leftRoom = canMoveIn(leftD);

      let chosenTurn: 'RIGHT' | 'LEFT';
      if (rightRoom > 0 && leftRoom > 0) {
        chosenTurn = rng.nextIntRange(0, 1) === 0 ? 'RIGHT' : 'LEFT';
      } else if (rightRoom > 0) {
        chosenTurn = 'RIGHT';
      } else {
        chosenTurn = 'LEFT';
      }

      dir = turnDir(dir, chosenTurn);
      commands.push({
        kind: chosenTurn,
        label: chosenTurn === 'RIGHT' ? 'Turn Right ↻' : 'Turn Left ↺',
      });
    }

    const avail = canMoveIn(dir);
    if (avail > 0) {
      const steps = avail === 1 ? 1 : rng.nextIntRange(1, avail);
      const [dx, dy] = DIR_VEC[dir];
      for (let s = 0; s < steps; s++) {
        x += dx;
        y += dy;
        pathIndices.push(y * gridSize + x);
      }
      commands.push({
        kind: 'FORWARD',
        steps,
        label: `Forward ${steps}`,
      });
    }
  }

  // Ensure destination is never identical to start
  let targetIndex = y * gridSize + x;
  if (targetIndex === startIndex) {
    const [dx, dy] = DIR_VEC[dir];
    if (x + dx >= 0 && x + dx < gridSize && y + dy >= 0 && y + dy < gridSize) {
      x += dx;
      y += dy;
      targetIndex = y * gridSize + x;
      pathIndices.push(targetIndex);
      commands.push({ kind: 'FORWARD', steps: 1, label: 'Forward 1' });
    }
  }

  // Add 1-2 decorative crater obstacles NOT on the path so the map looks like a rich tactile mission board
  const visited = new Set(pathIndices);
  const freeCells = Array.from({ length: gridSize * gridSize }, (_, i) => i).filter(
    (i) => !visited.has(i)
  );
  const blockedIndices = rng.shuffled(freeCells).slice(0, lvl >= 3 ? 2 : 1);

  const dirNames: Record<RoverDirection, string> = {
    N: 'North (Up)',
    E: 'East (Right)',
    S: 'South (Down)',
    W: 'West (Left)',
  };

  return {
    id: `gen_rover_${lvl}_${seed}`,
    area: 'visual_spatial',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: lvl,
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'PATH_TRACE',
    stem: `Trace the rover's route from the start tile (facing ${dirNames[startDir]}) and tap where it lands!`,
    options: [],
    correctIndex: 0,
    openAnswer: String(targetIndex),
    explanationSteps: [
      `Start at Row ${Math.floor(startIndex / gridSize) + 1}, Col ${(startIndex % gridSize) + 1} facing ${dirNames[startDir]}.`,
      `Following ${commands.map((c) => c.label).join(' → ')} lands on Row ${y + 1}, Col ${x + 1}.`,
    ],
    hints: [
      `Remember: Right/Left turns are from the rover's own viewpoint (not always screen right!).`,
      `After the first command, the rover is at Row ${Math.floor((pathIndices[Math.min(2, pathIndices.length - 1)]) / gridSize) + 1}, Col ${((pathIndices[Math.min(2, pathIndices.length - 1)]) % gridSize) + 1}.`,
    ],
    generatorName: 'rover_path',
    generatorSeed: seed,
    variantGroup: `vg_rover_path_l${lvl}`,
    visualPayload: {
      kind: 'PathTrace',
      gridSize,
      startIndex,
      startDir,
      commands,
      targetIndex,
      pathIndices,
      blockedIndices,
    },
    choiceReason: 'Trains egocentric mental rotation and spatial tracking',
  };
}

/**
 * 4. Interactive Semantic Group Discovery (NYT Connections-inspired 4-of-8 board)
 * Covers `verbal`, `crystallized`, and `creativity` with rich tactile tile selection!
 */
interface GroupBankItem {
  area: CognitiveAreaId;
  level: number;
  groupTitle: string;
  hint: string;
  members: [string, string, string, string];
  decoys: [string, string, string, string];
}

const GROUP_SORT_BANK: GroupBankItem[] = [
  {
    area: 'verbal',
    level: 1,
    groupTitle: 'Words that mean "Swift / Fast"',
    hint: 'Look for 4 synonyms of speed or quickness.',
    members: ['Brisk', 'Nimble', 'Fleet', 'Rapid'],
    decoys: ['Sturdy', 'Hollow', 'Placid', 'Distant'],
  },
  {
    area: 'verbal',
    level: 2,
    groupTitle: 'Palindromes (read the same backwards)',
    hint: 'Check the spelling of each word from right to left!',
    members: ['Level', 'Radar', 'Kayak', 'Civic'],
    decoys: ['River', 'Laser', 'Canoe', 'Metro'],
  },
  {
    area: 'verbal',
    level: 3,
    groupTitle: 'Words that follow "SUN___"',
    hint: 'Try putting the word "SUN" in front of each tile.',
    members: ['Dial', 'Flower', 'Beam', 'Burn'],
    decoys: ['Clock', 'Root', 'Wave', 'Frost'],
  },
  {
    area: 'creativity',
    level: 2,
    groupTitle: 'Things with "Hands" but no fingers',
    hint: 'Think metaphorically about objects that have hands.',
    members: ['Clock', 'Poker', 'Stopwatch', 'Compass'],
    decoys: ['Pillow', 'Candle', 'Bridge', 'Kettle'],
  },
  {
    area: 'creativity',
    level: 3,
    groupTitle: 'Things that have a "Neck"',
    hint: 'Which 4 items share an anatomical word for a narrow part?',
    members: ['Bottle', 'Guitar', 'Shirt', 'Giraffe'],
    decoys: ['Hammer', 'Drum', 'Belt', 'Turtle'],
  },
  {
    area: 'creativity',
    level: 4,
    groupTitle: 'Words that can precede "BOARD"',
    hint: 'Try adding the word "BOARD" after each tile.',
    members: ['Key', 'Dash', 'Chalk', 'Skate'],
    decoys: ['Lock', 'Sprint', 'Ink', 'Wheel'],
  },
  {
    area: 'crystallized',
    level: 1,
    groupTitle: 'Noble Gases on the Periodic Table',
    hint: 'Look for 4 inert chemical elements.',
    members: ['Helium', 'Neon', 'Argon', 'Xenon'],
    decoys: ['Carbon', 'Copper', 'Quartz', 'Bronze'],
  },
  {
    area: 'crystallized',
    level: 2,
    groupTitle: 'World Capital Cities',
    hint: 'Four tiles are national capitals; four are famous rivers or regions.',
    members: ['Kyoto', 'Lisbon', 'Nairobi', 'Ottawa'].map((c) => (c === 'Kyoto' ? 'Tokyo' : c)) as [
      string,
      string,
      string,
      string,
    ],
    decoys: ['Amazon', 'Sahara', 'Alps', 'Danube'],
  },
  {
    area: 'crystallized',
    level: 3,
    groupTitle: 'Moons in Our Solar System',
    hint: 'Distinguish moons from planets or constellations.',
    members: ['Europa', 'Titan', 'Phobos', 'Ganymede'],
    decoys: ['Orion', 'Mercury', 'Vega', 'Andromeda'],
  },
  {
    area: 'verbal',
    level: 4,
    groupTitle: 'Silent-Letter Words',
    hint: 'Say each word aloud — four begin with a silent consonant.',
    members: ['Knight', 'Psalm', 'Gnome', 'Wrist'],
    decoys: ['Kite', 'Spark', 'Globe', 'Twist'],
  },
];

export function generateCategorySort(
  seed: number,
  level: number,
  targetArea?: CognitiveAreaId,
  language: AppLanguage = 'en'
): QuestionItem {
  const rng = new SeededRng(seed);
  const lvl = Math.max(1, Math.min(5, level));
  const areaFiltered = targetArea
    ? GROUP_SORT_BANK.filter((g) => g.area === targetArea)
    : GROUP_SORT_BANK;
  const pool = areaFiltered.length > 0 ? areaFiltered : GROUP_SORT_BANK;
  const picked = rng.pick(pool);

  const combined = [
    ...picked.members.map((text) => ({ text, isMember: true })),
    ...picked.decoys.map((text) => ({ text, isMember: false })),
  ];
  const shuffled = rng.shuffled(combined);
  const tiles = shuffled.map((t) => t.text);
  const correctIndices = shuffled
    .map((t, idx) => (t.isMember ? idx : -1))
    .filter((idx) => idx >= 0);

  return {
    id: `gen_grp_${lvl}_${seed}`,
    area: targetArea ?? picked.area,
    ageModes: EXPLORER_PLUS,
    difficultyLevel: Math.max(1, Math.min(5, Math.round((lvl + picked.level) / 2))),
    itemRating: levelDefaultRating(lvl),
    language,
    type: 'GROUP_SORT',
    stem: 'Find the hidden link! Select the exact 4 tiles that belong to the same secret group.',
    options: [],
    correctIndex: 0,
    openAnswer: correctIndices.join(','),
    explanationSteps: [
      `Hidden Category: ${picked.groupTitle}.`,
      `Matching 4 tiles: ${picked.members.join(' · ')}.`,
    ],
    hints: [
      picked.hint,
      `One of the 4 matching tiles is "${picked.members[0]}" — find 3 others that fit the same rule!`,
    ],
    generatorName: 'category_sort',
    generatorSeed: seed,
    variantGroup: `vg_group_sort_${picked.groupTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24)}`,
    visualPayload: {
      kind: 'GroupSort',
      promptCategoryHint: picked.hint,
      groupTitle: picked.groupTitle,
      tiles,
      correctIndices,
      pickCount: 4,
    },
    choiceReason: 'Strengthens lateral categorization and semantic linking',
  };
}
