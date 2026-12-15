import {
  AgeModeId,
  AppLanguage,
  AreaProgress,
  COGNITIVE_AREAS,
  CognitiveAreaId,
  QuestionItem,
  QuestionType,
  ReviewEntry,
  ScenarioCategory,
} from '../types/knowiq';
import { HINDI_CHARACTER_QUESTIONS } from '../data/hindiCharacters';
import {
  areaLevelFromRating,
  evaluateSafetyNet,
  levelDefaultRating,
  selectBestNextItem,
} from './eloEngine';
import {
  generateArithmeticChallenge,
  generateForArea,
  generateLongTermPairs,
  generateMatrix,
  generateMemoryGrid,
  generateNumberSeries,
  generateRotation,
  generateSymbolSearch,
  generateWorkingMemoryOrder,
} from './generators';
import { SeededRng } from './seededRng';

const EXPLORER_PLUS: AgeModeId[] = ['explorer', 'teen', 'adult', 'classic', 'comfort'];
const KIDS_MODES: AgeModeId[] = ['tiny', 'little'];

function mcq(
  id: string,
  area: CognitiveAreaId,
  level: number,
  stem: string,
  options: string[],
  correctIndex: number,
  explanationSteps: string[],
  hints: string[],
  scenarioCategory?: ScenarioCategory,
  type: QuestionType = 'MULTIPLE_CHOICE'
): QuestionItem {
  return {
    id,
    area,
    scenarioCategory,
    ageModes: EXPLORER_PLUS,
    difficultyLevel: level,
    itemRating: levelDefaultRating(level),
    language: 'en',
    type,
    stem,
    options,
    correctIndex,
    explanationSteps,
    hints,
    variantGroup: `vg_${id}`,
    choiceReason: 'Creative 5-option challenge',
  };
}

function kidItem(
  id: string,
  area: CognitiveAreaId,
  stem: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  hint1: string
): QuestionItem {
  return {
    id,
    area,
    ageModes: KIDS_MODES,
    difficultyLevel: 1,
    itemRating: 800,
    language: 'en',
    type: 'PICTURE_MATCH',
    stem,
    options,
    correctIndex,
    explanationSteps: [explanation],
    hints: [hint1, 'Take your time and tap the picture that fits!'],
    variantGroup: `vg_${id}`,
    choiceReason: 'Playful 5-choice discovery',
  };
}

