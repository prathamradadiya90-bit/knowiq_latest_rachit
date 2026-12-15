package com.example.platform

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.speech.tts.TextToSpeech
import java.util.Locale

/**
 * Platform abstraction layer (A3) so native Capacitor/StoreKit/Play Billing plugins
 * or system APIs sit behind clean interfaces.
 */
interface HapticsPlatform {
    fun tap()
    fun success()
    fun gentleError()
}

class AndroidHapticsPlatform(private val context: Context) : HapticsPlatform {
    private val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val mgr = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        mgr?.defaultVibrator
    } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }

    override fun tap() = pulse(16L)
    override fun success() = pulse(35L)
    override fun gentleError() = pulse(22L)

    private fun pulse(ms: Long) {
        try {
            val v = vibrator ?: return
            if (!v.hasVibrator()) return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                v.vibrate(ms)
            }
        } catch (_: Exception) {
            // Safe no-op on devices without vibrator
        }
    }
}

class AndroidTtsPlatform(context: Context) {
    private var tts: TextToSpeech? = null
    private var ready = false

    init {
        try {
            tts = TextToSpeech(context.applicationContext) { status ->
                ready = status == TextToSpeech.SUCCESS
                if (ready) {
                    tts?.language = Locale.getDefault()
                }
            }
        } catch (_: Exception) {
            ready = false
        }
    }

    fun speak(text: String, isHindi: Boolean = false) {
        if (!ready) return
        try {
            tts?.language = if (isHindi) Locale("hi", "IN") else Locale.ENGLISH
            tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "kq_tts")
        } catch (_: Exception) {
        }
    }

    fun stop() {
        try {
            tts?.stop()
        } catch (_: Exception) {
        }
    }

    fun shutdown() {
        try {
            tts?.shutdown()
        } catch (_: Exception) {
        }
    }
}

object NetworkChecker {
    fun isOnline(context: Context): Boolean {
        return try {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                ?: return true
            val net = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(net) ?: return false
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        } catch (_: Exception) {
            true
        }
    }
}

/**
 * Calm gentle world chime/ambient sound generator using Android AudioTrack,
 * muted by default and safe no-op on test/emulator environments without audio hardware.
 */
class WorldAmbientAudio {
    @Volatile
    private var enabled: Boolean = false

    fun setEnabled(isEnabled: Boolean, chapterId: String? = null) {
        enabled = isEnabled
        if (enabled && chapterId != null) {
            playGentleWorldChime(chapterId)
        }
    }

    fun playGentleWorldChime(chapterId: String) {
        if (!enabled) return
        Thread {
            try {
                val sampleRate = 22050
                val durationSamples = sampleRate / 5 // crisp 0.2s soft bell chime
                val baseFreq = when (chapterId) {
                    "C01" -> 392.0
                    "C02" -> 440.0
                    "C03" -> 493.88
                    "C04" -> 523.25
                    "C05" -> 554.37
                    "C06" -> 587.33
                    "C07" -> 622.25
                    "C08" -> 659.25
                    "C09" -> 698.46
                    else -> 783.99
                }
                val pcm = ShortArray(durationSamples)
                for (i in pcm.indices) {
                    val env = 1.0 - (i.toDouble() / durationSamples)
                    val s = kotlin.math.sin(2.0 * Math.PI * i * baseFreq / sampleRate)
                    pcm[i] = (s * env * 2200.0).toInt().toShort()
                }
                val track = android.media.AudioTrack.Builder()
                    .setAudioAttributes(
                        android.media.AudioAttributes.Builder()
                            .setUsage(android.media.AudioAttributes.USAGE_GAME)
                            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    .setAudioFormat(
                        android.media.AudioFormat.Builder()
                            .setEncoding(android.media.AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(android.media.AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(pcm.size * 2)
                    .setTransferMode(android.media.AudioTrack.MODE_STATIC)
                    .build()
                track.write(pcm, 0, pcm.size)
                track.play()
                Thread.sleep(240)
                track.stop()
                track.release()
            } catch (_: Throwable) {
                // Safe no-op in JVM tests or muted devices
            }
        }.start()
    }

    fun playComboChime(comboCount: Int) {
        if (!enabled || comboCount < 2) return
        Thread {
            try {
                val sampleRate = 22050
                val durationSamples = sampleRate / 8
                val baseFreq = (523.25 * (1.0 + (comboCount.coerceAtMost(6) - 1) * 0.12))
                val pcm = ShortArray(durationSamples)
                for (i in pcm.indices) {
                    val env = 1.0 - (i.toDouble() / durationSamples)
                    val s = kotlin.math.sin(2.0 * Math.PI * i * baseFreq / sampleRate)
                    pcm[i] = (s * env * 2400.0).toInt().toShort()
                }
                val track = android.media.AudioTrack.Builder()
                    .setAudioAttributes(
                        android.media.AudioAttributes.Builder()
                            .setUsage(android.media.AudioAttributes.USAGE_GAME)
                            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    .setAudioFormat(
                        android.media.AudioFormat.Builder()
                            .setEncoding(android.media.AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(android.media.AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(pcm.size * 2)
                    .setTransferMode(android.media.AudioTrack.MODE_STATIC)
                    .build()
                track.write(pcm, 0, pcm.size)
                track.play()
                Thread.sleep(160)
                track.stop()
                track.release()
            } catch (_: Throwable) {
            }
        }.start()
    }
}
