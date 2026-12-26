package dev.ridamsatkar.placed.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.ridamsatkar.placed.data.ApiClient
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.ApplicationItem
import dev.ridamsatkar.placed.data.ResumeItem
import dev.ridamsatkar.placed.ui.components.ErrorBanner
import dev.ridamsatkar.placed.ui.theme.ObsidianInk
import dev.ridamsatkar.placed.ui.theme.SurfaceWhite
import kotlinx.coroutines.launch
import org.json.JSONObject

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ApplicationFormDialog(
    api: ApiClient,
    initial: ApplicationItem? = null,
    onDismiss: () -> Unit,
    onSaved: (ApplicationItem) -> Unit,
) {
    val scope = rememberCoroutineScope()
    val isEditing = initial != null

    var companyName by remember { mutableStateOf(initial?.companyName.orEmpty()) }
    var jobRole by remember { mutableStateOf(initial?.jobRole.orEmpty()) }
    var pkg by remember { mutableStateOf(initial?.pkg.orEmpty()) }
    var applicationDate by remember {
        mutableStateOf(AppConstants.isoToDateInput(initial?.applicationDate))
    }
    var status by remember { mutableStateOf(initial?.status ?: "Applied") }
    var resumeId by remember { mutableStateOf(initial?.resumeId.orEmpty()) }
    var jobLink by remember { mutableStateOf(initial?.jobLink.orEmpty()) }
    var jobDescription by remember { mutableStateOf(initial?.jobDescription.orEmpty()) }
    var additionalInfo by remember { mutableStateOf(initial?.additionalInfo.orEmpty()) }

    var resumes by remember { mutableStateOf<List<ResumeItem>>(emptyList()) }
    var statusExpanded by remember { mutableStateOf(false) }
    var resumeExpanded by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var saving by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        try {
            resumes = api.getResumes(archived = "all")
        } catch (_: Exception) {}
    }

    val selectableResumes = resumes.filter { it.archivedAt == null || it.id == resumeId }
    val selectedResumeName = selectableResumes.find { it.id == resumeId }?.let {
        it.name + if (it.archivedAt != null) " (Archived)" else ""
    } ?: "None (optional)"

    AlertDialog(
        onDismissRequest = { if (!saving) onDismiss() },
        containerColor = SurfaceWhite,
        shape = RoundedCornerShape(20.dp),
        title = {
            Text(
                text = if (isEditing) "Edit Application" else "Add Application",
                style = MaterialTheme.typography.titleLarge,
            )
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 460.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                if (error != null) ErrorBanner(error!!)

                OutlinedTextField(
                    value = companyName,
                    onValueChange = { companyName = it },
                    label = { Text("Company Name *") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = jobRole,
                    onValueChange = { jobRole = it },
                    label = { Text("Job Role *") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )

                // Status Dropdown
                ExposedDropdownMenuBox(
                    expanded = statusExpanded,
                    onExpandedChange = { statusExpanded = it },
                ) {
                    OutlinedTextField(
                        value = status,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Status") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = statusExpanded) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .menuAnchor(MenuAnchorType.PrimaryNotEditable),
                    )
                    ExposedDropdownMenu(
                        expanded = statusExpanded,
                        onDismissRequest = { statusExpanded = false },
                    ) {
                        AppConstants.APPLICATION_STATUSES.forEach { s ->
                            DropdownMenuItem(
                                text = { Text(s) },
                                onClick = {
                                    status = s
                                    statusExpanded = false
                                },
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = pkg,
                    onValueChange = { pkg = it },
                    label = { Text("Package / CTC (optional)") },
                    placeholder = { Text("e.g. 5.00 LPA or ₹50k/mo") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = applicationDate,
                    onValueChange = { applicationDate = it },
                    label = { Text("Application Date (YYYY-MM-DD)") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )

                // Resume Name Dropdown (labels only)
                ExposedDropdownMenuBox(
                    expanded = resumeExpanded,
                    onExpandedChange = { resumeExpanded = it },
                ) {
                    OutlinedTextField(
                        value = selectedResumeName,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Resume Name (label only)") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = resumeExpanded) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .menuAnchor(MenuAnchorType.PrimaryNotEditable),
                    )
                    ExposedDropdownMenu(
                        expanded = resumeExpanded,
                        onDismissRequest = { resumeExpanded = false },
                    ) {
                        DropdownMenuItem(
                            text = { Text("None (optional)") },
                            onClick = {
                                resumeId = ""
                                resumeExpanded = false
                            },
                        )
                        selectableResumes.forEach { r ->
                            DropdownMenuItem(
                                text = {
                                    Text(r.name + if (r.archivedAt != null) " (Archived)" else "")
                                },
                                onClick = {
                                    resumeId = r.id
                                    resumeExpanded = false
                                },
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = jobLink,
                    onValueChange = { jobLink = it },
                    label = { Text("Job Link (optional)") },
                    placeholder = { Text("https://...") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = jobDescription,
                    onValueChange = { jobDescription = it },
                    label = { Text("Job Description (optional)") },
                    minLines = 2,
                    maxLines = 4,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = additionalInfo,
                    onValueChange = { additionalInfo = it },
                    label = { Text("Additional Info (optional)") },
                    minLines = 2,
                    maxLines = 4,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val c = companyName.trim()
                    val r = jobRole.trim()
                    if (c.isBlank()) {
                        error = "Company name is required."
                        return@Button
                    }
                    if (r.isBlank()) {
                        error = "Job role is required."
                        return@Button
                    }
                    scope.launch {
                        saving = true
                        error = null
                        try {
                            val payload = JSONObject()
                                .put("companyName", c)
                                .put("jobRole", r)
                                .put("package", pkg.trim())
                                .put("applicationDate", applicationDate.trim().ifBlank { AppConstants.isoToDateInput(null) })
                                .put("status", status)
                                .put("resumeId", if (resumeId.isBlank()) JSONObject.NULL else resumeId)
                                .put("jobLink", jobLink.trim())
                                .put("jobDescription", jobDescription.trim())
                                .put("additionalInfo", additionalInfo.trim())

                            val saved = if (isEditing) {
                                api.updateApplication(initial!!.id, payload)
                            } else {
                                api.createApplication(payload)
                            }
                            onSaved(saved)
                        } catch (e: Exception) {
                            error = e.message ?: "Failed to save application."
                        } finally {
                            saving = false
                        }
                    }
                },
                enabled = !saving,
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = ObsidianInk),
            ) {
                Text(if (saving) "Saving..." else if (isEditing) "Save" else "Add")
            }
        },
        dismissButton = {
            OutlinedButton(
                onClick = onDismiss,
                enabled = !saving,
                shape = RoundedCornerShape(12.dp),
            ) {
                Text("Cancel", color = ObsidianInk)
            }
        },
    )
}
