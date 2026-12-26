package dev.ridamsatkar.placed.ui.screens

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Clear
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.ridamsatkar.placed.data.ApiClient
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.RoundItem
import dev.ridamsatkar.placed.ui.components.ErrorBanner
import dev.ridamsatkar.placed.ui.theme.BorderLine
import dev.ridamsatkar.placed.ui.theme.ObsidianInk
import dev.ridamsatkar.placed.ui.theme.SurfaceWhite
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RoundFormDialog(
    api: ApiClient,
    applicationId: String,
    initial: RoundItem? = null,
    onDismiss: () -> Unit,
    onSaved: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val isEditing = initial != null

    var name by remember { mutableStateOf(initial?.name.orEmpty()) }
    var status by remember { mutableStateOf(initial?.status ?: "Not Started") }
    var result by remember { mutableStateOf(initial?.result ?: "Pending") }
    var mode by remember { mutableStateOf(initial?.mode ?: "Not Set") }
    var scheduledDt by remember { mutableStateOf(AppConstants.isoToLocalDateTime(initial?.scheduledAt)) }
    var location by remember { mutableStateOf(initial?.locationOrMeetingLink.orEmpty()) }
    var instructions by remember { mutableStateOf(initial?.instructions.orEmpty()) }

    var statusExpanded by remember { mutableStateOf(false) }
    var resultExpanded by remember { mutableStateOf(false) }
    var modeExpanded by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var saving by remember { mutableStateOf(false) }

    val displayFmt = remember { DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a", Locale.ENGLISH) }

    fun pickDateTime() {
        val base = scheduledDt ?: LocalDateTime.now().plusDays(1).withHour(10).withMinute(0)
        DatePickerDialog(
            context,
            { _, y, m, d ->
                TimePickerDialog(
                    context,
                    { _, h, min ->
                        scheduledDt = LocalDateTime.of(y, m + 1, d, h, min)
                    },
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
        title = {
            Text(
                text = if (isEditing) "Edit Hiring Round" else "Add Hiring Round",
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
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Round Name *") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )

                // Quick preset chips
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    AppConstants.ROUND_PRESETS.forEach { preset ->
                        val selected = name == preset
                        FilterChip(
                            selected = selected,
                            onClick = { name = preset },
                            label = { Text(preset, fontSize = 11.sp) },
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

                // Status & Result
                ExposedDropdownMenuBox(
                    expanded = statusExpanded,
                    onExpandedChange = { statusExpanded = it },
                ) {
                    OutlinedTextField(
                        value = status,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Progress Status") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = statusExpanded) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .menuAnchor(MenuAnchorType.PrimaryNotEditable),
                    )
                    ExposedDropdownMenu(expanded = statusExpanded, onDismissRequest = { statusExpanded = false }) {
                        AppConstants.ROUND_STATUSES.forEach { s ->
                            DropdownMenuItem(text = { Text(s) }, onClick = { status = s; statusExpanded = false })
                        }
                    }
                }

                ExposedDropdownMenuBox(
                    expanded = resultExpanded,
                    onExpandedChange = { resultExpanded = it },
                ) {
                    OutlinedTextField(
                        value = result,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Result") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = resultExpanded) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .menuAnchor(MenuAnchorType.PrimaryNotEditable),
                    )
                    ExposedDropdownMenu(expanded = resultExpanded, onDismissRequest = { resultExpanded = false }) {
                        AppConstants.ROUND_RESULTS.forEach { r ->
                            DropdownMenuItem(text = { Text(r) }, onClick = { result = r; resultExpanded = false })
                        }
                    }
                }

                // Date & Time Picker Row
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    OutlinedButton(
                        onClick = { pickDateTime() },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(Icons.Rounded.CalendarMonth, contentDescription = null, modifier = Modifier.size(16.dp), tint = ObsidianInk)
                        Text(
                            text = scheduledDt?.let { "  ${it.format(displayFmt)}" } ?: "  Pick Date & Time",
                            color = ObsidianInk,
                            fontSize = 12.sp,
                        )
                    }
                    if (scheduledDt != null) {
                        IconButton(onClick = { scheduledDt = null }) {
                            Icon(Icons.Rounded.Clear, contentDescription = "Clear date")
                        }
                    }
                }

                ExposedDropdownMenuBox(
                    expanded = modeExpanded,
                    onExpandedChange = { modeExpanded = it },
                ) {
                    OutlinedTextField(
                        value = mode,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Mode") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = modeExpanded) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .menuAnchor(MenuAnchorType.PrimaryNotEditable),
                    )
                    ExposedDropdownMenu(expanded = modeExpanded, onDismissRequest = { modeExpanded = false }) {
                        AppConstants.ROUND_MODES.forEach { m ->
                            DropdownMenuItem(text = { Text(m) }, onClick = { mode = m; modeExpanded = false })
                        }
                    }
                }

                OutlinedTextField(
                    value = location,
                    onValueChange = { location = it },
                    label = { Text("Location or Meeting Link") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = instructions,
                    onValueChange = { instructions = it },
                    label = { Text("Instructions / Notes") },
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
                    val trimmed = name.trim()
                    if (trimmed.isBlank()) {
                        error = "Round name is required."
                        return@Button
                    }
                    scope.launch {
                        saving = true
                        error = null
                        try {
                            val payload = JSONObject()
                                .put("name", trimmed)
                                .put("status", status)
                                .put("result", result)
                                .put("mode", mode)
                                .put(
                                    "scheduledAt",
                                    scheduledDt?.let { AppConstants.localDateTimeToIso(it) } ?: JSONObject.NULL
                                )
                                .put("locationOrMeetingLink", location.trim())
                                .put("instructions", instructions.trim())

                            if (isEditing) {
                                api.updateRound(initial!!.id, payload)
                            } else {
                                api.createRound(applicationId, payload)
                            }
                            onSaved()
                        } catch (e: Exception) {
                            error = e.message ?: "Failed to save round."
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
            ) {
                Text("Cancel", color = ObsidianInk)
            }
        },
    )
}
