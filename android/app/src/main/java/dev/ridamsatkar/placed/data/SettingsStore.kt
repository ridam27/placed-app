package dev.ridamsatkar.placed.data

import android.content.Context
import dev.ridamsatkar.placed.BuildConfig

class SettingsStore(context: Context) {
    private val prefs = context.getSharedPreferences("placed_prefs", Context.MODE_PRIVATE)

    fun getBaseUrl(): String {
        val saved = prefs.getString(KEY_BASE_URL, null)?.trim()?.trimEnd('/')
        return if (!saved.isNullOrBlank()) saved else BuildConfig.API_BASE_URL.trimEnd('/')
    }

    fun setBaseUrl(url: String) {
        val cleaned = url.trim().trimEnd('/')
        if (cleaned.isBlank()) {
            prefs.edit().remove(KEY_BASE_URL).apply()
        } else {
            prefs.edit().putString(KEY_BASE_URL, cleaned).apply()
        }
    }

    companion object {
        private const val KEY_BASE_URL = "api_base_url"
    }
}
