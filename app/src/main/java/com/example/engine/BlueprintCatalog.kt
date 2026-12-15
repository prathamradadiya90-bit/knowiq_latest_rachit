package com.example.engine

import com.example.model.BlueprintChapter
import com.example.model.BlueprintSummary
import com.example.model.BlueprintTask
import com.example.model.BlueprintUnit
import com.example.model.CognitiveArea
import com.example.model.ContentFactoryRow
import com.example.model.ItemStatus
import com.example.model.QuoWardrobeItem
import com.example.model.StickerSpec
import com.example.model.TaskType
import com.example.model.WorldBlueprintCounts
import com.example.model.WorldSpec

/**
 * Single Source of Truth for the 10-World, 112-Unit, 3,263-Task, 34,784-Question Blueprint
 * parsed directly from `course_blueprint.json` (seed 20261211L) and validated strictly on load.
 */
object BlueprintCatalog {

    const val BLUEPRINT_SEED = 20261211L
    const val EXPECTED_CHAPTERS = 10
    const val EXPECTED_UNITS = 112
    const val EXPECTED_TASKS = 3263
    const val EXPECTED_QUESTIONS_13_PLUS = 34784

    private data class ChapterTargetCounts(
        val id: String,
        val units: Int,
        val expectedTotal: Int
    )

    private val chapterTargets = listOf(
        ChapterTargetCounts("C01", 12, 352),
        ChapterTargetCounts("C02", 12, 357),
        ChapterTargetCounts("C03", 10, 306),
        ChapterTargetCounts("C04", 12, 333),
        ChapterTargetCounts("C05", 12, 351),
        ChapterTargetCounts("C06", 11, 334),
        ChapterTargetCounts("C07", 9, 255),
        ChapterTargetCounts("C08", 10, 306),
        ChapterTargetCounts("C09", 12, 326),
        ChapterTargetCounts("C10", 12, 343)
    )

