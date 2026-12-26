package dev.ridamsatkar.placed.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.RoundItem
import dev.ridamsatkar.placed.ui.theme.*
import kotlin.math.abs

private data class AvatarPalette(val bg: Color, val fg: Color, val border: Color)

private val avatarPalettes = listOf(
    AvatarPalette(Color(0xFFEFE9DD), Color(0xFF5B4322), Color(0xFFDFD5C1)),
    AvatarPalette(Color(0xFFE6F0EE), Color(0xFF1F4D46), Color(0xFFC8DCD7)),
    AvatarPalette(Color(0xFFE8EDF6), Color(0xFF26416B), Color(0xFFCCD6E6)),
    AvatarPalette(Color(0xFFF3E9EA), Color(0xFF6D2C36), Color(0xFFE2CFD2)),
    AvatarPalette(Color(0xFFEEEAF5), Color(0xFF44316B), Color(0xFFD8D0E7)),
    AvatarPalette(Color(0xFFF2ECE1), Color(0xFF664516), Color(0xFFE2D5BE)),
)

@Composable
fun PlacedCard(
    modifier: Modifier = Modifier,
    bgColor: Color = SurfaceWhite,
    borderColor: Color = BorderLine,
    onClick: (() -> Unit)? = null,
    content: @Composable () -> Unit,
) {
    val shape = RoundedCornerShape(16.dp)
    if (onClick != null) {
        Card(
            onClick = onClick,
            modifier = modifier,
            shape = shape,
            colors = CardDefaults.cardColors(containerColor = bgColor),
            border = BorderStroke(1.dp, borderColor),
            elevation = CardDefaults.cardElevation(defaultElevation = 0.5.dp),
        ) {
            content()
        }
    } else {
        Card(
            modifier = modifier,
            shape = shape,
            colors = CardDefaults.cardColors(containerColor = bgColor),
            border = BorderStroke(1.dp, borderColor),
            elevation = CardDefaults.cardElevation(defaultElevation = 0.5.dp),
        ) {
            content()
        }
    }
}

@Composable
fun CompanyAvatar(
    companyName: String,
    size: Dp = 42.dp,
) {
    var hash = 0
    for (c in companyName) hash = (hash * 31 + c.code)
    val palette = avatarPalettes[abs(hash) % avatarPalettes.size]

    Box(
        modifier = Modifier
            .size(size)
            .clip(RoundedCornerShape(12.dp))
            .background(palette.bg)
            .border(1.dp, palette.border, RoundedCornerShape(12.dp)),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = AppConstants.companyMonogram(companyName),
            color = palette.fg,
            fontWeight = FontWeight.Bold,
            fontSize = if (size >= 48.dp) 16.sp else 13.sp,
        )
    }
}

@Composable
fun StatusBadge(status: String) {
    val (bg, fg, border, dot) = when (status) {
        "Applied" -> listOf(SkySoft, SkyDark, SkyBorder, SkyMain)
        "In Progress" -> listOf(AmberSoft, Color(0xFF92400E), AmberBorder, AmberAccent)
        "Awaiting Response" -> listOf(VioletSoft, VioletDark, VioletBorder, VioletMain)
        "Selected" -> listOf(EmeraldSoft, EmeraldDark, EmeraldBorder, EmeraldMain)
        "Rejected" -> listOf(RoseSoft, RoseDark, RoseBorder, RoseMain)
        else -> listOf(Color(0xFFF5F5F4), InkMuted, BorderLine, InkSubtle)
    }

    Surface(
        shape = CircleShape,
        color = bg,
        border = BorderStroke(1.dp, border),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(6.dp)
                    .clip(CircleShape)
                    .background(dot),
            )
            Text(
                text = status,
                color = fg,
                fontSize = 11.sp,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                softWrap = false,
            )
        }
    }
}

@Composable
fun RoundStatusBadge(status: String) {
    val (bg, fg, border) = when (status) {
        "Completed" -> Triple(EmeraldSoft, EmeraldDark, EmeraldBorder)
        "Email Received", "Scheduled", "In Progress", "Awaiting Result" ->
            Triple(AmberSoft, Color(0xFF92400E), AmberBorder)
        else -> Triple(Color(0xFFF5F5F4), InkMuted, BorderLine)
    }
    Surface(
        shape = CircleShape,
        color = bg,
        border = BorderStroke(1.dp, border),
    ) {
        Text(
            text = status,
            color = fg,
            fontSize = 10.sp,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
            maxLines = 1,
        )
    }
}

