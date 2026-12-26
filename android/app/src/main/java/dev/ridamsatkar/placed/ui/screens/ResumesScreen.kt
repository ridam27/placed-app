package dev.ridamsatkar.placed.ui.screens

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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Archive
import androidx.compose.material.icons.rounded.ArrowOutward
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Unarchive
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.ridamsatkar.placed.data.ApiClient
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.ResumeItem
import dev.ridamsatkar.placed.ui.components.ConfirmDialog
import dev.ridamsatkar.placed.ui.components.EmptyState
import dev.ridamsatkar.placed.ui.components.ErrorBanner
import dev.ridamsatkar.placed.ui.components.PlacedCard
import dev.ridamsatkar.placed.ui.theme.*
import kotlinx.coroutines.launch
import org.json.JSONObject

@Composable
fun ResumesScreen(
    api: ApiClient,
    refreshKey: Int,
    onFilterApplicationsByResume: (String) -> Unit,
    onDataChanged: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var resumes by remember { mutableStateOf<List<ResumeItem>>(emptyList()) }
    var archivedFilter by remember { mutableStateOf("false") }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    var showAdd by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf<ResumeItem?>(null) }
    var deleteTarget by remember { mutableStateOf<ResumeItem?>(null) }
    var deleting by remember { mutableStateOf(false) }

    fun load() {
        scope.launch {
            loading = true
            error = null
            try {
                resumes = api.getResumes(archived = archivedFilter)
            } catch (e: Exception) {
                error = e.message ?: "Failed to load resumes"
            } finally {
                loading = false
            }
        }
    }

    LaunchedEffect(archivedFilter, refreshKey) { load() }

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
                    Text("VERSIONS · LABELS ONLY", style = MaterialTheme.typography.labelSmall, color = InkSubtle)
                    Text("Resume Library", style = MaterialTheme.typography.headlineLarge)
                }
                Button(
                    onClick = { showAdd = true },
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = ObsidianInk),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                    Text(" Add", fontSize = 13.sp)
                }
            }
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("false" to "Active", "true" to "Archived", "all" to "All").forEach { (key, label) ->
                    val selected = archivedFilter == key
                    FilterChip(
                        selected = selected,
                        onClick = { archivedFilter = key },
                        label = { Text(label, fontSize = 12.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = ObsidianInk,
                            selectedLabelColor = Color.White,
                            containerColor = SurfaceWhite,
                        ),
                    )
                }
            }
        }

        if (error != null) {
            item { ErrorBanner(error!!) }
        }

        if (loading && resumes.isEmpty()) {
            item {
                Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = ObsidianInk, strokeWidth = 2.5.dp)
                }
            }
        } else if (resumes.isEmpty()) {
            item {
                EmptyState(
                    icon = Icons.Rounded.Description,
                    title = if (archivedFilter == "true") "No archived resume names" else "No resume names yet",
                    subtitle = "Track labels like \"Resume V1 — General\" or \"Resume V2 — AI/ML\" (no PDF files stored).",
                    actionLabel = if (archivedFilter == "false") "Add Resume Name" else null,
                    onAction = if (archivedFilter == "false") ({ showAdd = true }) else null,
                )
            }
        } else {
            items(resumes, key = { it.id }) { resume ->
                val isArchived = resume.archivedAt != null
                PlacedCard(
                    modifier = Modifier.fillMaxWidth(),
                    bgColor = if (isArchived) SurfaceSubtle else SurfaceWhite,
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.Top,
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(40.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(SurfaceSubtle)
                                    .let { it },
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(Icons.Rounded.Description, contentDescription = null, tint = InkMuted, modifier = Modifier.size(20.dp))
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    Text(resume.name, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f, fill = false))
                                    if (isArchived) {
                                        Surface(shape = CircleShape, color = Color(0xFFE7E5E4)) {
                                            Text("Archived", fontSize = 10.sp, color = InkMuted, modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp))
                                        }
                                    }
                                }
                                Text(
                                    text = resume.description.ifBlank { "No description" },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = if (resume.description.isBlank()) InkSubtle else InkMuted,
                                )
                            }
                        }

                        Spacer(Modifier.height(10.dp))
                        HorizontalDivider(color = Color(0xFFF0ECE3))
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            if (resume.usageCount > 0) {
                                Row(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(8.dp))
                                        .clickable { onFilterApplicationsByResume(resume.id) }
                                        .padding(horizontal = 4.dp, vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(3.dp),
                                ) {
                                    Text(
                                        text = "Used in ${resume.usageCount} app${if (resume.usageCount == 1) "" else "s"}",
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = ObsidianInk,
                                    )
                                    Icon(Icons.Rounded.ArrowOutward, null, tint = ObsidianInk, modifier = Modifier.size(14.dp))
                                }
                            } else {
                                Text(
                                    text = "Unused · ${AppConstants.formatDate(resume.createdAt)}",
                                    fontFamily = FontFamily.Monospace,
                                    fontSize = 10.sp,
                                    color = InkSubtle,
                                )
                            }

                            Row {
                                IconButton(onClick = { editing = resume }, modifier = Modifier.size(34.dp)) {
                                    Icon(Icons.Rounded.Edit, contentDescription = "Edit", tint = InkMuted, modifier = Modifier.size(18.dp))
                                }
                                IconButton(
                                    onClick = {
                                        scope.launch {
                                            try {
                                                api.updateResume(
                                                    resume.id,
                                                    JSONObject().put("archivedAt", if (isArchived) JSONObject.NULL else true),
                                                )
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
                                        contentDescription = "Archive or restore",
                                        tint = InkMuted,
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                                IconButton(
                                    onClick = {
                                        if (resume.usageCount > 0) {
                                            error = "\"${resume.name}\" is used by ${resume.usageCount} application(s). Archive it instead to keep references."
                                        } else {
                                            deleteTarget = resume
                                        }
                                    },
                                    modifier = Modifier.size(34.dp),
                                ) {
                                    Icon(
                                        Icons.Rounded.DeleteOutline,
                                        contentDescription = "Delete",
                                        tint = if (resume.usageCount > 0) BorderStrong else RoseDark,
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(24.dp)) }
    }

    if (showAdd || editing != null) {
        ResumeFormDialog(
            api = api,
            initial = editing,
            onDismiss = { showAdd = false; editing = null },
            onSaved = {
                showAdd = false
                editing = null
                onDataChanged()
                load()
            },
        )
    }

    deleteTarget?.let { target ->
        ConfirmDialog(
            title = "Delete resume name?",
            message = "Permanently delete \"${target.name}\"? No applications reference it.",
            isLoading = deleting,
            onConfirm = {
                scope.launch {
                    deleting = true
                    try {
                        api.deleteResume(target.id)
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
private fun ResumeFormDialog(
    api: ApiClient,
    initial: ResumeItem? = null,
    onDismiss: () -> Unit,
    onSaved: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    val isEditing = initial != null
    var name by remember { mutableStateOf(initial?.name.orEmpty()) }
    var description by remember { mutableStateOf(initial?.description.orEmpty()) }
    var error by remember { mutableStateOf<String?>(null) }
    var saving by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = { if (!saving) onDismiss() },
        containerColor = SurfaceWhite,
        shape = RoundedCornerShape(20.dp),
        title = { Text(if (isEditing) "Edit Resume Name" else "Add Resume Name", style = MaterialTheme.typography.titleLarge) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                if (error != null) ErrorBanner(error!!)
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Resume Name *") },
                    placeholder = { Text("e.g. Resume V1 — General") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Description (optional)") },
                    maxLines = 3,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                Text("Labels only — no PDF or resume file is stored.", fontSize = 11.sp, color = InkSubtle)
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val trimmed = name.trim()
                    if (trimmed.isBlank()) {
                        error = "Resume name is required."
                        return@Button
                    }
                    scope.launch {
                        saving = true
                        error = null
                        try {
                            if (isEditing) {
                                api.updateResume(
                                    initial!!.id,
                                    JSONObject().put("name", trimmed).put("description", description.trim()),
                                )
                            } else {
                                api.createResume(trimmed, description.trim())
                            }
                            onSaved()
                        } catch (e: Exception) {
                            error = e.message ?: "Failed to save resume name."
                        } finally {
                            saving = false
                        }
                    }
                },
                enabled = !saving,
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = ObsidianInk),
            ) {
                Text(if (saving) "Saving..." else "Save")
            }
        },
        dismissButton = {
            OutlinedButton(
                onClick = onDismiss,
                enabled = !saving,
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, BorderLine),
            ) {
                Text("Cancel", color = ObsidianInk)
            }
        },
    )
}
