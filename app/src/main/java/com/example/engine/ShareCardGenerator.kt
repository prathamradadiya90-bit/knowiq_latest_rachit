package com.example.engine

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import androidx.core.content.FileProvider
import com.example.model.ShareTemplate
import java.io.File
import java.io.FileOutputStream

/**
 * Generates privacy-safe PNG share cards on Android Canvas for all 10 templates.
 * Never includes IQ numbers, answers, full name, age, school, or location.
 */
object ShareCardGenerator {

    fun renderBitmap(
        template: ShareTemplate,
        headlineStat: String,
        detailLine: String,
        nickname: String
    ): Bitmap {
        val w = 720
        val h = 900
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)

        val night = Color.parseColor("#1E0B5C")
        val violet = Color.parseColor("#5C11ED")
        val lime = Color.parseColor("#CEF818")
        val cream = Color.parseColor("#FEFBED")
        val lavender = Color.parseColor("#B7A9E8")

        // Background
        c.drawColor(night)

        val cardPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = violet }
        c.drawRoundRect(RectF(40f, 40f, w - 40f, h - 40f), 48f, 48f, cardPaint)

        val innerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = night }
        c.drawRoundRect(RectF(64f, 180f, w - 64f, h - 180f), 40f, 40f, innerPaint)

        val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = cream
            textSize = 46f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        c.drawText("KnowIQ?", 76f, 128f, titlePaint)

        val pillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = lime }
        c.drawRoundRect(RectF(w - 280f, 84f, w - 72f, 140f), 28f, 28f, pillPaint)

        val pillText = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = night
            textSize = 26f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
        }
        c.drawText(template.title.uppercase().take(16), w - 176f, 121f, pillText)

        // Center stat
        val statPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = lime
            textSize = 108f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
        }
        c.drawText(headlineStat, w / 2f, 410f, statPaint)

        val subPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = cream
            textSize = 36f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
        }
        c.drawText(detailLine, w / 2f, 490f, subPaint)

        // Spoiler-free grid visual for Daily Puzzle
        if (template == ShareTemplate.DAILY_PUZZLE) {
            val boxSize = 52f
            val startX = (w - 3 * boxSize - 24f) / 2f
            val startY = 540f
            for (r in 0..1) {
                for (col in 0..2) {
                    val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = if ((r + col) % 2 == 0) lime else violet
                    }
                    val x = startX + col * (boxSize + 12f)
                    val y = startY + r * (boxSize + 12f)
                    c.drawRoundRect(RectF(x, y, x + boxSize, y + boxSize), 12f, 12f, p)
                }
            }
        }

        val handlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = lavender
            textSize = 28f
            textAlign = Paint.Align.CENTER
        }
        c.drawText("@$nickname · Small challenges. Visible progress.", w / 2f, h - 105f, handlePaint)

        val footerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = cream.let { Color.argb(180, 254, 251, 237) }
            textSize = 22f
            textAlign = Paint.Align.CENTER
        }
        c.drawText("Skill practice card · Not a certified IQ score", w / 2f, h - 64f, footerPaint)

        return bmp
    }

    fun shareCard(
        context: Context,
        template: ShareTemplate,
        headlineStat: String,
        detailLine: String,
        nickname: String
    ): Boolean {
        return try {
            val bmp = renderBitmap(template, headlineStat, detailLine, nickname)
            val dir = File(context.cacheDir, "share_cards").apply { mkdirs() }
            val file = File(dir, "knowiq_${template.id}.png")
            FileOutputStream(file).use { out ->
                bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
            }
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
            val intent = Intent(Intent.ACTION_SEND).apply {
                type = "image/png"
                putExtra(Intent.EXTRA_STREAM, uri)
                putExtra(Intent.EXTRA_TEXT, "Practising cognitive skills on KnowIQ? — $headlineStat ($detailLine)")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            context.startActivity(Intent.createChooser(intent, "Share KnowIQ Card"))
            true
        } catch (_: Exception) {
            false
        }
    }
}
