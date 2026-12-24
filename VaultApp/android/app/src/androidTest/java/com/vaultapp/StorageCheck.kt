package com.vaultapp

import android.database.sqlite.SQLiteDatabase
import android.os.Bundle
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.facebook.react.ReactApplication
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

/** Needs the build made with -PstorageCheck. See storage-check/README.md. */
@RunWith(AndroidJUnit4::class)
class StorageCheck {
  private val tests = InstrumentationRegistry.getInstrumentation()
  private val app = tests.targetContext.applicationContext

  private fun readResult(): List<String>? =
    runCatching {
        SQLiteDatabase.openDatabase(plain().path, null, SQLiteDatabase.OPEN_READONLY).use { db ->
          db.rawQuery("SELECT * FROM result", null).use { row ->
            if (row.moveToFirst()) List(4) { row.getString(it) } else null
          }
        }
      }
      .getOrNull()

  private fun files() = app.dataDir.walk().filter { it.isFile }.toList()

  private fun plain() = files().first { it.name == "plain.db" }

  private fun File.holds(text: String): Boolean {
    val all = readBytes().toString(Charsets.ISO_8859_1)
    return listOf(Charsets.UTF_8, Charsets.UTF_16LE).any {
      text.toByteArray(it).toString(Charsets.ISO_8859_1) in all
    }
  }

  @Test
  fun nothingIsReadableWithoutTheKey() {
    // Never run against a real vault.
    assumeTrue(app.packageName.endsWith(".check"))
    (app as ReactApplication).reactHost!!.start()
    val end = System.currentTimeMillis() + 60_000
    while (readResult() == null && System.currentTimeMillis() < end) Thread.sleep(200)
    val (result, marker, name, key) = checkNotNull(readResult()) { "The check did not finish" }
    assertTrue(result, result.startsWith("ok"))

    val vault = files().single { it.name == "$name.db" }
    assertTrue(vault.length() > 10_000_000)
    assertFalse(vault.holds("SQLite format 3"))
    assertTrue(plain().holds("SQLite format 3"))

    val readable = files().filter { it.holds(marker) || it.holds(key) }.map { it.name }
    assertEquals(listOf("plain.db"), readable)
    val report = "$result; looked through ${files().size} files: ${files().map { it.name }}"
    tests.sendStatus(0, Bundle().apply { putString("report", report) })
  }
}
