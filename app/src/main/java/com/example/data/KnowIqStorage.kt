package com.example.data

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import com.example.model.AgeMode
import com.example.model.AppLanguage
import com.example.model.AppThemeMode
import com.example.model.AreaProgress
import com.example.model.AttemptRecord
import com.example.model.AvatarRecipe
import com.example.model.CognitiveArea
import com.example.model.ComfortSettings
import com.example.model.FeatureFlags
import com.example.model.FunFactCard
import com.example.model.GameProgressState
import com.example.model.IdentityKind
import com.example.model.OccupationRole
import com.example.model.PhotoVisibility
import com.example.model.ReviewEntry
import com.example.model.StreakState
import com.example.model.TaskRecord
import com.example.model.UserProfile
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import org.json.JSONArray
import org.json.JSONObject

private val Context.knowIqDataStore by preferencesDataStore(name = "knowiq_prefs")

@Entity(tableName = "attempts")
data class AttemptEntity(
    @PrimaryKey val id: String,
    val itemId: String,
    val areaId: String,
    val generatorName: String?,
    val generatorVersion: Int?,
    val seed: Long?,
    val userAnswer: String,
    val correct: Boolean,
    val timeTakenMs: Long,
    val hintUsedCount: Int,
    val epochDay: Long,
    val timestampMs: Long,
    val synced: Boolean
)

@Entity(tableName = "reports")
data class ReportEntity(
    @PrimaryKey val id: String,
    val itemId: String,
    val seed: Long?,
    val reason: String,
    val timestampMs: Long
)

@Dao
interface KnowIqDao {
    @Query("SELECT * FROM attempts ORDER BY timestampMs DESC LIMIT 500")
    fun observeAttempts(): Flow<List<AttemptEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAttempt(entity: AttemptEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertReport(entity: ReportEntity)

    @Query("SELECT * FROM reports ORDER BY timestampMs DESC")
    fun observeReports(): Flow<List<ReportEntity>>

    @Query("DELETE FROM attempts")
    suspend fun clearAttempts()

    @Query("DELETE FROM reports")
    suspend fun clearReports()
}

@Database(entities = [AttemptEntity::class, ReportEntity::class], version = 1, exportSchema = false)
abstract class KnowIqDatabase : RoomDatabase() {
    abstract fun dao(): KnowIqDao

