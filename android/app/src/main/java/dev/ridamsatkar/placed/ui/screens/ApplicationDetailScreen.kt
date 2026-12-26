package dev.ridamsatkar.placed.ui.screens

import android.content.Intent
import android.net.Uri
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Archive
import androidx.compose.material.icons.rounded.ArrowDownward
import androidx.compose.material.icons.rounded.ArrowUpward
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CurrencyRupee
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Link
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.OpenInNew
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material.icons.rounded.Unarchive
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.ridamsatkar.placed.data.ActivityLogItem
import dev.ridamsatkar.placed.data.ApiClient
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.ApplicationItem
import dev.ridamsatkar.placed.data.ReminderItem
import dev.ridamsatkar.placed.data.RoundItem
import dev.ridamsatkar.placed.ui.components.CompanyAvatar
import dev.ridamsatkar.placed.ui.components.ConfirmDialog
import dev.ridamsatkar.placed.ui.components.ErrorBanner
import dev.ridamsatkar.placed.ui.components.PlacedCard
import dev.ridamsatkar.placed.ui.components.RoundResultBadge
import dev.ridamsatkar.placed.ui.components.RoundStatusBadge
import dev.ridamsatkar.placed.ui.components.RoundTimeline
import dev.ridamsatkar.placed.ui.components.StatusBadge
import dev.ridamsatkar.placed.ui.theme.*
import kotlinx.coroutines.launch
import org.json.JSONObject