// All MCQ items use 5 creative options (A-E)
export const WRITTEN_ITEMS: QuestionItem[] = [
  mcq('v_1', 'verbal', 1, "Which word means almost the SAME as 'brief'?", ['Short', 'Heavy', 'Loud', 'Bright', 'Slow'], 0,
    ["'Brief' describes something lasting a short amount of time."],
    ["Think of a 'brief' meeting.", 'Is it about size, sound, or duration?'], 'everyday'),
  mcq('v_2', 'verbal', 1, "Which word is the OPPOSITE of 'scarce'?", ['Plentiful', 'Tiny', 'Distant', 'Silent', 'Fragile'], 0,
    ["'Scarce' means rare; 'plentiful' means abundant."],
    ['If water is scarce in a desert, there is very little of it.', "Look for a word meaning 'plenty'."]),
  mcq('v_3', 'verbal', 2, "Creative link: How are a 'lantern' and a 'compass' allies on a dark hike?", ['Both help you navigate safely', 'Both float on oceans', 'Both measure wind speed', 'Both run on gears', 'Both cool your water'], 0,
    ['A lantern illuminates the path and a compass points true direction.'],
    ['Think about what both help a traveler do at night.', 'Focus on finding the way safely.']),
  mcq('v_4', 'verbal', 2, "Train announcement: 'Boarding will commence shortly.' What does 'commence' mean?", ['Begin', 'Cancel', 'Finish', 'Delay', 'Switch'], 0,
    ["'Commence' means to start or begin."],
    ["Travel announcements use formal verbs for 'start'.", 'Will passengers get on soon, or leave?'], 'travel'),
  mcq('v_5', 'verbal', 3, "Creative analogy: 'Seed' is to 'Forest' as 'Spark' is to ___.", ['Wildfire', 'Cloud', 'Pebble', 'Shadow', 'Anchor'], 0,
    ['One tiny seed grows into a forest; one spark can ignite a wildfire.'],
    ['Look for a huge outcome started by something small.', 'What grows rapidly from a spark?']),
  mcq('v_6', 'verbal', 3, "Lateral puzzle: A word has 6 letters; take away 1 letter and 12 remain. Which word?", ['Dozens', 'Eleven', 'Seconds', 'Castle', 'Planet'], 0,
    ["'Dozens' has 6 letters — remove 's' and you get 'dozen' (12)!"],
    ['Think of another word for the number 12.', 'Try removing the final letter of each choice.'], 'problem_solving'),
  mcq('v_7', 'verbal', 4, "Creative riddle: What has keys that open no locks, space without rooms, and lets you enter without walking in?", ['A Keyboard', 'A Piano Bench', 'A Passport', 'A Compass', 'A Suitcase'], 0,
    ['A computer keyboard has physical keys, a Spacebar, and an Enter key!'],
    ['Look at the words: keys, space, and enter.', 'Think about what you type on every day.'], 'problem_solving'),
  mcq('v_8', 'verbal', 4, "Which pair shares the closest creative relationship to 'Anchor : Ship'?", ['Brake : Bicycle', 'Pillow : Curtain', 'Spoon : Envelope', 'Brush : Ladder', 'Cloud : Mountain'], 0,
    ['An anchor stops a ship from drifting; a brake stops a bicycle in motion.'],
    ['Ask what job an anchor does for a ship.', 'Look for another device that stops movement.']),
  mcq('k_1', 'crystallized', 1, 'Which planet in our Solar System spins on its side like a rolling barrel?', ['Uranus', 'Mercury', 'Mars', 'Jupiter', 'Venus'], 0,
    ['Uranus has an extreme axial tilt of ~98°, making it appear to roll on its side.'],
    ['It is an ice giant beyond Saturn.', 'Starts with the letter U.'], 'observation'),
  mcq('k_2', 'crystallized', 2, 'Facing East on a compass, you turn 90° right, then 180° around. Which direction now?', ['North', 'South', 'West', 'East', 'Northeast'], 0,
    ['East + 90° right = South; turning 180° around from South faces North!'],
    ['Step 1: East turned 90° right is South.', 'Step 2: Opposite of South is North.'], 'travel'),
  mcq('k_3', 'crystallized', 2, 'In cybersecurity, why is two-factor login (password + phone code) far stronger?', ['An attacker needs two independent proofs', 'It compresses the internet speed', 'It deletes browser cookies', 'It replaces Wi-Fi signals', 'It locks screen brightness'], 0,
    ['Even if someone guesses your password, they still lack your second device factor.'],
    ['Think about needing both a key and a PIN.', 'Two independent locks protect better than one.']),
  mcq('k_4', 'crystallized', 3, 'Why does a metal spoon feel colder than a wooden spoon in the exact same kitchen?', ['Metal conducts heat away from your hand faster', 'Metal creates cold air inside', 'Wood generates warmth', 'Metal absorbs light rays', 'Wood is heavier per inch'], 0,
    ['Both sit at room temperature, but metal pulls heat out of your skin rapidly.'],
    ['Are both spoons actually at room temperature?', 'Think about heat conduction.']),
  mcq('k_5', 'crystallized', 4, 'How does your heart beat ~100,000 times a day without you thinking about it?', ['Natural electrical pacemaker cells', 'Manual lung pressure', 'Gravity pulling blood down', 'Knee reflex signals', 'Stomach muscle waves'], 0,
    ['The heart’s sinoatrial (SA) node acts as a built-in natural pacemaker.'],
    ['Think of a tiny electrical clock inside the right atrium.', 'It works automatically inside the heart itself.'], 'observation'),
  mcq('l_1', 'logic', 1, 'Which item is the ODD ONE OUT?', ['Bicycle', 'Apple', 'Mango', 'Banana', 'Orange'], 0,
    ['Apple, mango, banana, and orange are fruits; a bicycle is a vehicle.'],
    ['Four items are edible fruits.', 'Which one has wheels?'], undefined, 'ODD_ONE_OUT'),
  mcq('l_2', 'logic', 1, 'Creative deduction: A rooster lays an egg on the peak of a pointed barn roof. Which side does it roll?', ['Roosters do not lay eggs', 'Left side', 'Right side', 'Straight down the chimney', 'Wind blows it north'], 0,
    ['Only hens lay eggs — roosters never lay eggs!'],
    ['Read the bird name very carefully before doing roof physics!', 'Can a rooster lay an egg?'], 'problem_solving'),
  mcq('l_3', 'logic', 2, 'Maya is taller than Riya. Riya is taller than Sam. Kabir is taller than Maya. Who is SECOND shortest?', ['Riya', 'Sam', 'Maya', 'Kabir', 'Cannot tell'], 0,
    ['Order tallest to shortest: Kabir > Maya > Riya > Sam. Second shortest is Riya.'],
    ['Rank all four names from tallest to shortest.', 'Sam is shortest; who stands right above Sam?']),
  mcq('l_4', 'logic', 3, 'Creative logic: If 5 machines take 5 minutes to make 5 gadgets, how long do 100 machines take for 100 gadgets?', ['5 minutes', '100 minutes', '1 minute', '20 minutes', '500 minutes'], 0,
    ['Each machine makes 1 gadget in 5 minutes — working in parallel, 100 machines make 100 gadgets in 5 minutes!'],
    ['How long does ONE machine take to make ONE gadget?', 'All 100 machines run at the exact same time.'], 'problem_solving'),
  mcq('l_5', 'logic', 4, "Three boxes are wrongly labelled 'Apples', 'Oranges', and 'Mixed'. You pick an apple from 'Mixed'. What is inside 'Oranges'?", ['Mixed', 'Apples', 'Oranges', 'Empty', 'Pears'], 0,
    ["Since 'Mixed' is wrong and gave an apple, it has only Apples. 'Oranges' cannot have Oranges or Apples, so it is Mixed."],
    ['Remember every single label is wrong.', "If 'Mixed' only has Apples, what remains for 'Oranges'?"], 'problem_solving'),
  mcq('l_6', 'logic', 5, 'Creative cipher: If BRAIN is coded as CSBJO, how is LOGIC written?', ['MPHJD', 'KNFHB', 'MPHID', 'NQJKE', 'LPHJD'], 0,
    ['Each letter shifts +1 forward in the alphabet: L→M, O→P, G→H, I→J, C→D.'],
    ['Compare B→C, R→S, A→B.', 'Move every letter in LOGIC one step forward.']),
  // Creativity & Mind-Storming (Level 1 to Level 5)
  mcq('cr_1', 'creativity', 1, 'Mind-Storming: A man walks out in heavy rain without an umbrella or hat, yet not a single hair on his head gets wet. Why?', ['He is completely bald', 'He ran faster than rain', 'Raindrops missed him', 'He walked backwards', 'He wore sunglasses'], 0,
    ['If he has zero hair on his head, no hair can get wet!'],
    ['Read "not a single hair" very literally.', 'Think about who has no hair to get wet.'], 'problem_solving'),
  mcq('cr_2', 'creativity', 2, 'Alternative Uses: You are locked in a sunny cabin with only a shiny metal spoon and a mirror. Which clever combination helps signal a rescue plane?', ['Bounce sunlight off the mirror', 'Tap the wooden door softly', 'Bury the spoon in sand', 'Hide under the table', 'Draw on the wall'], 0,
    ['A mirror acts as a heliograph, reflecting concentrated sunlight beams visible for kilometers!'],
    ['Planes high in the sky spot bright flashes of light.', 'Which object redirects sunbeams sharply?'], 'problem_solving'),
  mcq('cr_3', 'creativity', 3, 'Lateral Riddle: Two fathers and two sons go fishing. Each catches one fish, yet the total is only 3 fish. How is that possible?', ['There are only 3 people: grandfather, father, son', 'One fish jumped back in', 'They shared one fishing rod', 'A pelican ate the fourth fish', 'They counted backwards'], 0,
    ['The middle person is simultaneously a son (to the grandfather) and a father (to his own son)!'],
    ['One person can hold two roles in a family.', 'Count three generations instead of four separate people.'], 'problem_solving'),
  mcq('cr_4', 'creativity', 4, 'Lateral Thinking: How can you drop a raw egg 1 meter onto a hard concrete floor without cracking its shell?', ['Drop it from 2 meters — the first 1 meter falls cleanly in mid-air', 'Freeze it inside solid butter', 'Coat it with chalk dust', 'Wait until midnight', 'Drop it sideways slowly'], 0,
    ['Dropping from 2 meters means it travels through the first 1 meter without hitting the concrete yet!'],
    ['Think carefully about when the egg actually touches the floor.', 'Does a 1-meter drop imply landing at 1 meter?'], 'problem_solving'),
  mcq('cr_5', 'creativity', 5, 'Divergent Synthesis: A hospital pharmacy needs zero electricity during a blackout to keep vaccines cool. Which design principle works best?', ['Evaporative clay-pot cooling + insulated shade', 'Shining bright LED spotlights', 'Running fans without batteries', 'Sealing pots inside black metal', 'Stirring water rapidly'], 0,
    ['Pot-in-pot evaporative cooling (zeer pot) uses water evaporation and porous clay to drop internal temperature naturally without power!'],
    ['Remember how sweating cools human skin.', 'Evaporation absorbs heat from the inner chamber.'], 'problem_solving'),
  // Family Relations & Kinship Logic (Level 1 to Level 5)
  mcq('fam_1', 'family_relations', 1, 'Meera says, "Ravi is the brother of my mother." How is Ravi related to Meera?', ['Maternal Uncle', 'Cousin', 'Grandfather', 'Nephew', 'Brother-in-law'], 0,
    ['Your mother’s brother is your maternal uncle.'],
    ['Draw two levels: Mother’s generation and Meera’s generation.', 'What do we call a mother’s brother?'], 'everyday'),
  mcq('fam_2', 'family_relations', 2, 'Pointing to a boy, Asha says, "He is the only son of my grandfather’s only daughter." If Asha is female, how is she related to the boy?', ['Sister', 'Mother', 'Aunt', 'Cousin', 'Niece'], 0,
    ['Grandfather’s only daughter is Asha’s mother. Her only son is Asha’s brother — making Asha his sister!'],
    ['Identify who "grandfather’s only daughter" is first.', 'Asha and the boy share the same mother.'], 'everyday'),
  mcq('fam_3', 'family_relations', 3, 'Arjun and Rohan are brothers. Kavya is Arjun’s daughter. Priya is Rohan’s wife. How is Kavya related to Priya?', ['Niece', 'Daughter', 'Sister', 'Aunt', 'Granddaughter'], 0,
    ['Rohan is Kavya’s paternal uncle; therefore Rohan’s wife Priya is Kavya’s aunt, and Kavya is Priya’s niece.'],
    ['Trace Arjun → Kavya, then across to Rohan and Priya.', 'Your husband’s brother’s daughter is your...'], 'everyday'),
  mcq('fam_4', 'family_relations', 4, 'A family photo shows 1 grandmother, 1 grandfather, 2 mothers, 2 fathers, 4 children, and 3 grandchildren. What is the MINIMUM number of people in the photo?', ['7 people', '13 people', '10 people', '9 people', '5 people'], 0,
    ['2 grandparents + their son & daughter-in-law (or 2 parents) + 3 grandchildren = 7 people overlapping roles!'],
    ['Parents are also children of the grandparents!', 'Try fitting grandparents, 2 parents, and 3 kids together.'], 'problem_solving'),
  mcq('fam_5', 'family_relations', 5, 'In a family tree: P is the father of Q, Q is the sister of R, R is married to S, and T is S’s daughter. How is P related to T?', ['Maternal/Paternal Grandfather', 'Uncle', 'Father', 'Brother-in-law', 'Cousin'], 0,
    ['P is R’s father (since Q and R are siblings), and R is T’s parent — so P is T’s grandfather!'],
    ['Map Q and R as children of P first.', 'Next step one generation down from R to T.'], 'everyday'),
  // Social & Emotional Intelligence (Level 1 to Level 5)
  mcq('soc_1', 'social_iq', 1, 'During a group school project, Maya speaks quietly and keeps getting interrupted. What shows the highest social intelligence?', ['Pause the group and ask Maya to share her full idea', 'Speak louder so the meeting finishes fast', 'Ignore it and assign Maya typing only', 'Tell everyone to stop talking completely', 'Skip Maya’s section to save time'], 0,
    ['Actively creating space for quieter teammates surfaces better ideas and builds psychological safety.'],
    ['Think about how a strong leader helps every voice get heard.', 'Look for empathy combined with practical inclusion.'], 'everyday'),
  mcq('soc_2', 'social_iq', 2, 'A patient in a hospital clinic looks anxious while holding a complex form. What is the best first response?', ['Smile warmly, greet them by name, and offer to walk through it step-by-step', 'Hand them a longer rulebook to read', 'Say "Just fill every box quickly"', 'Look down at your clipboard without speaking', 'Tell them to ask someone outside'], 0,
    ['Warm eye contact, calm tone, and clear step-by-step help lower stress immediately.'],
    ['Anxious people process clear, calm steps much better than rush or silence.', 'Which option lowers stress and solves the form problem?'], 'everyday'),
  mcq('soc_3', 'social_iq', 3, 'Two teammates disagree sharply over a design choice. How do you guide them from argument to collaboration?', ['Ask each person what goal matters most to them and find shared criteria', 'Flip a coin immediately', 'Pick your closest friend’s side', 'Cancel the project feature altogether', 'Send a harsh group message'], 0,
    ['Shifting from personal positions ("my way") to shared goals ("speed & clarity") unlocks win-win solutions.'],
    ['Focus on underlying needs instead of taking sides.', 'Look for a unifying criterion both care about.'], 'planning'),
  mcq('soc_4', 'social_iq', 4, 'You accidentally give wrong directions to a visitor. Ten seconds later you realize the mistake. Best move?', ['Catch up politely, apologize directly, and give the right route', 'Stay quiet hoping they figure it out', 'Walk away faster so they do not see you', 'Blame the street signs loudly', 'Wait until tomorrow'], 0,
    ['Fast accountability fixes the mistake before they walk far and builds immediate trust.'],
    ['Ten seconds is plenty of time to fix it!', 'Honesty + swift action saves them time.'], 'travel'),
  mcq('soc_5', 'social_iq', 5, 'You notice a close colleague making repeated tiny errors this week when they are normally meticulous. Best supportive approach?', ['Check in privately with kindness and ask how they are doing', 'Announce every mistake in the team chat', 'Secretly redo their work without saying anything', 'Report them immediately without speaking to them', 'Joke loudly about their errors'], 0,
    ['Sudden drops in precision often signal stress or fatigue; a private, non-judgmental check-in helps both the person and the work.'],
    ['Protect their dignity first with a private conversation.', 'Curiosity beats criticism.'], 'planning'),
  // Extra General Knowledge (School, Hospital, Ocean, Space)
  mcq('k_6', 'crystallized', 1, 'Which organ pumps oxygenated blood through arteries to the entire human body?', ['The Heart', 'The Stomach', 'The Liver', 'The Kidney', 'The Spleen'], 0,
    ['The muscular heart drives blood through arteries and veins continuously.'],
    ['Feel the rhythmic beat on your chest.', 'Which organ works like a dual pump?'], 'observation'),
  mcq('k_7', 'crystallized', 2, 'In a school science lab, which instrument measures electric current in a circuit?', ['Ammeter', 'Barometer', 'Hygrometer', 'Anemometer', 'Periscope'], 0,
    ['Current is measured in amperes using an ammeter!'],
    ['Electric current unit = Ampere.', 'Barometer measures air pressure; anemometer measures wind.'], 'observation'),
  mcq('k_8', 'crystallized', 4, 'Why do deep-sea submarines use round, thick titanium spheres for crew cabins?', ['Spheres spread high water pressure evenly in all directions', 'Spheres spin faster through seaweed', 'Squares absorb too much moonlight', 'Titanium floats like cork', 'Round windows zoom in naturally'], 0,
    ['Curved spherical geometry has no weak corners, distributing crushing deep-ocean pressure uniformly.'],
    ['Think about why eggshells and arches resist heavy squeezing.', 'Corners concentrate stress; curves spread it.'], 'observation'),
];

