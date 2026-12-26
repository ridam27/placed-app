import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

// Reads optional API_BASE_URL from Gradle property (-PAPI_BASE_URL=...) or root ../.env.local.
// Never embeds secrets like MONGODB_URI or GEMINI_API_KEY, and never hardcodes a personal URL in Git.
fun readRootApiBaseUrl(): String {
    val cliProp = project.findProperty("API_BASE_URL")?.toString()?.trim()
    if (!cliProp.isNullOrBlank()) return cliProp.trimEnd('/')

    val envFile = rootProject.file("../.env.local")
    if (!envFile.exists()) return ""
    val props = Properties()
    envFile.inputStream().use { props.load(it) }
    val raw = props.getProperty("API_BASE_URL")?.trim()?.trim('"')?.trim('\'')
    return raw?.trimEnd('/') ?: ""
}

android {
    namespace = "com.placed.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.placed.app"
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

    applicationVariants.all {
        outputs.all {
            val output = this as com.android.build.gradle.internal.api.BaseVariantOutputImpl
            output.outputFileName = "placed-app.apk"
        }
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
