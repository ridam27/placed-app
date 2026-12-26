package dev.ridamsatkar.placed.ui.screens

import android.Manifest
import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.NotificationsNone
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import dev.ridamsatkar.placed.data.ApiClient
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.ApplicationItem
import dev.ridamsatkar.placed.data.ReminderItem
import dev.ridamsatkar.placed.ui.components.ConfirmDialog
import dev.ridamsatkar.placed.ui.components.EmptyState
import dev.ridamsatkar.placed.ui.components.ErrorBanner
import dev.ridamsatkar.placed.ui.components.PlacedCard
import dev.ridamsatkar.placed.ui.theme.*
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

private val offsetLabels = mapOf(
    "15m" to "15 min before",
    "1h" to "1 hour before",
    "1d" to "1 day before",
    "custom" to "Custom",
    "auto_day_before" to "Auto · 1 day before",
    "auto_same_day" to "Auto · On the day",
)

@Composable
fun RemindersScreen(
    api: ApiClient,
    refreshKey: Int,
    onOpenApplication: (String) -> Unit,
    onDataChanged: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var reminders by remember { mutableStateOf<List<ReminderItem>>(emptyList()) }
    var apps by remember { mutableStateOf<List<ApplicationItem>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    var showAdd by remember { mutableStateOf(false) }
    var deleteTarget by remember { mutableStateOf<ReminderItem?>(null) }
    var deleting by remember { mutableStateOf(false) }

    var hasNotifPermission by remember {
        mutableStateOf(
            Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED
        )
    }

    val permLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted -> hasNotifPermission = granted }

    fun load() {
        scope.launch {
            loading = true
            error = null
            try {
                reminders = api.getReminders()
                apps = api.getApplications(archived = "false").applications
            } catch (e: Exception) {
                error = e.message ?: "Failed to load reminders"
            } finally {
                loading = false
            }
        }
    }

    LaunchedEffect(refreshKey) { load() }

    val now = remember(reminders) { Instant.now() }
    val dueList = reminders.filter {
        it.status == "Triggered" || runCatching { !Instant.parse(it.remindAt).isAfter(now) }.getOrDefault(false)
    }
    val upcomingList = reminders.filterNot { rem -> dueList.any { it.id == rem.id } }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(CanvasBg),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("ALERTS & SCHEDULE", style = MaterialTheme.typography.labelSmall, color = InkSubtle)
                    Text("Reminders", style = MaterialTheme.typography.headlineLarge)
                }
                Button(
                    onClick = { showAdd = true },
                    enabled = apps.isNotEmpty(),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = ObsidianInk),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                    Text(" Add", fontSize = 13.sp)
                }
            }
        }

        if (!hasNotifPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            item {
                OutlinedButton(
                    onClick = { permLauncher.launch(Manifest.permission.POST_NOTIFICATIONS) },
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Icon(Icons.Rounded.NotificationsActive, null, tint = AmberDark, modifier = Modifier.size(16.dp))
                    Text("  Enable Android Notifications", color = ObsidianInk, fontSize = 12.sp)
                }
            }
        }

        if (error != null) {
            item { ErrorBanner(error!!) }
        }

        if (loading && reminders.isEmpty()) {
            item {
                Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = ObsidianInk, strokeWidth = 2.5.dp)
                }
            }
        } else if (reminders.isEmpty()) {
            item {
                EmptyState(
                    icon = Icons.Rounded.NotificationsNone,
                    title = "No active reminders",
                    subtitle = "Scheduled rounds automatically add 1-day-before and on-the-day reminders. Completed ones are removed.",
                )
            }
        } else {
            if (dueList.isNotEmpty()) {
                item {
                    Text(
                        "DUE / SENT (${dueList.size})",
                        style = MaterialTheme.typography.labelSmall,
                        color = AmberDark,
                    )
                }
                items(dueList, key = { it.id }) { rem ->
                    ReminderCard(
                        rem = rem,
                        isDue = true,
                        onOpenApp = { onOpenApplication(rem.applicationId) },
                        onDone = {
                            scope.launch {
                                try {
                                    api.updateReminderStatus(rem.id, "Completed")
                                    onDataChanged()
                                    load()
                                } catch (e: Exception) {
                                    error = e.message
                                }
                            }
                        },
                        onDelete = { deleteTarget = rem },
                    )
                }
            }
            if (upcomingList.isNotEmpty()) {
                item {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        "UPCOMING (${upcomingList.size})",
                        style = MaterialTheme.typography.labelSmall,
                        color = InkSubtle,
                    )
                }
                items(upcomingList, key = { it.id }) { rem ->
                    ReminderCard(
                        rem = rem,
                        isDue = false,
                        onOpenApp = { onOpenApplication(rem.applicationId) },
                        onDone = {
                            scope.launch {
                                try {
                                    api.updateReminderStatus(rem.id, "Completed")
                                    onDataChanged()
                                    load()
                                } catch (e: Exception) {
                                    error = e.message
                                }
                            }
                        },
                        onDelete = { deleteTarget = rem },
                    )
                }
            }
        }

        item { Spacer(Modifier.height(24.dp)) }
    }

    if (showAdd) {
        ReminderFormDialog(
            api = api,
            apps = apps,
            onDismiss = { showAdd = false },
            onSaved = {
                showAdd = false
                onDataChanged()
                load()
            },
        )
    }

    deleteTarget?.let { target ->
        ConfirmDialog(
            title = "Delete reminder?",
            message = "Remove reminder \"${target.title}\"?",
            isLoading = deleting,
            onConfirm = {
                scope.launch {
                    deleting = true
                    try {
                        api.deleteReminder(target.id)
                        deleteTarget = null
                        onDataChanged()
                        load()
                    } catch (e: Exception) {
                        error = e.message
                        deleteTarget = null
                    } finally {
                        deleting = false
                    }
                }
            },
            onDismiss = { deleteTarget = null },
        )
    }
}