export const KIDS_ITEMS: QuestionItem[] = [
  kidItem('kid_v1', 'verbal', 'Tap the happy sun!', ['☀️ Sun', '🌧️ Rain', '🌙 Moon', '❄️ Snow', '💨 Wind'], 0, 'The bright yellow sun shines in the sky!', 'Look for the bright yellow sunshine.'),
  kidItem('kid_f1', 'fluid', 'Pattern: 🍎 🍌 🍎 🍌 🍎 ?', ['🍌', '🍎', '🍇', '🍉', '🍓'], 0, 'Apple, banana, apple, banana — banana comes next!', 'Say apple, banana out loud.'),
  kidItem('kid_wm1', 'working_memory', 'Which animal came SECOND? 🐶 Dog, 🐱 Cat, 🐰 Bunny', ['🐱 Cat', '🐶 Dog', '🐰 Bunny', '🦊 Fox', '🐼 Panda'], 0, 'Dog was 1st, Cat was 2nd!', 'Count 1-2 from the left.'),
  kidItem('kid_sp1', 'processing_speed', 'Tap the group with ALL stars!', ['⭐ ⭐ ⭐', '⭐ 🌙 ⭐', '🌙 ☀️ ⭐', '☀️ ⭐ ☁️', '🌙 ⭐ 🌙'], 0, 'Three bright stars together!', 'Check that every picture is a star.'),
  kidItem('kid_vs1', 'visual_spatial', 'Which shape is a round circle?', ['⚪', '⬜', '🔺', '🔶', '⭐'], 0, 'A circle is smooth and round with no corners!', 'Look for a shape like a ball.'),
  kidItem('kid_q1', 'quantitative', 'Which basket has the MOST strawberries?', ['🍓🍓🍓🍓', '🍓🍓', '🍓', '🍓🍓🍓', '🍽️'], 0, '4 strawberries is the most!', 'Count each group slowly.'),
  kidItem('kid_c1', 'crystallized', 'Which animal lives in the ocean?', ['🐳 Whale', '🦁 Lion', '🦜 Parrot', '🐘 Elephant', '🐇 Rabbit'], 0, 'Whales swim happily in the deep sea!', 'Which one loves water?'),
  kidItem('kid_l1', 'logic', 'Which one does NOT belong with fruits? 🍌 🍇 🚗 🍎', ['🚗 Car', '🍌 Banana', '🍎 Apple', '🍇 Grapes', '🥭 Mango'], 0, 'Bananas, grapes, apples, and mangoes are foods; a car drives on roads!', 'Four are yummy foods.'),
];

