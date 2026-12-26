package dev.ridamsatkar.placed.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.ArrowOutward
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Cancel
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Layers
import androidx.compose.material.icons.rounded.NotificationsNone
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.WorkOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.ridamsatkar.placed.data.ApiClient
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.DashboardData
import dev.ridamsatkar.placed.data.SettingsStore
import dev.ridamsatkar.placed.ui.components.CompanyAvatar
import dev.ridamsatkar.placed.ui.components.EmptyState
import dev.ridamsatkar.placed.ui.components.ErrorBanner
import dev.ridamsatkar.placed.ui.components.PlacedCard
import dev.ridamsatkar.placed.ui.components.RoundTimeline
import dev.ridamsatkar.placed.ui.components.StatusBadge
import dev.ridamsatkar.placed.ui.theme.*
import kotlinx.coroutines.launch

private data class KpiItem(
    val label: String,
    val value: Int,
    val icon: ImageVector,
    val iconBg: Color,
    val iconTint: Color,
    val iconBorder: Color,
)

@Composable
fun DashboardScreen(
    api: ApiClient,
    settings: SettingsStore,
    refreshKey: Int,
    onOpenApplication: (String) -> Unit,
    onOpenAllApplications: () -> Unit,
    onAddApplication: () -> Unit,
    onDataChanged: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var data by remember { mutableStateOf<DashboardData?>(null) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var showServerDialog by remember { mutableStateOf(false) }

    fun load() {
        scope.launch {
            loading = true
            error = null
            try {
                data = api.getDashboard()
            } catch (e: Exception) {
                error = e.message ?: "Failed to load dashboard"
            } finally {
                loading = false
            }
        }
    }

    LaunchedEffect(refreshKey) { load() }

    val summary = data?.summary ?: DashboardData().summary

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(CanvasBg),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        // Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "OVERVIEW",
                        style = MaterialTheme.typography.labelSmall,
                        color = InkSubtle,
                    )
                    Text(
                        text = "Dashboard",
                        style = MaterialTheme.typography.headlineLarge,
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    IconButton(onClick = { load() }) {
                        Icon(
                            imageVector = Icons.Rounded.Refresh,
                            contentDescription = "Refresh dashboard",
                            tint = ObsidianInk,
                        )
                    }
                    IconButton(onClick = { showServerDialog = true }) {
                        Icon(
                            imageVector = Icons.Rounded.Settings,
                            contentDescription = "Server settings",
                            tint = ObsidianInk,
                        )
                    }
                }
            }
        }

        if (error != null) {
            item { ErrorBanner(error!!) }
        }

        // KPI Bento Grid
        item {
            val kpis = listOf(
                KpiItem("Total", summary.total, Icons.Rounded.Layers, Color(0xFFF2EFE8), ObsidianInk, BorderLine),
                KpiItem("Ongoing", summary.ongoing, Icons.Rounded.WorkOutline, AmberSoft, AmberDark, AmberBorder),
                KpiItem("Awaiting", summary.awaitingResponse, Icons.Rounded.Schedule, VioletSoft, VioletDark, VioletBorder),
                KpiItem("Selected", summary.completed, Icons.Rounded.CheckCircle, EmeraldSoft, EmeraldDark, EmeraldBorder),
                KpiItem("Rejected", summary.rejected, Icons.Rounded.Cancel, RoseSoft, RoseDark, RoseBorder),
            )
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    kpis.take(2).forEach { k -> KpiCard(k, loading, Modifier.weight(1f)) }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    kpis.drop(2).forEach { k -> KpiCard(k, loading, Modifier.weight(1f)) }
                }
            }
        }

        // Recently Updated Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column {
                    Text(
                        text = "Recently Updated",
                        style = MaterialTheme.typography.titleLarge,
                    )
                    Text(
                        text = "Active drives and round progress",
                        style = MaterialTheme.typography.bodySmall,
                        color = InkSubtle,
                    )
                }
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = SurfaceSubtle,
                    border = BorderStroke(1.dp, BorderLine),
                    modifier = Modifier.clickable { onOpenAllApplications() },
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Text(
                            text = "View all",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = ObsidianInk,
                        )
                        Icon(
                            imageVector = Icons.Rounded.ArrowOutward,
                            contentDescription = null,
                            tint = ObsidianInk,
                            modifier = Modifier.size(14.dp),
                        )
                    }
                }
            }
        }

        if (loading && data == null) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 32.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    CircularProgressIndicator(color = ObsidianInk, strokeWidth = 2.5.dp)
                }
            }
        } else if (data?.recentApplications.isNullOrEmpty()) {
            item {
                EmptyState(
                    icon = Icons.Rounded.WorkOutline,
                    title = "No applications yet",
                    subtitle = "Tap Add Application to start tracking your campus drives.",
                    actionLabel = "Add Application",
                    onAction = onAddApplication,
                )
            }
        } else {
            items(data!!.recentApplications, key = { it.id }) { app ->
                val done = app.rounds.count { AppConstants.roundVisualState(it) == "completed" }
                PlacedCard(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = { onOpenApplication(app.id) },
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.Top,
                        ) {
                            CompanyAvatar(app.companyName, size = 40.dp)
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    Text(
                                        text = app.companyName,
                                        style = MaterialTheme.typography.titleMedium,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f, fill = false),
                                    )
                                    if (app.rounds.isNotEmpty()) {
                                        Surface(
                                            shape = RoundedCornerShape(6.dp),
                                            color = Color(0xFFF2EFE8),
                                        ) {
                                            Text(
                                                text = "$done/${app.rounds.size}",
                                                fontFamily = FontFamily.Monospace,
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                color = InkMuted,
                                                modifier = Modifier.padding(horizontal = 5.dp, vertical = 1.dp),
                                            )
                                        }
                                    }
                                }
                                Text(
                                    text = buildString {
                                        append(app.jobRole)
                                        if (app.pkg.isNotBlank()) append(" · ${app.pkg}")
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                            StatusBadge(app.status)
                        }

                        if (app.rounds.isNotEmpty()) {
                            Spacer(Modifier.height(10.dp))
                            RoundTimeline(rounds = app.rounds, compact = true)
                        }
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = "Updated ${AppConstants.formatDate(app.updatedAt)}",
                            fontFamily = FontFamily.Monospace,
                            fontSize = 10.sp,
                            color = InkSubtle,
                        )
                    }
                }
            }
        }

        // Upcoming Events
        item {
            Spacer(Modifier.height(4.dp))
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.CalendarMonth,
                    contentDescription = null,
                    tint = AmberDark,
                    modifier = Modifier.size(20.dp),
                )
                Text(
                    text = "Upcoming Events",
                    style = MaterialTheme.typography.titleLarge,
                )
            }
        }

        if (data?.upcomingEvents.isNullOrEmpty()) {
            item {
                EmptyState(
                    icon = Icons.Rounded.NotificationsNone,
                    title = "All clear ahead",
                    subtitle = "Scheduled rounds and active reminders appear here.",
                )
            }
        } else {
            item {
                PlacedCard(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        data!!.upcomingEvents.forEachIndexed { idx, ev ->
                            val isRem = ev.type == "reminder"
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(10.dp))
                                    .clickable { onOpenApplication(ev.applicationId) }
                                    .padding(vertical = 8.dp, horizontal = 4.dp),
                                verticalAlignment = Alignment.Top,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .padding(top = 6.dp)
                                        .size(9.dp)
                                        .clip(CircleShape)
                                        .background(if (isRem) AmberAccent else SkyMain),
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = ev.title,
                                        style = MaterialTheme.typography.titleMedium,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Text(
                                        text = buildString {
                                            append(ev.companyName)
                                            if (ev.mode != "Not Set") append(" · ${ev.mode}")
                                        },
                                        style = MaterialTheme.typography.bodySmall,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Text(
                                        text = AppConstants.formatDateTime(ev.eventAt),
                                        fontFamily = FontFamily.Monospace,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Medium,
                                        color = AmberDark,
                                    )
                                }
                                Surface(
                                    shape = CircleShape,
                                    color = if (isRem) AmberSoft else SkySoft,
                                    border = BorderStroke(1.dp, if (isRem) AmberBorder else SkyBorder),
                                ) {
                                    Text(
                                        text = if (isRem) "Reminder" else "Round",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = if (isRem) Color(0xFF92400E) else SkyDark,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                    )
                                }
                            }
                            if (idx < data!!.upcomingEvents.lastIndex) {
                                HorizontalDivider(color = Color(0xFFF0ECE3))
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(72.dp)) }
    }

    if (showServerDialog) {
        ServerUrlDialog(
            api = api,
            settings = settings,
            onDismiss = { showServerDialog = false },
            onSaved = {
                showServerDialog = false
                onDataChanged()
                load()
            },
        )
    }
}