@Composable
private fun ReminderCard(
    rem: ReminderItem,
    isDue: Boolean,
    onOpenApp: () -> Unit,
    onDone: () -> Unit,
    onDelete: () -> Unit,
) {
    PlacedCard(
        modifier = Modifier.fillMaxWidth(),
        bgColor = if (isDue) AmberSoft.copy(alpha = 0.45f) else SurfaceWhite,
        borderColor = if (isDue) AmberBorder else BorderLine,
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(
                    rem.title,
                    style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.weight(1f),
                )
                Surface(
                    shape = CircleShape,
                    color = if (rem.isAuto) SkySoft else SurfaceSubtle,
                    border = BorderStroke(1.dp, if (rem.isAuto) SkyBorder else BorderLine),
                ) {
                    Text(
                        offsetLabels[rem.offsetType] ?: rem.offsetType,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (rem.isAuto) SkyDark else InkMuted,
                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                    )
                }
            }

            if (rem.companyName != null) {
                Spacer(Modifier.height(4.dp))
                Text(
                    text = rem.companyName + (rem.roundName?.let { " · $it" } ?: ""),
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium,
                    color = InkMuted,
                    modifier = Modifier.clickable { onOpenApp() },
                )
            }

            Spacer(Modifier.height(6.dp))
            Text(
                text = "Notify: ${AppConstants.formatDateTime(rem.remindAt)}",
                fontFamily = FontFamily.Monospace,
                fontSize = 11.sp,
                color = InkSubtle,
            )
            Text(
                text = "Event: ${AppConstants.formatDateTime(rem.eventAt)}",
                fontFamily = FontFamily.Monospace,
                fontSize = 11.sp,
                color = InkSubtle,
            )

            Spacer(Modifier.height(8.dp))
            HorizontalDivider(color = Color(0xFFF0ECE3))
            Row(
                modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.End,
            ) {
                Button(
                    onClick = onDone,
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldMain),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 5.dp),
                ) {
                    Icon(Icons.Rounded.CheckCircle, null, modifier = Modifier.size(14.dp))
                    Text(" Done & Remove", fontSize = 11.sp)
                }
                IconButton(onClick = onDelete, modifier = Modifier.size(34.dp)) {
                    Icon(Icons.Rounded.DeleteOutline, "Delete", tint = RoseDark, modifier = Modifier.size(18.dp))
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ReminderFormDialog(
    api: ApiClient,
    apps: List<ApplicationItem>,
    onDismiss: () -> Unit,
    onSaved: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var appId by remember { mutableStateOf(apps.firstOrNull()?.id.orEmpty()) }
    var roundId by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var eventDt by remember { mutableStateOf<LocalDateTime?>(null) }
    var offsetType by remember { mutableStateOf("1h") }
    var customDt by remember { mutableStateOf<LocalDateTime?>(null) }

    var appExpanded by remember { mutableStateOf(false) }
    var roundExpanded by remember { mutableStateOf(false) }
    var offsetExpanded by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var saving by remember { mutableStateOf(false) }

    val fmt = remember { DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a", Locale.ENGLISH) }
    val selectedApp = apps.find { it.id == appId }

    fun pickDateTime(initial: LocalDateTime?, onPicked: (LocalDateTime) -> Unit) {
        val base = initial ?: LocalDateTime.now().plusDays(1).withHour(10).withMinute(0)
        DatePickerDialog(
            context,
            { _, y, m, d ->
                TimePickerDialog(
                    context,
                    { _, h, min -> onPicked(LocalDateTime.of(y, m + 1, d, h, min)) },
                    base.hour,
                    base.minute,
                    false,
                ).show()
            },
            base.year,
            base.monthValue - 1,
            base.dayOfMonth,
        ).show()
    }

    AlertDialog(
        onDismissRequest = { if (!saving) onDismiss() },
        containerColor = SurfaceWhite,
        shape = RoundedCornerShape(20.dp),
        title = { Text("Add Reminder", style = MaterialTheme.typography.titleLarge) },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 420.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                if (error != null) ErrorBanner(error!!)

                ExposedDropdownMenuBox(expanded = appExpanded, onExpandedChange = { appExpanded = it }) {
                    OutlinedTextField(
                        value = selectedApp?.let { "${it.companyName} — ${it.jobRole}" } ?: "Select app",
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Application *") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = appExpanded) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().menuAnchor(MenuAnchorType.PrimaryNotEditable),
                    )
                    ExposedDropdownMenu(expanded = appExpanded, onDismissRequest = { appExpanded = false }) {
                        apps.forEach { a ->
                            DropdownMenuItem(
                                text = { Text("${a.companyName} — ${a.jobRole}") },
                                onClick = { appId = a.id; roundId = ""; appExpanded = false },
                            )
                        }
                    }
                }

                if (!selectedApp?.rounds.isNullOrEmpty()) {
                    ExposedDropdownMenuBox(expanded = roundExpanded, onExpandedChange = { roundExpanded = it }) {
                        OutlinedTextField(
                            value = selectedApp!!.rounds.find { it.id == roundId }?.name ?: "None (optional)",
                            onValueChange = {},
                            readOnly = true,
                            label = { Text("Round (optional)") },
                            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = roundExpanded) },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth().menuAnchor(MenuAnchorType.PrimaryNotEditable),
                        )
                        ExposedDropdownMenu(expanded = roundExpanded, onDismissRequest = { roundExpanded = false }) {
                            DropdownMenuItem(text = { Text("None") }, onClick = { roundId = ""; roundExpanded = false })
                            selectedApp.rounds.forEach { r ->
                                DropdownMenuItem(text = { Text(r.name) }, onClick = { roundId = r.id; roundExpanded = false })
                            }
                        }
                    }
                }

                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Title *") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )

                OutlinedButton(
                    onClick = { pickDateTime(eventDt) { eventDt = it } },
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Icon(Icons.Rounded.CalendarMonth, null, tint = ObsidianInk, modifier = Modifier.size(16.dp))
                    Text(eventDt?.let { "  Event: ${it.format(fmt)}" } ?: "  Pick Event Date & Time *", color = ObsidianInk, fontSize = 12.sp)
                }

                ExposedDropdownMenuBox(expanded = offsetExpanded, onExpandedChange = { offsetExpanded = it }) {
                    OutlinedTextField(
                        value = offsetLabels[offsetType] ?: offsetType,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Notify Me") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = offsetExpanded) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth().menuAnchor(MenuAnchorType.PrimaryNotEditable),
                    )
                    ExposedDropdownMenu(expanded = offsetExpanded, onDismissRequest = { offsetExpanded = false }) {
                        listOf("15m", "1h", "1d", "custom").forEach { key ->
                            DropdownMenuItem(
                                text = { Text(offsetLabels[key] ?: key) },
                                onClick = { offsetType = key; offsetExpanded = false },
                            )
                        }
                    }
                }

                if (offsetType == "custom") {
                    OutlinedButton(
                        onClick = { pickDateTime(customDt) { customDt = it } },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Icon(Icons.Rounded.CalendarMonth, null, tint = ObsidianInk, modifier = Modifier.size(16.dp))
                        Text(customDt?.let { "  Notify: ${it.format(fmt)}" } ?: "  Pick Custom Notify Time *", color = ObsidianInk, fontSize = 12.sp)
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (appId.isBlank() || title.isBlank() || eventDt == null) {
                        error = "Application, title, and event date/time are required."
                        return@Button
                    }
                    if (offsetType == "custom" && customDt == null) {
                        error = "Pick a custom reminder date/time."
                        return@Button
                    }
                    scope.launch {
                        saving = true
                        error = null
                        try {
                            val payload = JSONObject()
                                .put("applicationId", appId)
                                .put("roundId", if (roundId.isBlank()) JSONObject.NULL else roundId)
                                .put("title", title.trim())
                                .put("eventAt", AppConstants.localDateTimeToIso(eventDt!!))
                                .put("offsetType", offsetType)
                            if (offsetType == "custom") {
                                payload.put("remindAt", AppConstants.localDateTimeToIso(customDt!!))
                            }
                            api.createReminder(payload)
                            onSaved()
                        } catch (e: Exception) {
                            error = e.message ?: "Failed to create reminder."
                        } finally {
                            saving = false
                        }
                    }
                },
                enabled = !saving,
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = ObsidianInk),
            ) {
                Text(if (saving) "Saving..." else "Create")
            }
        },
        dismissButton = {
            OutlinedButton(onClick = onDismiss, enabled = !saving, shape = RoundedCornerShape(12.dp)) {
                Text("Cancel", color = ObsidianInk)
            }
        },
    )
}