export const HINDI_ITEMS: QuestionItem[] = [
  ...HINDI_CHARACTER_QUESTIONS,
  {
    id: 'hi_v1',
    area: 'verbal',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: 2,
    itemRating: 900,
    language: 'hi',
    type: 'MULTIPLE_CHOICE',
    stem: "'परिश्रम' शब्द का सबसे निकट अर्थ कौन-सा है?",
    options: ['मेहनत', 'आराम', 'सपना', 'यात्रा', 'आलस्य'],
    correctIndex: 0,
    explanationSteps: ["'परिश्रम' का अर्थ लगन से की गई मेहनत है।"],
    hints: ['जब कोई विद्यार्थी मन लगाकर पढ़ता है, तो वह क्या करता है?', "यह 'आलस्य' का उल्टा है।"],
    variantGroup: 'vg_hi_v1',
    choiceReason: 'शब्दावली और अर्थ की समझ',
  },
  {
    id: 'hi_l1',
    area: 'logic',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: 2,
    itemRating: 900,
    language: 'hi',
    type: 'ODD_ONE_OUT',
    stem: 'इनमें से अलग शब्द चुनें:',
    options: ['तबला', 'कमल', 'गुलाब', 'चमेली', 'सूरजमुखी'],
    correctIndex: 0,
    explanationSteps: ['कमल, गुलाब, चमेली और सूरजमुखी फूल हैं, जबकि तबला वाद्य यंत्र है।'],
    hints: ['चार विकल्प फूलों के नाम हैं।', 'संगीत से जुड़ा शब्द कौन-सा है?'],
    variantGroup: 'vg_hi_l1',
    choiceReason: 'तर्क और वर्गीकरण अभ्यास',
  },
  {
    id: 'hi_q1',
    area: 'quantitative',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: 2,
    itemRating: 900,
    language: 'hi',
    type: 'MULTIPLE_CHOICE',
    stem: 'एक डिब्बे में 6 लड्डू हैं। ऐसे 5 डिब्बों में कुल कितने लड्डू होंगे?',
    options: ['30', '11', '25', '36', '24'],
    correctIndex: 0,
    explanationSteps: ['5 × 6 = 30 लड्डू।'],
    hints: ['6 को 5 बार जोड़ें या गुणा करें।', '6, 12, 18, 24, ...'],
    variantGroup: 'vg_hi_q1',
    choiceReason: 'संख्या और गुणा अभ्यास',
  },
  {
    id: 'hi_c1',
    area: 'crystallized',
    ageModes: EXPLORER_PLUS,
    difficultyLevel: 2,
    itemRating: 900,
    language: 'hi',
    type: 'MULTIPLE_CHOICE',
    stem: 'पौधे दिन में प्रकाश संश्लेषण के दौरान मुख्य रूप से कौन-सी गैस छोड़ते हैं?',
    options: ['ऑक्सीजन', 'नाइट्रोजन', 'मीथेन', 'हीलियम', 'आर्गन'],
    correctIndex: 0,
    explanationSteps: ['पेड़-पौधे सूर्य के प्रकाश में भोजन बनाते समय ऑक्सीजन छोड़ते हैं।'],
    hints: ['साँस लेने के लिए हमें किस गैस की ज़रूरत होती है?', 'हरियाली से हवा ताज़ा क्यों लगती है?'],
    variantGroup: 'vg_hi_c1',
    choiceReason: 'सामान्य विज्ञान ज्ञान',
  },
];

