package dev.ridamsatkar.placed.data

import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

object AppConstants {
    val APPLICATION_STATUSES = listOf(
        "Applied",
        "In Progress",
        "Awaiting Response",
        "Selected",
        "Rejected",
        "Withdrawn",
    )

    val ROUND_PRESETS = listOf(
        "Online Assessment",
        "Technical Assessment",
        "Technical Interview",
        "Managerial Interview",
        "HR Interview",
        "Final Result",
    )

    val ROUND_STATUSES = listOf(
        "Not Started",
        "Email Received",
        "Scheduled",
        "In Progress",
        "Completed",
        "Awaiting Result",
        "Cancelled",
    )

    val ROUND_RESULTS = listOf(
        "Pending",
        "Awaiting Result",
        "Cleared",
        "Not Cleared",
        "Cancelled",
    )

    val ROUND_MODES = listOf("Not Set", "Online", "In-Person", "Hybrid")

    fun roundVisualState(round: RoundItem?): String {
        if (round == null) return "upcoming"
        if (round.result == "Not Cleared") return "not_cleared"
        if (round.status == "Cancelled" || round.result == "Cancelled") return "cancelled"
        if (round.result == "Cleared" || round.status == "Completed") return "completed"
        if (
            round.status in setOf("Email Received", "Scheduled", "In Progress", "Awaiting Result") ||
            round.result == "Awaiting Result"
        ) {
            return "active"
        }
        return "upcoming"
    }

    private val dateFormatter = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH)
    private val dateTimeFormatter = DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a", Locale.ENGLISH)
    private val isoDateFormatter = DateTimeFormatter.ofPattern("yyyy-MM-dd")

    fun formatDate(iso: String?): String {
        if (iso.isNullOrBlank()) return "—"
        return try {
            val instant = Instant.parse(iso)
            instant.atZone(ZoneId.systemDefault()).toLocalDate().format(dateFormatter)
        } catch (_: Exception) {
            try {
                LocalDate.parse(iso.take(10), isoDateFormatter).format(dateFormatter)
            } catch (_: Exception) {
                iso.take(10)
            }
        }
    }

    fun formatDateTime(iso: String?): String {
        if (iso.isNullOrBlank()) return "—"
        return try {
            val instant = Instant.parse(iso)
            instant.atZone(ZoneId.systemDefault()).toLocalDateTime().format(dateTimeFormatter)
        } catch (_: Exception) {
            iso.take(16)
        }
    }

    fun isoToDateInput(iso: String?): String {
        if (iso.isNullOrBlank()) {
            return LocalDate.now().format(isoDateFormatter)
        }
        return try {
            Instant.parse(iso).atZone(ZoneId.systemDefault()).toLocalDate().format(isoDateFormatter)
        } catch (_: Exception) {
            iso.take(10)
        }
    }

    fun isoToLocalDateTime(iso: String?): LocalDateTime? {
        if (iso.isNullOrBlank()) return null
        return try {
            Instant.parse(iso).atZone(ZoneId.systemDefault()).toLocalDateTime()
        } catch (_: Exception) {
            null
        }
    }

    fun localDateTimeToIso(dt: LocalDateTime): String =
        dt.atZone(ZoneId.systemDefault()).toInstant().toString()

    fun companyMonogram(name: String): String {
        val parts = name.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
        return when {
            parts.size >= 2 -> "${parts[0][0]}${parts[1][0]}".uppercase()
            parts.size == 1 && parts[0].length >= 2 -> parts[0].take(2).uppercase()
            parts.size == 1 -> parts[0].uppercase()
            else -> "?"
        }
    }
}

data class ResumeRef(
    val id: String,
    val name: String,
    val archivedAt: String? = null,
)

data class ResumeItem(
    val id: String,
    val name: String,
    val description: String = "",
    val archivedAt: String? = null,
    val usageCount: Int = 0,
    val createdAt: String? = null,
)

data class RoundItem(
    val id: String,
    val applicationId: String,
    val name: String,
    val order: Int = 0,
    val status: String = "Not Started",
    val result: String = "Pending",
    val scheduledAt: String? = null,
    val mode: String = "Not Set",
    val locationOrMeetingLink: String = "",
    val instructions: String = "",
)

data class ApplicationItem(
    val id: String,
    val companyName: String,
    val jobRole: String,
    val pkg: String = "",
    val applicationDate: String? = null,
    val jobDescription: String = "",
    val jobLink: String = "",
    val status: String = "Applied",
    val resumeId: String? = null,
    val resume: ResumeRef? = null,
    val additionalInfo: String = "",
    val archivedAt: String? = null,
    val createdAt: String? = null,
    val updatedAt: String? = null,
    val rounds: List<RoundItem> = emptyList(),
    val currentRoundName: String? = null,
    val hasUpcomingEvent: Boolean = false,
)

data class DashboardSummary(
    val total: Int = 0,
    val ongoing: Int = 0,
    val awaitingResponse: Int = 0,
    val completed: Int = 0,
    val rejected: Int = 0,
    val withdrawn: Int = 0,
    val archived: Int = 0,
)

data class UpcomingEvent(
    val id: String,
    val type: String,
    val applicationId: String,
    val companyName: String,
    val jobRole: String = "",
    val title: String,
    val eventAt: String? = null,
    val mode: String = "Not Set",
)

data class DashboardData(
    val summary: DashboardSummary = DashboardSummary(),
    val recentApplications: List<ApplicationItem> = emptyList(),
    val upcomingEvents: List<UpcomingEvent> = emptyList(),
)

data class ReminderItem(
    val id: String,
    val applicationId: String,
    val roundId: String? = null,
    val title: String,
    val eventAt: String? = null,
    val remindAt: String? = null,
    val offsetType: String = "1h",
    val status: String = "Pending",
    val isAuto: Boolean = false,
    val companyName: String? = null,
    val jobRole: String? = null,
    val roundName: String? = null,
)

data class ActivityLogItem(
    val id: String,
    val applicationId: String,
    val eventType: String,
    val details: String,
    val createdAt: String? = null,
)

data class ApplicationsResponse(
    val applications: List<ApplicationItem>,
    val availableRounds: List<String>,
)

data class ExtractedRoundDraft(
    val key: String,
    val name: String = "",
    val roundDate: String = "",
    val roundTime: String = "",
    val mode: String = "Not Set",
    val meetingLink: String = "",
    val instructions: String = "",
    val status: String = "Not Started",
    val result: String = "Pending",
)

data class ExtractedData(
    val companyName: String = "",
    val jobRole: String = "",
    val pkg: String = "",
    val jobDescription: String = "",
    val additionalInfo: String = "",
    val applicationStatus: String = "",
    val summaryNote: String = "",
    val modelUsed: String = "",
    val rounds: List<ExtractedRoundDraft> = emptyList(),
)