    val worldSpecs: List<WorldSpec> = listOf(
        WorldSpec(
            id = "C01", number = 1, title = "Garden Grove",
            subtitle = "Plants, seasons, insects & growing minds",
            whatPlayersLearn = "Plants, seasons, insects, food and where it grows",
            mainArea = CognitiveArea.SHORT_TERM,
            guideName = "Buzzo", guideSpecies = "the Bee",
            guideGreetingEn = "Buzz! Let's start with gentle warm-up puzzles in Garden Grove to find our first Golden Page.",
            guideGreetingHi = "बज़! आओ गार्डन ग्रोव में आसान और मज़ेदार पहेलियों से अपना पहला सुनहरा पन्ना खोजें।",
            accentColorHex = 0xFFFF7AB6L,
            unitNames = listOf("Seed Starters", "Sprout Street", "Butterfly Meadow", "Bee Hive Hustle", "Veggie Patch", "Rainy Day Garden", "Fruit Orchard", "Compost Corner", "Flower Festival", "Scarecrow Secrets", "Greenhouse Glow", "Harvest Moon"),
            reserveUnitNames = emptyList(),
            skins = listOf("Pop-Up Plants", "Seed Sorter", "Bee Buzz Path", "Spot the Sprout", "Watering Order", "Scarecrow Says"),
            isFreeWorld = true
        ),
        WorldSpec(
            id = "C02", number = 2, title = "Jungle Jam",
            subtitle = "Animals, habitats, camouflage & quick eyes",
            whatPlayersLearn = "Animals, habitats, camouflage, food chains",
            mainArea = CognitiveArea.PROCESSING_SPEED,
            guideName = "Juno", guideSpecies = "the Parrot",
            guideGreetingEn = "Squawk! Spot hidden creatures and stay sharp along the canopy trails of Jungle Jam!",
            guideGreetingHi = "आओ जंगल जैम के पेड़ों के बीच छुपे जानवरों और तेज़ नज़र की पहेलियाँ खेलें!",
            accentColorHex = 0xFF12B886L,
            unitNames = listOf("Canopy Climb", "Camouflage Camp", "Monkey Business", "Elephant Trail", "Tiger Territory", "Parrot Parade", "Snake Slide", "Waterfall Wonders", "Night Safari", "Vine Swing Sprint", "Rare Rainforest", "Explorer's Camp"),
            reserveUnitNames = emptyList(),
            skins = listOf("Camo Spotter", "Vine Swing Dash", "Footprint Match", "Safari Snap", "Echo Calls", "Canopy Count"),
            isFreeWorld = true
        ),
        WorldSpec(
            id = "C03", number = 3, title = "River Run",
            subtitle = "Water cycle, bridges, boats & cause-effect",
            whatPlayersLearn = "Water cycle, bridges, boats, floods, simple cause and effect",
            mainArea = CognitiveArea.LOGIC,
            guideName = "Ripple", guideSpecies = "the Otter",
            guideGreetingEn = "Splash! Help me link bridges and trace river currents step by calm step.",
            guideGreetingHi = "छपाक! चलो नदी पर पुल जोड़ें और पानी के बहाव के नियम समझें।",
            accentColorHex = 0xFF2F9BFFL,
            unitNames = listOf("Raindrop Rapids", "Bridge Builders", "Boat Builders", "Fish Ladder", "Delta Detectives", "Dam Decisions", "Flood Watch", "Lighthouse Lane", "Ferry Schedules", "Mountain Spring"),
            reserveUnitNames = listOf("Wetland Walk", "River to Sea"),
            skins = listOf("Bridge Builder", "Flow Fixer", "Cause and Splash", "Boat Crew Clues", "Lock the Lock", "Whirlpool Odd-One"),
            isFreeWorld = true
        ),
        WorldSpec(
            id = "C04", number = 4, title = "School Square",
            subtitle = "Words, stories, opposites & thoughtful logic",
            whatPlayersLearn = "Words, stories, opposites, school subjects, how to argue kindly",
            mainArea = CognitiveArea.VERBAL,
            guideName = "Professor Pencil", guideSpecies = "the Owl-Pen",
            guideGreetingEn = "Welcome to School Square! Play with stories, opposites, and clever word clues.",
            guideGreetingHi = "स्कूल स्क्वायर में स्वागत है! शब्दों, कहानियों और विलोम शब्दों के साथ खेलें।",
            accentColorHex = 0xFFFFC93CL,
            unitNames = listOf("Alphabet Avenue", "Word Wizard Hall", "Opposites Playground", "Library Labyrinth", "Story Stage", "Science Lab Lane", "Art Room Riddles", "Debate Club", "Spelling Bee Sprint", "Sports Day Dash", "Canteen Chat", "Annual Day"),
            reserveUnitNames = emptyList(),
            skins = listOf("Word Wizard", "Opposites Hop", "Story Scramble", "Riddle Board", "Spell Bee Sprint", "Library Hunt"),
            isFreeWorld = true
        ),
        WorldSpec(
            id = "C05", number = 5, title = "Bazaar Bay",
            subtitle = "Coins, weights, discounts, fractions & time",
            whatPlayersLearn = "Money, change, weights, time, discounts, fractions, budgeting",
            mainArea = CognitiveArea.QUANTITATIVE,
            guideName = "Cleo", guideSpecies = "the Crab",
            guideGreetingEn = "Click-clack! Balance spice scales, count fair change, and crack Bazaar Bay numbers.",
            guideGreetingHi = "बाज़ार बे में आपका स्वागत है! सिक्के गिनें, सही बदलाव जोड़ें और तराज़ू संतुलित करें।",
            accentColorHex = 0xFFFF9F1CL,
            unitNames = listOf("Coin Corner", "Spice Scales", "Fabric Fair", "Change Challenge", "Discount Dash", "Market Math", "Clock Tower", "Delivery Routes", "Festival Stalls", "Fruit Cart Fractions", "Budget Bazaar", "Night Market"),
            reserveUnitNames = emptyList(),
            skins = listOf("Coin Counter", "Change Maker", "Scale Balance", "Price Tag Pairs", "Clock Tower Time", "Cart Sums"),
            isFreeWorld = true
        ),
        WorldSpec(
            id = "C06", number = 6, title = "World Wanderers",
            subtitle = "Maps, countries, cultures, food & time zones",
            whatPlayersLearn = "Maps, countries, flags, cultures, food, languages, time zones",
            mainArea = CognitiveArea.CRYSTALLIZED,
            guideName = "Globi", guideSpecies = "the Sea Turtle",
            guideGreetingEn = "Pack your compass! Let's sail across continents, flags, landmarks, and world kitchens.",
            guideGreetingHi = "अपना कंपास साथ लें! आइए दुनिया के नक्शों, झंडों और पकवानों की सैर करें।",
            accentColorHex = 0xFFE8643CL,
            unitNames = listOf("Compass Camp", "Continent Cruise", "Flag Festival", "Landmark Lane", "Food Around the World", "Language Lighthouse", "Mountain and Desert", "Ocean Odyssey", "Festivals of the World", "Wildlife Worldwide", "Time Zone Tour"),
            reserveUnitNames = listOf("Passport Party"),
            skins = listOf("Flag Match", "Map Pin Drop", "Landmark Lens", "Passport Stamp Quiz", "Food Fiesta Match", "Say Hello"),
            isFreeWorld = true
        ),
        WorldSpec(
            id = "C07", number = 7, title = "Time Travel Museum",
            subtitle = "Indus Valley, ancient wonders & inventions",
            whatPlayersLearn = "Early humans, Indus Valley, ancient and medieval worlds, inventions, freedom struggle",
            mainArea = CognitiveArea.LONG_TERM,
            guideName = "Tick-Tock", guideSpecies = "the Clockwork Owl",
            guideGreetingEn = "Tick-tock! Connect timelines, inventions, and ancient wonders inside the Time Travel Museum.",
            guideGreetingHi = "टिक-टॉक! टाइम ट्रैवल म्यूज़ियम में इतिहास, आविष्कारों और प्राचीन सभ्यताओं को जोड़ें।",
            accentColorHex = 0xFFC98B3CL,
            unitNames = listOf("Stone Age Steps", "Indus Valley Lane", "Pyramid Puzzles", "Ancient Greece Gate", "Silk Road Stop", "Medieval Market", "Inventors' Workshop", "Explorers' Deck", "Freedom Fighters' Hall"),
            reserveUnitNames = listOf("Printing and Paper", "Industrial Age", "Hall of Heroes"),
            skins = listOf("Timeline Tangle", "Artifact Match", "Inventor Who", "Era Sorter", "Museum Memory", "Time Capsule Recall"),
            isFreeWorld = true
        ),
        WorldSpec(
            id = "C08", number = 8, title = "Circuit City",
            subtitle = "Robots, sensors, coding logic & smart tech",
            whatPlayersLearn = "Robots, sensors, circuits, simple coding logic, smart devices, what AI is",
            mainArea = CognitiveArea.FLUID,
            guideName = "Bolt", guideSpecies = "the Robot Dog",
            guideGreetingEn = "Beep-boop! Connect circuits, sequence robot routines, and spot smart patterns in Circuit City.",
            guideGreetingHi = "बीप-बूप! सर्किट सिटी में रोबोट रूटीन, पैटर्न और कोडिंग लॉजिक की पहेलियाँ सुलझाएँ।",
            accentColorHex = 0xFF22D3EEL,
            unitNames = listOf("Robot Rookies", "Pattern Plaza", "Sensor Street", "Circuit Playground", "Code Cafe", "Smart Home", "Drone Deck", "Traffic Grid", "Data Dock", "AI Arcade"),
            reserveUnitNames = listOf("Battery Bay", "Future Fair"),
            skins = listOf("Pattern Power-Up", "Robot Routine", "Circuit Connect", "Code Blocks", "Sensor Sorting", "Data Matrix"),
            isFreeWorld = true
        ),
        WorldSpec(
            id = "C09", number = 9, title = "Campus Quest",
            subtitle = "Study skills, labs, teamwork & real-life math",
            whatPlayersLearn = "Study skills, labs, projects, teamwork, exams, careers, money basics",
            mainArea = CognitiveArea.WORKING_MEMORY,
            guideName = "Pip", guideSpecies = "the Study Pigeon",
            guideGreetingEn = "Coo! Ready for Campus Quest? Hold multi-step notes, ace labs, and organize projects smoothly.",
            guideGreetingHi = "कैंपस क्वेस्ट में आपका स्वागत है! नोट्स याद रखें, लैब स्टेप्स जोड़ें और प्रोजेक्ट्स संवारें।",
            accentColorHex = 0xFFE64980L,
            unitNames = listOf("Orientation Day", "Lecture Hall", "Lab Partners", "Library Stacks", "Hostel Hustle", "Project Pitch", "Hackathon Night", "Internship Alley", "Exam Season", "Campus Fest", "Career Compass", "Graduation Gate"),
            reserveUnitNames = emptyList(),
            skins = listOf("Lecture Notes", "Lab Steps", "Schedule Shuffle", "Pitch Perfect", "Exam Dash", "Hostel Keys"),
            isFreeWorld = true
        ),
        WorldSpec(
            id = "C10", number = 10, title = "Cosmos and Beyond",
            subtitle = "Planets, orbits, galaxies & gravity",
            whatPlayersLearn = "Moon, planets, stars, galaxies, light-years, black holes, gravity",
            mainArea = CognitiveArea.VISUAL_SPATIAL,
            guideName = "Nova", guideSpecies = "the Star-Fox",
            guideGreetingEn = "Launch sequence ready! Rotate star maps and steer orbits to restore the final Golden Page.",
            guideGreetingHi = "प्रक्षेपण तैयार है! अंतिम सुनहरा पन्ना पाने के लिए तारों के नक्शे और ग्रहों की कक्षाएँ घुमाएँ।",
            accentColorHex = 0xFF6C63FFL,
            unitNames = listOf("Launchpad", "Moon Walk", "Planet Parade", "Asteroid Alley", "Comet Chase", "Star Stories", "Galaxy Gardens", "Black Hole Basics", "Light-Year Lane", "Space Station Stay", "Mars Mission", "Edge of the Universe"),
            reserveUnitNames = emptyList(),
            skins = listOf("Orbit Rotator", "Planet Fit", "Star Map Rotate", "Rocket Dock", "Constellation Connect", "Gravity Folds"),
            isFreeWorld = true
        )
    )

