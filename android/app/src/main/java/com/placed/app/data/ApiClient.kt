package com.placed.app.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.util.UUID
import java.util.concurrent.TimeUnit

class ApiException(message: String, val statusCode: Int = 0) : IOException(message)

class ApiClient(private val settingsStore: SettingsStore) {
    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .build()

    private fun baseUrl(): String {
        val url = settingsStore.getBaseUrl().trimEnd('/')
        if (url.isBlank()) {
            throw ApiException("Server URL is not set. Tap the Settings gear icon on Dashboard to enter your Vercel URL.")
        }
        return url
    }

    private suspend fun executeJson(request: Request): JSONObject = withContext(Dispatchers.IO) {
        client.newCall(request).execute().use { res ->
            val raw = res.body?.string().orEmpty()
            val json = try {
                if (raw.isNotBlank()) JSONObject(raw) else JSONObject()
            } catch (_: Exception) {
                JSONObject()
            }
            if (!res.isSuccessful) {
                val msg = json.optString("error")
                    .ifBlank { json.optString("message") }
                    .ifBlank { "Request failed (HTTP ${res.code})" }
                throw ApiException(msg, res.code)
            }
            json
        }
    }

    private fun optNullableString(obj: JSONObject, key: String): String? {
        if (!obj.has(key) || obj.isNull(key)) return null
        return obj.optString(key).ifBlank { null }
    }

    private fun parseRound(o: JSONObject): RoundItem = RoundItem(
        id = o.optString("_id"),
        applicationId = o.optString("applicationId"),
        name = o.optString("name"),
        order = o.optInt("order", 0),
        status = o.optString("status", "Not Started"),
        result = o.optString("result", "Pending"),
        scheduledAt = optNullableString(o, "scheduledAt"),
        mode = o.optString("mode", "Not Set"),
        locationOrMeetingLink = o.optString("locationOrMeetingLink", ""),
        instructions = o.optString("instructions", ""),
    )

    private fun parseResumeRef(o: JSONObject?): ResumeRef? {
        if (o == null) return null
        val id = o.optString("_id")
        if (id.isBlank()) return null
        return ResumeRef(
            id = id,
            name = o.optString("name"),
            archivedAt = optNullableString(o, "archivedAt"),
        )
    }

    private fun parseApplication(o: JSONObject): ApplicationItem {
        val roundsArr = o.optJSONArray("rounds")
        val rounds = mutableListOf<RoundItem>()
        if (roundsArr != null) {
            for (i in 0 until roundsArr.length()) {
                roundsArr.optJSONObject(i)?.let { rounds.add(parseRound(it)) }
            }
        }
        val currentRoundObj = o.optJSONObject("currentRound")
        return ApplicationItem(
            id = o.optString("_id"),
            companyName = o.optString("companyName"),
            jobRole = o.optString("jobRole"),
            pkg = o.optString("package", ""),
            applicationDate = optNullableString(o, "applicationDate"),
            jobDescription = o.optString("jobDescription", ""),
            jobLink = o.optString("jobLink", ""),
            status = o.optString("status", "Applied"),
            resumeId = optNullableString(o, "resumeId"),
            resume = parseResumeRef(o.optJSONObject("resume")),
            additionalInfo = o.optString("additionalInfo", ""),
            archivedAt = optNullableString(o, "archivedAt"),
            createdAt = optNullableString(o, "createdAt"),
            updatedAt = optNullableString(o, "updatedAt"),
            rounds = rounds,
            currentRoundName = currentRoundObj?.optString("name")?.ifBlank { null },
            hasUpcomingEvent = o.optBoolean("hasUpcomingEvent", false),
        )
    }

    private fun parseResume(o: JSONObject): ResumeItem = ResumeItem(
        id = o.optString("_id"),
        name = o.optString("name"),
        description = o.optString("description", ""),
        archivedAt = optNullableString(o, "archivedAt"),
        usageCount = o.optInt("usageCount", 0),
        createdAt = optNullableString(o, "createdAt"),
    )