@Composable
private fun KpiCard(item: KpiItem, loading: Boolean, modifier: Modifier = Modifier) {
    PlacedCard(modifier = modifier) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Text(
                    text = item.label,
                    style = MaterialTheme.typography.labelMedium,
                    color = InkMuted,
                    maxLines = 1,
                )
                Box(
                    modifier = Modifier
                        .size(28.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(item.iconBg)
                        .border(1.dp, item.iconBorder, RoundedCornerShape(8.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = item.icon,
                        contentDescription = null,
                        tint = item.iconTint,
                        modifier = Modifier.size(16.dp),
                    )
                }
            }
            Spacer(Modifier.height(10.dp))
            Text(
                text = if (loading) "—" else "${item.value}",
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.Bold,
                fontSize = 24.sp,
                color = ObsidianInk,
            )
        }
    }
}

@Composable
private fun ServerUrlDialog(
    api: ApiClient,
    settings: SettingsStore,
    onDismiss: () -> Unit,
    onSaved: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var url by remember { mutableStateOf(settings.getBaseUrl()) }
    var statusMsg by remember { mutableStateOf<String?>(null) }
    var isErr by remember { mutableStateOf(false) }
    var checking by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = SurfaceWhite,
        shape = RoundedCornerShape(20.dp),
        title = { Text("Backend Server URL", style = MaterialTheme.typography.titleLarge) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Points directly to your deployed Vercel app using your shared MongoDB Atlas & Gemini environment variables.",
                    style = MaterialTheme.typography.bodySmall,
                    color = InkMuted,
                )
                OutlinedTextField(
                    value = url,
                    onValueChange = { url = it },
                    label = { Text("API Base URL") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedButton(
                    onClick = {
                        scope.launch {
                            checking = true
                            statusMsg = null
                            isErr = false
                            val prev = settings.getBaseUrl()
                            settings.setBaseUrl(url)
                            try {
                                statusMsg = api.getHealth()
                            } catch (e: Exception) {
                                isErr = true
                                statusMsg = e.message ?: "Connection failed"
                                settings.setBaseUrl(prev)
                            } finally {
                                checking = false
                            }
                        }
                    },
                    enabled = !checking,
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Text(if (checking) "Testing..." else "Test Connection")
                }
                if (statusMsg != null) {
                    Text(
                        text = statusMsg!!,
                        fontSize = 12.sp,
                        color = if (isErr) RoseDark else EmeraldDark,
                        fontWeight = FontWeight.Medium,
                    )
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    settings.setBaseUrl(url)
                    onSaved()
                },
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = ObsidianInk),
            ) {
                Text("Save")
            }
        },
        dismissButton = {
            OutlinedButton(
                onClick = onDismiss,
                shape = RoundedCornerShape(12.dp),
            ) {
                Text("Cancel", color = ObsidianInk)
            }
        },
    )
}