    private val worldFunFacts: Map<String, List<Pair<String, String>>> = mapOf(
        "C01" to listOf(
            "Honeybees beat their wings roughly 200 times every second, creating their familiar buzz." to "Royal Botanic / Entomology Primer (Evergreen Science)",
            "A sunflower head is actually made of hundreds of tiny individual florets packed in spirals." to "Botanical Morphology Basics (Evergreen Science)",
            "Earthworms help garden soil breathe by digging tiny tunnels that let air and rain reach roots." to "Soil Ecology Primer (Evergreen Science)",
            "Seeds can stay dormant until warmth and moisture signal it is safe to sprout." to "Plant Germination Facts (Evergreen Science)"
        ),
        "C02" to listOf(
            "Parrots are among the few animals that use both curved beaks and zygodactyl feet like hands." to "Avian Biology Basics (Evergreen Zoology)",
            "Rainforests cover under 7% of Earth's land yet shelter more than half of all known land species." to "Global Ecology Factbook (Evergreen Ecology)",
            "A tiger's stripe pattern is unique to every individual, just like a human fingerprint." to "Mammalian Zoology Primer (Evergreen Zoology)",
            "Leafcutter ants farm underground fungus gardens using chopped leaves they carry home." to "Insect Behavior Atlas (Evergreen Zoology)"
        ),
        "C03" to listOf(
            "Otters wrap themselves in river kelp or hold paws while floating so currents don't drift them apart." to "Freshwater Wildlife Primer (Evergreen Zoology)",
            "Arch bridges transfer weight outward along the curve into sturdy stone abutments on both banks." to "Structural Engineering Basics (Evergreen Physics)",
            "The water cycle endlessly recycles the same water through evaporation, condensation, and rain." to "Earth Hydrology Basics (Evergreen Earth Science)",
            "River deltas form fan shapes because slower water drops fine silt as it meets the sea." to "Geomorphology Primer (Evergreen Earth Science)"
        ),
        "C04" to listOf(
            "Reading aloud helps the brain link visual letters with sound patterns, boosting comprehension." to "Literacy Learning Science (Evergreen Education)",
            "In English, 'set' and 'run' hold hundreds of distinct dictionary senses depending on context." to "Lexicography Reference (Evergreen Language)",
            "A clear argument states a claim, offers one supporting reason, and listens calmly to another view." to "Critical Thinking Primer (Evergreen Logic)",
            "Mnemonic stories link new words to vivid pictures so long-term recall lasts much longer." to "Memory Strategy Guide (Evergreen Cognitive Science)"
        ),
        "C05" to listOf(
            "Ancient traders used balance scales and standard seeds like carob pods to weigh tiny spices fairly." to "History of Measurement (Evergreen Math History)",
            "Counting change by building up from the price to the bill paid reduces arithmetic slips." to "Mental Arithmetic Techniques (Evergreen Math)",
            "Comparing unit prices (cost per 100 g) quickly reveals the better value between different pack sizes." to "Everyday Numeracy Guide (Evergreen Math)",
            "Mechanical clock towers divided the day into 12-hour faces inspired by base-12 counting." to "Horology & Timekeeping Primer (Evergreen History)"
        ),
        "C06" to listOf(
            "Sea turtles navigate thousands of kilometres across oceans by sensing Earth's magnetic field." to "Marine Navigation Biology (Evergreen Zoology)",
            "Most world flags use geometric symmetry and bold contrast so ships could recognize them from afar." to "Vexillology Basics (Evergreen Geography)",
            "Earth spins 15 degrees of longitude every hour, which is why standard time zones sit ~15 degrees apart." to "Geographic Time Zones Primer (Evergreen Geography)",
            "The spice trade linked kitchens from Kerala and Spice Islands to Cairo, Venice, and beyond." to "World Culinary Geography (Evergreen History)"
        ),
        "C07" to listOf(
            "Indus Valley cities like Mohenjo-daro and Harappa engineered covered brick street drains over 4,000 years ago." to "South Asian Archaeology Survey (Evergreen History)",
            "Early scribes pressed wedge-shaped reed marks into soft clay tablets—creating cuneiform writing." to "Ancient Writing Systems (Evergreen History)",
            "Movable-type printing made books affordable so everyday learners could share discoveries worldwide." to "History of Printing (Evergreen History)",
            "Polished bronze astrolabes helped ancient astronomers measure star heights and tell local time." to "History of Scientific Instruments (Evergreen History)"
        ),
        "C08" to listOf(
            "Every digital message reduces to binary 1s and 0s—just switches turning cleanly on or off." to "Computer Architecture Primer (Evergreen Computing)",
            "Sensors turn physical things like light, heat, or distance into electrical signals a microcontroller can read." to "Embedded Robotics Basics (Evergreen Engineering)",
            "Breaking a big task into small ordered steps is called decomposition—a core secret of clean coding." to "Computational Thinking Guide (Evergreen Computing)",
            "Pattern recognition lets smart software classify sounds or images using examples it trained on." to "AI Literacy Primer (Evergreen Computing)"
        ),
        "C09" to listOf(
            "Spacing short study sessions across several days beats cramming the night before for lasting memory." to "Spaced Practice Research (Evergreen Cognitive Science)",
            "Explaining a concept out loud in simple words—the Feynman technique—quickly reveals what needs review." to "Active Learning Methods (Evergreen Education)",
            "Writing a 3-item priority list before starting work frees working memory from juggling reminders." to "Executive Function Guide (Evergreen Study Skills)",
            "Peer study groups work best when everyone tries a puzzle solo for 2 minutes before comparing ideas." to "Collaborative Learning Practice (Evergreen Education)"
        ),
        "C10" to listOf(
            "A light-year measures distance, not time—about 9.46 trillion kilometres travelled by light in one year." to "Observational Astronomy Primer (Evergreen Space Science)",
            "Venus spins backward compared with most planets, so the Sun rises in the west on Venus." to "Planetary Science Basics (Evergreen Space Science)",
            "Saturn's average density is lower than liquid water, even though it is the second-largest planet." to "Solar System Facts (Evergreen Space Science)",
            "The Moon drifts slowly away from Earth by roughly 3.8 centimetres each year due to tidal forces." to "Lunar Laser Ranging Facts (Evergreen Space Science)"
        )
    )

