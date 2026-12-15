import {
  BlueprintChapter,
  BlueprintTask,
  BlueprintUnit,
  CognitiveAreaId,
  DemoFriend,
  TaskType,
  UnitSubThemeSpec,
  WorldSpec,
} from '../types/knowiq';

function u(
  title: string,
  subtitle: string,
  emoji: string,
  focusArea: CognitiveAreaId,
  landmarkEmojis: [string, string, string]
): UnitSubThemeSpec {
  return { title, subtitle, emoji, focusArea, landmarkEmojis };
}

// 12 In-Depth Chapter Worlds (Planets) × 10–12 Sub-Theme Units × 9–15 Progressive Tasks
export const WORLD_SPECS: WorldSpec[] = [
  {
    id: 'C01',
    number: 1,
    title: 'Bright Schoolhouse',
    planetName: 'Planet Academia',
    subtitle: 'School road, classrooms, library & study hall',
    themeEra: 'Morning Bell · Learning Commons',
    pathTheme: 'school',
    mainArea: 'verbal',
    guideName: 'Prof. Pencil',
    guideEmoji: '🏫',
    accentColorHex: '#F59E0B',
    gradientBgLight: 'linear-gradient(135deg, #FEF3C7 0%, #FFFBEB 55%, #F3F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #3A3529 0%, #2B3044 100%)',
    unitSubThemes: [
      u('School Bus Lane', 'Safe crosswalks & morning warm-ups', '🚌', 'verbal', ['🚌', '🚦', '🎒']),
      u('Alphabet Chalkboard', 'Word roots, synonyms & opposites', '📝', 'verbal', ['✏️', '📖', '🔤']),
      u('Arithmetic Desk', 'Quick number tables & mental sums', '🧮', 'quantitative', ['➕', '📏', '🧮']),
      u('Family Tree Hall', 'Kinship clues & household logic', '🏡', 'family_relations', ['👨‍👩‍👧', '🌳', '🏡']),
      u('Science Fair Table', 'Everyday curiosity & world facts', '🔬', 'crystallized', ['🔍', '🌍', '💡']),
      u('Playground Teamwork', 'Sharing, empathy & social smarts', '🤝', 'social_iq', ['⚽', '🤝', '🌟']),
      u('Art & Idea Studio', 'Lateral riddles & creative twists', '🎨', 'creativity', ['🎨', '🖌️', '✨']),
      u('Library Labyrinth', 'Pair connections & fast recall', '📚', 'long_term', ['📚', '🔖', '🦉']),
      u('Geometry Notebook', 'Shapes, turns & visual puzzles', '📐', 'visual_spatial', ['📐', '🔺', '🧭']),
      u('Honor Roll Gate', 'Mixed academy challenge finale', '🎓', 'fluid', ['🎓', '🏅', '🔔']),
    ],
    skins: ['Crosswalk Warmup', 'Chalkboard Clue', 'Lunchbox Math', 'Classmate Story', 'Recess Puzzle', 'Art Sketch', 'Library Echo', 'Quiz Bell', 'Notebook Spin', 'Dean Trophy', 'Mystery Locker', 'Honor Exam'],
  },
  {
    id: 'C02',
    number: 2,
    title: 'Emerald Jungle',
    planetName: 'Planet Verdant',
    subtitle: 'Canopy trails, rivers & hidden forest ruins',
    themeEra: 'Dawn Overlook · Canopy Era',
    pathTheme: 'jungle',
    mainArea: 'short_term',
    guideName: 'Buzzo',
    guideEmoji: '🌿',
    accentColorHex: '#12B886',
    gradientBgLight: 'linear-gradient(135deg, #D3F9E8 0%, #EBFBEE 55%, #F3F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #213B38 0%, #273445 100%)',
    unitSubThemes: [
      u('Fern Trailhouse', 'Spotting woodland leaf patterns', '🌿', 'short_term', ['🌿', '🍄', '🦋']),
      u('River Stepping Stones', 'Mental jumps & number sequences', '🌊', 'quantitative', ['🪨', '🐸', '💧']),
      u('Vine Bridge Ratios', 'Balancing canopy weights & spans', '🪢', 'fluid', ['🌴', '🦜', '🌉']),
      u('Pack Hierarchy Grove', 'Animal & family relation tracks', '🦁', 'family_relations', ['🦁', '🐘', '🐒']),
      u('Canopy Lookouts', 'Birdsong speed & rapid scanning', '🔭', 'processing_speed', ['🦜', '🪶', '🌞']),
      u('Campfire Diplomacy', 'Cooperation & traveler social IQ', '🔥', 'social_iq', ['🏕️', '🤝', '🎶']),
      u('Waterfall Echoes', 'Reversing sequences in memory', '💦', 'working_memory', ['💦', '🐚', '🌈']),
      u('Botanist Fieldbook', 'Flora, ecosystems & nature facts', '🌺', 'crystallized', ['🌺', '🐝', '🌎']),
      u('Bamboo Crafts', 'Divergent survival & creative uses', '🎋', 'creativity', ['🎋', '🛠️', '✨']),
      u('Amber Cavern Clues', 'Deep temple deduction ciphers', '💎', 'logic', ['💎', '🗿', '🔦']),
    ],
    skins: ['Leaf Flash', 'Stone Hop', 'Vine Matrix', 'Parrot Echo', 'Canopy Scan', 'Trail Riddle', 'River Reverse', 'Flora Fact', 'Totem Spin', 'Jungle Chest', 'Apex Boss', 'Canopy Crown'],
  },
  {
    id: 'C03',
    number: 3,
    title: 'Care Hospital',
    planetName: 'Planet Pulse',
    subtitle: 'Medical corridor, ECG lane, triage & healing lab',
    themeEra: 'Wellness Wing · Care Corridor',
    pathTheme: 'hospital',
    mainArea: 'processing_speed',
    guideName: 'Dr. Pulse',
    guideEmoji: '🏥',
    accentColorHex: '#E11D48',
    gradientBgLight: 'linear-gradient(135deg, #FFE4E6 0%, #FFF1F2 55%, #F3F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #3D2B38 0%, #2D3145 100%)',
    unitSubThemes: [
      u('Ambulance Bay', 'Fast triage & rapid symbol checks', '🚑', 'processing_speed', ['🚑', '🚨', '🩺']),
      u('Reception & Care', 'Patient empathy & bedside social IQ', '🩺', 'social_iq', ['💬', '🤍', '🏥']),
      u('Pharmacy Ratios', 'Exact dosage arithmetic & fractions', '💊', 'quantitative', ['💊', '⚖️', '🧪']),
      u('Family Care Ward', 'Next-of-kin & family tree charts', '👨‍👩‍👦', 'family_relations', ['📋', '👨‍👩‍👦', '💐']),
      u('ECG Telemetry Track', 'Heartbeat rhythm & pattern matrices', '💓', 'fluid', ['📈', '💓', '⚡']),
      u('Radiology Lightbox', 'X-ray angle & spatial rotation', '🩻', 'visual_spatial', ['🩻', '🦴', '🔍']),
      u('Nutrition Kitchen', 'Healthy science & body knowledge', '🥗', 'crystallized', ['🍎', '🥗', '💧']),
      u('Chart Recall Station', 'Ward checklist working memory', '📋', 'working_memory', ['📋', '⏱️', '✅']),
      u('Recovery Garden', 'Creative comfort & lateral ideas', '🌷', 'creativity', ['🌷', '☀️', '🎨']),
      u('Diagnostic Grand Rounds', 'Multi-clue clinical deduction', '⚕️', 'logic', ['⚕️', '🧠', '🏆']),
      u('Chief Resident Summit', 'High-speed diagnostic mastery', '🏅', 'verbal', ['📖', '🩺', '🌟']),
    ],
    skins: ['Triage Scan', 'Pulse Rhythm', 'Dosage Math', 'Kinship Chart', 'Care Empathy', 'X-Ray Turn', 'Vital Fact', 'Ward Order', 'Healing Idea', 'Lab Deduction', 'Chief Rounds', 'Pulse Crown'],
  },
  {
    id: 'C04',
    number: 4,
    title: 'Ancient Era Citadel',
    planetName: 'Planet Chronos',
    subtitle: 'Timelines, stone pyramids & heritage archives',
    themeEra: 'Sunstone Gate · Heritage Era',
    pathTheme: 'ancient',
    mainArea: 'long_term',
    guideName: 'Tick-Tock',
    guideEmoji: '🏛️',
    accentColorHex: '#D97706',
    gradientBgLight: 'linear-gradient(135deg, #FEF3C7 0%, #FFFBEB 60%, #F5F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #3B3328 0%, #2D3042 100%)',
    unitSubThemes: [
      u('Indus Brick Alley', 'Civic geometry & grid recall', '🧱', 'short_term', ['🧱', '🏺', '🌾']),
      u('Pyramid Stairway', 'Stone block ratios & arithmetic', '🔺', 'quantitative', ['🐪', '🔺', '☀️']),
      u('Royal Dynasty Scroll', 'Ancestors & royal family lineage', '👑', 'family_relations', ['👑', '📜', '🏺']),
      u('Silk Road Market', 'Cross-culture diplomacy & trade IQ', '🐪', 'social_iq', ['🧶', '⚖️', '🧭']),
      u('Sundial Courtyard', 'Shadow angles & spatial rotation', '⏳', 'visual_spatial', ['⏳', '🌞', '🏛️']),
      u('Hieroglyph Hall', 'Root words & ancient analogies', '🪨', 'verbal', ['🪨', '✒️', '📖']),
      u('Scroll Archive', 'Linking artifacts & historical pairs', '📜', 'long_term', ['📜', '🔑', '🗝️']),
      u('World Wonders Atlas', 'Civilization & geography facts', '🗺️', 'crystallized', ['🗺️', '🏛️', '⛵']),
      u('Inventor’s Forge', 'Early wheel & lever creativity', '⚙️', 'creativity', ['⚙️', '🔥', '⚒️']),
      u('Oracle Ciphers', 'Truth-teller logic riddles', '🔮', 'logic', ['🔮', '🕯️', '⚖️']),
      u('Citadel Crest', 'Grand heritage reasoning trial', '🏆', 'fluid', ['🏛️', '✨', '👑']),
    ],
    skins: ['Stone Grid', 'Sun Ratio', 'Dynasty Clue', 'Bazaar Accord', 'Shadow Spin', 'Glyph Word', 'Scroll Pair', 'Atlas Trivia', 'Forge Spark', 'Oracle Riddle', 'Artifact Chest', 'Citadel Seal'],
  },
  {
    id: 'C05',
    number: 5,
    title: 'Anatomy & Life Lab',
    planetName: 'Planet Synapse',
    subtitle: 'Neurons, DNA spirals, senses & cellular life',
    themeEra: 'Bio Helix · Cellular Discovery',
    pathTheme: 'anatomy',
    mainArea: 'crystallized',
    guideName: 'Helix',
    guideEmoji: '🧬',
    accentColorHex: '#DB2777',
    gradientBgLight: 'linear-gradient(135deg, #FCE7F3 0%, #FDF2F8 60%, #F3F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #3A293E 0%, #2C3046 100%)',
    unitSubThemes: [
      u('Neuron Synapse', 'Signal firing & speed reflexes', '⚡', 'processing_speed', ['🧠', '⚡', '🔬']),
      u('DNA Twin Helix', 'Base-pair matching & retrieval', '🧬', 'long_term', ['🧬', '🧫', '🔍']),
      u('Inherited Traits', 'Genetic & family trait deduction', '🧬', 'family_relations', ['👨‍👩‍👧‍👦', '🧬', '🌱']),
      u('Heart & Arteries', 'Blood-flow math & pulse rates', '🫀', 'quantitative', ['🫀', '🩸', '⏱️']),
      u('Visual Cortex', '3D rotation & optical focus', '👁️', 'visual_spatial', ['👁️', '🔺', '🎨']),
      u('Human Systems Atlas', 'Deep biology & anatomy trivia', '🦴', 'crystallized', ['🦴', '🫁', '🧪']),
      u('Emotional Mirroring', 'Mirror neurons & reading cues', '😊', 'social_iq', ['😊', '🤝', '💬']),
      u('Hippocampus Vault', 'Sequential recall & backwards span', '🧠', 'working_memory', ['🧠', '📌', '🔢']),
      u('Adaptive Design Lab', 'Biomimicry & creative inventions', '🦋', 'creativity', ['🦋', '💡', '🛸']),
      u('Genome Observatory', 'High-level cellular matrix logic', '🔬', 'fluid', ['🔬', '🧬', '🏆']),
    ],
    skins: ['Synapse Zap', 'Helix Pair', 'Trait Tree', 'Pulse Math', 'Optic Turn', 'Anatomy Fact', 'Empathy Cue', 'Memory Loop', 'Bio Spark', 'Genome Matrix', 'Vital Chest', 'Apex Neuron'],
  },
  {
    id: 'C06',
    number: 6,
    title: 'Pulse Science Lab',
    planetName: 'Planet Quantum',
    subtitle: 'Optics prisms, forces, chemistry & lab benches',
    themeEra: 'Optics Bench · Discovery Wing',
    pathTheme: 'science',
    mainArea: 'quantitative',
    guideName: 'Prism',
    guideEmoji: '🧪',
    accentColorHex: '#0891B2',
    gradientBgLight: 'linear-gradient(135deg, #CFFAFE 0%, #ECFEFF 60%, #F3F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #233B44 0%, #2B3146 100%)',
    unitSubThemes: [
      u('Beaker Balance', 'Reaction counts & stoichiometry math', '⚗️', 'quantitative', ['🧪', '⚗️', '⚖️']),
      u('Prism Spectrum', 'Wavelength matrix & color logic', '🌈', 'fluid', ['🔺', '🌈', '🔦']),
      u('Lab Safety & Peer Work', 'Team research & lab ethics', '🥽', 'social_iq', ['🥽', '🤝', '📋']),
      u('Molecule Mirror', 'Chiral molecule 3D rotation', '⚛️', 'visual_spatial', ['⚛️', '💠', '🧲']),
      u('Periodic Memory', 'Element pairs & flash recall', '🔋', 'short_term', ['⚛️', '🔋', '⚡']),
      u('Scientific Roots', 'Latin prefixes & technical vocabulary', '📖', 'verbal', ['📖', '🔭', '✏️']),
      u('Physics & Earth Facts', 'Laws of motion, energy & heat', '🧲', 'crystallized', ['🧲', '🌡️', '🌍']),
      u('Eureka Workbench', 'Lateral physics & clever hacks', '💡', 'creativity', ['💡', '🔧', '🚀']),
      u('Catalyst Order', 'Multi-step procedure backwards recall', '🧬', 'working_memory', ['🧫', '⏱️', '🔢']),
      u('Nobel Deduction Hall', 'Experimental hypothesis proofs', '🏅', 'logic', ['🔬', '📜', '🏅']),
      u('Quantum Crown', 'Cross-discipline science finale', '🏆', 'quantitative', ['⚛️', '🌟', '🏆']),
    ],
    skins: ['Beaker Sum', 'Prism Rule', 'Lab Team', 'Atom Spin', 'Element Flash', 'Science Term', 'Force Fact', 'Eureka Twist', 'Step Order', 'Proof Grid', 'Beaker Chest', 'Quantum Crown'],
  },
  {
    id: 'C07',
    number: 7,
    title: 'Computer Lab',
    planetName: 'Planet Silicon',
    subtitle: 'PCB circuits, memory stacks, pixels & algorithms',
    themeEra: 'Silicon Desk · Logic Architecture',
    pathTheme: 'computer',
    mainArea: 'working_memory',
    guideName: 'Chip',
    guideEmoji: '💻',
    accentColorHex: '#4F46E5',
    gradientBgLight: 'linear-gradient(135deg, #E0E7FF 0%, #EEF2FF 60%, #F5F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #2B2F4A 0%, #30344A 100%)',
    unitSubThemes: [
      u('Binary Trace', 'On/off bit sequences & arithmetic', '💾', 'quantitative', ['💻', '0️⃣', '1️⃣']),
      u('Logic Gate Pins', 'AND/OR/NOT circuit deduction', '🔌', 'logic', ['🔌', '⚡', '🖥️']),
      u('Memory Stack', 'LIFO queue & working memory order', '📚', 'working_memory', ['🗄️', '🔢', '⚡']),
      u('Pixel Grid', 'Screen sprite pattern matrices', '👾', 'fluid', ['👾', '🟦', '🎮']),
      u('Code Pair-Program', 'Team code review & communication', '👩‍💻', 'social_iq', ['👩‍💻', '🤝', '💬']),
      u('Shortcut Sprint', 'High-speed symbol search', '⌨️', 'processing_speed', ['⌨️', '⚡', '🎯']),
      u('Hackathon Mind-Storm', 'Creative product & UI lateral puzzles', '🚀', 'creativity', ['💡', '🚀', '🎨']),
      u('Tech Lineage', 'Computing generations & dependencies', '🌳', 'family_relations', ['🖥️', '📱', '🌳']),
      u('3D Viewport Engine', 'Polyomino & wireframe rotation', '🧊', 'visual_spatial', ['🧊', '📐', '🕹️']),
      u('Computing Pioneers', 'Internet, CPU & tech knowledge', '🌐', 'crystallized', ['🌐', '📡', '💾']),
      u('Compiler Crown', 'Full-stack algorithmic finale', '🏆', 'working_memory', ['⚙️', '🏅', '💻']),
    ],
    skins: ['Bit Sum', 'Gate Logic', 'Stack Reverse', 'Pixel Matrix', 'Team Sync', 'Key Sprint', 'App Idea', 'Version Tree', 'Cube Spin', 'Web Fact', 'Patch Chest', 'Root Compiler'],
  },
  {
    id: 'C08',
    number: 8,
    title: 'Cyber Security Lab',
    planetName: 'Planet Bastion',
    subtitle: 'Encrypted lasers, firewalls, ciphers & digital trust',
    themeEra: 'Zero-Trust Vault · Defense Grid',
    pathTheme: 'cyber',
    mainArea: 'logic',
    guideName: 'Cipher',
    guideEmoji: '🛡️',
    accentColorHex: '#10B981',
    gradientBgLight: 'linear-gradient(135deg, #D1FAE5 0%, #E0F2FE 60%, #F3F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #22383D 0%, #2B3046 100%)',
    unitSubThemes: [
      u('Caesar Shift Gate', 'Alphabet shift ciphers & word keys', '🔐', 'verbal', ['🔐', '🔤', '🗝️']),
      u('Firewall Laser Lane', 'Fast threat-packet scanning', '🧱', 'processing_speed', ['🛡️', '⚡', '🚨']),
      u('Social Engineering Trap', 'Spotting phishing & human tricks', '🕵️', 'social_iq', ['🕵️', '📧', '🛡️']),
      u('Prime Key Vault', 'Modular arithmetic & key math', '🔑', 'quantitative', ['🔑', '🔢', '🧮']),
      u('Packet Flash Memory', 'Instant log grid recall', '📡', 'short_term', ['📡', '🟩', '💾']),
      u('Zero-Trust Logic', 'Multi-condition access deduction', '⚖️', 'logic', ['⚖️', '🔒', '✅']),
      u('Hash Association', 'Checksum to payload pairs', '🔗', 'long_term', ['🔗', '🏷️', '📦']),
      u('Red-Team Lateral Lab', 'Unconventional defense thinking', '🦊', 'creativity', ['🦊', '💡', '🛡️']),
      u('Access Control Tree', 'Org hierarchy & privilege inheritance', '🏢', 'family_relations', ['🏢', '👥', '🔐']),
      u('Digital Safety Manual', '2FA, encryption & privacy literacy', '📘', 'crystallized', ['📘', '🔒', '🌐']),
      u('Neural Core Vault', 'Master defense matrix finale', '🏆', 'fluid', ['🛡️', '💎', '🏆']),
    ],
    skins: ['Key Shift', 'Threat Scan', 'Phish Check', 'Prime Lock', 'Packet Grid', 'Access Rule', 'Hash Link', 'Red-Team Twist', 'Org Lineage', 'Privacy Fact', 'Vault Chest', 'Bastion Crown'],
  },
  {
    id: 'C09',
    number: 9,
    title: 'Deep Ocean Trench',
    planetName: 'Planet Abyssal',
    subtitle: 'Sonar currents, coral reefs & marine station',
    themeEra: 'Abyssal Glow · Marine Station',
    pathTheme: 'ocean',
    mainArea: 'fluid',
    guideName: 'Nautilus',
    guideEmoji: '🐙',
    accentColorHex: '#0284C7',
    gradientBgLight: 'linear-gradient(135deg, #BAE6FD 0%, #E0F2FE 60%, #F3F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #213447 0%, #2A3145 100%)',
    unitSubThemes: [
      u('Coral Sonar', 'Acoustic echo scanning speed', '🪸', 'processing_speed', ['🪸', '📡', '🐠']),
      u('Tidal Wave Math', 'Depth pressure & tide progressions', '🌊', 'quantitative', ['🌊', '📏', '🐬']),
      u('Pod Kinship Reef', 'Whale pod & marine family links', '🐳', 'family_relations', ['🐳', '🐬', '🐚']),
      u('Submarine Tilt', '3D hull orientation & rotation', '🚤', 'visual_spatial', ['⚓', '🧭', '🫧']),
      u('Bioluminescent Flash', 'Glowing jellyfish pattern recall', '🪼', 'short_term', ['🪼', '✨', '🌑']),
      u('Crew Submersible', 'Deep-sea team trust & calm decisions', '🤿', 'social_iq', ['🤿', '🤝', '🔦']),
      u('Pearl Sequence', 'Reversing shell order under pressure', '🦪', 'working_memory', ['🦪', '🫧', '🔢']),
      u('Oceanography Atlas', 'Trenches, currents & sea life facts', '🌍', 'crystallized', ['🌍', '🐙', '🌋']),
      u('Sunken Ship Riddles', 'Creative salvage & lateral puzzles', '🏴‍☠️', 'creativity', ['⚓', '🗝️', '💡']),
      u('Trench Beacon', 'Deep-current fluid matrix finale', '🔦', 'fluid', ['🔦', '💎', '🏆']),
    ],
    skins: ['Sonar Ping', 'Tide Ratio', 'Pod Tree', 'Hull Turn', 'Glow Flash', 'Crew Accord', 'Pearl Order', 'Sea Fact', 'Salvage Idea', 'Current Chest', 'Abyssal Boss', 'Ocean Crown'],
  },
  {
    id: 'C10',
    number: 10,
    title: 'City Architecture',
    planetName: 'Planet Metropolis',
    subtitle: 'Suspension bridges, transit rails & skylines',
    themeEra: 'Drafting Table · Skyline Era',
    pathTheme: 'architecture',
    mainArea: 'visual_spatial',
    guideName: 'Archy',
    guideEmoji: '🏙️',
    accentColorHex: '#6366F1',
    gradientBgLight: 'linear-gradient(135deg, #E0E7FF 0%, #F1F5F9 60%, #F3F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #2C3046 0%, #272D3D 100%)',
    unitSubThemes: [
      u('Surveyor Blueprint', 'Floorplan rotation & elevation match', '📐', 'visual_spatial', ['📐', '🏗️', '🏢']),
      u('Metro Schedule Math', 'Train intervals & station arithmetic', '🚇', 'quantitative', ['🚇', '⏱️', '🗺️']),
      u('Civic Commons', 'Urban empathy & community planning', '🏞️', 'social_iq', ['🌳', '🤝', '🚲']),
      u('Heritage Estates', 'Generational home & family plots', '🏘️', 'family_relations', ['🏘️', '🗝️', '👪']),
      u('Suspension Cables', 'Load distribution matrix patterns', '🌉', 'fluid', ['🌉', '⚙️', '🔩']),
      u('Skyline Landmarks', 'Pairs matching world towers & cities', '🗼', 'long_term', ['🗼', '🗽', '🕌']),
      u('Green Roof Studio', 'Sustainable & creative city hacks', '🌿', 'creativity', ['🌇', '🌿', '💡']),
      u('Materials Engineering', 'Steel, concrete & arch knowledge', '🧱', 'crystallized', ['🧱', '🏛️', '🔬']),
      u('Traffic Control Desk', 'Signal reverse & dispatch memory', '🚦', 'working_memory', ['🚦', '🚕', '📋']),
      u('City Spire Crown', 'Master urban logic finale', '🏙️', 'logic', ['🏙️', '✨', '🏆']),
    ],
    skins: ['Plan Turn', 'Metro Sum', 'Civic Sync', 'Plot Tree', 'Cable Matrix', 'Tower Pair', 'Eco Twist', 'Arch Fact', 'Signal Order', 'Spire Chest', 'Metro Boss', 'Skyline Crown'],
  },
  {
    id: 'C11',
    number: 11,
    title: 'Solar System Station',
    planetName: 'Planet Helios',
    subtitle: 'Planetary orbits, Mars rovers & Saturn rings',
    themeEra: 'Helios Deck · Planetary Orbit',
    pathTheme: 'solar',
    mainArea: 'fluid',
    guideName: 'Orbit',
    guideEmoji: '🪐',
    accentColorHex: '#EA580C',
    gradientBgLight: 'linear-gradient(135deg, #FFEDD5 0%, #FFF7ED 60%, #F3F0FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #3D2E2B 0%, #2D3045 100%)',
    unitSubThemes: [
      u('Mercury Transit', 'Fast orbital alignment scanning', '☄️', 'processing_speed', ['☀️', '☄️', '📡']),
      u('Venus Cloud Deck', 'Atmosphere & planetary trivia', '🌕', 'crystallized', ['🌕', '🔭', '🌡️']),
      u('Mars Rover Path', 'Terrain grid memory & navigation', '🤖', 'short_term', ['🔴', '🤖', '🛸']),
      u('Asteroid Belt', 'Trajectory sequences & delta-v math', '🪨', 'quantitative', ['🪨', '🚀', '📏']),
      u('Jupiter Moon System', 'Parent-planet & moon family relations', '🪐', 'family_relations', ['🟠', '🌙', '✨']),
      u('Saturn Rings', 'Orbital symmetry & 3D ring tilt', '🪐', 'visual_spatial', ['🪐', '💍', '🧭']),
      u('Orbital Habitat Crew', 'Long-voyage astronaut social IQ', '👩‍🚀', 'social_iq', ['👩‍🚀', '🤝', '🛸']),
      u('Europa Ice Tunnel', 'Creative zero-gravity engineering', '❄️', 'creativity', ['❄️', '🛠️', '💡']),
      u('Voyager Telemetry', 'Deep-space reverse sequence order', '📡', 'working_memory', ['📡', '🔢', '🌌']),
      u('Kuiper Logic Gate', 'Outer-rim deductive reasoning', '🧊', 'logic', ['🧊', '🔭', '⚖️']),
      u('Solar Horizon', 'Heliocentric fluid matrix mastery', '☀️', 'fluid', ['☀️', '🚀', '🏆']),
    ],
    skins: ['Transit Scan', 'Planet Fact', 'Rover Grid', 'Orbit Sum', 'Moon Lineage', 'Ring Spin', 'Crew Accord', 'Zero-G Idea', 'Signal Reverse', 'Kuiper Rule', 'Solar Chest', 'Helios Crown'],
  },
  {
    id: 'C12',
    number: 12,
    title: 'Cosmos & Universe',
    planetName: 'Planet Infinity',
    subtitle: 'Nebulae, light-years, pulsars & galaxy spirals',
    themeEra: 'Starlight Observatory · Deep Space',
    pathTheme: 'cosmos',
    mainArea: 'creativity',
    guideName: 'Nova',
    guideEmoji: '🌌',
    accentColorHex: '#7C3AED',
    gradientBgLight: 'linear-gradient(135deg, #EDE9FE 0%, #F5F3FF 60%, #EEF2FF 100%)',
    gradientBgDark: 'linear-gradient(135deg, #332B4D 0%, #292E45 100%)',
    unitSubThemes: [
      u('Launchpad Countdown', 'Star-chart backwards sequence recall', '🚀', 'working_memory', ['🚀', '⏱️', '✨']),
      u('Nebula Symmetries', 'Multi-attribute fluid reasoning', '🌌', 'fluid', ['🌌', '🔮', '💠']),
      u('Light-Year Calculus', 'Cosmic scale ratios & speed math', '🌠', 'quantitative', ['🌠', '📏', '♾️']),
      u('Constellation Myths', 'Star lore, poetry & verbal analogies', '✨', 'verbal', ['✨', '📜', '🦉']),
      u('Galactic Cluster Tree', 'Star clusters & cosmic family lineage', '🌀', 'family_relations', ['🌀', '⭐', '🌌']),
      u('Black Hole Horizon', 'Gravitational lensing 3D rotation', '🕳️', 'visual_spatial', ['🕳️', '🌀', '📐']),
      u('Pulsar Frequencies', 'Millisecond burst visual speed', '⚡', 'processing_speed', ['💫', '⚡', '🎯']),
      u('First Contact Ethics', 'Universal empathy & perspective IQ', '🛸', 'social_iq', ['🛸', '🤝', '🌍']),
      u('Multiverse Mind-Storm', 'Highest lateral & creative synthesis', '🎭', 'creativity', ['💡', '🌈', '✨']),
      u('Deep Field Archive', 'Astrophysics & cosmology knowledge', '🔭', 'crystallized', ['🔭', '🌌', '📘']),
      u('Wormhole Cipher', 'Grand deductive logic proofs', '🗝️', 'logic', ['🗝️', '⚖️', '🔮']),
      u('Infinity Apex', '13-parameter grand mastery crown', '👑', 'fluid', ['👑', '🌌', '🏆']),
    ],
    skins: ['Countdown', 'Nebula Rule', 'Light Ratio', 'Star Analogy', 'Cluster Tree', 'Lens Spin', 'Pulsar Scan', 'Cosmic Empathy', 'Nova Idea', 'Cosmo Fact', 'Wormhole Lock', 'Infinity Crown'],
  },
];

