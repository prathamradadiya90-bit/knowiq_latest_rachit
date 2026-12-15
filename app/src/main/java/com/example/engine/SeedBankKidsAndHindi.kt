package com.example.engine

import com.example.model.AgeMode
import com.example.model.CognitiveArea
import com.example.model.ItemStatus
import com.example.model.QuestionItem
import com.example.model.QuestionType

/**
 * Tiny (3-4) & Little (5-7) picture/emoji discovery items across all 10 areas,
 * plus natural Hindi adaptations of the 20 starter-check items (not literal translations).
 */
object SeedBankKidsAndHindi {

    private val kidsModes = setOf(AgeMode.TINY, AgeMode.LITTLE)
    private val adultModes = setOf(AgeMode.EXPLORER, AgeMode.TEEN, AgeMode.ADULT, AgeMode.CLASSIC, AgeMode.COMFORT)

    private fun kidItem(
        id: String,
        area: CognitiveArea,
        stem: String,
        options: List<String>,
        correctIndex: Int,
        explanation: String,
        hint1: String
    ) = QuestionItem(
        id = id,
        area = area,
        ageModes = kidsModes,
        difficultyLevel = 1,
        itemRating = 800.0,
        type = QuestionType.PICTURE_MATCH,
        stem = stem,
        options = options,
        correctIndex = correctIndex,
        explanationSteps = listOf(explanation),
        hints = listOf(hint1, "Take your time and tap the picture that fits!"),
        variantGroup = "vg_$id",
        status = ItemStatus.LIVE,
        tags = listOf("kids", area.id),
        choiceReason = "Playful picture discovery"
    )

    val kidsItems: List<QuestionItem> = listOf(
        // 1. Verbal
        kidItem("kid_v1", CognitiveArea.VERBAL, "Tap the happy sun!", listOf("☀️ Sun", "🌧️ Rain", "🌙 Moon"), 0, "The bright yellow sun shines in the sky!", "Look for the bright yellow sunshine."),
        kidItem("kid_v2", CognitiveArea.VERBAL, "Which picture shows something you wear on your feet?", listOf("👟 Shoe", "🎩 Hat", "🧤 Glove"), 0, "Shoes keep our feet cosy when we walk!", "Look near the ground."),
        // 2. Fluid
        kidItem("kid_f1", CognitiveArea.FLUID, "Pattern: 🍎 🍌 🍎 🍌 🍎 ?", listOf("🍌", "🍎", "🍇"), 0, "Apple, banana, apple, banana — banana comes next!", "Say apple, banana out loud."),
        kidItem("kid_f2", CognitiveArea.FLUID, "Pattern: 🔵 🔵 ⭐ 🔵 🔵 ?", listOf("⭐", "🔵", "🔺"), 0, "Two blue circles, then one star!", "Count two circles, then what comes next?"),
        // 3. Working Memory
        kidItem("kid_wm1", CognitiveArea.WORKING_MEMORY, "Which animal came SECOND? 🐶 Dog, 🐱 Cat, 🐰 Bunny", listOf("🐱 Cat", "🐶 Dog", "🐰 Bunny"), 0, "Dog was 1st, Cat was 2nd!", "Count 1-2 from the left."),
        kidItem("kid_wm2", CognitiveArea.WORKING_MEMORY, "Find the backwards order of 🍓, 🍋:", listOf("🍋, 🍓", "🍓, 🍋", "🍓, 🍓"), 0, "Starting from the end puts Lemon first!", "Look at the last fruit first."),
        // 4. Processing Speed
        kidItem("kid_sp1", CognitiveArea.PROCESSING_SPEED, "Tap the group with ALL stars!", listOf("⭐ ⭐ ⭐", "⭐ 🌙 ⭐", "🌙 ☀️ ⭐"), 0, "Three bright stars together!", "Check that every picture in the group is a star."),
        kidItem("kid_sp2", CognitiveArea.PROCESSING_SPEED, "Which box shows the smiley face?", listOf("😊", "🎈", "🚗"), 0, "Found the friendly smile!", "Look for two eyes and a big smile."),
        // 5. Visual-Spatial
        kidItem("kid_vs1", CognitiveArea.VISUAL_SPATIAL, "Which shape is a round circle?", listOf("⚪", "⬜", "🔺"), 0, "A circle is smooth and round with no corners!", "Look for a shape like a ball."),
        kidItem("kid_vs2", CognitiveArea.VISUAL_SPATIAL, "Which arrow points UP to the sky?", listOf("⬆️", "⬇️", "➡️"), 0, "Up points straight toward the clouds!", "Follow the arrow tip."),
        // 6. Quantitative
        kidItem("kid_q1", CognitiveArea.QUANTITATIVE, "Which basket has MORE strawberries?", listOf("🍓🍓🍓🍓", "🍓🍓", "🍓"), 0, "4 strawberries is more than 2 or 1!", "Count each group slowly."),
        kidItem("kid_q2", CognitiveArea.QUANTITATIVE, "Count the ducks: 🦆 🦆 🦆. How many?", listOf("3", "2", "4"), 0, "1, 2, 3 little ducks!", "Touch each duck as you count."),
        // 7. Crystallized
        kidItem("kid_c1", CognitiveArea.CRYSTALLIZED, "Which animal lives in the ocean?", listOf("🐳 Whale", "🦁 Lion", "🦜 Parrot"), 0, "Whales swim happily in the deep sea!", "Which one loves water?"),
        kidItem("kid_c2", CognitiveArea.CRYSTALLIZED, "What do plants need to grow big?", listOf("💧 Water & Sun", "🧱 Bricks", "👟 Shoes"), 0, "Water and sunshine help seeds sprout!", "Think about a garden."),
        // 8. Short-term
        kidItem("kid_st1", CognitiveArea.SHORT_TERM, "Remember this friend: 🦊 Fox! Now tap the Fox:", listOf("🦊", "🐸", "🐼"), 0, "Great memory — that's the orange fox!", "Look for the pointed orange ears."),
        kidItem("kid_st2", CognitiveArea.SHORT_TERM, "We saw a 🚗 Red Car! Find it:", listOf("🚗", "🚲", "🚂"), 0, "You spotted the car right away!", "Look for four wheels on a road."),
        // 9. Long-term
        kidItem("kid_lt1", CognitiveArea.LONG_TERM, "Bees make sweet honey! Who goes with 🍯 Honey?", listOf("🐝 Bee", "🐢 Turtle", "🐘 Elephant"), 0, "Busy bees and sweet honey are partners!", "Listen for a buzzing friend."),
        kidItem("kid_lt2", CognitiveArea.LONG_TERM, "Birds build cosy nests! Who lives in 🪺?", listOf("🐦 Bird", "🐟 Fish", "🐶 Dog"), 0, "Birds rest safely in their nests!", "Who has wings and feathers?"),
        // 10. Logic
        kidItem("kid_l1", CognitiveArea.LOGIC, "Which one does NOT belong with the fruits? 🍌 🍇 🚗 🍎", listOf("🚗 Car", "🍌 Banana", "🍎 Apple"), 0, "Bananas, grapes, and apples are snacks; a car drives on roads!", "Three are yummy foods."),
        kidItem("kid_l2", CognitiveArea.LOGIC, "When it rains outside, what keeps you dry?", listOf("☂️ Umbrella", "🕶️ Sunglasses", "🪁 Kite"), 0, "An umbrella stops raindrops from landing on your head!", "Hold it above your head in the rain.")
    )