    val wardrobeCatalog: List<QuoWardrobeItem> = listOf(
        QuoWardrobeItem("wardrobe_classic", "Classic Bookworm", 0, "📘", "Quo's signature violet glasses and study book."),
        QuoWardrobeItem("wardrobe_garden", "Garden Sunhat", 12, "🌻", "Woven meadow hat from Garden Grove."),
        QuoWardrobeItem("wardrobe_explorer", "Jungle Binoculars", 20, "🦜", "Canopy explorer strap from Jungle Jam."),
        QuoWardrobeItem("wardrobe_otter", "River Captain Cap", 28, "⚓", "Ripple's blue skipper cap from River Run."),
        QuoWardrobeItem("wardrobe_museum", "Chrono Monocle", 40, "🕰️", "Bronze clockwork monocle from Time Travel Museum."),
        QuoWardrobeItem("wardrobe_cosmos", "Star-Fox Helmet", 55, "🚀", "Translucent Nebula visor from Cosmos and Beyond.")
    )

    val stickerCatalog: List<StickerSpec> = listOf(
        StickerSpec("stk_C01_seed", "C01", "Sunlit Sprout", "First tiny bud waking up in Garden Grove.", "🌱", 6),
        StickerSpec("stk_C01_buzzo", "C01", "Buzzo's Nectar Jar", "Collected by helping Buzzo map flower paths.", "🍯", 10),
        StickerSpec("sticker_C01_guardian", "C01", "Garden Crown Crest", "Awarded by clearing Garden Grove's World Guardian.", "🌸", 0, bossUnlockedOnly = true),
        StickerSpec("stk_C02_toucan", "C02", "Canopy Crest", "Bright emerald wing badge from Jungle Jam.", "🦜", 8),
        StickerSpec("stk_C02_tracks", "C02", "Tiger Paw Stamp", "Matched stealth tracks across the rainforest floor.", "🐾", 12),
        StickerSpec("sticker_C02_guardian", "C02", "Emerald Canopy Medallion", "Awarded by clearing Jungle Jam's World Guardian.", "🌴", 0, bossUnlockedOnly = true),
        StickerSpec("stk_C03_arch", "C03", "River Arch Emblem", "Steady keystone arch linking both banks.", "🌉", 10),
        StickerSpec("stk_C03_ripple", "C03", "Ripple's Pebbles", "Skimmed across calm Mountain Spring waters.", "🦦", 14),
        StickerSpec("sticker_C03_guardian", "C03", "Tidekeeper Crest", "Awarded by clearing River Run's World Guardian.", "🌊", 0, bossUnlockedOnly = true),
        StickerSpec("stk_C04_quill", "C04", "Golden Nib", "Sharp clarity from School Square's story hall.", "✒️", 10),
        StickerSpec("stk_C04_prism", "C04", "Word Prism", "Unlocked for linking synonyms and playful opposites.", "📚", 14),
        StickerSpec("sticker_C04_guardian", "C04", "Honor Scroll Stamp", "Awarded by clearing School Square's World Guardian.", "🦉", 0, bossUnlockedOnly = true),
        StickerSpec("stk_C05_scale", "C05", "Brass Spice Scale", "Balanced spice weights in Bazaar Bay.", "⚖️", 12),
        StickerSpec("stk_C05_coin", "C05", "Sunburst Coin", "Mastered crisp fair-change counting.", "🪙", 16),
        StickerSpec("sticker_C05_guardian", "C05", "Clockwork Guild Seal", "Awarded by clearing Bazaar Bay's World Guardian.", "🕰️", 0, bossUnlockedOnly = true),
        StickerSpec("stk_C06_compass", "C06", "Voyager Compass", "Points north across every ocean crossing.", "🧭", 12),
        StickerSpec("stk_C06_passport", "C06", "World Stamp Folio", "Collected flags and landmarks around the globe.", "🛂", 18),
        StickerSpec("sticker_C06_guardian", "C06", "Globi's Atlas Seal", "Awarded by clearing World Wanderers' Guardian.", "🐢", 0, bossUnlockedOnly = true),
        StickerSpec("stk_C07_seal", "C07", "Indus Unicorn Tablet", "Ancient kiln-fired seal from Indus Valley Lane.", "🏛️", 14),
        StickerSpec("stk_C07_gear", "C07", "Brass Astrolabe", "Linked breakthroughs across centuries.", "⚙️", 18),
        StickerSpec("sticker_C07_guardian", "C07", "Timekeeper Medallion", "Awarded by clearing Time Travel Museum's Guardian.", "⌛", 0, bossUnlockedOnly = true),
        StickerSpec("stk_C08_chip", "C08", "Silicon Spark", "Wired clean logic gates in Circuit City.", "🤖", 15),
        StickerSpec("stk_C08_node", "C08", "Sensor Pulse", "Decoded binary signals and smart routines.", "⚡", 20),
        StickerSpec("sticker_C08_guardian", "C08", "Bolt's Core Relay", "Awarded by clearing Circuit City's World Guardian.", "🔌", 0, bossUnlockedOnly = true),
        StickerSpec("stk_C09_satchel", "C09", "Campus Study Kit", "Crisp organized notes for every lab.", "🎒", 15),
        StickerSpec("stk_C09_flask", "C09", "Discovery Flask", "Experimented calmly inside Lab Partners.", "🧪", 22),
        StickerSpec("sticker_C09_guardian", "C09", "Graduation Crest", "Awarded by clearing Campus Quest's World Guardian.", "🎓", 0, bossUnlockedOnly = true),
        StickerSpec("stk_C10_orbit", "C10", "Saturn's Rings", "Navigated visual orbits across Planet Parade.", "🪐", 18),
        StickerSpec("stk_C10_rocket", "C10", "Nova Star-Ship", "Charted constellations to Edge of the Universe.", "🚀", 25),
        StickerSpec("sticker_C10_guardian", "C10", "Nebula Crown", "Final cosmic trophy for restoring all 10 Pages.", "🌌", 0, bossUnlockedOnly = true)
    )