const WORLD_FUN_FACTS: Record<string, [string, string][]> = {
  C01: [
    ['Reading aloud links visual letters with auditory memory circuits.', 'Literacy Science'],
    ['Teaching a concept to a classmate boosts recall by nearly 50%.', 'Educational Psychology'],
  ],
  C02: [
    ['Honeybees beat their wings ~200 times every second.', 'Entomology Primer'],
    ['Rainforest canopies shelter over half of all known land species.', 'Global Ecology'],
  ],
  C03: [
    ['A healthy human heart beats roughly 100,000 times every single day.', 'Clinical Physiology'],
    ['Double-checking dosage ratios prevents errors in modern triage care.', 'Medical Math'],
  ],
  C04: [
    ['Indus Valley cities engineered covered brick drains over 4,000 years ago.', 'South Asian Archaeology'],
    ['Sundials track solar shadow angles accurately to tell daytime hours.', 'History of Timekeeping'],
  ],
  C05: [
    ['The human brain holds ~86 billion neurons wired by trillions of synapses.', 'Neuroscience Basics'],
    ['Human DNA uncoiled from one cell stretches nearly 2 meters.', 'Molecular Biology'],
  ],
  C06: [
    ['White light splits into a rainbow through a prism because wavelengths bend differently.', 'Optics Basics'],
    ['A pendulum swing period depends on length, not bob mass.', 'Classical Mechanics'],
  ],
  C07: [
    ['All digital instructions reduce to binary logic gates combining 1s and 0s.', 'Computer Architecture'],
    ['Breaking complex problems into smaller steps is called decomposition.', 'Algorithms Primer'],
  ],
  C08: [
    ['Public-key cryptography lets people verify trust without sharing private keys.', 'Cyber Security Basics'],
    ['Two-factor verification stops >99% of automated password attacks.', 'Digital Safety Guide'],
  ],
  C09: [
    ['Dolphins and submarines map dark ocean canyons using sonar sound echoes.', 'Marine Acoustics'],
    ['The Mariana Trench plunges deeper than Mount Everest stands tall.', 'Oceanography'],
  ],
  C10: [
    ['Suspension bridges transfer deck weight vertically up cables into main towers.', 'Structural Engineering'],
    ['Triangles are the only polygon that cannot deform without changing side lengths.', 'Architecture Geometry'],
  ],
  C11: [
    ['Saturn has an average density lower than liquid water.', 'Planetary Science'],
    ['Olympus Mons on Mars rises nearly three times higher than Mount Everest.', 'Solar System Atlas'],
  ],
  C12: [
    ['A light-year measures distance—about 9.46 trillion km travelled by light in 1 year.', 'Astronomy Primer'],
    ['Spiral galaxies rotate majestically over hundreds of millions of years.', 'Astrophysics'],
  ],
};

