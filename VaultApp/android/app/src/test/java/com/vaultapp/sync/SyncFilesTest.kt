package com.vaultapp.sync

import java.io.DataInputStream
import java.net.InetAddress
import java.net.ServerSocket
import java.net.SocketException
import java.security.GeneralSecurityException
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.concurrent.thread
import org.junit.After
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

class SyncFilesTest {
  private val key = ByteArray(32) { it.toByte() }
  private val plain = "Made-up licence".repeat(100).toByteArray()

  @Test
  fun aFileComesBackOnlyWithItsKeyAndName() {
    val scrambled = Scrambler.scramble(plain, key, "a/1")
    assertArrayEquals(plain, Scrambler.unscramble(scrambled, key, "a/1"))
    assertFalse(String(scrambled, Charsets.ISO_8859_1).contains("licence"))
    // Never the same twice, or the server could tell equal files.
    assertFalse(scrambled.contentEquals(Scrambler.scramble(plain, key, "a/1")))
    val otherKey = key.copyOf().also { it[0] = 9 }
    assertThrows(GeneralSecurityException::class.java) { Scrambler.unscramble(scrambled, otherKey, "a/1") }
    assertThrows(GeneralSecurityException::class.java) { Scrambler.unscramble(scrambled, key, "a/2") }
    for (at in listOf(0, 12, scrambled.size - 1)) {
      val changed = scrambled.copyOf().also { it[at] = (it[at] + 1).toByte() }
      assertThrows(GeneralSecurityException::class.java) { Scrambler.unscramble(changed, key, "a/1") }
    }
    assertThrows(IllegalArgumentException::class.java) { Scrambler.scramble(plain, ByteArray(16), "a/1") }
  }

  @Test
  fun hexIsRead() = assertArrayEquals(byteArrayOf(0, 15, -1), Scrambler.fromHex("000fff"))

  private val stored = ConcurrentHashMap<String, ByteArray>()
  private val asked = CopyOnWriteArrayList<String>()
  private val server = ServerSocket(0, 5, InetAddress.getLoopbackAddress())
  private val files = FileServer("http://127.0.0.1:${server.localPort}", "sb_publishable_x")

  /** As much of Supabase Storage as these tests need. */
  private val serving =
      thread(isDaemon = true) {
        try {
          while (true) {
            server.accept().use { socket ->
              val input = DataInputStream(socket.getInputStream())
              val lines = generateSequence { readLine(input).ifEmpty { null } }.toList()
              val (method, path) = lines.first().split(" ")
              val headers = lines.drop(1).associate { it.substringBefore(":").lowercase() to it.substringAfter(": ") }
              val body = ByteArray(headers["content-length"]?.toInt() ?: 0).also(input::readFully)
              asked += "$method ${headers["authorization"]}"
              val (status, answer) = answer(method, path.substringAfter("/vault/"), body)
              socket.getOutputStream().apply {
                write(
                    ("HTTP/1.1 $status X\r\nContent-Length: ${answer.size}\r\n" +
                            "Location: /elsewhere\r\nConnection: close\r\n\r\n")
                        .toByteArray())
                write(answer)
                flush()
              }
            }
          }
        } catch (_: SocketException) {
          // The test is over.
        }
      }

  private fun readLine(input: DataInputStream) = buildString {
    while (true) {
      val c = input.read().toChar()
      if (c == '\n') break
      if (c != '\r') append(c)
    }
  }

  private fun answer(method: String, name: String, body: ByteArray): Pair<Int, ByteArray> =
      when {
        name == "moved" -> 302 to ByteArray(0)
        method == "GET" ->
            stored[name]?.let { 200 to it } ?: (400 to """{"statusCode":"404","error":"not_found"}""".toByteArray())
        stored.containsKey(name) -> 400 to """{"statusCode":"409","error":"Duplicate"}""".toByteArray()
        else -> 200 to "{}".toByteArray().also { stored[name] = body }
      }

  @After
  fun stop() {
    server.close()
    serving.join(1000)
  }

  @Test
  fun filesAreSentOnceAndFetched() {
    assertEquals(200, files.put("a/1", plain, "session"))
    assertEquals("the real status is found", 409, files.put("a/1", plain, "session"))
    val (status, bytes) = files.get("a/1", "session")
    assertEquals(200, status)
    assertArrayEquals(plain, bytes)
    assertEquals(404 to null, files.get("a/2", "session"))
    assertEquals(setOf("POST Bearer session", "GET Bearer session"), asked.toSet())
  }

  @Test
  fun theSessionDoesNotFollowARedirect() {
    val (status, bytes) = files.get("moved", "session")
    assertEquals(302, status)
    assertNull(bytes)
    assertEquals(1, asked.size)
  }
}
