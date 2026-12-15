package com.example.avatar

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.design.KqButton
import com.example.design.KqButtonVariant
import com.example.design.KqCard
import com.example.design.KqChip
import com.example.design.KqTag
import com.example.design.KqViolet
import com.example.design.LocalKnowIqPalette
import com.example.model.AgeMode
import com.example.model.AvatarRecipe
import com.example.model.IdentityKind
import com.example.model.PhotoVisibility

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun IdentityConfigurator(
    ageMode: AgeMode,
    parentApprovedPhoto: Boolean,
    identityKind: IdentityKind,
    recipe: AvatarRecipe,
    photoUri: String?,
    photoZoom: Float,
    photoVisibility: PhotoVisibility,
    onUpdateIdentityKind: (IdentityKind) -> Unit,
    onUpdateRecipe: (AvatarRecipe) -> Unit,
    onUpdatePhoto: (String?, Float, PhotoVisibility) -> Unit,
    modifier: Modifier = Modifier
) {
    val palette = LocalKnowIqPalette.current
    val photoAllowed = !ageMode.effectiveMode.isUnder13 || parentApprovedPhoto

    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            onUpdatePhoto(uri.toString(), photoZoom, photoVisibility)
            onUpdateIdentityKind(IdentityKind.PHOTO)
        }
    }

    var selectedTab by remember { mutableStateOf(0) } // 0 = Presets, 1 = Face/Hair, 2 = Outfit/Extras

    Column(
        modifier = modifier.fillMaxWidth(),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        // Live preview
        UserIdentityAvatar(
            identityKind = identityKind,
            recipe = recipe,
            photoUri = photoUri,
            photoZoom = photoZoom,
            size = 112.dp,
            isRoundedSquare = true
        )
        Spacer(Modifier.height(12.dp))

        // Pathway switch: Avatar Builder vs Profile Photo
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            KqChip(
                label = "Cartoon Avatar",
                selected = identityKind == IdentityKind.AVATAR,
                onClick = { onUpdateIdentityKind(IdentityKind.AVATAR) },
                modifier = Modifier.weight(1f)
            )
            KqChip(
                label = if (photoAllowed) "Profile Photo" else "Photo (Parent Lock)",
                selected = identityKind == IdentityKind.PHOTO,
                onClick = {
                    if (photoAllowed) onUpdateIdentityKind(IdentityKind.PHOTO)
                },
                leadingIcon = if (photoAllowed) Icons.Default.PhotoLibrary else Icons.Default.Lock,
                modifier = Modifier.weight(1f)
            )
        }

        Spacer(Modifier.height(12.dp))

        if (identityKind == IdentityKind.PHOTO && photoAllowed) {
            KqCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = "Optional Profile Photo",
                    style = MaterialTheme.typography.titleMedium,
                    color = palette.text
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = if (ageMode.isUnder18) {
                        "Stored on this device only. Never shared with AI or public rankings."
                    } else {
                        "Stored on this device. Choose who can see it below."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = palette.mutedText
                )
                Spacer(Modifier.height(12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    KqButton(
                        text = if (photoUri == null) "Choose Photo" else "Change Photo",
                        onClick = {
                            photoPickerLauncher.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                            )
                        },
                        leadingIcon = Icons.Default.PhotoLibrary,
                        modifier = Modifier.weight(1f)
                    )
                    if (photoUri != null) {
                        KqButton(
                            text = "Delete",
                            onClick = {
                                onUpdatePhoto(null, 1f, PhotoVisibility.ONLY_ME)
                                onUpdateIdentityKind(IdentityKind.AVATAR)
                            },
                            variant = KqButtonVariant.SECONDARY,
                            leadingIcon = Icons.Default.Delete
                        )
                    }
                }
                if (photoUri != null) {
                    Spacer(Modifier.height(12.dp))
                    Text(
                        text = "Crop & Zoom (${String.format("%.1fx", photoZoom)})",
                        style = MaterialTheme.typography.labelMedium,
                        color = palette.text
                    )
                    Slider(
                        value = photoZoom,
                        onValueChange = { onUpdatePhoto(photoUri, it, photoVisibility) },
                        valueRange = 1.0f..2.2f
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Who can see this photo?",
                        style = MaterialTheme.typography.labelMedium,
                        color = palette.text
                    )
                    Spacer(Modifier.height(6.dp))
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        PhotoVisibility.entries.forEach { vis ->
                            KqChip(
                                label = vis.label,
                                selected = photoVisibility == vis,
                                onClick = { onUpdatePhoto(photoUri, photoZoom, vis) }
                            )
                        }
                    }
                }
                Spacer(Modifier.height(12.dp))
                // Magic Mode Stub (A6)
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = palette.surfaceTint,
                    border = BorderStroke(1.dp, palette.border)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(Icons.Default.AutoAwesome, contentDescription = null, tint = palette.mutedText)
                        Spacer(Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Magic Mode (Cartoon Clip)", style = MaterialTheme.typography.labelLarge, color = palette.mutedText)
                            Text("Coming soon — requires explicit adult consent.", style = MaterialTheme.typography.labelMedium, color = palette.mutedText)
                        }
                        KqTag(text = "Soon")
                    }
                }
            }
        } else {
            if (!photoAllowed && identityKind == IdentityKind.PHOTO) {
                KqCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "For under-13 profiles, photo upload is off by default. A parent can approve it in the Parent Area.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = palette.mutedText
                    )
                }
                Spacer(Modifier.height(8.dp))
            }

            // Avatar Builder Tabs
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("Presets", "Face & Hair", "Outfit & Pet").forEachIndexed { idx, label ->
                    KqChip(
                        label = label,
                        selected = selectedTab == idx,
                        onClick = { selectedTab = idx },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
            Spacer(Modifier.height(12.dp))

            when (selectedTab) {
                0 -> {
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        AvatarPalette.starterPresets.forEach { (presetName, presetRecipe) ->
                            val isSelected = recipe.baseId == presetRecipe.baseId
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = if (isSelected) palette.surfaceTint else palette.surface,
                                border = BorderStroke(if (isSelected) 2.dp else 1.dp, if (isSelected) KqViolet else palette.border),
                                modifier = Modifier
                                    .clip(RoundedCornerShape(16.dp))
                                    .clickable { onUpdateRecipe(presetRecipe) }
                            ) {
                                Column(
                                    modifier = Modifier.padding(10.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    AvatarCanvas(
                                        recipe = presetRecipe,
                                        modifier = Modifier
                                            .size(56.dp)
                                            .clip(CircleShape)
                                    )
                                    Spacer(Modifier.height(4.dp))
                                    Text(
                                        text = presetName,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = palette.text
                                    )
                                }
                            }
                        }
                    }
                }
                1 -> {
                    KqCard(modifier = Modifier.fillMaxWidth()) {
                        Text("Skin tone (all included free)", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        Spacer(Modifier.height(8.dp))
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            AvatarPalette.skinTones.forEach { (id, color) ->
                                ColorDot(
                                    color = color,
                                    selected = recipe.skinToneId == id,
                                    onClick = { onUpdateRecipe(recipe.copy(skinToneId = id)) }
                                )
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Text("Face shape", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        Spacer(Modifier.height(6.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            AvatarPalette.faceShapes.forEach { shape ->
                                KqChip(
                                    label = shape.replaceFirstChar { it.uppercase() },
                                    selected = recipe.faceShape == shape,
                                    onClick = { onUpdateRecipe(recipe.copy(faceShape = shape)) }
                                )
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Text("Hair style & headwear", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        Spacer(Modifier.height(6.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            AvatarPalette.hairStyles.forEach { style ->
                                KqChip(
                                    label = style.replace("_", " ").replaceFirstChar { it.uppercase() },
                                    selected = recipe.hairStyle == style,
                                    onClick = { onUpdateRecipe(recipe.copy(hairStyle = style)) }
                                )
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Text("Hair color", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        Spacer(Modifier.height(8.dp))
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            AvatarPalette.hairColors.forEach { (id, color) ->
                                ColorDot(
                                    color = color,
                                    selected = recipe.hairColorId == id,
                                    onClick = { onUpdateRecipe(recipe.copy(hairColorId = id)) }
                                )
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Text("Eyes", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        Spacer(Modifier.height(6.dp))
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            AvatarPalette.eyeColors.forEach { (id, color) ->
                                ColorDot(
                                    color = color,
                                    selected = recipe.eyeColorId == id,
                                    onClick = { onUpdateRecipe(recipe.copy(eyeColorId = id)) }
                                )
                            }
                        }
                    }
                }
                else -> {
                    KqCard(modifier = Modifier.fillMaxWidth()) {
                        Text("Outfit", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        Spacer(Modifier.height(6.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            AvatarPalette.outfitTops.forEach { top ->
                                KqChip(
                                    label = top.replaceFirstChar { it.uppercase() },
                                    selected = recipe.outfitTop == top,
                                    onClick = { onUpdateRecipe(recipe.copy(outfitTop = top)) }
                                )
                            }
                        }
                        Spacer(Modifier.height(8.dp))
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            AvatarPalette.outfitColors.forEach { (id, color) ->
                                ColorDot(
                                    color = color,
                                    selected = recipe.outfitColorId == id,
                                    onClick = { onUpdateRecipe(recipe.copy(outfitColorId = id)) }
                                )
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Text("Accessory", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        Spacer(Modifier.height(6.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            AvatarPalette.accessories.forEach { acc ->
                                KqChip(
                                    label = acc.replace("_", " ").replaceFirstChar { it.uppercase() },
                                    selected = recipe.accessory == acc,
                                    onClick = { onUpdateRecipe(recipe.copy(accessory = acc)) }
                                )
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Text("Pet companion", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        Spacer(Modifier.height(6.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            AvatarPalette.petTypes.forEach { pet ->
                                KqChip(
                                    label = pet.replaceFirstChar { it.uppercase() },
                                    selected = recipe.petType == pet,
                                    onClick = { onUpdateRecipe(recipe.copy(petType = pet)) }
                                )
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Text("Background & frame", style = MaterialTheme.typography.labelLarge, color = palette.text)
                        Spacer(Modifier.height(6.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            AvatarPalette.backgrounds.forEach { bg ->
                                KqChip(
                                    label = bg.replace("_", " ").replaceFirstChar { it.uppercase() },
                                    selected = recipe.backgroundId == bg,
                                    onClick = { onUpdateRecipe(recipe.copy(backgroundId = bg)) }
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ColorDot(
    color: Color,
    selected: Boolean,
    onClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .size(40.dp)
            .clip(CircleShape)
            .background(color)
            .border(
                width = if (selected) 3.dp else 1.5.dp,
                color = if (selected) KqViolet else Color.White.copy(alpha = 0.7f),
                shape = CircleShape
            )
            .clickable(onClick = onClick)
    )
}
