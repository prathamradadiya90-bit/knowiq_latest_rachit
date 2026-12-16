package com.example.cloud

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.util.Log
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.example.R
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.LocalKnowIqPalette
import com.example.model.ChallengeMode
import com.example.model.ChallengeRoomModel
import com.example.model.UserProfile
import com.google.android.gms.tasks.Task
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.MetadataChanges
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import org.json.JSONObject
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

enum class OperationType {
    CREATE, UPDATE, DELETE, LIST, GET, WRITE
}

data class FirestoreErrorInfo(
    val error: String,
    val operationType: OperationType,
    val path: String?,
    val authInfo: Map<String, Any?>
)

fun handleFirestoreError(
    error: Throwable,
    operationType: OperationType,
    path: String?,
    auth: FirebaseAuth?
): String {
    val user = auth?.currentUser
    val errInfo = FirestoreErrorInfo(
        error = error.message ?: error.toString(),
        operationType = operationType,
        path = path,
        authInfo = mapOf(
            "userId" to user?.uid,
            "email" to user?.email,
            "emailVerified" to user?.isEmailVerified,
            "isAnonymous" to user?.isAnonymous,
            "tenantId" to user?.tenantId,
            "providerData" to user?.providerData?.map {
                mapOf(
                    "providerId" to it.providerId,
                    "displayName" to it.displayName,
                    "email" to it.email,
                    "photoUrl" to it.photoUrl?.toString()
                )
            }
        )
    )
    val json = JSONObject().apply {
        put("error", errInfo.error)
        put("operationType", errInfo.operationType.name)
        put("path", errInfo.path)
        put("authInfo", JSONObject(errInfo.authInfo))
    }.toString()
    Log.e("KnowIqFirestoreError", json)
    return json
}

suspend fun <T> Task<T>.awaitTask(): T = suspendCancellableCoroutine { cont ->
    addOnCompleteListener { task ->
        if (task.isCanceled) {
            cont.cancel()
        } else {
            val ex = task.exception
            if (ex != null) {
                cont.resumeWithException(ex)
            } else {
                cont.resume(task.result)
            }
        }
    }
}

tailrec fun Context.findActivityOrNull(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivityOrNull()
    else -> null
}

object KnowIqCloudBridge {
    fun ensureInitialized(context: Context): Boolean {
        return try {
            if (FirebaseApp.getApps(context).isEmpty()) {
                FirebaseApp.initializeApp(context)
            }
            FirebaseApp.getApps(context).isNotEmpty()
        } catch (_: Throwable) {
            false
        }
    }

    fun authOrNull(context: Context): FirebaseAuth? {
        return if (ensureInitialized(context)) {
            runCatching { FirebaseAuth.getInstance() }.getOrNull()
        } else null
    }

    fun firestoreOrNull(context: Context): FirebaseFirestore? {
        if (!ensureInitialized(context)) return null
        return runCatching {
            val dbId = context.getString(R.string.firestore_database_id)
            FirebaseFirestore.getInstance(dbId)
        }.getOrNull()
    }
}

