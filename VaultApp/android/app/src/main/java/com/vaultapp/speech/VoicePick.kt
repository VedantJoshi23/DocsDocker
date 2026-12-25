package com.vaultapp.speech

import java.util.Locale

/** What the choice of a voice depends on. */
data class VoiceOption(
    val name: String,
    val locale: Locale,
    val quality: Int,
    val needsInternet: Boolean,
    val installed: Boolean,
)

/** The voices Oritra may speak with, and which one it takes. */
object VoicePick {
  /**
   * Those that speak this language without the internet, always in the same order, so that
   * "Voice 1" is the same one on every phone. What Oritra says can give away where the person is,
   * so a voice that works over the internet is never offered.
   */
  fun offline(all: Collection<VoiceOption>, wanted: Locale): List<String> {
    val fits =
        all.filter {
          it.locale.language == wanted.language &&
              it.locale.country == wanted.country &&
              it.installed &&
              !it.needsInternet
        }
    // "en-IN-language" is only another name for whichever voice Google prefers at the moment.
    val named = fits.filterNot { it.name.endsWith("-language") }
    return named
        .ifEmpty { fits }
        .sortedWith(compareByDescending<VoiceOption> { it.quality }.thenBy { it.name })
        .map { it.name }
        .distinct()
  }

  /** The chosen one, or the first if it is not on this phone. */
  fun pick(names: List<String>, chosen: String?): String? =
      chosen.takeIf { it in names } ?: names.firstOrNull()
}