export function shuffleMcqOptions(item: QuestionItem, seed: number): QuestionItem {
  if (item.options.length <= 1 || item.optionVisualCells) return item;
  const rng = new SeededRng(seed);
  const indices = rng.shuffled(item.options.map((_, i) => i));
  return {
    ...item,
    options: indices.map((i) => item.options[i]),
    correctIndex: indices.indexOf(item.correctIndex),
  };
}

export function buildHindiCharacterSessionQuestions(count: number, seed: number): {
  questions: QuestionItem[];
  beatLabels: string[];
} {
  const rng = new SeededRng(seed);
  const pool = rng.shuffled(HINDI_ITEMS);
  const picked = Array.from({ length: count }, (_, idx) =>
    shuffleMcqOptions(pool[idx % pool.length], seed + idx * 41)
  );
  const beatLabels = picked.map((_, i) =>
    i === 0 ? 'स्वर' : i === picked.length - 1 ? 'शिखर' : 'वर्णमाला'
  );
  return { questions: picked, beatLabels };
}

function resolveAdaptiveLevel(
  area: CognitiveAreaId,
  fallbackDifficulty: number,
  areaProgress?: Record<CognitiveAreaId, AreaProgress>
): number {
  const prog = areaProgress?.[area];
  if (!prog || prog.totalAttempts === 0) {
    return Math.max(1, Math.min(5, fallbackDifficulty));
  }
  const eloLvl = areaLevelFromRating(prog.rating);
  const blended = Math.round((eloLvl + fallbackDifficulty) / 2);
  const safety = evaluateSafetyNet(prog.recentResults);
  const offset =
    safety === 'STEP_UP'
      ? 1
      : safety === 'STEP_DOWN_TWO_WRONG' || safety === 'STEP_DOWN_WORKED_EXAMPLE'
        ? -1
        : 0;
  return Math.max(1, Math.min(5, blended + offset));
}