@Composable
fun RoundResultBadge(result: String) {
    val (bg, fg, border) = when (result) {
        "Cleared" -> Triple(EmeraldSoft, EmeraldDark, EmeraldBorder)
        "Not Cleared" -> Triple(RoseSoft, RoseDark, RoseBorder)
        "Awaiting Result" -> Triple(AmberSoft, Color(0xFF92400E), AmberBorder)
        else -> Triple(Color(0xFFF5F5F4), InkMuted, BorderLine)
    }
    Surface(
        shape = CircleShape,
        color = bg,
        border = BorderStroke(1.dp, border),
    ) {
        Text(
            text = "Result: $result",
            color = fg,
            fontSize = 10.sp,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
            maxLines = 1,
        )
    }
}

@Composable
fun RoundProgressBar(rounds: List<RoundItem>, modifier: Modifier = Modifier) {
    if (rounds.isEmpty()) return
    val done = rounds.count { AppConstants.roundVisualState(it) == "completed" }
    val fraction = done.toFloat() / rounds.size.toFloat()
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(5.dp)
            .clip(CircleShape)
            .background(Color(0xFFEFEAE0)),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth(fraction)
                .height(5.dp)
                .clip(CircleShape)
                .background(EmeraldMain),
        )
    }
}

private fun dotColorsForState(state: String): Triple<Color, Color, Color> = when (state) {
    "completed" -> Triple(EmeraldMain, EmeraldDark, Color.White)
    "active" -> Triple(AmberAccent, AmberDark, Color.White)
    "not_cleared" -> Triple(RoseMain, RoseDark, Color.White)
    "cancelled" -> Triple(Color.White, InkSubtle, InkMuted)
    else -> Triple(CanvasBg, BorderStrong, InkSubtle)
}

private fun barColorForState(state: String): Color = when (state) {
    "completed" -> EmeraldMain
    "active" -> AmberAccent.copy(alpha = 0.75f)
    "not_cleared" -> RoseMain.copy(alpha = 0.7f)
    "cancelled" -> Color(0xFFD6D3D1)
    else -> BorderLine
}