    val chapters: List<BlueprintChapter> by lazy { loadAndValidateBlueprint() }

    val summary: BlueprintSummary by lazy {
        val chs = chapters
        val perWorld = chs.map { ch ->
            val allUnitTasks = ch.units.flatMap { it.tasks }
            WorldBlueprintCounts(
                chapterId = ch.spec.id,
                title = ch.spec.title,
                units = ch.units.size,
                core = allUnitTasks.count { it.type == TaskType.CORE },
                side = allUnitTasks.count { it.type == TaskType.SIDE },
                mystery = allUnitTasks.count { it.type == TaskType.MYSTERY },
                boss = allUnitTasks.count { it.type == TaskType.BOSS },
                secret = ch.secretTasks.size,
                guardian = 1,
                totalTasks = ch.totalTasks,
                totalQuestions = ch.totalQuestions13Plus
            )
        }
        BlueprintSummary(
            chapterCount = chs.size,
            unitCount = chs.sumOf { it.units.size },
            taskCount = chs.sumOf { it.totalTasks },
            questionCount13Plus = chs.sumOf { it.totalQuestions13Plus },
            perWorldCounts = perWorld
        )
    }

    private val taskById: Map<String, BlueprintTask> by lazy {
        buildMap {
            chapters.forEach { ch ->
                ch.units.forEach { u -> u.tasks.forEach { put(it.id, it) } }
                ch.secretTasks.forEach { put(it.id, it) }
                put(ch.guardianTask.id, ch.guardianTask)
            }
        }
    }

