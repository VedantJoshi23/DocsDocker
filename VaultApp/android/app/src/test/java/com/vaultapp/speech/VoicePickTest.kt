package com.vaultapp.speech

import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class VoicePickTest {
  private val india = Locale.forLanguageTag("en-IN")

  private fun voice(
      name: String,
      tag: String = "en-IN",
      quality: Int = 400,
      needsInternet: Boolean = false,
      installed: Boolean = true,
  ) = VoiceOption(name, Locale.forLanguageTag(tag), quality, needsInternet, installed)

  @Test
  fun onlyIndianEnglishThatWorksOfflineIsOffered() {
    val all =
        listOf(
            voice("b-local"),
            voice("b-network", needsInternet = true),
            voice("a-local", installed = false),
            voice("american", tag = "en-US"),
            voice("hindi", tag = "hi-IN"),
        )
    assertEquals(listOf("b-local"), VoicePick.offline(all, india))
  }

  @Test
  fun theOrderIsTheSameOnEveryPhone() {
    val all = listOf(voice("c"), voice("poor", quality = 200), voice("a"), voice("b"))
    val names = listOf("a", "b", "c", "poor")
    assertEquals(names, VoicePick.offline(all, india))
    assertEquals(names, VoicePick.offline(all.reversed(), india))
  }

  @Test
  fun theSecondNameOfAVoiceIsLeftOut() {
    val alias = voice("en-IN-language")
    assertEquals(listOf("a"), VoicePick.offline(listOf(alias, voice("a")), india))
    assertEquals(listOf("en-IN-language"), VoicePick.offline(listOf(alias), india))
  }

  @Test
  fun aVoiceThatIsGoneIsReplaced() {
    assertEquals("b", VoicePick.pick(listOf("a", "b"), "b"))
    assertEquals("a", VoicePick.pick(listOf("a", "b"), "gone"))
    assertEquals("a", VoicePick.pick(listOf("a", "b"), null))
    assertNull(VoicePick.pick(emptyList(), "b"))
  }
}
