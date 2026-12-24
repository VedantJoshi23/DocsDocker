plugins { id("com.android.application") }

android {
    namespace = "com.vaultchecks"
    compileSdk = 37
    ndkVersion = "28.2.13676358"
    defaultConfig {
        applicationId = "com.vaultchecks"
        minSdk = 33
        targetSdk = 37
        versionCode = 1
        versionName = "1"
        ndk { abiFilters += "arm64-v8a" }
    }
    // The route planner reads this file in place, so it must not be squeezed.
    androidResources { noCompress += "tar" }
}

dependencies {
    implementation("com.google.mlkit:text-recognition:16.0.1")
    implementation("com.google.mlkit:text-recognition-devanagari:16.0.1")
    implementation("com.tom-roush:pdfbox-android:2.0.27.0")
    implementation("io.github.rallista:valhalla-mobile:0.6.6")
    testImplementation("junit:junit:4.13.2")
}
