import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

// Reads optional API_BASE_URL from root ../.env.local (never embeds secrets like MONGODB_URI or GEMINI_API_KEY)
fun readRootApiBaseUrl(): String {
    val defaultUrl = "https://placed.ridamsatkar.dev"
    val envFile = rootProject.file("../.env.local")
    if (!envFile.exists()) return defaultUrl
    val props = Properties()
    envFile.inputStream().use { props.load(it) }
    val raw = props.getProperty("API_BASE_URL")?.trim()?.trim('"')?.trim('\'')
    return if (!raw.isNullOrBlank()) raw.trimEnd('/') else defaultUrl
}

android {
    namespace = "dev.ridamsatkar.placed"
    compileSdk = 36

    defaultConfig {
        applicationId = "dev.ridamsatkar.placed"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"

        buildConfigField("String", "API_BASE_URL", "\"${readRootApiBaseUrl()}\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2025.04.01")
    implementation(composeBom)

    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.activity:activity-compose:1.10.1")

    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")

    debugImplementation("androidx.compose.ui:ui-tooling")
}
