package dev.ridamsatkar.placed

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Dashboard
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Work
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import dev.ridamsatkar.placed.data.ApiClient
import dev.ridamsatkar.placed.data.AppConstants
import dev.ridamsatkar.placed.data.ReminderItem
import dev.ridamsatkar.placed.data.SettingsStore
import dev.ridamsatkar.placed.ui.screens.ApplicationDetailScreen
import dev.ridamsatkar.placed.ui.screens.ApplicationFormDialog
import dev.ridamsatkar.placed.ui.screens.ApplicationsScreen
import dev.ridamsatkar.placed.ui.screens.DashboardScreen
import dev.ridamsatkar.placed.ui.screens.ExtractScreen
import dev.ridamsatkar.placed.ui.screens.RemindersScreen
import dev.ridamsatkar.placed.ui.screens.ResumesScreen
import dev.ridamsatkar.placed.ui.theme.*
import kotlinx.coroutines.launch

private enum class PlacedTab(val label: String, val icon: ImageVector) {
    Dashboard("Home", Icons.Rounded.Dashboard),
    Applications("Apps", Icons.Rounded.Work),
    Resumes("Resumes", Icons.Rounded.Description),
    Extract("AI Extract", Icons.Rounded.AutoAwesome),
    Reminders("Reminders", Icons.Rounded.Notifications),
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        createNotificationChannel(this)

        val settings = SettingsStore(applicationContext)
        val api = ApiClient(settings)

        setContent {
            PlacedTheme {
                PlacedApp(
                    api = api,
                    settings = settings,
                    onNotifyDue = { rem -> showReminderNotification(this, rem) },
                )
            }
        }
    }

    private fun createNotificationChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Placement Reminders",
                NotificationManager.IMPORTANCE_HIGH,
            ).apply {
                description = "Alerts for scheduled placement rounds and reminders"
            }
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.createNotificationChannel(channel)
        }
    }

    private fun showReminderNotification(context: Context, rem: ReminderItem) {
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        val notif = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle(rem.title)
            .setContentText(
                "${rem.companyName ?: "Placement"} · ${AppConstants.formatDateTime(rem.eventAt)}"
            )
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .build()
        try {
            NotificationManagerCompat.from(context).notify(rem.id.hashCode(), notif)
        } catch (_: SecurityException) {}
    }

    companion object {
        private const val CHANNEL_ID = "placed_reminders_channel"
    }
}