@Composable
fun ApplicationDetailScreen(
    api: ApiClient,
    applicationId: String,
    refreshKey: Int,
    onBack: () -> Unit,
    onOpenExtractForApp: (String) -> Unit,
    onDataChanged: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var app by remember { mutableStateOf<ApplicationItem?>(null) }
    var rounds by remember { mutableStateOf<List<RoundItem>>(emptyList()) }
    var reminders by remember { mutableStateOf<List<ReminderItem>>(emptyList()) }
    var logs by remember { mutableStateOf<List<ActivityLogItem>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    var showEditApp by remember { mutableStateOf(false) }
    var showDeleteApp by remember { mutableStateOf(false) }
    var editingRound by remember { mutableStateOf<RoundItem?>(null) }
    var showAddRound by remember { mutableStateOf(false) }
    var deleteRoundTarget by remember { mutableStateOf<RoundItem?>(null) }
    var deleting by remember { mutableStateOf(false) }

    fun openUrl(url: String) {
        if (!url.startsWith("http://") && !url.startsWith("https://")) return
        try {
            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: Exception) {}
    }

    fun loadAll() {
        scope.launch {
            loading = true
            error = null
            try {
                val loadedApp = api.getApplication(applicationId)
                val loadedRounds = api.getRounds(applicationId)
                val loadedReminders = api.getReminders(applicationId = applicationId)
                val loadedLogs = api.getActivity(applicationId)
                app = loadedApp
                rounds = loadedRounds
                reminders = loadedReminders
                logs = loadedLogs
            } catch (e: Exception) {
                error = e.message ?: "Failed to load application details"
            } finally {
                loading = false
            }
        }
    }

    fun moveRound(index: Int, delta: Int) {
        val target = index + delta
        if (target !in rounds.indices) return
        val mutable = rounds.toMutableList()
        val moved = mutable.removeAt(index)
        mutable.add(target, moved)
        rounds = mutable
        scope.launch {
            try {
                rounds = api.reorderRounds(applicationId, mutable.map { it.id })
                logs = api.getActivity(applicationId)
            } catch (e: Exception) {
                error = e.message
                loadAll()
            }
        }
    }

    LaunchedEffect(applicationId, refreshKey) { loadAll() }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CanvasBg),
    ) {
        // Top Bar
        Surface(color = CanvasBg) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                IconButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back", tint = ObsidianInk)
                }
                Row {
                    IconButton(onClick = { onOpenExtractForApp(applicationId) }) {
                        Icon(Icons.Rounded.AutoAwesome, contentDescription = "AI Extract", tint = AmberDark)
                    }
                    IconButton(onClick = { showEditApp = true }, enabled = app != null) {
                        Icon(Icons.Rounded.Edit, contentDescription = "Edit", tint = ObsidianInk)
                    }
                    IconButton(
                        onClick = {
                            val current = app ?: return@IconButton
                            scope.launch {
                                try {
                                    val isArch = current.archivedAt != null
                                    app = api.updateApplication(
                                        current.id,
                                        JSONObject().put("archivedAt", if (isArch) JSONObject.NULL else true),
                                    )
                                    logs = api.getActivity(applicationId)
                                    onDataChanged()
                                } catch (e: Exception) {
                                    error = e.message
                                }
                            }
                        },
                        enabled = app != null,
                    ) {
                        Icon(
                            if (app?.archivedAt != null) Icons.Rounded.Unarchive else Icons.Rounded.Archive,
                            contentDescription = "Archive or restore",
                            tint = ObsidianInk,
                        )
                    }
                    IconButton(onClick = { showDeleteApp = true }, enabled = app != null) {
                        Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete", tint = RoseDark)
                    }
                }
            }
        }

        if (loading && app == null) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = ObsidianInk, strokeWidth = 2.5.dp)
            }
        } else if (app == null) {
            Box(Modifier.padding(16.dp)) { ErrorBanner(error ?: "Application not found") }
        } else {
            val currentApp = app!!
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                if (error != null) {
                    item { ErrorBanner(error!!) }
                }

                // Hero Card
                item {
                    PlacedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(18.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                verticalAlignment = Alignment.Top,
                            ) {
                                CompanyAvatar(currentApp.companyName, size = 50.dp)
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = currentApp.companyName,
                                        style = MaterialTheme.typography.headlineMedium,
                                    )
                                    Text(
                                        text = currentApp.jobRole,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = InkMuted,
                                    )
                                }
                            }
                            Spacer(Modifier.height(10.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                StatusBadge(currentApp.status)
                                if (currentApp.archivedAt != null) {
                                    Surface(shape = CircleShape, color = Color(0xFFE7E5E4)) {
                                        Text(
                                            "Archived",
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Medium,
                                            color = InkMuted,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                        )
                                    }
                                }
                            }

                            Spacer(Modifier.height(14.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                MetaTile(Icons.Rounded.CalendarMonth, "APPLIED", AppConstants.formatDate(currentApp.applicationDate), Modifier.weight(1f))
                                MetaTile(Icons.Rounded.CurrencyRupee, "PACKAGE", currentApp.pkg.ifBlank { "Not set" }, Modifier.weight(1f))
                            }
                            Spacer(Modifier.height(8.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                MetaTile(
                                    Icons.Rounded.Description,
                                    "RESUME",
                                    currentApp.resume?.let { it.name + if (it.archivedAt != null) " (Archived)" else "" } ?: "Not selected",
                                    Modifier.weight(1f),
                                )
                                MetaTile(
                                    Icons.Rounded.Link,
                                    "JOB LINK",
                                    if (currentApp.jobLink.isNotBlank()) "Open posting" else "Not added",
                                    Modifier.weight(1f),
                                    isLink = currentApp.jobLink.isNotBlank(),
                                    onClick = if (currentApp.jobLink.isNotBlank()) ({ openUrl(currentApp.jobLink) }) else null,
                                )
                            }

                            if (currentApp.jobDescription.isNotBlank()) {
                                Spacer(Modifier.height(14.dp))
                                Text("JOB DESCRIPTION", style = MaterialTheme.typography.labelSmall, color = InkSubtle)
                                Spacer(Modifier.height(4.dp))
                                Text(currentApp.jobDescription, style = MaterialTheme.typography.bodySmall, color = ObsidianInk)
                            }

                            if (currentApp.additionalInfo.isNotBlank()) {
                                Spacer(Modifier.height(12.dp))
                                Text("ADDITIONAL INFO", style = MaterialTheme.typography.labelSmall, color = InkSubtle)
                                Spacer(Modifier.height(4.dp))
                                Text(currentApp.additionalInfo, style = MaterialTheme.typography.bodySmall, color = ObsidianInk)
                            }
                        }
                    }
                }

                // Hiring Rounds Card
                item {
                    PlacedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Hiring Rounds (${rounds.size})", style = MaterialTheme.typography.titleLarge)
                                    Text(
                                        "Tap a dot to edit · Arrows to reorder",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = InkSubtle,
                                    )
                                }
                                Button(
                                    onClick = { showAddRound = true },
                                    shape = RoundedCornerShape(10.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = ObsidianInk),
                                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                                ) {
                                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Text(" Round", fontSize = 12.sp)
                                }
                            }
                            Spacer(Modifier.height(12.dp))
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = SurfaceSubtle,
                                border = BorderStroke(1.dp, BorderLine),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    RoundTimeline(
                                        rounds = rounds,
                                        compact = false,
                                        onSelectRound = { editingRound = it },
                                    )
                                }
                            }
                        }
                    }
                }

                itemsIndexed(rounds, key = { _, r -> r.id }) { index, round ->
                    val linkIsUrl = round.locationOrMeetingLink.startsWith("http://") ||
                        round.locationOrMeetingLink.startsWith("https://")
                    PlacedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Row(
                                    modifier = Modifier.weight(1f),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    Text(
                                        text = "${index + 1}".padStart(2, '0'),
                                        fontFamily = FontFamily.Monospace,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = InkSubtle,
                                    )
                                    Text(
                                        text = round.name,
                                        style = MaterialTheme.typography.titleMedium,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                                Row {
                                    IconButton(
                                        onClick = { moveRound(index, -1) },
                                        enabled = index > 0,
                                        modifier = Modifier.size(30.dp),
                                    ) {
                                        Icon(Icons.Rounded.ArrowUpward, contentDescription = "Move up", modifier = Modifier.size(16.dp))
                                    }
                                    IconButton(
                                        onClick = { moveRound(index, 1) },
                                        enabled = index < rounds.lastIndex,
                                        modifier = Modifier.size(30.dp),
                                    ) {
                                        Icon(Icons.Rounded.ArrowDownward, contentDescription = "Move down", modifier = Modifier.size(16.dp))
                                    }
                                }
                            }

                            Spacer(Modifier.height(6.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                RoundStatusBadge(round.status)
                                if (round.result != "Pending") {
                                    RoundResultBadge(round.result)
                                }
                            }

                            if (!round.scheduledAt.isNullOrBlank() || round.mode != "Not Set" || round.locationOrMeetingLink.isNotBlank()) {
                                Spacer(Modifier.height(8.dp))
                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    if (!round.scheduledAt.isNullOrBlank()) {
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                                            Icon(Icons.Rounded.CalendarMonth, null, tint = InkSubtle, modifier = Modifier.size(14.dp))
                                            Text(
                                                AppConstants.formatDateTime(round.scheduledAt),
                                                fontFamily = FontFamily.Monospace,
                                                fontSize = 11.sp,
                                                color = InkMuted,
                                            )
                                        }
                                    }
                                    if (round.mode != "Not Set" || round.locationOrMeetingLink.isNotBlank()) {
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                                            Icon(Icons.Rounded.Place, null, tint = InkSubtle, modifier = Modifier.size(14.dp))
                                            Text(
                                                text = listOfNotNull(
                                                    round.mode.takeIf { it != "Not Set" },
                                                    round.locationOrMeetingLink.takeIf { it.isNotBlank() && !linkIsUrl },
                                                ).joinToString(" · ").ifBlank { "Online" },
                                                style = MaterialTheme.typography.bodySmall,
                                            )
                                            if (linkIsUrl) {
                                                Icon(
                                                    Icons.Rounded.OpenInNew,
                                                    contentDescription = "Open meeting link",
                                                    tint = SkyDark,
                                                    modifier = Modifier
                                                        .size(15.dp)
                                                        .clickable { openUrl(round.locationOrMeetingLink) },
                                                )
                                            }
                                        }
                                    }
                                }
                            }

                            if (round.instructions.isNotBlank()) {
                                Spacer(Modifier.height(6.dp))
                                Text(round.instructions, style = MaterialTheme.typography.bodySmall, color = InkMuted)
                            }

                            Spacer(Modifier.height(8.dp))
                            HorizontalDivider(color = Color(0xFFF0ECE3))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.End,
                            ) {
                                IconButton(onClick = { editingRound = round }, modifier = Modifier.size(34.dp)) {
                                    Icon(Icons.Rounded.Edit, contentDescription = "Edit round", tint = InkMuted, modifier = Modifier.size(18.dp))
                                }
                                IconButton(onClick = { deleteRoundTarget = round }, modifier = Modifier.size(34.dp)) {
                                    Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete round", tint = RoseDark, modifier = Modifier.size(18.dp))
                                }
                            }
                        }
                    }
                }

                // Reminders
                item {
                    PlacedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Icon(Icons.Rounded.Notifications, contentDescription = null, tint = AmberDark, modifier = Modifier.size(18.dp))
                                Text("Reminders (${reminders.size})", style = MaterialTheme.typography.titleMedium)
                            }
                            Spacer(Modifier.height(10.dp))
                            if (reminders.isEmpty()) {
                                Text("No active reminders. Schedule a round date to auto-create them.", style = MaterialTheme.typography.bodySmall, color = InkSubtle)
                            } else {
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    reminders.forEach { rem ->
                                        Surface(
                                            shape = RoundedCornerShape(12.dp),
                                            color = SurfaceSubtle,
                                            border = BorderStroke(1.dp, BorderLine),
                                        ) {
                                            Row(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .padding(10.dp),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                            ) {
                                                Column(modifier = Modifier.weight(1f)) {
                                                    Text(rem.title, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = ObsidianInk)
                                                    Text(
                                                        "Notify: ${AppConstants.formatDateTime(rem.remindAt)}",
                                                        fontFamily = FontFamily.Monospace,
                                                        fontSize = 10.sp,
                                                        color = InkMuted,
                                                    )
                                                }
                                                OutlinedButton(
                                                    onClick = {
                                                        scope.launch {
                                                            try {
                                                                api.updateReminderStatus(rem.id, "Completed")
                                                                reminders = api.getReminders(applicationId = applicationId)
                                                                logs = api.getActivity(applicationId)
                                                                onDataChanged()
                                                            } catch (e: Exception) {
                                                                error = e.message
                                                            }
                                                        }
                                                    },
                                                    shape = RoundedCornerShape(10.dp),
                                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                                ) {
                                                    Icon(Icons.Rounded.CheckCircle, null, tint = EmeraldMain, modifier = Modifier.size(14.dp))
                                                    Text(" Done", fontSize = 11.sp, color = EmeraldDark)
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // Activity History
                item {
                    PlacedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Icon(Icons.Rounded.History, contentDescription = null, tint = InkMuted, modifier = Modifier.size(18.dp))
                                Text("Activity History", style = MaterialTheme.typography.titleMedium)
                            }
                            Spacer(Modifier.height(10.dp))
                            if (logs.isEmpty()) {
                                Text("No activity logged yet.", style = MaterialTheme.typography.bodySmall, color = InkSubtle)
                            } else {
                                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                    logs.forEach { log ->
                                        Row(
                                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                                            verticalAlignment = Alignment.Top,
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .padding(top = 6.dp)
                                                    .size(7.dp)
                                                    .clip(CircleShape)
                                                    .background(BorderStrong),
                                            )
                                            Column {
                                                Text(log.details, fontSize = 12.sp, color = ObsidianInk)
                                                Text(
                                                    AppConstants.formatDateTime(log.createdAt),
                                                    fontFamily = FontFamily.Monospace,
                                                    fontSize = 10.sp,
                                                    color = InkSubtle,
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                item { Spacer(Modifier.height(32.dp)) }
            }
        }
    }

    if (showEditApp && app != null) {
        ApplicationFormDialog(
            api = api,
            initial = app,
            onDismiss = { showEditApp = false },
            onSaved = {
                showEditApp = false
                onDataChanged()
                loadAll()
            },
        )
    }

    if (showDeleteApp && app != null) {
        ConfirmDialog(
            title = "Delete application?",
            message = "Permanently delete ${app!!.companyName} — ${app!!.jobRole}?",
            isLoading = deleting,
            onConfirm = {
                scope.launch {
                    deleting = true
                    try {
                        api.deleteApplication(app!!.id)
                        showDeleteApp = false
                        onDataChanged()
                        onBack()
                    } catch (e: Exception) {
                        error = e.message
                        showDeleteApp = false
                    } finally {
                        deleting = false
                    }
                }
            },
            onDismiss = { showDeleteApp = false },
        )
    }

    if (showAddRound) {
        RoundFormDialog(
            api = api,
            applicationId = applicationId,
            onDismiss = { showAddRound = false },
            onSaved = {
                showAddRound = false
                onDataChanged()
                loadAll()
            },
        )
    }

    editingRound?.let { round ->
        RoundFormDialog(
            api = api,
            applicationId = applicationId,
            initial = round,
            onDismiss = { editingRound = null },
            onSaved = {
                editingRound = null
                onDataChanged()
                loadAll()
            },
        )
    }

    deleteRoundTarget?.let { round ->
        ConfirmDialog(
            title = "Delete hiring round?",
            message = "Remove \"${round.name}\" from this application?",
            isLoading = deleting,
            onConfirm = {
                scope.launch {
                    deleting = true
                    try {
                        api.deleteRound(round.id)
                        deleteRoundTarget = null
                        onDataChanged()
                        loadAll()
                    } catch (e: Exception) {
                        error = e.message
                        deleteRoundTarget = null
                    } finally {
                        deleting = false
                    }
                }
            },
            onDismiss = { deleteRoundTarget = null },
        )
    }
}

@Composable
private fun MetaTile(
    icon: ImageVector,
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    isLink: Boolean = false,
    onClick: (() -> Unit)? = null,
) {
    Surface(
        modifier = modifier.let { if (onClick != null) it.clickable { onClick() } else it },
        shape = RoundedCornerShape(12.dp),
        color = SurfaceSubtle,
        border = BorderStroke(1.dp, Color(0xFFF0ECE3)),
    ) {
        Column(modifier = Modifier.padding(10.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Icon(icon, contentDescription = null, tint = InkSubtle, modifier = Modifier.size(13.dp))
                Text(label, style = MaterialTheme.typography.labelSmall, color = InkSubtle)
            }
            Spacer(Modifier.height(4.dp))
            Text(
                text = value,
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
                color = if (isLink) SkyDark else ObsidianInk,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}