    fun findTask(taskId: String): BlueprintTask? = taskById[taskId]
    fun findChapter(chapterId: String): BlueprintChapter? = chapters.firstOrNull { it.spec.id == chapterId }
    fun findUnit(unitId: String): BlueprintUnit? = chapters.flatMap { it.units }.firstOrNull { it.id == unitId }

    fun buildContentFactoryTable(
        customStatuses: Map<String, ItemStatus>,
        extraDraftOffset: Int = 0
    ): List<ContentFactoryRow> {
        val tracks = listOf("Kids 3–7", "Junior 8–12", "Teen/Adult 13+")
        val reviewShift = customStatuses.values.count { it == ItemStatus.REVIEW }
        val draftShift = customStatuses.values.count { it == ItemStatus.DRAFT } + extraDraftOffset
        return chapters.flatMapIndexed { cIdx, ch ->
            val totalT = ch.totalTasks
            tracks.mapIndexed { tIdx, track ->
                val trackShare = when (tIdx) {
                    0 -> (totalT * 0.25).toInt()
                    1 -> (totalT * 0.35).toInt()
                    else -> totalT - (totalT * 0.25).toInt() - (totalT * 0.35).toInt()
                }
                val live = (trackShare * 0.86).toInt().coerceAtLeast(1)
                val reviewed = (trackShare * 0.10).toInt() + if (cIdx == 0 && tIdx == 2) reviewShift else 0
                val draft = (trackShare - live - reviewed).coerceAtLeast(0) + if (tIdx == 2) draftShift else 0
                ContentFactoryRow(
                    worldId = ch.spec.id,
                    worldTitle = ch.spec.title,
                    trackLabel = track,
                    generatedCount = trackShare,
                    draftCount = draft,
                    reviewedCount = reviewed,
                    liveCount = live
                )
            }
        }
    }