// Every unit contains 9 to 15 tasks (always within 9–18) with progressive question count & difficulty intensity
function buildTaskDefsForUnit(
  chapterIdx: number,
  unitIdx: number,
  unitArea: CognitiveAreaId,
  chapterMainArea: CognitiveAreaId
): {
  suffix: string;
  type: TaskType;
  count: number;
  difficulty: number;
  focusArea: CognitiveAreaId;
  intensityLabel: BlueprintTask['intensityLabel'];
}[] {
  // Progressive unit task count: starts at 9 tasks in Unit 1, scales smoothly up to 14 tasks in final units (always 9..18)
  const taskCount = Math.min(14, 9 + Math.floor((unitIdx + Math.floor(chapterIdx / 3)) / 3));

  // Cycle rich diverse areas through the unit so users train Arithmetic, Family Relations, Creativity, General Knowledge, Social IQ + spatial/logic
  const crossPool: CognitiveAreaId[] = [
    unitArea,
    'quantitative',
    'creativity',
    'family_relations',
    'crystallized',
    'social_iq',
    chapterMainArea,
    'fluid',
    'logic',
    'working_memory',
    'visual_spatial',
    'processing_speed',
    'verbal',
    'long_term',
  ];

  const defs = [];
  for (let t = 0; t < taskCount; t++) {
    const suffix = `T${String(t + 1).padStart(2, '0')}`;
    let type: TaskType = 'CORE';
    if (t === taskCount - 1) type = 'BOSS';
    else if (t === Math.floor(taskCount * 0.55)) type = 'MYSTERY';
    else if (t % 3 === 2) type = 'SIDE';

    // Progressive question count & intensity:
    // Beginning of app (Ch 1, early units, early tasks) = small 3-question bite-sized tasks
    // Step up intensity steadily across task index + unit index + chapter index up to 8-question Mastery
    const progressRatio = (t + unitIdx * 0.45 + chapterIdx * 0.55) / (taskCount + 6);
    const count =
      t <= 1 && chapterIdx === 0 && unitIdx === 0
        ? 3
        : Math.max(3, Math.min(8, Math.round(3 + progressRatio * 4.2)));

    const difficulty = Math.max(
      1,
      Math.min(5, 1 + Math.floor((t * 0.35 + unitIdx * 0.25 + chapterIdx * 0.2)))
    );

    const intensityLabel: BlueprintTask['intensityLabel'] =
      type === 'BOSS'
        ? 'Mastery'
        : count <= 3
          ? 'Starter'
          : count <= 5
            ? 'Steady'
            : count <= 6
              ? 'Focus'
              : 'Mastery';

    const focusArea = t === 0 || t === taskCount - 1 ? unitArea : crossPool[(t + unitIdx) % crossPool.length];

    defs.push({ suffix, type, count, difficulty, focusArea, intensityLabel });
  }
  return defs;
}

