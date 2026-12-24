package com.vaultapp.sync

import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/** The folder for scrambled files in Supabase. */
class FileServer(private val url: String, private val key: String) {

  /** The server's status. 200 if the file is there now. */
  fun put(path: String, scrambled: ByteArray, session: String): Int =
      ask("POST", "object/vault/$path", session) {
        doOutput = true
        setRequestProperty("Content-Type", "application/octet-stream")
        setFixedLengthStreamingMode(scrambled.size)
        outputStream.use { it.write(scrambled) }
        status()
      }

  /** The status, and the file if it is 200. */
  fun get(path: String, session: String): Pair<Int, ByteArray?> =
      ask("GET", "object/authenticated/vault/$path", session) {
        status().let { it to if (it == 200) readAll() else null }
      }

  /** Supabase answers many errors with 400 and puts the real status into the text. */
  private fun HttpURLConnection.status(): Int {
    if (responseCode != 400) return responseCode
    val text = errorStream?.bufferedReader()?.use { it.readText() }.orEmpty()
    return Regex(""""statusCode"\s*:\s*"?(\d{3})""").find(text)?.groupValues?.get(1)?.toInt() ?: 400
  }

  private fun HttpURLConnection.readAll(): ByteArray {
    val out = ByteArrayOutputStream()
    val part = ByteArray(64 * 1024)
    inputStream.use {
      while (true) {
        val n = it.read(part)
        if (n < 0) return out.toByteArray()
        out.write(part, 0, n)
        if (out.size() > MAX_BYTES) throw IOException("Too big")
      }
    }
  }

  private fun <T> ask(method: String, path: String, session: String, use: HttpURLConnection.() -> T): T {
    val connection = URL("$url/storage/v1/$path").openConnection() as HttpURLConnection
    return try {
      connection.requestMethod = method
      connection.connectTimeout = 20_000
      connection.readTimeout = 60_000
      // The session must not follow a redirect to another place.
      connection.instanceFollowRedirects = false
      connection.useCaches = false
      connection.setRequestProperty("apikey", key)
      connection.setRequestProperty("Authorization", "Bearer $session")
      connection.use()
    } finally {
      connection.disconnect()
    }
  }

  private companion object {
    const val MAX_BYTES = 25 * 1024 * 1024
  }
}
