package com.example.data

import com.example.model.AppLanguage

data class CopyDeck(
    val appTagline: String,
    val disclaimer: String,
    val starterProfileTitle: String,
    val growthLabel: String,
    val wrongAnswerTitle: String,
    val wrongAnswerReassure: String,
    val rightAnswerTitle: String,
    val streakRiskPrompt: String,
    val comebackMessage: String,
    val declineAdLabel: String,
    val outOfTriesMessage: String,
    val openingChallengePrompt: String,
    val navHome: String,
    val navPractice: String,
    val navGrowth: String,
    val navFriends: String,
    val navMe: String,
    val startChallenge: String,
    val checkAnswer: String,
    val continueText: String
)

object StringsI18n {
    private val en = CopyDeck(
        appTagline = "Small challenges. Visible progress.",
        disclaimer = "Not a clinical or certified IQ test. For learning and personal tracking.",
        starterProfileTitle = "KnowIQ Starter Profile (beta)",
        growthLabel = "Skill growth on KnowIQ tasks",
        wrongAnswerTitle = "Not this time. Here's the trick.",
        wrongAnswerReassure = "That's okay. Now you know the pattern.",
        rightAnswerTitle = "Correct!",
        streakRiskPrompt = "One short task keeps your streak going.",
        comebackMessage = "Welcome back. Your progress is still here.",
        declineAdLabel = "Not now",
        outOfTriesMessage = "Great work today. More tries are ready whenever you want them.",
        openingChallengePrompt = "Which of your 10 skills will surprise you?",
        navHome = "Home",
        navPractice = "Practice",
        navGrowth = "Growth",
        navFriends = "Friends",
        navMe = "Me",
        startChallenge = "Start Today's Challenge",
        checkAnswer = "Check",
        continueText = "Continue"
    )

    private val hi = CopyDeck(
        appTagline = "छोटी चुनौतियाँ। साफ़ प्रगति।",
        disclaimer = "यह कोई क्लिनिकल या प्रमाणित IQ टेस्ट नहीं है। सीखने और व्यक्तिगत अभ्यास के लिए।",
        starterProfileTitle = "KnowIQ शुरुआती प्रोफ़ाइल (बीटा)",
        growthLabel = "KnowIQ अभ्यास में कौशल प्रगति",
        wrongAnswerTitle = "इस बार नहीं। यहाँ आसान तरीका है।",
        wrongAnswerReassure = "कोई बात नहीं। अब आप पैटर्न समझ गए।",
        rightAnswerTitle = "बिल्कुल सही!",
        streakRiskPrompt = "एक छोटा अभ्यास आपकी स्ट्रीक बनाए रखेगा।",
        comebackMessage = "वापस स्वागत है। आपकी प्रगति यहीं सुरक्षित है।",
        declineAdLabel = "अभी नहीं",
        outOfTriesMessage = "आज का बढ़िया अभ्यास! जब चाहें और प्रयास मिल जाएँगे।",
        openingChallengePrompt = "आपके 10 कौशलों में से कौन आपको चौंकाएगा?",
        navHome = "होम",
        navPractice = "अभ्यास",
        navGrowth = "प्रगति",
        navFriends = "मित्र",
        navMe = "प्रोफ़ाइल",
        startChallenge = "आज की चुनौती शुरू करें",
        checkAnswer = "जाँचें",
        continueText = "आगे बढ़ें"
    )

    fun get(language: AppLanguage): CopyDeck = when (language) {
        AppLanguage.HI -> hi
        else -> en
    }
}