export const CHAPTERS: BlueprintChapter[] = WORLD_SPECS.map((spec, chIdx) => {
  const facts = WORLD_FUN_FACTS[spec.id] ?? WORLD_FUN_FACTS.C01;
  const units: BlueprintUnit[] = spec.unitSubThemes.map((sub, uIdx) => {
    const unitId = `${spec.id}-U${String(uIdx + 1).padStart(2, '0')}`;
    const baseDifficulty = Math.min(5, Math.max(1, Math.floor((uIdx + chIdx * 0.5) / 2.5) + 1));
    const taskDefs = buildTaskDefsForUnit(chIdx, uIdx, sub.focusArea, spec.mainArea);

    const tasks: BlueprintTask[] = taskDefs.map((def, tIdx) => {
      const factPair = facts[(uIdx + tIdx) % facts.length];
      return {
        id: `${unitId}-${def.suffix}`,
        chapterId: spec.id,
        unitId,
        type: def.type,
        focusArea: def.focusArea,
        intensityLabel: def.intensityLabel,
        questionCount13Plus: def.count,
        skin: `${tIdx + 1} · ${spec.skins[(uIdx + tIdx) % spec.skins.length]}`,
        baseDifficulty: def.difficulty,
        funFactText: factPair[0],
        funFactSource: factPair[1],
      };
    });

    return {
      id: unitId,
      chapterId: spec.id,
      indexInChapter: uIdx,
      title: sub.title,
      subtitle: sub.subtitle,
      emoji: sub.emoji,
      focusArea: sub.focusArea,
      landmarkEmojis: sub.landmarkEmojis,
      baseDifficulty,
      tasks,
    };
  });

  const guardianTask: BlueprintTask = {
    id: `${spec.id}-GUARDIAN`,
    chapterId: spec.id,
    unitId: `${spec.id}-GUARDIAN`,
    type: 'GUARDIAN',
    focusArea: spec.mainArea,
    intensityLabel: 'Crown',
    questionCount13Plus: Math.min(9, 6 + Math.floor(chIdx / 3)),
    skin: `${spec.title} Crown Trial`,
    baseDifficulty: Math.min(5, 3 + Math.floor(chIdx / 4)),
    funFactText: facts[0][0],
    funFactSource: facts[0][1],
  };

  return { spec, units, guardianTask };
});