@Composable
fun RoundTimeline(
    rounds: List<RoundItem>,
    compact: Boolean = false,
    onSelectRound: ((RoundItem) -> Unit)? = null,
) {
    if (rounds.isEmpty()) {
        Text(
            text = if (compact) "No rounds added yet" else "No hiring rounds yet. Tap + Add Round below.",
            style = MaterialTheme.typography.bodySmall,
            color = InkSubtle,
        )
        return
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .horizontalScroll(rememberScrollState()),
        verticalAlignment = if (compact) Alignment.CenterVertically else Alignment.Top,
    ) {
        rounds.forEachIndexed { index, round ->
            val state = AppConstants.roundVisualState(round)
            val prevState = if (index > 0) AppConstants.roundVisualState(rounds[index - 1]) else null
            val (bg, borderColor, fg) = dotColorsForState(state)
            val isLast = index == rounds.lastIndex

            if (compact) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(16.dp)
                            .clip(CircleShape)
                            .background(bg)
                            .border(2.dp, borderColor, CircleShape)
                            .let { mod ->
                                if (onSelectRound != null) mod.clickable { onSelectRound(round) } else mod
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        when (state) {
                            "completed" -> Icon(
                                imageVector = Icons.Rounded.Check,
                                contentDescription = "Cleared",
                                tint = fg,
                                modifier = Modifier.size(10.dp),
                            )
                            "not_cleared" -> Icon(
                                imageVector = Icons.Rounded.Close,
                                contentDescription = "Not cleared",
                                tint = fg,
                                modifier = Modifier.size(10.dp),
                            )
                        }
                    }
                    if (!isLast) {
                        Box(
                            modifier = Modifier
                                .width(22.dp)
                                .height(3.dp)
                                .background(barColorForState(state)),
                        )
                    }
                }
            } else {
                Column(
                    modifier = Modifier.width(102.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .height(3.dp)
                                .background(
                                    if (prevState != null) barColorForState(prevState)
                                    else Color.Transparent
                                ),
                        )
                        Box(
                            modifier = Modifier
                                .size(30.dp)
                                .clip(CircleShape)
                                .background(bg)
                                .border(2.dp, borderColor, CircleShape)
                                .let { mod ->
                                    if (onSelectRound != null) mod.clickable { onSelectRound(round) } else mod
                                },
                            contentAlignment = Alignment.Center,
                        ) {
                            when (state) {
                                "completed" -> Icon(
                                    imageVector = Icons.Rounded.Check,
                                    contentDescription = "Completed",
                                    tint = fg,
                                    modifier = Modifier.size(16.dp),
                                )
                                "not_cleared" -> Icon(
                                    imageVector = Icons.Rounded.Close,
                                    contentDescription = "Not cleared",
                                    tint = fg,
                                    modifier = Modifier.size(16.dp),
                                )
                                else -> Text(
                                    text = "${index + 1}",
                                    color = fg,
                                    fontFamily = FontFamily.Monospace,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                )
                            }
                        }
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .height(3.dp)
                                .background(
                                    if (isLast) Color.Transparent
                                    else barColorForState(state)
                                ),
                        )
                    }

                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = round.name,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = ObsidianInk,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        textAlign = TextAlign.Center,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 4.dp)
                            .let { mod ->
                                if (onSelectRound != null) mod.clickable { onSelectRound(round) } else mod
                            },
                    )
                    Text(
                        text = round.status,
                        fontSize = 10.sp,
                        color = InkMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        textAlign = TextAlign.Center,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 4.dp),
                    )
                    if (round.result != "Pending") {
                        Text(
                            text = round.result,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = when (round.result) {
                                "Cleared" -> EmeraldDark
                                "Not Cleared" -> RoseDark
                                else -> AmberDark
                            },
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun ErrorBanner(message: String, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        color = RoseSoft,
        border = BorderStroke(1.dp, RoseBorder),
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            verticalAlignment = Alignment.Top,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.ErrorOutline,
                contentDescription = null,
                tint = RoseDark,
                modifier = Modifier
                    .size(18.dp)
                    .padding(top = 1.dp),
            )
            Text(
                text = message,
                color = RoseDark,
                fontSize = 13.sp,
            )
        }
    }
}

@Composable
fun EmptyState(
    icon: ImageVector,
    title: String,
    subtitle: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
) {
    PlacedCard(
        modifier = Modifier.fillMaxWidth(),
        bgColor = SurfaceWhite,
        borderColor = BorderStrong,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 36.dp, horizontal = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(
                modifier = Modifier
                    .size(48.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(SurfaceSubtle)
                    .border(1.dp, BorderLine, RoundedCornerShape(14.dp)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = InkSubtle,
                    modifier = Modifier.size(24.dp),
                )
            }
            Spacer(Modifier.height(12.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = InkSubtle,
                textAlign = TextAlign.Center,
            )
            if (actionLabel != null && onAction != null) {
                Spacer(Modifier.height(16.dp))
                Button(
                    onClick = onAction,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = ObsidianInk),
                ) {
                    Text(actionLabel)
                }
            }
        }
    }
}

@Composable
fun ConfirmDialog(
    title: String,
    message: String,
    confirmText: String = "Delete",
    isLoading: Boolean = false,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = { if (!isLoading) onDismiss() },
        containerColor = SurfaceWhite,
        shape = RoundedCornerShape(20.dp),
        icon = {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(RoseSoft)
                    .border(1.dp, RoseBorder, RoundedCornerShape(12.dp)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Rounded.WarningAmber,
                    contentDescription = null,
                    tint = RoseDark,
                )
            }
        },
        title = { Text(title, style = MaterialTheme.typography.titleLarge) },
        text = { Text(message, style = MaterialTheme.typography.bodyMedium, color = InkMuted) },
        confirmButton = {
            Button(
                onClick = onConfirm,
                enabled = !isLoading,
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = RoseMain),
            ) {
                Text(if (isLoading) "Deleting..." else confirmText)
            }
        },
        dismissButton = {
            OutlinedButton(
                onClick = onDismiss,
                enabled = !isLoading,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, BorderLine),
            ) {
                Text("Cancel", color = ObsidianInk)
            }
        },
    )
}