    companion object {
        @Volatile
        private var INSTANCE: KnowIqDatabase? = null

        fun get(context: Context): KnowIqDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    KnowIqDatabase::class.java,
                    "knowiq_local.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}

data class PersistedSnapshot(
    val profile: UserProfile = UserProfile(),
    val comfort: ComfortSettings = ComfortSettings(),
    val themeMode: AppThemeMode = AppThemeMode.SYSTEM,
    val streak: StreakState = StreakState(),
    val areaProgress: Map<CognitiveArea, AreaProgress> = CognitiveArea.entries.associateWith { AreaProgress(it) },
    val reviewEntries: List<ReviewEntry> = emptyList(),
    val seenItemIds: Set<String> = emptySet(),
    val flags: FeatureFlags = FeatureFlags(),
    val blockedFriendIds: Set<String> = emptySet(),
    val gameProgress: GameProgressState = GameProgressState()
)

/**
 * LocalDataService backed by DataStore + Room.
 * Structured so a remote SupabaseDataService can swap cleanly behind the same contract.
 */
class LocalDataService(private val context: Context) {
    private val db = KnowIqDatabase.get(context)
    private val dao = db.dao()

    private val snapshotKey = stringPreferencesKey("knowiq_snapshot_json")

    val attemptsFlow: Flow<List<AttemptEntity>> = dao.observeAttempts()
    val reportsFlow: Flow<List<ReportEntity>> = dao.observeReports()

    suspend fun saveAttempt(record: AttemptRecord) {
        dao.insertAttempt(
            AttemptEntity(
                id = record.id,
                itemId = record.itemId,
                areaId = record.area.id,
                generatorName = record.generatorName,
                generatorVersion = record.generatorVersion,
                seed = record.seed,
                userAnswer = record.userAnswer,
                correct = record.correct,
                timeTakenMs = record.timeTakenMs,
                hintUsedCount = record.hintUsedCount,
                epochDay = record.epochDay,
                timestampMs = record.timestampMs,
                synced = record.synced
            )
        )
    }

    suspend fun saveReport(itemId: String, seed: Long?, reason: String) {
        dao.insertReport(
            ReportEntity(
                id = "rep_${System.currentTimeMillis()}",
                itemId = itemId,
                seed = seed,
                reason = reason,
                timestampMs = System.currentTimeMillis()
            )
        )
    }

    suspend fun loadSnapshot(): PersistedSnapshot {
        val prefs = context.knowIqDataStore.data.first()
        val raw = prefs[snapshotKey] ?: return PersistedSnapshot()
        return try {
            decodeSnapshot(raw)
        } catch (_: Exception) {
            PersistedSnapshot()
        }
    }

    suspend fun saveSnapshot(snapshot: PersistedSnapshot) {
        val json = encodeSnapshot(snapshot)
        context.knowIqDataStore.edit { prefs ->
            prefs[snapshotKey] = json
        }
    }

    suspend fun wipeAllData() {
        dao.clearAttempts()
        dao.clearReports()
        context.knowIqDataStore.edit { it.clear() }
    }

    private fun encodeSnapshot(s: PersistedSnapshot): String {
        val root = JSONObject()
        val p = s.profile
        root.put("profile", JSONObject().apply {
            put("nickname", p.nickname)
            put("country", p.country)
            put("occupationRole", p.occupationRole.name)
            put("occupationCustom", p.occupationCustom)
            put("inferredBirthYearHint", p.inferredBirthYearHint)
            put("ageMode", p.ageMode.name)
            put("language", p.language.name)
            put("identityKind", p.identityKind.name)
            put("photoUri", p.photoUri ?: "")
            put("photoZoom", p.photoZoom.toDouble())
            put("photoVisibility", p.photoVisibility.name)
            put("parentApprovedPhoto", p.parentApprovedPhoto)
            put("parentConsentVerified", p.parentConsentVerified)
            put("dailyGoalMinutes", p.dailyGoalMinutes)
            put("motivation", p.motivation)
            put("reminderEnabled", p.reminderEnabled)
            put("reminderHour", p.reminderHour)
            put("reminderMinute", p.reminderMinute)
            put("promoOptIn", p.promoOptIn)
            put("isGuest", p.isGuest)
            put("accountEmail", p.accountEmail ?: "")
            put("onboardingComplete", p.onboardingComplete)
            put("starterCheckComplete", p.starterCheckComplete)
            put("isPremium", p.isPremium)
            put("leaguesEnabled", p.leaguesEnabled)
            put("reduceSocialPressure", p.reduceSocialPressure)
            put("inviteCode", p.inviteCode)
            put("challengeWins", p.challengeWins)
            put("challengePlayed", p.challengePlayed)
            put("avatar", JSONObject().apply {
                put("baseId", p.avatarRecipe.baseId)
                put("skinToneId", p.avatarRecipe.skinToneId)
                put("faceShape", p.avatarRecipe.faceShape)
                put("eyeShape", p.avatarRecipe.eyeShape)
                put("eyeColorId", p.avatarRecipe.eyeColorId)
                put("hairStyle", p.avatarRecipe.hairStyle)
                put("hairColorId", p.avatarRecipe.hairColorId)
                put("outfitTop", p.avatarRecipe.outfitTop)
                put("outfitColorId", p.avatarRecipe.outfitColorId)
                put("accessory", p.avatarRecipe.accessory)
                put("petType", p.avatarRecipe.petType)
                put("backgroundId", p.avatarRecipe.backgroundId)
                put("frameId", p.avatarRecipe.frameId)
            })
        })
        root.put("comfort", JSONObject().apply {
            put("textScale", s.comfort.textScale.toDouble())
            put("reduceMotion", s.comfort.reduceMotion)
            put("extraTime", s.comfort.extraTime)
            put("highContrast", s.comfort.highContrast)
            put("simpleLayout", s.comfort.simpleLayout)
            put("dyslexiaFriendlyFont", s.comfort.dyslexiaFriendlyFont)
            put("leftHandReach", s.comfort.leftHandReach)
            put("ttsReadAloud", s.comfort.ttsReadAloud)
            put("showCaptions", s.comfort.showCaptions)
        })
        root.put("themeMode", s.themeMode.name)

        val st = s.streak
        root.put("streak", JSONObject().apply {
            put("currentStreak", st.currentStreak)
            put("longestStreak", st.longestStreak)
            put("freezesHeld", st.freezesHeld)
            put("completedDays", JSONArray(st.completedEpochDays.toList()))
            put("frozenDays", JSONArray(st.frozenEpochDays.toList()))
            put("pauseUntil", st.pauseUntilEpochDay ?: -1L)
            put("missedDayForRepair", st.missedDayForRepair ?: -1L)
            put("repairSessionsCompleted", st.repairSessionsCompleted)
            put("repairedDays", JSONArray(st.repairedEpochDays.toList()))
            put("xp", st.xp)
            put("triesUsedToday", st.triesUsedToday)
            put("extraTriesEarnedToday", st.extraTriesEarnedToday)
            put("heartsUsedToday", st.heartsUsedToday)
            put("lastActiveEpochDay", st.lastActiveEpochDay)
            put("dailyChallengeDoneDay", st.dailyChallengeDoneDay)
            put("completedKeys", JSONArray(st.completedSessionKeys.toList()))
        })

        val areasObj = JSONObject()
        s.areaProgress.forEach { (area, prog) ->
            areasObj.put(area.id, JSONObject().apply {
                put("rating", prog.rating)
                put("totalAttempts", prog.totalAttempts)
                put("starterLevel", prog.starterLevel)
                put("recent", JSONArray(prog.recentResults))
                put("history", JSONArray(prog.historyRatings))
            })
        }
        root.put("areaProgress", areasObj)

        val revArr = JSONArray()
        s.reviewEntries.forEach { r ->
            revArr.put(JSONObject().apply {
                put("vg", r.variantGroup)
                put("area", r.area.id)
                put("interval", r.intervalDays)
                put("nextDay", r.nextReviewEpochDay)
                put("lastDay", r.lastReviewEpochDay)
                put("succ", r.consecutiveSuccesses)
                put("misses", r.missesLast14Days)
                put("worked", r.needsWorkedExample)
                put("dates", JSONArray(r.lastAttemptDates))
            })
        }
        root.put("reviews", revArr)
        root.put("seenIds", JSONArray(s.seenItemIds.toList().takeLast(300)))
        root.put("blockedFriends", JSONArray(s.blockedFriendIds.toList()))
        root.put("flags", JSONObject().apply {
            put("repair", s.flags.streakRepairEnabled)
            put("splashAnim", s.flags.splashLogoAnimation)
            put("offline", s.flags.offlineCacheEnabled)
            put("scenarios", s.flags.scenarioTagsEnabled)
        })
        val gp = s.gameProgress
        root.put("gameProgress", JSONObject().apply {
            put("layoutSeed", gp.layoutSeed)
            put("sparks", gp.sparks)
            put("energyBolts", gp.energyBolts)
            put("maxEnergyBolts", gp.maxEnergyBolts)
            put("lastBoltRegenMs", gp.lastBoltRegenMs)
            put("kidsMinutesPlayedToday", gp.kidsMinutesPlayedToday)
            put("kidsDailyLimitMinutes", gp.kidsDailyLimitMinutes)
            put("kidsLastPlayedDay", gp.kidsLastPlayedDay)
            put("restoredPages", JSONArray(gp.restoredPages.toList()))
            put("unlockedStickers", JSONArray(gp.unlockedStickers.toList()))
            put("visitedWorldIds", JSONArray(gp.visitedWorldIds.toList()))
            put("ambientAudioEnabled", gp.ambientAudioEnabled)
            put("ownedWardrobeIds", JSONArray(gp.ownedWardrobeIds.toList()))
            put("equippedWardrobeId", gp.equippedWardrobeId)
            put("unlockAllDevOverride", gp.unlockAllDevOverride)
            val recArr = JSONArray()
            gp.taskRecords.values.forEach { tr ->
                recArr.put(JSONObject().apply {
                    put("id", tr.taskId)
                    put("stars", tr.stars)
                    put("acc", tr.bestAccuracyPct)
                    put("plays", tr.playCount)
                })
            }
            put("taskRecords", recArr)
            val factsArr = JSONArray()
            gp.collectedFacts.takeLast(300).forEach { f ->
                factsArr.put(JSONObject().apply {
                    put("taskId", f.taskId)
                    put("worldId", f.worldId)
                    put("unitTitle", f.unitTitle)
                    put("fact", f.fact)
                    put("sourceNote", f.sourceNote)
                    put("fav", f.isFavorite)
                    put("new", f.isNew)
                    put("rep", f.reported)
                })
            }
            put("facts", factsArr)
        })
        return root.toString()
    }

    private fun decodeSnapshot(raw: String): PersistedSnapshot {
        val root = JSONObject(raw)
        val pObj = root.optJSONObject("profile") ?: JSONObject()
        val avObj = pObj.optJSONObject("avatar") ?: JSONObject()
        val avatar = AvatarRecipe(
            baseId = avObj.optString("baseId", "N-A-01"),
            skinToneId = avObj.optString("skinToneId", "tone_06"),
            faceShape = avObj.optString("faceShape", "oval"),
            eyeShape = avObj.optString("eyeShape", "round"),
            eyeColorId = avObj.optString("eyeColorId", "brown"),
            hairStyle = avObj.optString("hairStyle", "wavy_bob"),
            hairColorId = avObj.optString("hairColorId", "dark_brown"),
            outfitTop = avObj.optString("outfitTop", "tee"),
            outfitColorId = avObj.optString("outfitColorId", "violet"),
            accessory = avObj.optString("accessory", "glasses_round"),
            petType = avObj.optString("petType", "none"),
            backgroundId = avObj.optString("backgroundId", "gradient_violet"),
            frameId = avObj.optString("frameId", "none")
        )
        val profile = UserProfile(
            nickname = pObj.optString("nickname", "Explorer"),
            country = pObj.optString("country", "India"),
            occupationRole = runCatching { OccupationRole.valueOf(pObj.optString("occupationRole")) }.getOrDefault(OccupationRole.OTHER),
            occupationCustom = pObj.optString("occupationCustom", ""),
            inferredBirthYearHint = pObj.optInt("inferredBirthYearHint", 0),
            ageMode = runCatching { AgeMode.valueOf(pObj.optString("ageMode")) }.getOrDefault(AgeMode.ADULT),
            language = runCatching { AppLanguage.valueOf(pObj.optString("language")) }.getOrDefault(AppLanguage.EN),
            identityKind = runCatching { IdentityKind.valueOf(pObj.optString("identityKind")) }.getOrDefault(IdentityKind.AVATAR),
            avatarRecipe = avatar,
            photoUri = pObj.optString("photoUri").ifBlank { null },
            photoZoom = pObj.optDouble("photoZoom", 1.0).toFloat(),
            photoVisibility = runCatching { PhotoVisibility.valueOf(pObj.optString("photoVisibility")) }.getOrDefault(PhotoVisibility.ONLY_ME),
            parentApprovedPhoto = pObj.optBoolean("parentApprovedPhoto", false),
            parentConsentVerified = pObj.optBoolean("parentConsentVerified", false),
            dailyGoalMinutes = pObj.optInt("dailyGoalMinutes", 10),
            motivation = pObj.optString("motivation", "Curiosity"),
            reminderEnabled = pObj.optBoolean("reminderEnabled", false),
            reminderHour = pObj.optInt("reminderHour", 19),
            reminderMinute = pObj.optInt("reminderMinute", 0),
            promoOptIn = pObj.optBoolean("promoOptIn", false),
            isGuest = pObj.optBoolean("isGuest", true),
            accountEmail = pObj.optString("accountEmail").ifBlank { null },
            onboardingComplete = pObj.optBoolean("onboardingComplete", false),
            starterCheckComplete = pObj.optBoolean("starterCheckComplete", false),
            isPremium = pObj.optBoolean("isPremium", false),
            leaguesEnabled = pObj.optBoolean("leaguesEnabled", false),
            reduceSocialPressure = pObj.optBoolean("reduceSocialPressure", false),
            inviteCode = pObj.optString("inviteCode", "KQ-7294"),
            challengeWins = pObj.optInt("challengeWins", 0),
            challengePlayed = pObj.optInt("challengePlayed", 0)
        )
        val cObj = root.optJSONObject("comfort") ?: JSONObject()
        val comfort = ComfortSettings(
            textScale = cObj.optDouble("textScale", 1.0).toFloat(),
            reduceMotion = cObj.optBoolean("reduceMotion", false),
            extraTime = cObj.optBoolean("extraTime", false),
            highContrast = cObj.optBoolean("highContrast", false),
            simpleLayout = cObj.optBoolean("simpleLayout", false),
            dyslexiaFriendlyFont = cObj.optBoolean("dyslexiaFriendlyFont", false),
            leftHandReach = cObj.optBoolean("leftHandReach", false),
            ttsReadAloud = cObj.optBoolean("ttsReadAloud", false),
            showCaptions = cObj.optBoolean("showCaptions", true)
        )
        val themeMode = runCatching { AppThemeMode.valueOf(root.optString("themeMode")) }.getOrDefault(AppThemeMode.SYSTEM)

        val stObj = root.optJSONObject("streak") ?: JSONObject()
        fun longSet(arr: JSONArray?): Set<Long> =
            if (arr == null) emptySet() else (0 until arr.length()).map { arr.getLong(it) }.toSet()
        fun strSet(arr: JSONArray?): Set<String> =
            if (arr == null) emptySet() else (0 until arr.length()).map { arr.getString(it) }.toSet()

        val pauseRaw = stObj.optLong("pauseUntil", -1L)
        val repairRaw = stObj.optLong("missedDayForRepair", -1L)
        val streak = StreakState(
            currentStreak = stObj.optInt("currentStreak", 0),
            longestStreak = stObj.optInt("longestStreak", 0),
            freezesHeld = stObj.optInt("freezesHeld", 1),
            completedEpochDays = longSet(stObj.optJSONArray("completedDays")),
            frozenEpochDays = longSet(stObj.optJSONArray("frozenDays")),
            pauseUntilEpochDay = if (pauseRaw > 0L) pauseRaw else null,
            missedDayForRepair = if (repairRaw > 0L) repairRaw else null,
            repairSessionsCompleted = stObj.optInt("repairSessionsCompleted", 0),
            repairedEpochDays = longSet(stObj.optJSONArray("repairedDays")),
            xp = stObj.optInt("xp", 0),
            triesUsedToday = stObj.optInt("triesUsedToday", 0),
            extraTriesEarnedToday = stObj.optInt("extraTriesEarnedToday", 0),
            heartsUsedToday = stObj.optInt("heartsUsedToday", 0),
            lastActiveEpochDay = stObj.optLong("lastActiveEpochDay", 0L),
            dailyChallengeDoneDay = stObj.optLong("dailyChallengeDoneDay", -1L),
            completedSessionKeys = strSet(stObj.optJSONArray("completedKeys"))
        )

        val areasObj = root.optJSONObject("areaProgress")
        val areaMap = CognitiveArea.entries.associateWith { area ->
            val aObj = areasObj?.optJSONObject(area.id)
            if (aObj == null) {
                AreaProgress(area)
            } else {
                val recArr = aObj.optJSONArray("recent")
                val recent = if (recArr == null) emptyList() else (0 until recArr.length()).map { recArr.getBoolean(it) }
                val histArr = aObj.optJSONArray("history")
                val hist = if (histArr == null) listOf(1000.0) else (0 until histArr.length()).map { histArr.getDouble(it) }
                AreaProgress(
                    area = area,
                    rating = aObj.optDouble("rating", 1000.0),
                    totalAttempts = aObj.optInt("totalAttempts", 0),
                    recentResults = recent,
                    historyRatings = hist,
                    starterLevel = aObj.optInt("starterLevel", 0)
                )
            }
        }

        val revArr = root.optJSONArray("reviews")
        val reviews = mutableListOf<ReviewEntry>()
        if (revArr != null) {
            for (i in 0 until revArr.length()) {
                val o = revArr.getJSONObject(i)
                val area = CognitiveArea.entries.firstOrNull { it.id == o.optString("area") } ?: CognitiveArea.FLUID
                val datesArr = o.optJSONArray("dates")
                val dates = if (datesArr == null) emptyList() else (0 until datesArr.length()).map { datesArr.getLong(it) }
                reviews.add(
                    ReviewEntry(
                        variantGroup = o.getString("vg"),
                        area = area,
                        intervalDays = o.optInt("interval", 1),
                        nextReviewEpochDay = o.optLong("nextDay", 0L),
                        lastReviewEpochDay = o.optLong("lastDay", 0L),
                        consecutiveSuccesses = o.optInt("succ", 0),
                        missesLast14Days = o.optInt("misses", 0),
                        needsWorkedExample = o.optBoolean("worked", false),
                        lastAttemptDates = dates
                    )
                )
            }
        }

        val fObj = root.optJSONObject("flags")
        val flags = FeatureFlags(
            streakRepairEnabled = fObj?.optBoolean("repair", true) ?: true,
            splashLogoAnimation = fObj?.optBoolean("splashAnim", true) ?: true,
            offlineCacheEnabled = fObj?.optBoolean("offline", true) ?: true,
            scenarioTagsEnabled = fObj?.optBoolean("scenarios", true) ?: true
        )

        val gpObj = root.optJSONObject("gameProgress")
        val gameProgress = if (gpObj == null) {
            GameProgressState()
        } else {
            val recMap = mutableMapOf<String, TaskRecord>()
            val recArr = gpObj.optJSONArray("taskRecords")
            if (recArr != null) {
                for (i in 0 until recArr.length()) {
                    val o = recArr.getJSONObject(i)
                    val id = o.getString("id")
                    recMap[id] = TaskRecord(
                        taskId = id,
                        stars = o.optInt("stars", 1),
                        bestAccuracyPct = o.optInt("acc", 0),
                        playCount = o.optInt("plays", 1)
                    )
                }
            }
            val factsList = mutableListOf<FunFactCard>()
            val factsArr = gpObj.optJSONArray("facts")
            if (factsArr != null) {
                for (i in 0 until factsArr.length()) {
                    val o = factsArr.getJSONObject(i)
                    factsList.add(
                        FunFactCard(
                            taskId = o.getString("taskId"),
                            worldId = o.optString("worldId", "C01"),
                            unitTitle = o.optString("unitTitle", "Garden Grove"),
                            fact = o.optString("fact", ""),
                            sourceNote = o.optString("sourceNote", ""),
                            isFavorite = o.optBoolean("fav", false),
                            isNew = o.optBoolean("new", true),
                            reported = o.optBoolean("rep", false)
                        )
                    )
                }
            }
            GameProgressState(
                layoutSeed = gpObj.optLong("layoutSeed", 20261211L),
                sparks = gpObj.optInt("sparks", 10),
                energyBolts = gpObj.optInt("energyBolts", 8),
                maxEnergyBolts = gpObj.optInt("maxEnergyBolts", 8),
                lastBoltRegenMs = gpObj.optLong("lastBoltRegenMs", 0L),
                kidsMinutesPlayedToday = gpObj.optInt("kidsMinutesPlayedToday", 0),
                kidsDailyLimitMinutes = gpObj.optInt("kidsDailyLimitMinutes", 20),
                kidsLastPlayedDay = gpObj.optLong("kidsLastPlayedDay", 0L),
                taskRecords = recMap,
                restoredPages = strSet(gpObj.optJSONArray("restoredPages")),
                unlockedStickers = strSet(gpObj.optJSONArray("unlockedStickers")),
                visitedWorldIds = strSet(gpObj.optJSONArray("visitedWorldIds")),
                ambientAudioEnabled = gpObj.optBoolean("ambientAudioEnabled", false),
                collectedFacts = factsList,
                ownedWardrobeIds = strSet(gpObj.optJSONArray("ownedWardrobeIds")).ifEmpty { setOf("wardrobe_classic") },
                equippedWardrobeId = gpObj.optString("equippedWardrobeId", "wardrobe_classic"),
                unlockAllDevOverride = gpObj.optBoolean("unlockAllDevOverride", false)
            )
        }

        return PersistedSnapshot(
            profile = profile,
            comfort = comfort,
            themeMode = themeMode,
            streak = streak,
            areaProgress = areaMap,
            reviewEntries = reviews,
            seenItemIds = strSet(root.optJSONArray("seenIds")),
            flags = flags,
            blockedFriendIds = strSet(root.optJSONArray("blockedFriends")),
            gameProgress = gameProgress
        )
    }
}