export const DEMO_FRIENDS: DemoFriend[] = [
  {
    id: 'f1',
    nickname: 'Aman',
    country: 'India',
    streak: 14,
    weeklyGoalProgress: 9,
    avatar: {
      baseId: 'M-C-01',
      skinToneId: 'tone_07',
      faceShape: 'oval',
      eyeShape: 'round',
      eyeColorId: 'brown',
      hairStyle: 'short_crop',
      hairColorId: 'black',
      outfitTop: 'kurta',
      outfitColorId: 'amber',
      accessory: 'none',
      petType: 'bird',
      petColorId: 'cream',
      backgroundId: 'sunrise',
      frameId: 'lime_ring',
    },
  },
  {
    id: 'f2',
    nickname: 'Priya',
    country: 'India',
    streak: 11,
    weeklyGoalProgress: 8,
    avatar: {
      baseId: 'F-T-01',
      skinToneId: 'tone_06',
      faceShape: 'heart',
      eyeShape: 'almond',
      eyeColorId: 'hazel',
      hairStyle: 'braids',
      hairColorId: 'dark_brown',
      outfitTop: 'collar',
      outfitColorId: 'violet',
      accessory: 'glasses_round',
      petType: 'cat',
      petColorId: 'cream',
      backgroundId: 'lavender_soft',
      frameId: 'violet_badge',
    },
  },
  {
    id: 'f3',
    nickname: 'Kenji',
    country: 'Japan',
    streak: 19,
    weeklyGoalProgress: 12,
    avatar: {
      baseId: 'M-T-01',
      skinToneId: 'tone_03',
      faceShape: 'square',
      eyeShape: 'round',
      eyeColorId: 'brown',
      hairStyle: 'spiky',
      hairColorId: 'black',
      outfitTop: 'hoodie',
      outfitColorId: 'teal',
      accessory: 'headphones',
      petType: 'none',
      petColorId: 'cream',
      backgroundId: 'night_lime',
      frameId: 'none',
    },
  },
  {
    id: 'f4',
    nickname: 'Sophia',
    country: 'USA',
    streak: 8,
    weeklyGoalProgress: 7,
    avatar: {
      baseId: 'F-A-01',
      skinToneId: 'tone_04',
      faceShape: 'oval',
      eyeShape: 'bright',
      eyeColorId: 'blue',
      hairStyle: 'wavy_bob',
      hairColorId: 'chestnut',
      outfitTop: 'vest',
      outfitColorId: 'coral',
      accessory: 'none',
      petType: 'dog',
      petColorId: 'cream',
      backgroundId: 'sparkle',
      frameId: 'none',
    },
  },
  {
    id: 'f5',
    nickname: 'Min-Jun',
    country: 'South Korea',
    streak: 22,
    weeklyGoalProgress: 14,
    avatar: {
      baseId: 'N-T-01',
      skinToneId: 'tone_02',
      faceShape: 'oval',
      eyeShape: 'almond',
      eyeColorId: 'brown',
      hairStyle: 'short_crop',
      hairColorId: 'dark_brown',
      outfitTop: 'tee',
      outfitColorId: 'navy',
      accessory: 'glasses_round',
      petType: 'none',
      petColorId: 'cream',
      backgroundId: 'gradient_violet',
      frameId: 'gold_star',
    },
  },
];