    private fun parseReminder(o: JSONObject): ReminderItem {
        val appObj = o.optJSONObject("application")
        val roundObj = o.optJSONObject("round")
        return ReminderItem(
            id = o.optString("_id"),
            applicationId = o.optString("applicationId"),
            roundId = optNullableString(o, "roundId"),
            title = o.optString("title"),
            eventAt = optNullableString(o, "eventAt"),
            remindAt = optNullableString(o, "remindAt"),
            offsetType = o.optString("offsetType", "1h"),
            status = o.optString("status", "Pending"),
            isAuto = o.optBoolean("isAuto", false),
            companyName = appObj?.optString("companyName")?.ifBlank { null },
            jobRole = appObj?.optString("jobRole")?.ifBlank { null },
            roundName = roundObj?.optString("name")?.ifBlank { null },
        )
    }

    suspend fun getHealth(): String {
        val req = Request.Builder().url("${baseUrl()}/api/health").get().build()
        val json = executeJson(req)
        val db = json.optString("dbName").ifBlank { "Atlas" }
        return "Connected to $db"
    }

    suspend fun getDashboard(): DashboardData {
        val req = Request.Builder().url("${baseUrl()}/api/dashboard").get().build()
        val json = executeJson(req)
        val sumObj = json.optJSONObject("summary") ?: JSONObject()
        val summary = DashboardSummary(
            total = sumObj.optInt("total"),
            ongoing = sumObj.optInt("ongoing"),
            awaitingResponse = sumObj.optInt("awaitingResponse"),
            completed = sumObj.optInt("completed"),
            rejected = sumObj.optInt("rejected"),
            withdrawn = sumObj.optInt("withdrawn"),
            archived = sumObj.optInt("archived"),
        )
        val recentArr = json.optJSONArray("recentApplications") ?: JSONArray()
        val recent = (0 until recentArr.length()).mapNotNull {
            recentArr.optJSONObject(it)?.let(::parseApplication)
        }
        val eventsArr = json.optJSONArray("upcomingEvents") ?: JSONArray()
        val events = (0 until eventsArr.length()).mapNotNull { i ->
            eventsArr.optJSONObject(i)?.let { ev ->
                UpcomingEvent(
                    id = ev.optString("_id"),
                    type = ev.optString("type", "round"),
                    applicationId = ev.optString("applicationId"),
                    companyName = ev.optString("companyName"),
                    jobRole = ev.optString("jobRole"),
                    title = ev.optString("title"),
                    eventAt = optNullableString(ev, "eventAt"),
                    mode = ev.optString("mode", "Not Set"),
                )
            }
        }
        return DashboardData(summary, recent, events)
    }

    suspend fun getApplications(
        search: String = "",
        status: String = "all",
        resumeId: String = "all",
        round: String = "all",
        upcomingOnly: Boolean = false,
        archived: String = "false",
        sort: String = "updated_desc",
    ): ApplicationsResponse {
        val urlBuilder = "${baseUrl()}/api/applications".toHttpUrlOrNull()
            ?.newBuilder()
            ?: throw ApiException("Invalid server URL: ${baseUrl()}")
        if (search.isNotBlank()) urlBuilder.addQueryParameter("search", search.trim())
        if (status != "all") urlBuilder.addQueryParameter("status", status)
        if (resumeId != "all") urlBuilder.addQueryParameter("resumeId", resumeId)
        if (round != "all") urlBuilder.addQueryParameter("round", round)
        if (upcomingOnly) urlBuilder.addQueryParameter("upcoming", "true")
        if (sort != "updated_desc") urlBuilder.addQueryParameter("sort", sort)
        urlBuilder.addQueryParameter("archived", archived)

        val req = Request.Builder().url(urlBuilder.build()).get().build()
        val json = executeJson(req)
        val appsArr = json.optJSONArray("applications") ?: JSONArray()
        val apps = (0 until appsArr.length()).mapNotNull {
            appsArr.optJSONObject(it)?.let(::parseApplication)
        }
        val roundsArr = json.optJSONArray("availableRounds") ?: JSONArray()
        val availableRounds = (0 until roundsArr.length()).mapNotNull {
            roundsArr.optString(it).takeIf { s -> s.isNotBlank() }
        }
        return ApplicationsResponse(apps, availableRounds)
    }

    suspend fun getApplication(id: String): ApplicationItem {
        val req = Request.Builder().url("${baseUrl()}/api/applications/$id").get().build()
        val json = executeJson(req)
        return parseApplication(json.getJSONObject("application"))
    }