function generateVariantForReviewEntry(
  entry: ReviewEntry,
  seed: number,
  writtenPool: QuestionItem[],
  language: AppLanguage,
  areaProgress?: Record<CognitiveAreaId, AreaProgress>
): QuestionItem | null {
  const prog = areaProgress?.[entry.area];
  const baseLvl = prog ? areaLevelFromRating(prog.rating) : 2;
  // Step down 1 level gently if the user has missed this concept repeatedly
  const targetLvl = Math.max(1, Math.min(5, entry.needsWorkedExample ? baseLvl - 1 : baseLvl));
  const vg = entry.variantGroup;

  if (vg.startsWith('vg_num_series_')) return generateNumberSeries(seed, targetLvl, undefined, language);
  if (vg.startsWith('vg_arith_')) return generateArithmeticChallenge(seed, targetLvl, language);
  if (vg.startsWith('vg_matrix_')) return generateMatrix(seed, targetLvl, language);
  if (vg.startsWith('vg_rotation_')) return generateRotation(seed, targetLvl, language);
  if (vg.startsWith('vg_memory_grid_')) return generateMemoryGrid(seed, targetLvl, language);
  if (vg.startsWith('vg_wm_order_')) return generateWorkingMemoryOrder(seed, targetLvl, language);
  if (vg.startsWith('vg_symbol_search_')) return generateSymbolSearch(seed, targetLvl, language);
  if (vg.startsWith('vg_pairs_')) return generateLongTermPairs(seed, targetLvl, language);

  const exactWritten = writtenPool.find((w) => w.variantGroup === vg);
  if (exactWritten) return shuffleMcqOptions(exactWritten, seed);

  const gen = generateForArea(entry.area, seed, targetLvl, language);
  if (gen) return gen;

  const sameAreaWritten = writtenPool.filter((w) => w.area === entry.area);
  if (sameAreaWritten.length > 0) {
    const rng = new SeededRng(seed);
    return shuffleMcqOptions(rng.pick(sameAreaWritten), seed);
  }
  return null;
}