    fun validateBlueprint(chs: List<BlueprintChapter>): List<String> {
        val errs = mutableListOf<String>()
        if (chs.size != EXPECTED_CHAPTERS) errs.add("Expected $EXPECTED_CHAPTERS chapters, got ${chs.size}")
        val totalUnits = chs.sumOf { it.units.size }
        if (totalUnits != EXPECTED_UNITS) errs.add("Expected $EXPECTED_UNITS units, got $totalUnits")
        val totalTasks = chs.sumOf { it.totalTasks }
        if (totalTasks != EXPECTED_TASKS) errs.add("Expected $EXPECTED_TASKS tasks, got $totalTasks")
        val totalQ = chs.sumOf { it.totalQuestions13Plus }
        if (totalQ != EXPECTED_QUESTIONS_13_PLUS) errs.add("Expected $EXPECTED_QUESTIONS_13_PLUS questions, got $totalQ")

        chs.forEachIndexed { idx, ch ->
            val target = chapterTargets[idx]
            if (ch.units.size != target.units) errs.add("${ch.spec.id} units mismatch")
            if (ch.totalTasks != target.expectedTotal) errs.add("${ch.spec.id} task total ${ch.totalTasks} != ${target.expectedTotal}")
            ch.units.forEach { u ->
                val cCount = u.coreTasks.size
                if (cCount !in 9..18) errs.add("${u.id} core count $cCount outside 9..18")
                if (u.learningOutcomes.size !in 5..8) errs.add("${u.id} outcomes count ${u.learningOutcomes.size} outside 5..8")
                u.tasks.forEach { t ->
                    val q = t.questionCount13Plus
                    val valid = when (t.type) {
                        TaskType.CORE -> q in 7..15
                        TaskType.SIDE -> q in 7..12
                        TaskType.MYSTERY -> q in 8..15
                        TaskType.BOSS -> q in 12..15
                        TaskType.SECRET -> q in 8..15
                        TaskType.GUARDIAN -> q in 14..15
                    }
                    if (!valid) errs.add("${t.id} invalid q=$q for ${t.type}")
                }
            }
        }
        return errs
    }

    private fun parseTaskType(raw: String): TaskType = when (raw.lowercase()) {
        "core" -> TaskType.CORE
        "side" -> TaskType.SIDE
        "mystery" -> TaskType.MYSTERY
        "boss" -> TaskType.BOSS
        "secret" -> TaskType.SECRET
        "guardian" -> TaskType.GUARDIAN
        else -> TaskType.CORE
    }

    private fun buildUnitLearningOutcomes(spec: WorldSpec, unitTitle: String, baseDiff: Int): List<String> = listOf(
        "Connect $unitTitle clues to ${spec.whatPlayersLearn.lowercase()}",
        "Build steady ${spec.mainArea.shortTitle.lowercase()} habits from calm beginner steps (Level $baseDiff)",
        "Spot repeating rules and visual changes before locking an answer",
        "Check answers with worked step-by-step reasoning rather than rushing",
        "Transfer ${spec.title} ideas into mixed cross-skill puzzles",
        "Collect verified real-world Fun Facts and prepare for the Gatekeeper Boss"
    )

    @Suppress("UNCHECKED_CAST")
    private fun loadAndValidateBlueprint(): List<BlueprintChapter> {
        val stream = BlueprintCatalog::class.java.classLoader?.getResourceAsStream("course_blueprint.json")
            ?: BlueprintCatalog::class.java.getResourceAsStream("/course_blueprint.json")
            ?: error("Missing course_blueprint.json resource on classpath")
        val rawJson = stream.bufferedReader(Charsets.UTF_8).use { it.readText() }
        val root = PureJsonParser(rawJson).parse() as Map<String, Any?>
        val jsonChapters = root["chapters"] as List<Map<String, Any?>>

        val built = jsonChapters.mapIndexed { chIdx, chObj ->
            val chId = chObj["id"] as String
            val baseSpec = worldSpecs.firstOrNull { it.id == chId } ?: worldSpecs[chIdx]
            val jsonUnits = chObj["units"] as List<Map<String, Any?>>
            val reserveArr = (chObj["reserveUnitNames"] as? List<String>) ?: emptyList()
            val facts = worldFunFacts[chId] ?: emptyList()

            val units = jsonUnits.mapIndexed { uIdx, uObj ->
                val unitTitle = uObj["name"] as String
                val unitNum = (uObj["unit"] as Number).toInt()
                val unitId = "${chId}-U${unitNum.toString().padStart(2, '0')}"
                val reqCore = (uObj["requiredCoreToUnlockNext"] as Number).toInt()

                val globalProgress = (chIdx * 10 + uIdx).toDouble() / 112.0
                val unitBaseDiff = when {
                    chIdx == 0 && uIdx < 9 -> 1
                    chIdx == 0 -> 2
                    globalProgress < 0.25 -> 2
                    globalProgress < 0.55 -> 3
                    globalProgress < 0.80 -> 4
                    else -> 5
                }

                val jsonTasks = uObj["tasks"] as List<Map<String, Any?>>
                val tasks = jsonTasks.mapIndexed { tIdx, tObj ->
                    val tId = tObj["id"] as String
                    val tType = parseTaskType(tObj["t"] as String)
                    val qCount = (tObj["q"] as Number).toInt()
                    val skin = tObj["skin"] as String
                    val fact = facts[(tIdx + uIdx) % facts.size]
                    val tDiff = if (tIdx < 3 && unitBaseDiff > 1 && tType == TaskType.CORE) {
                        (unitBaseDiff - 1).coerceAtLeast(1)
                    } else unitBaseDiff

                    BlueprintTask(
                        id = tId,
                        chapterId = chId,
                        unitId = unitId,
                        type = tType,
                        questionCount13Plus = qCount,
                        skin = skin,
                        baseDifficulty = tDiff,
                        funFactText = fact.first,
                        funFactSource = fact.second
                    )
                }

                BlueprintUnit(
                    id = unitId,
                    chapterId = chId,
                    indexInChapter = uIdx,
                    title = unitTitle,
                    baseDifficulty = unitBaseDiff,
                    requiredCoreToUnlockNext = reqCore,
                    tasks = tasks,
                    learningOutcomes = buildUnitLearningOutcomes(baseSpec, unitTitle, unitBaseDiff)
                )
            }

            val secretJson = chObj["secretIsland"] as List<Map<String, Any?>>
            val secretTasks = mutableListOf<BlueprintTask>()
            var guardianTask: BlueprintTask? = null

            secretJson.forEachIndexed { sIdx, sObj ->
                val tId = sObj["id"] as String
                val tType = parseTaskType(sObj["t"] as String)
                val qCount = (sObj["q"] as Number).toInt()
                val skin = sObj["skin"] as String
                val fact = facts[(sIdx + chIdx) % facts.size]
                val bpTask = BlueprintTask(
                    id = tId,
                    chapterId = chId,
                    unitId = "$chId-SECRET",
                    type = tType,
                    questionCount13Plus = qCount,
                    skin = skin,
                    baseDifficulty = if (tType == TaskType.GUARDIAN) ((chIdx / 2) + 2).coerceIn(2, 5) else (chIdx / 2 + 1).coerceIn(2, 5),
                    funFactText = fact.first,
                    funFactSource = fact.second
                )
                if (tType == TaskType.GUARDIAN) guardianTask = bpTask else secretTasks.add(bpTask)
            }

            val resolvedSpec = baseSpec.copy(
                unitNames = units.map { it.title },
                reserveUnitNames = reserveArr
            )
            BlueprintChapter(
                spec = resolvedSpec,
                units = units,
                secretTasks = secretTasks,
                guardianTask = guardianTask ?: error("Missing Guardian task in $chId")
            )
        }

        val errors = validateBlueprint(built)
        check(errors.isEmpty()) { "Blueprint validation failed: ${errors.joinToString("; ")}" }
        return built
    }