    suspend fun createApplication(payload: JSONObject): ApplicationItem {
        val req = Request.Builder()
            .url("${baseUrl()}/api/applications")
            .post(payload.toString().toRequestBody(jsonMedia))
            .build()
        val json = executeJson(req)
        return parseApplication(json.getJSONObject("application"))
    }

    suspend fun updateApplication(id: String, payload: JSONObject): ApplicationItem {
        val req = Request.Builder()
            .url("${baseUrl()}/api/applications/$id")
            .patch(payload.toString().toRequestBody(jsonMedia))
            .build()
        val json = executeJson(req)
        return parseApplication(json.getJSONObject("application"))
    }

    suspend fun deleteApplication(id: String) {
        val req = Request.Builder()
            .url("${baseUrl()}/api/applications/$id")
            .delete()
            .build()
        executeJson(req)
    }

    suspend fun getRounds(applicationId: String): List<RoundItem> {
        val req = Request.Builder()
            .url("${baseUrl()}/api/applications/$applicationId/rounds")
            .get()
            .build()
        val json = executeJson(req)
        val arr = json.optJSONArray("rounds") ?: JSONArray()
        return (0 until arr.length()).mapNotNull { arr.optJSONObject(it)?.let(::parseRound) }
    }

    suspend fun createRound(applicationId: String, payload: JSONObject): RoundItem {
        val req = Request.Builder()
            .url("${baseUrl()}/api/applications/$applicationId/rounds")
            .post(payload.toString().toRequestBody(jsonMedia))
            .build()
        val json = executeJson(req)
        return parseRound(json.getJSONObject("round"))
    }

    suspend fun updateRound(roundId: String, payload: JSONObject): RoundItem {
        val req = Request.Builder()
            .url("${baseUrl()}/api/rounds/$roundId")
            .patch(payload.toString().toRequestBody(jsonMedia))
            .build()
        val json = executeJson(req)
        return parseRound(json.getJSONObject("round"))
    }

    suspend fun deleteRound(roundId: String) {
        val req = Request.Builder()
            .url("${baseUrl()}/api/rounds/$roundId")
            .delete()
            .build()
        executeJson(req)
    }

    suspend fun reorderRounds(applicationId: String, orderedIds: List<String>): List<RoundItem> {
        val payload = JSONObject().put("orderedRoundIds", JSONArray(orderedIds))
        val req = Request.Builder()
            .url("${baseUrl()}/api/applications/$applicationId/rounds/reorder")
            .patch(payload.toString().toRequestBody(jsonMedia))
            .build()
        val json = executeJson(req)
        val arr = json.optJSONArray("rounds") ?: JSONArray()
        return (0 until arr.length()).mapNotNull { arr.optJSONObject(it)?.let(::parseRound) }
    }

    suspend fun getActivity(applicationId: String): List<ActivityLogItem> {
        val req = Request.Builder()
            .url("${baseUrl()}/api/applications/$applicationId/activity")
            .get()
            .build()
        val json = executeJson(req)
        val arr = json.optJSONArray("logs") ?: JSONArray()
        return (0 until arr.length()).mapNotNull { i ->
            arr.optJSONObject(i)?.let {
                ActivityLogItem(
                    id = it.optString("_id"),
                    applicationId = it.optString("applicationId"),
                    eventType = it.optString("eventType"),
                    details = it.optString("details"),
                    createdAt = optNullableString(it, "createdAt"),
                )
            }
        }
    }

    suspend fun getResumes(archived: String = "false"): List<ResumeItem> {
        val req = Request.Builder()
            .url("${baseUrl()}/api/resumes?archived=$archived")
            .get()
            .build()
        val json = executeJson(req)
        val arr = json.optJSONArray("resumes") ?: JSONArray()
        return (0 until arr.length()).mapNotNull { arr.optJSONObject(it)?.let(::parseResume) }
    }

    suspend fun createResume(name: String, description: String): ResumeItem {
        val payload = JSONObject().put("name", name).put("description", description)
        val req = Request.Builder()
            .url("${baseUrl()}/api/resumes")
            .post(payload.toString().toRequestBody(jsonMedia))
            .build()
        val json = executeJson(req)
        return parseResume(json.getJSONObject("resume"))
    }

