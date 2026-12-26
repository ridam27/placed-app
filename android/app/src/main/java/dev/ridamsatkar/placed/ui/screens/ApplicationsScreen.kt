package dev.ridamsatkar.placed.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Archive
import androidx.compose.material.icons.rounded.CalendarToday
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Unarchive
import androidx.compose.material.icons.rounded.WorkOutline
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.ridamsatkar.placed.data.ApiClient
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.ApplicationItem
import dev.ridamsatkar.placed.data.ResumeItem
import dev.ridamsatkar.placed.ui.components.CompanyAvatar
import dev.ridamsatkar.placed.ui.components.ConfirmDialog
import dev.ridamsatkar.placed.ui.components.EmptyState
import dev.ridamsatkar.placed.ui.components.ErrorBanner
import dev.ridamsatkar.placed.ui.components.PlacedCard
import dev.ridamsatkar.placed.ui.components.RoundProgressBar
import dev.ridamsatkar.placed.ui.components.RoundTimeline
import dev.ridamsatkar.placed.ui.components.StatusBadge
import dev.ridamsatkar.placed.ui.theme.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONObject

@Composable
fun ApplicationsScreen(
    api: ApiClient,
    refreshKey: Int,
    initialResumeFilter: String = "all",
    onOpenApplication: (String) -> Unit,
    onAddApplication: () -> Unit,
    onDataChanged: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var apps by remember { mutableStateOf<List<ApplicationItem>>(emptyList()) }
    var availableRounds by remember { mutableStateOf<List<String>>(emptyList()) }
    var resumes by remember { mutableStateOf<List<ResumeItem>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    var search by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf("all") }
    var resumeFilter by remember(initialResumeFilter) { mutableStateOf(initialResumeFilter) }
    var roundFilter by remember { mutableStateOf("all") }
    var archivedFilter by remember { mutableStateOf("false") }
    var upcomingOnly by remember { mutableStateOf(false) }

    var showRoundMenu by remember { mutableStateOf(false) }
    var showResumeMenu by remember { mutableStateOf(false) }
    var showArchiveMenu by remember { mutableStateOf(false) }

    var editingApp by remember { mutableStateOf<ApplicationItem?>(null) }
    var deleteTarget by remember { mutableStateOf<ApplicationItem?>(null) }
    var deleting by remember { mutableStateOf(false) }

    fun load() {
        scope.launch {
            loading = true
            error = null
            try {
                val res = api.getApplications(
                    search = search,
                    status = statusFilter,
                    resumeId = resumeFilter,
                    round = roundFilter,
                    upcomingOnly = upcomingOnly,
                    archived = archivedFilter,
                )
                apps = res.applications
                availableRounds = res.availableRounds
            } catch (e: Exception) {
                error = e.message ?: "Failed to load applications"
            } finally {
                loading = false
            }
        }
    }

    LaunchedEffect(Unit) {
        try {
            resumes = api.getResumes(archived = "all")
        } catch (_: Exception) {}
    }

    LaunchedEffect(search, statusFilter, resumeFilter, roundFilter, archivedFilter, upcomingOnly, refreshKey) {
        if (search.isNotBlank()) delay(220)
        load()
    }

    val hasFilters = search.isNotBlank() || statusFilter != "all" || resumeFilter != "all" ||
        roundFilter != "all" || archivedFilter != "false" || upcomingOnly

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(CanvasBg),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Column {
                Text(
                    text = "PIPELINE",
                    style = MaterialTheme.typography.labelSmall,
                    color = InkSubtle,
                )
                Text(
                    text = "Applications",
                    style = MaterialTheme.typography.headlineLarge,
                )
            }
        }

        // Search
        item {
            OutlinedTextField(
                value = search,
                onValueChange = { search = it },
                placeholder = { Text("Search company or role...", color = InkSubtle) },
                leadingIcon = {
                    Icon(Icons.Rounded.Search, contentDescription = null, tint = InkSubtle)
                },
                trailingIcon = {
                    if (search.isNotEmpty()) {
                        IconButton(onClick = { search = "" }) {
                            Icon(Icons.Rounded.Close, contentDescription = "Clear search", tint = InkSubtle)
                        }
                    }
                },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = SurfaceWhite,
                    unfocusedContainerColor = SurfaceWhite,
                    focusedBorderColor = ObsidianInk,
                    unfocusedBorderColor = BorderLine,
                ),
                modifier = Modifier.fillMaxWidth(),
            )
        }

        // Filter Chips Row
        item {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    (listOf("all") + AppConstants.APPLICATION_STATUSES).forEach { st ->
                        val selected = statusFilter == st
                        FilterChip(
                            selected = selected,
                            onClick = { statusFilter = st },
                            label = { Text(if (st == "all") "All Statuses" else st, fontSize = 12.sp) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = ObsidianInk,
                                selectedLabelColor = Color.White,
                                containerColor = SurfaceWhite,
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                enabled = true,
                                selected = selected,
                                borderColor = BorderLine,
                            ),
                        )
                    }
                }

                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    // Archived menu
                    Box {
                        val label = when (archivedFilter) {
                            "true" -> "Archived"
                            "all" -> "All Apps"
                            else -> "Active"
                        }
                        FilterChip(
                            selected = archivedFilter != "false",
                            onClick = { showArchiveMenu = true },
                            label = { Text(label, fontSize = 12.sp) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AmberSoft,
                                selectedLabelColor = Color(0xFF92400E),
                                containerColor = SurfaceWhite,
                            ),
                        )
                        DropdownMenu(expanded = showArchiveMenu, onDismissRequest = { showArchiveMenu = false }) {
                            DropdownMenuItem(text = { Text("Active Only") }, onClick = { archivedFilter = "false"; showArchiveMenu = false })
                            DropdownMenuItem(text = { Text("Archived Only") }, onClick = { archivedFilter = "true"; showArchiveMenu = false })
                            DropdownMenuItem(text = { Text("All (incl. Archived)") }, onClick = { archivedFilter = "all"; showArchiveMenu = false })
                        }
                    }

                    // Current round menu
                    Box {
                        FilterChip(
                            selected = roundFilter != "all",
                            onClick = { showRoundMenu = true },
                            label = {
                                Text(
                                    when (roundFilter) {
                                        "all" -> "Round: Any"
                                        "none" -> "No Rounds"
                                        else -> roundFilter
                                    },
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                )
                            },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = SkySoft,
                                selectedLabelColor = SkyDark,
                                containerColor = SurfaceWhite,
                            ),
                        )
                        DropdownMenu(expanded = showRoundMenu, onDismissRequest = { showRoundMenu = false }) {
                            DropdownMenuItem(text = { Text("All Current Rounds") }, onClick = { roundFilter = "all"; showRoundMenu = false })
                            DropdownMenuItem(text = { Text("No Rounds Yet") }, onClick = { roundFilter = "none"; showRoundMenu = false })
                            availableRounds.forEach { name ->
                                DropdownMenuItem(text = { Text(name) }, onClick = { roundFilter = name; showRoundMenu = false })
                            }
                        }
                    }

                    // Resume menu
                    Box {
                        val resumeLabel = when (resumeFilter) {
                            "all" -> "Resume: Any"
                            "none" -> "No Resume"
                            else -> resumes.find { it.id == resumeFilter }?.name ?: "Resume"
                        }
                        FilterChip(
                            selected = resumeFilter != "all",
                            onClick = { showResumeMenu = true },
                            label = { Text(resumeLabel, fontSize = 12.sp, maxLines = 1) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = VioletSoft,
                                selectedLabelColor = VioletDark,
                                containerColor = SurfaceWhite,
                            ),
                        )
                        DropdownMenu(expanded = showResumeMenu, onDismissRequest = { showResumeMenu = false }) {
                            DropdownMenuItem(text = { Text("All Resumes") }, onClick = { resumeFilter = "all"; showResumeMenu = false })
                            DropdownMenuItem(text = { Text("No Resume Selected") }, onClick = { resumeFilter = "none"; showResumeMenu = false })
                            resumes.forEach { r ->
                                DropdownMenuItem(
                                    text = { Text(r.name + if (r.archivedAt != null) " (Archived)" else "") },
                                    onClick = { resumeFilter = r.id; showResumeMenu = false },
                                )
                            }
                        }
                    }

                    FilterChip(
                        selected = upcomingOnly,
                        onClick = { upcomingOnly = !upcomingOnly },
                        leadingIcon = {
                            Icon(
                                Icons.Rounded.CalendarToday,
                                contentDescription = null,
                                modifier = Modifier.size(14.dp),
                                tint = if (upcomingOnly) AmberDark else InkMuted,
                            )
                        },
                        label = { Text("Upcoming", fontSize = 12.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = AmberSoft,
                            selectedLabelColor = Color(0xFF92400E),
                            containerColor = SurfaceWhite,
                        ),
                    )

                    if (hasFilters) {
                        TextButton(onClick = {
                            search = ""
                            statusFilter = "all"
                            resumeFilter = "all"
                            roundFilter = "all"
                            archivedFilter = "false"
                            upcomingOnly = false
                        }) {
                            Text("Clear", fontSize = 12.sp, color = RoseDark)
                        }
                    }
                }
            }
        }

        if (error != null) {
            item { ErrorBanner(error!!) }
        }

        if (loading && apps.isEmpty()) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 36.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    CircularProgressIndicator(color = ObsidianInk, strokeWidth = 2.5.dp)
                }
            }
        } else if (apps.isEmpty()) {
            item {
                EmptyState(
                    icon = Icons.Rounded.WorkOutline,
                    title = if (hasFilters) "No matching applications" else "No applications yet",
                    subtitle = if (hasFilters) "Try clearing filters or broadening your search." else "Tap + to add your first placement application.",
                    actionLabel = if (!hasFilters) "Add Application" else null,
                    onAction = if (!hasFilters) onAddApplication else null,
                )
            }
        } else {
            items(apps, key = { it.id }) { app ->
                val isArchived = app.archivedAt != null
                val done = app.rounds.count { AppConstants.roundVisualState(it) == "completed" }

                PlacedCard(
                    modifier = Modifier.fillMaxWidth(),
                    bgColor = if (isArchived) SurfaceSubtle else SurfaceWhite,
                    onClick = { onOpenApplication(app.id) },
                ) {
                    Column(modifier = Modifier.padding(15.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.Top,
                        ) {
                            CompanyAvatar(app.companyName)
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = app.companyName,
                                    style = MaterialTheme.typography.titleLarge,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Text(
                                    text = app.jobRole,
                                    style = MaterialTheme.typography.bodySmall,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                            Column(
                                horizontalAlignment = Alignment.End,
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                StatusBadge(app.status)
                                if (isArchived) {
                                    Surface(
                                        shape = CircleShape,
                                        color = Color(0xFFE7E5E4),
                                    ) {
                                        Text(
                                            text = "Archived",
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Medium,
                                            color = InkMuted,
                                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                                        )
                                    }
                                }
                            }
                        }

                        Spacer(Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Surface(
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp),
                                color = SurfaceSubtle,
                                border = BorderStroke(1.dp, Color(0xFFF0ECE3)),
                            ) {
                                Column(modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)) {
                                    Text("APPLIED", style = MaterialTheme.typography.labelSmall, color = InkSubtle)
                                    Text(
                                        text = AppConstants.formatDate(app.applicationDate),
                                        fontFamily = FontFamily.Monospace,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium,
                                        color = ObsidianInk,
                                    )
                                }
                            }
                            Surface(
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp),
                                color = SurfaceSubtle,
                                border = BorderStroke(1.dp, Color(0xFFF0ECE3)),
                            ) {
                                Column(modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)) {
                                    Text("PACKAGE", style = MaterialTheme.typography.labelSmall, color = InkSubtle)
                                    Text(
                                        text = app.pkg.ifBlank { "—" },
                                        fontFamily = FontFamily.Monospace,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium,
                                        color = ObsidianInk,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }

                        if (app.resume != null) {
                            Spacer(Modifier.height(8.dp))
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Description,
                                    contentDescription = null,
                                    tint = InkSubtle,
                                    modifier = Modifier.size(14.dp),
                                )
                                Text(
                                    text = app.resume.name + if (app.resume.archivedAt != null) " (Archived)" else "",
                                    style = MaterialTheme.typography.bodySmall,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }

                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(
                                text = if (app.rounds.isNotEmpty()) {
                                    "Rounds ($done/${app.rounds.size} cleared)"
                                } else {
                                    "Rounds (0)"
                                },
                                style = MaterialTheme.typography.labelMedium,
                                color = InkMuted,
                            )
                            if (app.hasUpcomingEvent) {
                                Surface(
                                    shape = CircleShape,
                                    color = AmberSoft,
                                    border = BorderStroke(1.dp, AmberBorder),
                                ) {
                                    Text(
                                        text = "Upcoming",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = Color(0xFF92400E),
                                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                                    )
                                }
                            }
                        }
                        if (app.rounds.isNotEmpty()) {
                            Spacer(Modifier.height(6.dp))
                            RoundProgressBar(app.rounds)
                        }
                        Spacer(Modifier.height(8.dp))
                        RoundTimeline(
                            rounds = app.rounds,
                            compact = true,
                            onSelectRound = { onOpenApplication(app.id) },
                        )

                        Spacer(Modifier.height(10.dp))
                        HorizontalDivider(color = Color(0xFFF0ECE3))
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(
                                text = "View details →",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = ObsidianInk,
                            )
                            Row {
                                IconButton(onClick = { editingApp = app }, modifier = Modifier.size(34.dp)) {
                                    Icon(Icons.Rounded.Edit, contentDescription = "Edit", tint = InkMuted, modifier = Modifier.size(18.dp))
                                }
                                IconButton(
                                    onClick = {
                                        scope.launch {
                                            try {
                                                val payload = JSONObject().put(
                                                    "archivedAt",
                                                    if (isArchived) JSONObject.NULL else true
                                                )
                                                api.updateApplication(app.id, payload)
                                                onDataChanged()
                                                load()
                                            } catch (e: Exception) {
                                                error = e.message
                                            }
                                        }
                                    },
                                    modifier = Modifier.size(34.dp),
                                ) {
                                    Icon(
                                        if (isArchived) Icons.Rounded.Unarchive else Icons.Rounded.Archive,
                                        contentDescription = if (isArchived) "Restore" else "Archive",
                                        tint = InkMuted,
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                                IconButton(onClick = { deleteTarget = app }, modifier = Modifier.size(34.dp)) {
                                    Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete", tint = RoseDark, modifier = Modifier.size(18.dp))
                                }
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(72.dp)) }
    }

    editingApp?.let { target ->
        ApplicationFormDialog(
            api = api,
            initial = target,
            onDismiss = { editingApp = null },
            onSaved = {
                editingApp = null
                onDataChanged()
                load()
            },
        )
    }

    deleteTarget?.let { target ->
        ConfirmDialog(
            title = "Delete application?",
            message = "Permanently delete ${target.companyName} — ${target.jobRole}? You can archive it instead to preserve history.",
            isLoading = deleting,
            onConfirm = {
                scope.launch {
                    deleting = true
                    try {
                        api.deleteApplication(target.id)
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
