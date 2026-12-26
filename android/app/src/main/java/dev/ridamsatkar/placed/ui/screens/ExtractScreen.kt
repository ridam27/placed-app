package dev.ridamsatkar.placed.ui.screens

import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.ridamsatkar.placed.data.ApiClient
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.ApplicationItem
import dev.ridamsatkar.placed.data.ExtractedData
import dev.ridamsatkar.placed.data.ExtractedRoundDraft
import dev.ridamsatkar.placed.ui.components.ErrorBanner
import dev.ridamsatkar.placed.ui.components.PlacedCard
import dev.ridamsatkar.placed.ui.theme.*
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.LocalDateTime
import java.util.UUID

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ExtractScreen(
    api: ApiClient,
    preselectedAppId: String?,
    onOpenApplication: (String) -> Unit,
    onDataChanged: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var emailText by remember { mutableStateOf("") }
    var pickedUri by remember { mutableStateOf<Uri?>(null) }
    var pickedName by remember { mutableStateOf<String?>(null) }
    var pickedMime by remember { mutableStateOf<String?>(null) }
    var extracting by remember { mutableStateOf(false) }
    var extractError by remember { mutableStateOf<String?>(null) }

    var review by remember { mutableStateOf<ExtractedData?>(null) }
    var apps by remember { mutableStateOf<List<ApplicationItem>>(emptyList()) }
    var targetMode by remember { mutableStateOf(if (!preselectedAppId.isNullOrBlank()) "existing" else "new") }
    var selectedAppId by remember { mutableStateOf(preselectedAppId.orEmpty()) }
    var roundAction by remember { mutableStateOf("add_all") }
    var updateDetails by remember { mutableStateOf(true) }
    var updateStatus by remember { mutableStateOf(false) }

    var appExpanded by remember { mutableStateOf(false) }
    var statusExpanded by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var saveError by remember { mutableStateOf<String?>(null) }
    var savedAppId by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        try {
            apps = api.getApplications(archived = "false").applications
        } catch (_: Exception) {}
    }

    val filePicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri == null) return@rememberLauncherForActivityResult
        pickedUri = uri
        pickedMime = context.contentResolver.getType(uri)
        var name = "document"
        context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) {
                val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (idx >= 0) name = cursor.getString(idx) ?: "document"
            }
        }
        pickedName = name
        extractError = null
    }

    fun clearFile() {
        pickedUri = null
        pickedName = null
        pickedMime = null
    }

    fun scheduledIso(r: ExtractedRoundDraft): String? {
        if (r.roundDate.isBlank()) return null
        val t = r.roundTime.ifBlank { "09:00" }
        return try {
            val dt = LocalDateTime.parse("${r.roundDate}T$t:00")
            AppConstants.localDateTimeToIso(dt)
        } catch (_: Exception) {
            null
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(CanvasBg),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Column {
                Text("GEMINI · IN-MEMORY ONLY", style = MaterialTheme.typography.labelSmall, color = InkSubtle)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text("AI Extract", style = MaterialTheme.typography.headlineLarge)
                    Icon(Icons.Rounded.AutoAwesome, contentDescription = null, tint = AmberDark, modifier = Modifier.size(22.dp))
                }
                Text(
                    "Extract BE/BTech CTC, details, and every hiring round. Nothing is saved automatically.",
                    style = MaterialTheme.typography.bodySmall,
                    color = InkMuted,
                )
            }
        }

        if (savedAppId != null) {
            item {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = EmeraldSoft,
                    border = BorderStroke(1.dp, EmeraldBorder),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Icon(Icons.Rounded.CheckCircle, null, tint = EmeraldMain, modifier = Modifier.size(20.dp))
                            Text("Saved to MongoDB!", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = EmeraldDark)
                        }
                        Button(
                            onClick = { onOpenApplication(savedAppId!!) },
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = EmeraldDark),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                        ) {
                            Text("Open", fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        // Input Card
        item {
            PlacedCard(modifier = Modifier.fillMaxWidth()) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text("1. Email or Screenshot", style = MaterialTheme.typography.titleMedium)
                        Surface(
                            shape = CircleShape,
                            color = EmeraldSoft,
                            border = BorderStroke(1.dp, EmeraldBorder),
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Icon(Icons.Rounded.Shield, null, tint = EmeraldDark, modifier = Modifier.size(12.dp))
                                Text("Zero storage", fontSize = 10.sp, fontWeight = FontWeight.SemiBold, color = EmeraldDark)
                            }
                        }
                    }

                    if (extractError != null) ErrorBanner(extractError!!)

                    OutlinedTextField(
                        value = emailText,
                        onValueChange = { emailText = it },
                        label = { Text("Paste email or JD text") },
                        minLines = 4,
                        maxLines = 8,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedButton(
                            onClick = {
                                filePicker.launch(arrayOf("image/png", "image/jpeg", "image/webp", "application/pdf"))
                            },
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Icon(Icons.Rounded.UploadFile, null, tint = ObsidianInk, modifier = Modifier.size(18.dp))
                            Text(if (pickedUri != null) " Change File" else " Pick Image / PDF", color = ObsidianInk, fontSize = 12.sp)
                        }

                        if (pickedName != null) {
                            Surface(
                                shape = RoundedCornerShape(10.dp),
                                color = SurfaceSubtle,
                                border = BorderStroke(1.dp, BorderLine),
                                modifier = Modifier.weight(1f, fill = false),
                            ) {
                                Row(
                                    modifier = Modifier.padding(start = 10.dp, end = 2.dp, top = 2.dp, bottom = 2.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        pickedName!!,
                                        fontSize = 11.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f, fill = false),
                                    )
                                    IconButton(onClick = { clearFile() }, modifier = Modifier.size(26.dp)) {
                                        Icon(Icons.Rounded.Close, contentDescription = "Remove file", modifier = Modifier.size(14.dp))
                                    }
                                }
                            }
                        }
                    }

                    Button(
                        onClick = {
                            if (emailText.isBlank() && pickedUri == null) {
                                extractError = "Paste email text or pick an image/PDF first."
                                return@Button
                            }
                            scope.launch {
                                extracting = true
                                extractError = null
                                saveError = null
                                savedAppId = null
                                try {
                                    val bytes = pickedUri?.let { uri ->
                                        context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                                    }
                                    val data = api.extractEmail(emailText, bytes, pickedName, pickedMime)
                                    review = data
                                    clearFile()

                                    if (!preselectedAppId.isNullOrBlank()) {
                                        targetMode = "existing"
                                        selectedAppId = preselectedAppId
                                    } else if (data.companyName.isNotBlank()) {
                                        val match = apps.find {
                                            it.companyName.contains(data.companyName, ignoreCase = true)
                                        }
                                        if (match != null) {
                                            targetMode = "existing"
                                            selectedAppId = match.id
                                        } else {
                                            targetMode = "new"
                                        }
                                    }
                                    updateStatus = data.applicationStatus.isNotBlank()
                                    updateDetails = true
                                    roundAction = "add_all"
                                } catch (e: Exception) {
                                    extractError = e.message ?: "Extraction failed"
                                } finally {
                                    extracting = false
                                }
                            }
                        },
                        enabled = !extracting,
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = ObsidianInk),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        if (extracting) {
                            CircularProgressIndicator(
                                color = Color.White,
                                strokeWidth = 2.dp,
                                modifier = Modifier.size(16.dp),
                            )
                            Text("  Extracting...")
                        } else {
                            Icon(Icons.Rounded.AutoAwesome, null, tint = AmberAccent, modifier = Modifier.size(18.dp))
                            Text("  Extract Details")
                        }
                    }
                }
            }
        }

        // Review Card
        review?.let { rev ->
            item {
                PlacedCard(
                    modifier = Modifier.fillMaxWidth(),
                    borderColor = AmberBorder,
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("2. Review & Confirm", style = MaterialTheme.typography.titleMedium)
                                Text(
                                    "Nothing saved yet${if (rev.modelUsed.isNotBlank()) " · ${rev.modelUsed}" else ""}",
                                    fontSize = 11.sp,
                                    color = AmberDark,
                                )
                            }
                            OutlinedButton(
                                onClick = { review = null; saveError = null },
                                shape = RoundedCornerShape(10.dp),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                            ) {
                                Text("Discard", fontSize = 11.sp, color = InkMuted)
                            }
                        }

                        if (rev.summaryNote.isNotBlank()) {
                            Surface(shape = RoundedCornerShape(10.dp), color = SurfaceSubtle, border = BorderStroke(1.dp, BorderLine)) {
                                Text(rev.summaryNote, fontSize = 12.sp, color = InkMuted, modifier = Modifier.padding(10.dp))
                            }
                        }

                        if (saveError != null) ErrorBanner(saveError!!)

                        OutlinedTextField(
                            value = rev.companyName,
                            onValueChange = { review = rev.copy(companyName = it) },
                            label = { Text("Company Name") },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )
                        OutlinedTextField(
                            value = rev.jobRole,
                            onValueChange = { review = rev.copy(jobRole = it) },
                            label = { Text("Job Role") },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )
                        OutlinedTextField(
                            value = rev.pkg,
                            onValueChange = { review = rev.copy(pkg = it) },
                            label = { Text("Package / CTC (BTech)") },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )

                        ExposedDropdownMenuBox(
                            expanded = statusExpanded,
                            onExpandedChange = { statusExpanded = it },
                        ) {
                            OutlinedTextField(
                                value = rev.applicationStatus.ifBlank { "Keep default" },
                                onValueChange = {},
                                readOnly = true,
                                label = { Text("Application Status") },
                                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = statusExpanded) },
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .menuAnchor(MenuAnchorType.PrimaryNotEditable),
                            )
                            ExposedDropdownMenu(expanded = statusExpanded, onDismissRequest = { statusExpanded = false }) {
                                DropdownMenuItem(text = { Text("Keep default") }, onClick = { review = rev.copy(applicationStatus = ""); statusExpanded = false })
                                AppConstants.APPLICATION_STATUSES.forEach { s ->
                                    DropdownMenuItem(text = { Text(s) }, onClick = { review = rev.copy(applicationStatus = s); statusExpanded = false })
                                }
                            }
                        }

                        OutlinedTextField(
                            value = rev.jobDescription,
                            onValueChange = { review = rev.copy(jobDescription = it) },
                            label = { Text("Job Description") },
                            minLines = 2,
                            maxLines = 4,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )
                        OutlinedTextField(
                            value = rev.additionalInfo,
                            onValueChange = { review = rev.copy(additionalInfo = it) },
                            label = { Text("Additional Info") },
                            minLines = 2,
                            maxLines = 4,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )

                        // Rounds List
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text("Extracted Rounds (${rev.rounds.size})", style = MaterialTheme.typography.titleMedium)
                            OutlinedButton(
                                onClick = {
                                    review = rev.copy(
                                        rounds = rev.rounds + ExtractedRoundDraft(key = UUID.randomUUID().toString())
                                    )
                                },
                                shape = RoundedCornerShape(10.dp),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                            ) {
                                Icon(Icons.Rounded.Add, null, modifier = Modifier.size(14.dp), tint = ObsidianInk)
                                Text(" Round", fontSize = 11.sp, color = ObsidianInk)
                            }
                        }

                        rev.rounds.forEachIndexed { idx, r ->
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = SurfaceSubtle,
                                border = BorderStroke(1.dp, BorderLine),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Column(
                                    modifier = Modifier.padding(12.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Text("Round ${idx + 1}", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = InkMuted)
                                        IconButton(
                                            onClick = { review = rev.copy(rounds = rev.rounds.filterNot { it.key == r.key }) },
                                            modifier = Modifier.size(28.dp),
                                        ) {
                                            Icon(Icons.Rounded.DeleteOutline, "Remove round", tint = RoseDark, modifier = Modifier.size(16.dp))
                                        }
                                    }
                                    OutlinedTextField(
                                        value = r.name,
                                        onValueChange = { v ->
                                            review = rev.copy(rounds = rev.rounds.map { if (it.key == r.key) it.copy(name = v) else it })
                                        },
                                        label = { Text("Round Name") },
                                        singleLine = true,
                                        shape = RoundedCornerShape(10.dp),
                                        modifier = Modifier.fillMaxWidth(),
                                    )
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        OutlinedTextField(
                                            value = r.roundDate,
                                            onValueChange = { v ->
                                                review = rev.copy(rounds = rev.rounds.map { if (it.key == r.key) it.copy(roundDate = v) else it })
                                            },
                                            label = { Text("Date (YYYY-MM-DD)") },
                                            singleLine = true,
                                            shape = RoundedCornerShape(10.dp),
                                            modifier = Modifier.weight(1f),
                                        )
                                        OutlinedTextField(
                                            value = r.roundTime,
                                            onValueChange = { v ->
                                                review = rev.copy(rounds = rev.rounds.map { if (it.key == r.key) it.copy(roundTime = v) else it })
                                            },
                                            label = { Text("Time (HH:MM)") },
                                            singleLine = true,
                                            shape = RoundedCornerShape(10.dp),
                                            modifier = Modifier.weight(1f),
                                        )
                                    }
                                    OutlinedTextField(
                                        value = r.meetingLink,
                                        onValueChange = { v ->
                                            review = rev.copy(rounds = rev.rounds.map { if (it.key == r.key) it.copy(meetingLink = v) else it })
                                        },
                                        label = { Text("Location / Meeting Link") },
                                        singleLine = true,
                                        shape = RoundedCornerShape(10.dp),
                                        modifier = Modifier.fillMaxWidth(),
                                    )
                                    OutlinedTextField(
                                        value = r.instructions,
                                        onValueChange = { v ->
                                            review = rev.copy(rounds = rev.rounds.map { if (it.key == r.key) it.copy(instructions = v) else it })
                                        },
                                        label = { Text("Instructions") },
                                        maxLines = 3,
                                        shape = RoundedCornerShape(10.dp),
                                        modifier = Modifier.fillMaxWidth(),
                                    )
                                }
                            }
                        }

                        // Save Target
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = SurfaceSubtle,
                            border = BorderStroke(1.dp, BorderLine),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Text("SAVE TARGET", style = MaterialTheme.typography.labelSmall, color = InkSubtle)
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    RadioButton(selected = targetMode == "new", onClick = { targetMode = "new" })
                                    Text("New app", fontSize = 13.sp)
                                    RadioButton(selected = targetMode == "existing", onClick = { targetMode = "existing" })
                                    Text("Existing app", fontSize = 13.sp)
                                }
                                if (targetMode == "existing") {
                                    val chosen = apps.find { it.id == selectedAppId }
                                    ExposedDropdownMenuBox(
                                        expanded = appExpanded,
                                        onExpandedChange = { appExpanded = it },
                                    ) {
                                        OutlinedTextField(
                                            value = chosen?.let { "${it.companyName} — ${it.jobRole}" } ?: "Select application...",
                                            onValueChange = {},
                                            readOnly = true,
                                            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = appExpanded) },
                                            shape = RoundedCornerShape(10.dp),
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .menuAnchor(MenuAnchorType.PrimaryNotEditable),
                                        )
                                        ExposedDropdownMenu(expanded = appExpanded, onDismissRequest = { appExpanded = false }) {
                                            apps.forEach { a ->
                                                DropdownMenuItem(
                                                    text = { Text("${a.companyName} — ${a.jobRole}") },
                                                    onClick = { selectedAppId = a.id; appExpanded = false },
                                                )
                                            }
                                        }
                                    }
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Checkbox(checked = updateDetails, onCheckedChange = { updateDetails = it })
                                        Text("Update CTC, JD & info", fontSize = 12.sp)
                                    }
                                    if (rev.applicationStatus.isNotBlank()) {
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            Checkbox(checked = updateStatus, onCheckedChange = { updateStatus = it })
                                            Text("Update status to ${rev.applicationStatus}", fontSize = 12.sp)
                                        }
                                    }
                                }
                            }
                        }

                        Button(
                            onClick = {
                                val validRounds = rev.rounds.filter { it.name.isNotBlank() }
                                if (targetMode == "new" && (rev.companyName.isBlank() || rev.jobRole.isBlank())) {
                                    saveError = "Company name and job role are required."
                                    return@Button
                                }
                                if (targetMode == "existing" && selectedAppId.isBlank()) {
                                    saveError = "Select an existing application."
                                    return@Button
                                }
                                scope.launch {
                                    saving = true
                                    saveError = null
                                    try {
                                        val finalAppId = if (targetMode == "new") {
                                            val appPayload = JSONObject()
                                                .put("companyName", rev.companyName.trim())
                                                .put("jobRole", rev.jobRole.trim())
                                                .put("package", rev.pkg.trim())
                                                .put("jobDescription", rev.jobDescription.trim())
                                                .put("additionalInfo", rev.additionalInfo.trim())
                                                .put("status", rev.applicationStatus.ifBlank { "Applied" })
                                            api.createApplication(appPayload).id
                                        } else {
                                            val patch = JSONObject()
                                            if (updateStatus && rev.applicationStatus.isNotBlank()) {
                                                patch.put("status", rev.applicationStatus)
                                            }
                                            if (updateDetails) {
                                                if (rev.pkg.isNotBlank()) patch.put("package", rev.pkg.trim())
                                                if (rev.jobDescription.isNotBlank()) patch.put("jobDescription", rev.jobDescription.trim())
                                                if (rev.additionalInfo.isNotBlank()) patch.put("additionalInfo", rev.additionalInfo.trim())
                                            }
                                            if (patch.length() > 0) api.updateApplication(selectedAppId, patch)
                                            selectedAppId
                                        }

                                        if (roundAction != "none") {
                                            for (r in validRounds) {
                                                val roundPayload = JSONObject()
                                                    .put("name", r.name.trim())
                                                    .put("status", r.status)
                                                    .put("result", r.result)
                                                    .put("mode", r.mode)
                                                    .put("locationOrMeetingLink", r.meetingLink.trim())
                                                    .put("instructions", r.instructions.trim())
                                                scheduledIso(r)?.let { roundPayload.put("scheduledAt", it) }
                                                api.createRound(finalAppId, roundPayload)
                                            }
                                        }

                                        savedAppId = finalAppId
                                        review = null
                                        emailText = ""
                                        onDataChanged()
                                    } catch (e: Exception) {
                                        saveError = e.message ?: "Failed to save"
                                    } finally {
                                        saving = false
                                    }
                                }
                            },
                            enabled = !saving,
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = EmeraldMain),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Icon(Icons.Rounded.CheckCircle, null, modifier = Modifier.size(18.dp))
                            Text(if (saving) "  Saving..." else "  Confirm & Save")
                        }
                    }
                }
            }
        }

        item { Spacer(Modifier.height(24.dp)) }
    }
}
