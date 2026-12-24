package com.vaultapp.help

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FixTest {
  private fun fix(accuracy: Float, atSeconds: Long) = Fix(23.0, 72.0, accuracy, atSeconds * 1000)

  @Test
  fun anyPositionIsBetterThanNone() = assertTrue(isBetter(fix(3000f, 0), null))

  @Test
  fun aRoughPositionDoesNotReplaceAFreshExactOne() =
      assertFalse(isBetter(fix(800f, 10), fix(8f, 0)))

  @Test
  fun butItReplacesAnOldOne() = assertTrue(isBetter(fix(800f, 60), fix(8f, 0)))

  @Test
  fun aNewExactPositionReplacesTheLast() = assertTrue(isBetter(fix(10f, 2), fix(8f, 0)))

  @Test
  fun anEarlierMeasurementNeverReplacesALaterOne() =
      assertFalse(isBetter(fix(5f, 0), fix(8f, 10)))
}