export function buildMistakeReviewQuestions(params: {
  count: number;
  seed: number;
  ageMode: AgeModeId;
  language: AppLanguage;
  reviewEntries: Record<string, ReviewEntry>;
  areaProgress?: Record<CognitiveAreaId, AreaProgress>;
  todayEpochDay: number;
}): { questions: QuestionItem[]; beatLabels: string[] } {
  const { count, seed, ageMode, language, reviewEntries, areaProgress, todayEpochDay } = params;
  const isKids = ageMode === 'tiny' || ageMode === 'little';
  if (isKids) {
    return buildSessionQuestions({ count, seed, ageMode, language, difficulty: 1, areaProgress });
  }

  const writtenPool = language === 'hi' ? [...HINDI_ITEMS, ...WRITTEN_ITEMS] : WRITTEN_ITEMS;
  const dueEntries = Object.values(reviewEntries)
    .filter((r) => r.missesLast14Days > 0 || r.nextReviewEpochDay <= todayEpochDay)
    .sort((a, b) => {
      if (b.missesLast14Days !== a.missesLast14Days) return b.missesLast14Days - a.missesLast14Days;
      return a.nextReviewEpochDay - b.nextReviewEpochDay;
    });

  const results: QuestionItem[] = [];
  const beatLabels: string[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < dueEntries.length && results.length < count; i++) {
    const entry = dueEntries[i];
    const itemSeed = seed + i * 389 + 17;
    const item = generateVariantForReviewEntry(entry, itemSeed, writtenPool, language, areaProgress);
    if (item && !usedIds.has(item.id)) {
      usedIds.add(item.id);
      results.push({ ...item, id: `rev_${item.id}_${seed}_${results.length}` });
      beatLabels.push(entry.missesLast14Days >= 2 ? 'Focus Retry' : 'Smart Review');
    }
  }

  // Top up any remaining slots from the user's lowest-rated areas
  if (results.length < count) {
    const weakestAreas = [...COGNITIVE_AREAS]
      .sort(
        (a, b) =>
          (areaProgress?.[a.id]?.rating ?? 840) - (areaProgress?.[b.id]?.rating ?? 840)
      )
      .map((a) => a.id);

    let areaCursor = 0;
    while (results.length < count && areaCursor < weakestAreas.length * 2) {
      const area = weakestAreas[areaCursor % weakestAreas.length];
      const itemSeed = seed + (results.length + 1) * 521;
      const lvl = resolveAdaptiveLevel(area, 2, areaProgress);
      let candidate = generateForArea(area, itemSeed, lvl, language);
      if (!candidate) {
        const pool = writtenPool.filter(
          (w) => w.area === area && !results.some((r) => r.variantGroup === w.variantGroup)
        );
        if (pool.length > 0) {
          const prog = areaProgress?.[area];
          const chosen = prog
            ? selectBestNextItem(pool, prog.rating, evaluateSafetyNet(prog.recentResults))
            : pool[0];
          if (chosen) candidate = shuffleMcqOptions(chosen, itemSeed);
        }
      }
      if (candidate) {
        results.push({ ...candidate, id: `rev_fill_${candidate.id}_${seed}_${results.length}` });
        beatLabels.push('Skill Tune-Up');
      }
      areaCursor += 1;
    }
  }

  return { questions: results, beatLabels };
}