    // Natural Hindi adaptations for starter check across areas (non-literal cultural & linguistic fit)
    val hindiStarterItems: List<QuestionItem> = listOf(
        QuestionItem(
            id = "hi_v1", area = CognitiveArea.VERBAL, ageModes = adultModes, difficultyLevel = 2,
            itemRating = 900.0, language = "hi", type = QuestionType.MULTIPLE_CHOICE,
            stem = "'परिश्रम' शब्द का सबसे निकट अर्थ कौन-सा है?",
            options = listOf("मेहनत", "आराम", "सपना", "यात्रा"), correctIndex = 0,
            explanationSteps = listOf("'परिश्रम' का अर्थ लगन से की गई मेहनत है।"),
            hints = listOf("जब कोई विद्यार्थी मन लगाकर पढ़ता है, तो वह क्या करता है?", "यह 'आलस्य' का उल्टा है।"),
            variantGroup = "vg_hi_v1"
        ),
        QuestionItem(
            id = "hi_l1", area = CognitiveArea.LOGIC, ageModes = adultModes, difficultyLevel = 2,
            itemRating = 900.0, language = "hi", type = QuestionType.ODD_ONE_OUT,
            stem = "इनमें से अलग शब्द चुनें:",
            options = listOf("तबला", "कमल", "गुलाब", "चमेली"), correctIndex = 0,
            explanationSteps = listOf("कमल, गुलाब और चमेली फूल हैं, जबकि तबला एक वाद्य यंत्र है।"),
            hints = listOf("तीन विकल्प बगीचे से जुड़े हैं।", "संगीत से जुड़ा शब्द कौन-सा है?"),
            variantGroup = "vg_hi_l1"
        ),
        QuestionItem(
            id = "hi_q1", area = CognitiveArea.QUANTITATIVE, ageModes = adultModes, difficultyLevel = 2,
            itemRating = 900.0, language = "hi", type = QuestionType.MULTIPLE_CHOICE,
            stem = "एक डिब्बे में 6 लड्डू हैं। ऐसे 5 डिब्बों में कुल कितने लड्डू होंगे?",
            options = listOf("30", "11", "25", "36"), correctIndex = 0,
            explanationSteps = listOf("5 × 6 = 30 लड्डू।"),
            hints = listOf("6 को 5 बार जोड़ें या गुणा करें।", "6, 12, 18, 24, ..."),
            variantGroup = "vg_hi_q1"
        ),
        QuestionItem(
            id = "hi_c1", area = CognitiveArea.CRYSTALLIZED, ageModes = adultModes, difficultyLevel = 2,
            itemRating = 900.0, language = "hi", type = QuestionType.MULTIPLE_CHOICE,
            stem = "पौधे दिन में प्रकाश संश्लेषण के दौरान मुख्य रूप से कौन-सी गैस छोड़ते हैं?",
            options = listOf("ऑक्सीजन", "नाइट्रोजन", "मीथेन", "हीलियम"), correctIndex = 0,
            explanationSteps = listOf("पेड़-पौधे सूर्य के प्रकाश में भोजन बनाते समय ऑक्सीजन छोड़ते हैं।"),
            hints = listOf("साँस लेने के लिए हमें किस गैस की ज़रूरत होती है?", "हरियाली से हवा ताज़ा क्यों लगती है?"),
            variantGroup = "vg_hi_c1"
        )
    )
}