@Composable
private fun PlacedApp(
    api: ApiClient,
    settings: SettingsStore,
    onNotifyDue: (ReminderItem) -> Unit,
) {
    val scope = rememberCoroutineScope()
    var activeTab by remember { mutableStateOf(PlacedTab.Dashboard) }
    var selectedAppId by remember { mutableStateOf<String?>(null) }
    var extractAppId by remember { mutableStateOf<String?>(null) }
    var resumeFilterForApps by remember { mutableStateOf("all") }
    var showAddApp by remember { mutableStateOf(false) }
    var refreshKey by remember { mutableIntStateOf(0) }

    var dueBanner by remember { mutableStateOf<ReminderItem?>(null) }
    var dismissedIds by remember { mutableStateOf(setOf<String>()) }

    LaunchedEffect(refreshKey) {
        try {
            val due = api.getReminders(dueOnly = true)
            due.filter { it.status == "Pending" }.forEach { rem ->
                onNotifyDue(rem)
                runCatching { api.updateReminderStatus(rem.id, "Triggered") }
            }
            dueBanner = due.firstOrNull { it.id !in dismissedIds }
        } catch (_: Exception) {}
    }

    Scaffold(
        containerColor = CanvasBg,
        bottomBar = {
            if (selectedAppId == null) {
                NavigationBar(
                    containerColor = ObsidianRail,
                    contentColor = ParchmentText,
                    tonalElevation = 0.dp,
                ) {
                    PlacedTab.entries.forEach { tab ->
                        val selected = activeTab == tab
                        NavigationBarItem(
                            selected = selected,
                            onClick = {
                                if (tab != PlacedTab.Extract) extractAppId = null
                                if (tab != PlacedTab.Applications) resumeFilterForApps = "all"
                                activeTab = tab
                            },
                            icon = {
                                Icon(
                                    imageVector = tab.icon,
                                    contentDescription = tab.label,
                                )
                            },
                            label = {
                                Text(
                                    text = tab.label,
                                    fontSize = 10.sp,
                                    maxLines = 1,
                                    softWrap = false,
                                )
                            },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = AmberAccent,
                                selectedTextColor = Color(0xFFFAF8F4),
                                unselectedIconColor = ParchmentMuted,
                                unselectedTextColor = ParchmentMuted,
                                indicatorColor = ObsidianRaised,
                            ),
                        )
                    }
                }
            }
        },
        floatingActionButton = {
            if (selectedAppId == null && (activeTab == PlacedTab.Dashboard || activeTab == PlacedTab.Applications)) {
                FloatingActionButton(
                    onClick = { showAddApp = true },
                    containerColor = ObsidianInk,
                    contentColor = Color(0xFFFAF8F4),
                    shape = RoundedCornerShape(16.dp),
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = "Add application")
                }
            }
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(CanvasBg)
                .padding(innerPadding),
        ) {
            dueBanner?.let { rem ->
                Surface(
                    color = AmberSoft,
                    border = BorderStroke(1.dp, AmberBorder),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(Icons.Rounded.Notifications, null, tint = AmberDark, modifier = Modifier.size(18.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(rem.title, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = ObsidianInk, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(AppConstants.formatDateTime(rem.eventAt), fontSize = 10.sp, color = AmberDark)
                        }
                        IconButton(
                            onClick = {
                                scope.launch {
                                    runCatching { api.updateReminderStatus(rem.id, "Completed") }
                                    dueBanner = null
                                    refreshKey++
                                }
                            },
                            modifier = Modifier.size(30.dp),
                        ) {
                            Icon(Icons.Rounded.CheckCircle, "Done & remove", tint = EmeraldMain, modifier = Modifier.size(18.dp))
                        }
                        IconButton(
                            onClick = {
                                dismissedIds = dismissedIds + rem.id
                                dueBanner = null
                            },
                            modifier = Modifier.size(28.dp),
                        ) {
                            Icon(Icons.Rounded.Close, "Dismiss banner", tint = AmberDark, modifier = Modifier.size(16.dp))
                        }
                    }
                }
            }

            Box(modifier = Modifier.weight(1f)) {
                val appId = selectedAppId
                if (appId != null) {
                    ApplicationDetailScreen(
                        api = api,
                        applicationId = appId,
                        refreshKey = refreshKey,
                        onBack = { selectedAppId = null },
                        onOpenExtractForApp = { id ->
                            extractAppId = id
                            selectedAppId = null
                            activeTab = PlacedTab.Extract
                        },
                        onDataChanged = { refreshKey++ },
                    )
                } else {
                    when (activeTab) {
                        PlacedTab.Dashboard -> DashboardScreen(
                            api = api,
                            settings = settings,
                            refreshKey = refreshKey,
                            onOpenApplication = { selectedAppId = it },
                            onOpenAllApplications = { activeTab = PlacedTab.Applications },
                            onAddApplication = { showAddApp = true },
                            onDataChanged = { refreshKey++ },
                        )
                        PlacedTab.Applications -> ApplicationsScreen(
                            api = api,
                            refreshKey = refreshKey,
                            initialResumeFilter = resumeFilterForApps,
                            onOpenApplication = { selectedAppId = it },
                            onAddApplication = { showAddApp = true },
                            onDataChanged = { refreshKey++ },
                        )
                        PlacedTab.Resumes -> ResumesScreen(
                            api = api,
                            refreshKey = refreshKey,
                            onFilterApplicationsByResume = { rid ->
                                resumeFilterForApps = rid
                                activeTab = PlacedTab.Applications
                            },
                            onDataChanged = { refreshKey++ },
                        )
                        PlacedTab.Extract -> ExtractScreen(
                            api = api,
                            preselectedAppId = extractAppId,
                            onOpenApplication = { selectedAppId = it },
                            onDataChanged = { refreshKey++ },
                        )
                        PlacedTab.Reminders -> RemindersScreen(
                            api = api,
                            refreshKey = refreshKey,
                            onOpenApplication = { selectedAppId = it },
                            onDataChanged = { refreshKey++ },
                        )
                    }
                }
            }
        }
    }

    if (showAddApp) {
        ApplicationFormDialog(
            api = api,
            onDismiss = { showAddApp = false },
            onSaved = {
                showAddApp = false
                refreshKey++
            },
        )
    }
}