export function buildSessionQuestions(params: {
  count: number;
  seed: number;
  ageMode: AgeModeId;
  language: AppLanguage;
  focusArea?: CognitiveAreaId;
  difficulty?: number;
  areaProgress?: Record<CognitiveAreaId, AreaProgress>;
}): { questions: QuestionItem[]; beatLabels: string[] } {
  const { count, seed, ageMode, language, focusArea, difficulty = 2, areaProgress } = params;
  const rng = new SeededRng(seed);
  const isKids = ageMode === 'tiny' || ageMode === 'little';

  if (isKids) {
    const pool = focusArea
      ? [...KIDS_ITEMS.filter((i) => i.area === focusArea), ...KIDS_ITEMS]
      : rng.shuffled(KIDS_ITEMS);
    const picked = pool.slice(0, count).map((q, idx) => shuffleMcqOptions(q, seed + idx * 17));
    const beatLabels = picked.map((_, i) => (i === 0 ? 'Warm-up' : i === picked.length - 1 ? 'Finale' : 'Play'));
    return { questions: picked, beatLabels };
  }

  const results: QuestionItem[] = [];
  const genAreas: CognitiveAreaId[] = [
    'fluid',
    'quantitative',
    'visual_spatial',
    'short_term',
    'working_memory',
    'processing_speed',
    'long_term',
  ];

  const writtenPool = language === 'hi' ? [...HINDI_ITEMS, ...WRITTEN_ITEMS] : WRITTEN_ITEMS;

  for (let i = 0; i < count; i++) {
    const itemSeed = seed + i * 313;
    const stepBump = i >= count - 2 && count >= 5 ? 1 : 0;
    const activeArea = focusArea ?? genAreas[(Math.floor(i / 2) + rng.nextIntBound(genAreas.length)) % genAreas.length];
    const adaptiveLvl = resolveAdaptiveLevel(activeArea, difficulty, areaProgress);
    const lvl = Math.max(1, Math.min(5, adaptiveLvl + stepBump));
    let candidate: QuestionItem | null = null;

    if (focusArea) {
      const useWrittenOnStep =
        focusArea === 'creativity' ||
        focusArea === 'family_relations' ||
        focusArea === 'social_iq' ||
        focusArea === 'verbal' ||
        focusArea === 'crystallized' ||
        focusArea === 'logic' ||
        i % 3 === 2;

      if (!useWrittenOnStep) {
        candidate = generateForArea(focusArea, itemSeed, lvl, language);
      }
      if (!candidate) {
        const areaWritten = writtenPool.filter(
          (w) => w.area === focusArea && !results.some((r) => r.variantGroup === w.variantGroup)
        );
        const fallbackAreaWritten = writtenPool.filter((w) => w.area === focusArea);
        const pool = areaWritten.length > 0 ? areaWritten : fallbackAreaWritten;
        if (pool.length > 0) {
          const prog = areaProgress?.[focusArea];
          if (prog && prog.totalAttempts > 0) {
            const best = selectBestNextItem(pool, prog.rating, evaluateSafetyNet(prog.recentResults));
            if (best) candidate = shuffleMcqOptions(best, itemSeed);
          } else {
            const sorted = [...pool].sort(
              (a, b) => Math.abs(a.difficultyLevel - lvl) - Math.abs(b.difficultyLevel - lvl)
            );
            candidate = shuffleMcqOptions(sorted[i % Math.min(sorted.length, 3)], itemSeed);
          }
        } else {
          candidate = generateForArea(focusArea, itemSeed, lvl, language);
        }
      }
    }

    if (!candidate) {
      if (i % 2 === 0) {
        const area = genAreas[(Math.floor(i / 2) + rng.nextIntBound(genAreas.length)) % genAreas.length];
        const areaLvl = Math.max(1, Math.min(5, resolveAdaptiveLevel(area, difficulty, areaProgress) + stepBump));
        candidate = generateForArea(area, itemSeed, areaLvl, language);
      } else {
        const filtered = writtenPool.filter((w) => !results.some((r) => r.variantGroup === w.variantGroup));
        const pickFrom = filtered.length > 0 ? filtered : writtenPool;
        const sorted = [...pickFrom].sort(
          (a, b) => Math.abs(a.difficultyLevel - lvl) - Math.abs(b.difficultyLevel - lvl)
        );
        candidate = shuffleMcqOptions(rng.pick(sorted.slice(0, Math.min(5, sorted.length))), itemSeed);
      }
    }

    const finalItem = candidate ?? generateForArea('quantitative', itemSeed, lvl, language)!;
    results.push({ ...finalItem, id: `${finalItem.id}_${seed}_${i}` });
  }

  const beatLabels = results.map((_, idx) => {
    if (idx === 0) return 'Warm-up';
    if (idx === results.length - 1) return 'Finale';
    if (idx >= Math.floor(results.length * 0.65)) return 'Intensity+';
    return 'Build';
  });

  return { questions: results, beatLabels };
}