object KnowIqGoogleAuthHelper {
    suspend fun attemptAutoSignIn(
        context: Context,
        auth: FirebaseAuth
    ): Result<FirebaseUser> {
        val existing = auth.currentUser
        if (existing != null) return Result.success(existing)

        val serverClientId = runCatching { context.getString(R.string.default_web_client_id) }.getOrNull()
            ?: return Result.failure(IllegalStateException("Google Sign-In client ID missing"))
        val activity = context.findActivityOrNull()
            ?: return Result.failure(IllegalStateException("Activity context required for CredentialManager"))

        return try {
            val credentialManager = CredentialManager.create(context)
            val googleIdOption = GetGoogleIdOption.Builder()
                .setFilterByAuthorizedAccounts(true)
                .setServerClientId(serverClientId)
                .setAutoSelectEnabled(true)
                .build()
            val request = GetCredentialRequest.Builder()
                .addCredentialOption(googleIdOption)
                .build()
            val result = credentialManager.getCredential(activity, request)
            val credential = result.credential
            if (credential is CustomCredential &&
                credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
            ) {
                val googleCred = GoogleIdTokenCredential.createFrom(credential.data)
                val authResult = auth.signInWithCredential(
                    GoogleAuthProvider.getCredential(googleCred.idToken, null)
                ).awaitTask()
                val user = authResult.user
                    ?: return Result.failure(IllegalStateException("Firebase sign-in returned null user"))
                Result.success(user)
            } else {
                Result.failure(IllegalStateException("Unsupported credential type"))
            }
        } catch (e: NoCredentialException) {
            Result.failure(e)
        } catch (e: GetCredentialCancellationException) {
            Result.failure(e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun signInWithGoogleButton(
        context: Context,
        auth: FirebaseAuth
    ): Result<FirebaseUser> {
        val serverClientId = runCatching { context.getString(R.string.default_web_client_id) }.getOrNull()
            ?: return Result.failure(IllegalStateException("Google Sign-In client ID missing"))
        val activity = context.findActivityOrNull()
            ?: return Result.failure(IllegalStateException("Activity context required for Google Sign-In"))

        return try {
            val credentialManager = CredentialManager.create(context)
            val signInWithGoogleOption = GetSignInWithGoogleOption.Builder(serverClientId).build()
            val request = GetCredentialRequest.Builder()
                .addCredentialOption(signInWithGoogleOption)
                .build()
            val result = credentialManager.getCredential(activity, request)
            val credential = result.credential
            if (credential is CustomCredential &&
                credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
            ) {
                val googleCred = GoogleIdTokenCredential.createFrom(credential.data)
                val authResult = auth.signInWithCredential(
                    GoogleAuthProvider.getCredential(googleCred.idToken, null)
                ).awaitTask()
                val user = authResult.user
                    ?: return Result.failure(IllegalStateException("Firebase sign-in returned null user"))
                Result.success(user)
            } else {
                Result.failure(IllegalStateException("Unexpected credential returned"))
            }
        } catch (e: GetCredentialCancellationException) {
            Result.failure(e)
        } catch (e: GetCredentialException) {
            Result.failure(e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun signOut(context: Context, auth: FirebaseAuth) {
        withContext(NonCancellable) {
            try {
                CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
            } catch (_: Throwable) {
            }
            runCatching { auth.signOut() }
        }
    }
}

@Composable
fun GoogleSignInCard(
    signedInEmail: String?,
    isBusy: Boolean,
    errorMessage: String?,
    onSignInClick: () -> Unit,
    onSignOutClick: () -> Unit,
    modifier: Modifier = Modifier,
    title: String = "Google Account Sync & Duels"
) {
    val palette = LocalKnowIqPalette.current
    KqCard(modifier = modifier.fillMaxWidth()) {
        Column {
            Text(title, style = MaterialTheme.typography.titleMedium, color = palette.text)
            Spacer(Modifier.height(4.dp))
            if (signedInEmail.isNullOrBlank()) {
                Text(
                    text = "Sign in to sync progress & race Share-Code duels.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.mutedText
                )
                if (!errorMessage.isNullOrBlank()) {
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = errorMessage,
                        style = MaterialTheme.typography.labelMedium,
                        color = palette.linkAccent
                    )
                }
                Spacer(Modifier.height(10.dp))
                KqButton(
                    text = "Sign in with Google",
                    loading = isBusy,
                    leadingIcon = Icons.Default.AccountCircle,
                    onClick = onSignInClick,
                    testTag = "google_signin_btn"
                )
            } else {
                Text(
                    text = "Signed in: $signedInEmail",
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.linkAccent
                )
                Spacer(Modifier.height(8.dp))
                KqButton(
                    text = "Sign out",
                    variant = KqButtonVariant.SECONDARY,
                    onClick = onSignOutClick,
                    testTag = "google_signout_btn"
                )
            }
        }
    }
}

class KnowIqCloudRepository(
    private val db: FirebaseFirestore,
    private val auth: FirebaseAuth
) {
    suspend fun syncUserProfile(
        profile: UserProfile,
        totalSparks: Int,
        currentStreak: Int,
        xp: Int = 0,
        longestStreak: Int = currentStreak,
        themeMode: String = "LIGHT"
    ): Result<Unit> {
        val uid = auth.currentUser?.uid ?: return Result.failure(IllegalStateException("Not signed in"))
        val userPath = "users/$uid"
        val privatePath = "users/$uid/private/account"

        val goalNormalized = listOf(2, 5, 10, 15, 25).minBy { kotlin.math.abs(it - profile.dailyGoalMinutes) }
        val normalizedTheme = if (themeMode == "DARK") "DARK" else "LIGHT"
        val cleanNick = profile.nickname.trim().ifBlank { "Explorer" }.take(32)
        val cleanCountry = profile.country.trim().let { if (it.length < 2) "Global" else it }.take(48)
        val cleanInvite = profile.inviteCode.trim().let { if (it.length < 4) "KQ-7294" else it }.take(24)
        val safeLongest = maxOf(currentStreak, longestStreak).coerceIn(0, 50_000)

        val publicBase = mutableMapOf<String, Any>(
            "nickname" to cleanNick,
            "country" to cleanCountry,
            "language" to profile.language.code,
            "ageMode" to profile.ageMode.id,
            "themeMode" to normalizedTheme,
            "dailyGoalMinutes" to goalNormalized,
            "xp" to xp.coerceIn(0, 10_000_000),
            "currentStreak" to currentStreak.coerceIn(0, 50_000),
            "longestStreak" to safeLongest,
            "sparks" to totalSparks.coerceIn(0, 1_000_000),
            "challengeWins" to profile.challengeWins.coerceIn(0, 100_000),
            "challengePlayed" to profile.challengePlayed.coerceIn(0, 100_000),
            "currentChapterId" to "C01",
            "currentUnitIndex" to 0,
            "inviteCode" to cleanInvite,
            "schemaVersion" to 1,
            "profileData" to mapOf(
                "occupationRole" to profile.occupationRole.id,
                "occupationCustom" to profile.occupationCustom.trim().take(40)
            ),
            "streakData" to mapOf(
                "currentStreak" to currentStreak.coerceIn(0, 50_000),
                "longestStreak" to safeLongest
            ),
            "gameProgressData" to mapOf(
                "sparks" to totalSparks.coerceIn(0, 1_000_000)
            ),
            "areaProgressData" to emptyMap<String, Any>(),
            "reviewEntriesData" to emptyMap<String, Any>(),
            "updatedAt" to FieldValue.serverTimestamp()
        )

        val userRef = db.collection("users").document(uid)
        return try {
            val snap = userRef.get().awaitTask()
            if (!snap.exists()) {
                val createMap = publicBase.toMutableMap().apply {
                    put("userId", uid)
                    put("createdAt", FieldValue.serverTimestamp())
                }
                userRef.set(createMap).awaitTask()
            } else {
                userRef.update(publicBase).awaitTask()
            }

            val emailValue = (auth.currentUser?.email ?: profile.accountEmail.orEmpty()).take(160)
            val displayNameValue = (auth.currentUser?.displayName ?: cleanNick).take(80)
            val privateRef = userRef.collection("private").document("account")
            val privSnap = privateRef.get().awaitTask()
            if (!privSnap.exists()) {
                privateRef.set(
                    mapOf(
                        "userId" to uid,
                        "email" to emailValue,
                        "displayName" to displayNameValue,
                        "createdAt" to FieldValue.serverTimestamp(),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).awaitTask()
            } else {
                privateRef.update(
                    mapOf(
                        "email" to emailValue,
                        "displayName" to displayNameValue,
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).awaitTask()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, "$userPath | $privatePath", auth)
            Result.failure(e)
        }
    }

    suspend fun deleteUserCloudData(): Result<Unit> {
        val uid = auth.currentUser?.uid ?: return Result.success(Unit)
        return try {
            val userRef = db.collection("users").document(uid)
            runCatching { userRef.collection("private").document("account").delete().awaitTask() }
            runCatching { userRef.delete().awaitTask() }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, "users/$uid", auth)
            Result.failure(e)
        }
    }

    suspend fun createChallengeRoom(
        hostName: String,
        title: String,
        mode: ChallengeMode,
        worldId: String,
        questionCount: Int,
        timeLimitSeconds: Int,
        seed: Long
    ): Result<ChallengeRoomModel> {
        val uid = auth.currentUser?.uid ?: return Result.failure(IllegalStateException("Sign in with Google to host live duels."))
        val cleanHostName = hostName.trim().ifBlank { "Player 1" }.take(32)
        val cleanTitle = title.trim().ifBlank { "KnowIQ Speed Duel" }.take(60).let {
            if (it.length < 3) "KnowIQ Duel" else it
        }
        val cleanQCount = questionCount.coerceIn(3, 15)
        val cleanTime = timeLimitSeconds.coerceIn(30, 300)

        val payload = mapOf(
            "hostUid" to uid,
            "hostName" to cleanHostName,
            "title" to cleanTitle,
            "mode" to mode.id,
            "worldId" to worldId.take(16),
            "questionCount" to cleanQCount,
            "timeLimitSeconds" to cleanTime,
            "seed" to seed,
            "status" to "WAITING",
            "participantUids" to listOf(uid),
            "hostFinished" to false,
            "hostScore" to 0,
            "hostCorrect" to 0,
            "hostElapsedMs" to 0L,
            "guestFinished" to false,
            "guestScore" to 0,
            "guestCorrect" to 0,
            "guestElapsedMs" to 0L,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        var roomCode = generateShortShareCode()
        return try {
            for (attempt in 1..3) {
                val existing = db.collection("challenges").document(roomCode).get().awaitTask()
                if (!existing.exists()) break
                roomCode = generateShortShareCode()
            }
            db.collection("challenges").document(roomCode).set(payload).awaitTask()
            Result.success(
                ChallengeRoomModel(
                    roomCode = roomCode,
                    hostUid = uid,
                    hostName = cleanHostName,
                    title = cleanTitle,
                    mode = mode,
                    worldId = worldId,
                    questionCount = cleanQCount,
                    timeLimitSeconds = cleanTime,
                    seed = seed,
                    status = "WAITING",
                    participantUids = listOf(uid)
                )
            )
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, "challenges/$roomCode", auth)
            Result.failure(e)
        }
    }

    suspend fun getChallengeRoom(roomCode: String): Result<ChallengeRoomModel> {
        val code = sanitizeRoomCode(roomCode)
            ?: return Result.failure(IllegalArgumentException("Enter a valid Share Code."))
        val path = "challenges/$code"
        return try {
            val snap = db.collection("challenges").document(code).get().awaitTask()
            if (!snap.exists()) {
                return Result.failure(NoSuchElementException("Challenge code '$code' not found."))
            }
            val model = snap.toChallengeRoomModel()
                ?: return Result.failure(IllegalStateException("Malformed challenge room"))
            Result.success(model)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.GET, path, auth)
            Result.failure(e)
        }
    }

    suspend fun joinChallengeRoom(roomCode: String, guestName: String): Result<ChallengeRoomModel> {
        val uid = auth.currentUser?.uid ?: return Result.failure(IllegalStateException("Sign in with Google first."))
        val code = sanitizeRoomCode(roomCode)
            ?: return Result.failure(IllegalArgumentException("Invalid Share Code."))
        val path = "challenges/$code"
        val cleanGuest = guestName.trim().ifBlank { "Challenger" }.take(32)
        val docRef = db.collection("challenges").document(code)

        return try {
            val joined = db.runTransaction { tx ->
                val snap = tx.get(docRef)
                if (!snap.exists()) {
                    throw NoSuchElementException("No challenge found for code $code.")
                }
                val existing = snap.toChallengeRoomModel()
                    ?: throw IllegalStateException("Challenge data unreadable.")

                if (existing.hostUid == uid || existing.guestUid == uid) {
                    return@runTransaction existing
                }
                if (existing.status != "WAITING" || !existing.guestUid.isNullOrBlank()) {
                    throw IllegalStateException("This challenge room already has two players.")
                }

                tx.update(
                    docRef,
                    mapOf(
                        "guestUid" to uid,
                        "guestName" to cleanGuest,
                        "participantUids" to FieldValue.arrayUnion(uid),
                        "status" to "ACTIVE",
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
                existing.copy(
                    guestUid = uid,
                    guestName = cleanGuest,
                    status = "ACTIVE",
                    participantUids = existing.participantUids + uid
                )
            }.awaitTask()
            Result.success(joined)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path, auth)
            Result.failure(e)
        }
    }

    suspend fun submitChallengeResult(
        roomCode: String,
        score: Int,
        correctCount: Int,
        elapsedMs: Long
    ): Result<ChallengeRoomModel> {
        val uid = auth.currentUser?.uid ?: return Result.failure(IllegalStateException("Not signed in."))
        val code = sanitizeRoomCode(roomCode)
            ?: return Result.failure(IllegalArgumentException("Invalid Share Code."))
        val path = "challenges/$code"
        val docRef = db.collection("challenges").document(code)
        val clampedScore = score.coerceIn(0, 50_000)
        val clampedCorrect = correctCount.coerceIn(0, 15)
        val clampedElapsed = elapsedMs.coerceIn(100L, 600_000L)

        return try {
            val updated = db.runTransaction { tx ->
                val snap = tx.get(docRef)
                val room = snap.toChallengeRoomModel()
                    ?: throw IllegalStateException("Challenge room missing")
                if (room.status == "FINISHED") {
                    return@runTransaction room
                }

                val isHost = room.hostUid == uid
                val isGuest = room.guestUid == uid
                if (!isHost && !isGuest) {
                    throw IllegalStateException("Not a participant in this room")
                }

                val hostDoneNow = if (isHost) true else room.hostFinished
                val guestDoneNow = if (isGuest) true else room.guestFinished
                val hostScoreNow = if (isHost) clampedScore else room.hostScore
                val guestScoreNow = if (isGuest) clampedScore else room.guestScore
                val hostCorrectNow = if (isHost) clampedCorrect else room.hostCorrect
                val guestCorrectNow = if (isGuest) clampedCorrect else room.guestCorrect
                val hostElapsedNow = if (isHost) clampedElapsed else room.hostElapsedMs
                val guestElapsedNow = if (isGuest) clampedElapsed else room.guestElapsedMs

                val bothFinished = hostDoneNow && guestDoneNow
                val updates = mutableMapOf<String, Any>(
                    "updatedAt" to FieldValue.serverTimestamp()
                )
                if (isHost) {
                    updates["hostFinished"] = true
                    updates["hostScore"] = clampedScore
                    updates["hostCorrect"] = clampedCorrect
                    updates["hostElapsedMs"] = clampedElapsed
                } else {
                    updates["guestFinished"] = true
                    updates["guestScore"] = clampedScore
                    updates["guestCorrect"] = clampedCorrect
                    updates["guestElapsedMs"] = clampedElapsed
                }

                var winnerUid: String? = null
                var winnerName: String? = null
                if (bothFinished) {
                    val hostWon = when {
                        hostCorrectNow != guestCorrectNow -> hostCorrectNow > guestCorrectNow
                        hostScoreNow != guestScoreNow -> hostScoreNow > guestScoreNow
                        else -> hostElapsedNow <= guestElapsedNow // Faster solver wins!
                    }
                    winnerUid = if (hostWon) room.hostUid else room.guestUid
                    winnerName = if (hostWon) room.hostName else (room.guestName ?: "Challenger")
                    updates["status"] = "FINISHED"
                    if (winnerUid != null && winnerName != null) {
                        updates["winnerUid"] = winnerUid
                        updates["winnerName"] = winnerName
                    }
                }

                tx.update(docRef, updates)
                room.copy(
                    hostFinished = hostDoneNow,
                    hostScore = hostScoreNow,
                    hostCorrect = hostCorrectNow,
                    hostElapsedMs = hostElapsedNow,
                    guestFinished = guestDoneNow,
                    guestScore = guestScoreNow,
                    guestCorrect = guestCorrectNow,
                    guestElapsedMs = guestElapsedNow,
                    status = if (bothFinished) "FINISHED" else room.status,
                    winnerUid = winnerUid ?: room.winnerUid,
                    winnerName = winnerName ?: room.winnerName
                )
            }.awaitTask()
            Result.success(updated)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path, auth)
            Result.failure(e)
        }
    }

    fun observeChallengeRoom(roomCode: String): Flow<ChallengeRoomModel?> {
        val code = sanitizeRoomCode(roomCode) ?: return flowOf(null)
        return db.collection("challenges").document(code)
            .snapshots(MetadataChanges.INCLUDE)
            .map { snap -> snap.toChallengeRoomModel() }
            .catch { err ->
                if (err is FirebaseFirestoreException) {
                    handleFirestoreError(err, OperationType.GET, "challenges/$code", auth)
                }
                emit(null)
            }
    }

    fun observeMyChallenges(): Flow<List<ChallengeRoomModel>> {
        val uid = auth.currentUser?.uid ?: return flowOf(emptyList())
        return db.collection("challenges")
            .whereArrayContains("participantUids", uid)
            .limit(20)
            .snapshots(MetadataChanges.INCLUDE)
            .map { qs -> qs.documents.mapNotNull { it.toChallengeRoomModel() } }
            .catch { err ->
                if (err is FirebaseFirestoreException) {
                    handleFirestoreError(err, OperationType.LIST, "challenges", auth)
                }
                emit(emptyList())
            }
    }

    companion object {
        fun sanitizeRoomCode(raw: String): String? {
            val cleaned = raw.trim().uppercase().replace(Regex("[^A-Z0-9_-]"), "")
            return if (cleaned.length in 3..32) cleaned else null
        }

        fun generateShortShareCode(): String {
            val alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
            val tail = (1..4).map { alphabet.random() }.joinToString("")
            return "IQ$tail"
        }
    }
}

private fun DocumentSnapshot.toChallengeRoomModel(): ChallengeRoomModel? {
    if (!exists()) return null
    val hostUid = getString("hostUid") ?: return null
    val rawParticipants = get("participantUids") as? List<*>
    val participantUids = rawParticipants?.mapNotNull { it as? String } ?: listOf(hostUid)
    val modeStr = getString("mode") ?: "MIXED"
    val mode = ChallengeMode.entries.firstOrNull { it.id == modeStr } ?: ChallengeMode.MIXED
    return ChallengeRoomModel(
        roomCode = id,
        hostUid = hostUid,
        hostName = getString("hostName") ?: "Player 1",
        title = getString("title") ?: "KnowIQ Duel",
        mode = mode,
        worldId = getString("worldId") ?: "ALL",
        questionCount = (getLong("questionCount") ?: 5L).toInt(),
        timeLimitSeconds = (getLong("timeLimitSeconds") ?: 90L).toInt(),
        seed = getLong("seed") ?: 1001L,
        status = getString("status") ?: "WAITING",
        participantUids = participantUids,
        hostFinished = getBoolean("hostFinished") == true,
        hostScore = (getLong("hostScore") ?: 0L).toInt(),
        hostCorrect = (getLong("hostCorrect") ?: 0L).toInt(),
        hostElapsedMs = getLong("hostElapsedMs") ?: 0L,
        guestUid = getString("guestUid"),
        guestName = getString("guestName"),
        guestFinished = getBoolean("guestFinished") == true,
        guestScore = (getLong("guestScore") ?: 0L).toInt(),
        guestCorrect = (getLong("guestCorrect") ?: 0L).toInt(),
        guestElapsedMs = getLong("guestElapsedMs") ?: 0L,
        winnerUid = getString("winnerUid"),
        winnerName = getString("winnerName")
    )
}
