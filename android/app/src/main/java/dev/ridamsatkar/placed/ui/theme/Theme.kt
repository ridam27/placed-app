package dev.ridamsatkar.placed.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

// Warm Precision Editorial Palette (matches web app)
val CanvasBg = Color(0xFFF5F3EE)
val SurfaceWhite = Color(0xFFFFFFFF)
val SurfaceSubtle = Color(0xFFFAF8F4)
val BorderLine = Color(0xFFE4E0D8)
val BorderStrong = Color(0xFFCBC4B6)

val ObsidianInk = Color(0xFF141210)
val ObsidianRail = Color(0xFF141210)
val ObsidianRaised = Color(0xFF24201B)
val ParchmentText = Color(0xFFEDEAE2)
val ParchmentMuted = Color(0xFF9A9285)

val InkMuted = Color(0xFF5C574F)
val InkSubtle = Color(0xFF8A8377)

val AmberAccent = Color(0xFFD97706)
val AmberDark = Color(0xFFB45309)
val AmberSoft = Color(0xFFFEF3C7)
val AmberBorder = Color(0xFFFCD34D)

val EmeraldMain = Color(0xFF059669)
val EmeraldDark = Color(0xFF065F46)
val EmeraldSoft = Color(0xFFECFDF5)
val EmeraldBorder = Color(0xFFA7F3D0)

val SkyMain = Color(0xFF0284C7)
val SkyDark = Color(0xFF075985)
val SkySoft = Color(0xFFF0F9FF)
val SkyBorder = Color(0xFFBAE6FD)

val VioletMain = Color(0xFF7C3AED)
val VioletDark = Color(0xFF5B21B6)
val VioletSoft = Color(0xFFF5F3FF)
val VioletBorder = Color(0xFFDDD6FE)

val RoseMain = Color(0xFFE11D48)
val RoseDark = Color(0xFF9F1239)
val RoseSoft = Color(0xFFFFF1F2)
val RoseBorder = Color(0xFFFECDD3)

private val PlacedColorScheme = lightColorScheme(
    primary = ObsidianInk,
    onPrimary = Color(0xFFFAF8F4),
    primaryContainer = ObsidianRaised,
    onPrimaryContainer = ParchmentText,
    secondary = AmberDark,
    onSecondary = Color.White,
    secondaryContainer = AmberSoft,
    onSecondaryContainer = Color(0xFF78350F),
    tertiary = EmeraldMain,
    onTertiary = Color.White,
    background = CanvasBg,
    onBackground = ObsidianInk,
    surface = SurfaceWhite,
    onSurface = ObsidianInk,
    surfaceVariant = SurfaceSubtle,
    onSurfaceVariant = InkMuted,
    outline = BorderStrong,
    outlineVariant = BorderLine,
    error = RoseMain,
    onError = Color.White,
    errorContainer = RoseSoft,
    onErrorContainer = RoseDark,
)

private val PlacedTypography = Typography(
    headlineLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.5).sp,
        color = ObsidianInk,
    ),
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 22.sp,
        lineHeight = 28.sp,
        letterSpacing = (-0.3).sp,
        color = ObsidianInk,
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        lineHeight = 24.sp,
        color = ObsidianInk,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 21.sp,
        color = ObsidianInk,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        color = ObsidianInk,
    ),
    bodySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        color = InkMuted,
    ),
    labelLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 13.sp,
        lineHeight = 18.sp,
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 15.sp,
        letterSpacing = 0.2.sp,
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 10.sp,
        lineHeight = 14.sp,
        letterSpacing = 0.6.sp,
    ),
)

@Composable
fun PlacedTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = PlacedColorScheme,
        typography = PlacedTypography,
        content = content,
    )
}