    suspend fun updateResume(id: String, payload: JSONObject): ResumeItem {
        val req = Request.Builder()
            .url("${baseUrl()}/api/resumes/$id")
            .patch(payload.toString().toRequestBody(jsonMedia))
            .build()
        val json = executeJson(req)
        return parseResume(json.getJSONObject("resume"))
    }

    suspend fun deleteResume(id: String) {
        val req = Request.Builder()
            .url("${baseUrl()}/api/resumes/$id")
            .delete()
            .build()
        executeJson(req)
    }

    suspend fun getReminders(
        applicationId: String? = null,
        dueOnly: Boolean = false,
    ): List<ReminderItem> {
        val urlBuilder = "${baseUrl()}/api/reminders".toHttpUrlOrNull()
            ?.newBuilder()
            ?: throw ApiException("Invalid server URL: ${baseUrl()}")
        if (!applicationId.isNullOrBlank()) {
            urlBuilder.addQueryParameter("applicationId", applicationId)
        }
        if (dueOnly) {
            urlBuilder.addQueryParameter("dueOnly", "true")
        }
        val req = Request.Builder().url(urlBuilder.build()).get().build()
        val json = executeJson(req)
        val arr = json.optJSONArray("reminders") ?: JSONArray()
        return (0 until arr.length()).mapNotNull { arr.optJSONObject(it)?.let(::parseReminder) }
    }

    suspend fun createReminder(payload: JSONObject): ReminderItem {
        val req = Request.Builder()
            .url("${baseUrl()}/api/reminders")
            .post(payload.toString().toRequestBody(jsonMedia))
            .build()
        val json = executeJson(req)
        return parseReminder(json.getJSONObject("reminder"))
    }

    suspend fun updateReminderStatus(id: String, status: String) {
        val payload = JSONObject().put("status", status)
        val req = Request.Builder()
            .url("${baseUrl()}/api/reminders/$id")
            .patch(payload.toString().toRequestBody(jsonMedia))
            .build()
        executeJson(req)
    }

    suspend fun deleteReminder(id: String) {
        val req = Request.Builder()
            .url("${baseUrl()}/api/reminders/$id")
            .delete()
            .build()
        executeJson(req)
    }

    suspend fun extractEmail(
        emailText: String,
        fileBytes: ByteArray?,
        fileName: String?,
        mimeType: String?,
    ): ExtractedData {
        val form = MultipartBody.Builder().setType(MultipartBody.FORM)
        if (emailText.isNotBlank()) {
            form.addFormDataPart("emailText", emailText.trim())
        }
        if (fileBytes != null && fileBytes.isNotEmpty()) {
            val safeName = fileName?.ifBlank { "attachment" } ?: "attachment"
            val safeMime = (mimeType?.ifBlank { "application/octet-stream" }
                ?: "application/octet-stream").toMediaType()
            form.addFormDataPart("file", safeName, fileBytes.toRequestBody(safeMime))
        }
        val req = Request.Builder()
            .url("${baseUrl()}/api/ai/extract")
            .post(form.build())
            .build()
        val json = executeJson(req)
        val ext = json.optJSONObject("extracted") ?: JSONObject()
        val roundsArr = ext.optJSONArray("rounds") ?: JSONArray()
        val rounds = (0 until roundsArr.length()).mapNotNull { i ->
            roundsArr.optJSONObject(i)?.let {
                ExtractedRoundDraft(
                    key = UUID.randomUUID().toString(),
                    name = it.optString("name"),
                    roundDate = it.optString("roundDate"),
                    roundTime = it.optString("roundTime"),
                    mode = it.optString("mode", "Not Set"),
                    meetingLink = it.optString("meetingLink"),
                    instructions = it.optString("instructions"),
                    status = it.optString("status", "Not Started").ifBlank { "Not Started" },
                    result = it.optString("result", "Pending").ifBlank { "Pending" },
                )
            }
        }
        return ExtractedData(
            companyName = ext.optString("companyName"),
            jobRole = ext.optString("jobRole"),
            pkg = ext.optString("package"),
            jobDescription = ext.optString("jobDescription"),
            additionalInfo = ext.optString("additionalInfo"),
            applicationStatus = ext.optString("applicationStatus"),
            summaryNote = ext.optString("summaryNote"),
            modelUsed = json.optString("model"),
            rounds = rounds,
        )
    }
}