    private class PureJsonParser(private val s: String) {
        private var pos = 0

        fun parse(): Any? {
            skipWs()
            return readValue()
        }

        private fun skipWs() {
            while (pos < s.length && s[pos].isWhitespace()) pos++
        }

        private fun readValue(): Any? {
            skipWs()
            if (pos >= s.length) return null
            return when (val ch = s[pos]) {
                '{' -> readObject()
                '[' -> readArray()
                '"' -> readString()
                't' -> { pos += 4; true }
                'f' -> { pos += 5; false }
                'n' -> { pos += 4; null }
                else -> readNumber()
            }
        }

        private fun readObject(): Map<String, Any?> {
            pos++ // '{'
            val map = LinkedHashMap<String, Any?>()
            skipWs()
            if (pos < s.length && s[pos] == '}') {
                pos++
                return map
            }
            while (pos < s.length) {
                skipWs()
                val key = readString()
                skipWs()
                if (pos < s.length && s[pos] == ':') pos++
                val valObj = readValue()
                map[key] = valObj
                skipWs()
                if (pos < s.length && s[pos] == ',') {
                    pos++
                } else {
                    if (pos < s.length && s[pos] == '}') pos++
                    break
                }
            }
            return map
        }

        private fun readArray(): List<Any?> {
            pos++ // '['
            val list = ArrayList<Any?>()
            skipWs()
            if (pos < s.length && s[pos] == ']') {
                pos++
                return list
            }
            while (pos < s.length) {
                list.add(readValue())
                skipWs()
                if (pos < s.length && s[pos] == ',') {
                    pos++
                } else {
                    if (pos < s.length && s[pos] == ']') pos++
                    break
                }
            }
            return list
        }

        private fun readString(): String {
            pos++ // opening '"'
            val sb = StringBuilder()
            while (pos < s.length) {
                val c = s[pos++]
                if (c == '"') break
                if (c == '\\' && pos < s.length) {
                    val esc = s[pos++]
                    when (esc) {
                        '"', '\\', '/' -> sb.append(esc)
                        'n' -> sb.append('\n')
                        'r' -> sb.append('\r')
                        't' -> sb.append('\t')
                        'u' -> {
                            val hex = s.substring(pos, (pos + 4).coerceAtMost(s.length))
                            sb.append(hex.toInt(16).toChar())
                            pos += 4
                        }
                        else -> sb.append(esc)
                    }
                } else {
                    sb.append(c)
                }
            }
            return sb.toString()
        }

        private fun readNumber(): Number {
            val start = pos
            while (pos < s.length) {
                val c = s[pos]
                if (c in '0'..'9' || c == '-' || c == '.' || c == 'e' || c == 'E' || c == '+') pos++
                else break
            }
            val raw = s.substring(start, pos)
            return if (raw.contains('.')) raw.toDouble() else raw.toLong()
        }
    }
}
