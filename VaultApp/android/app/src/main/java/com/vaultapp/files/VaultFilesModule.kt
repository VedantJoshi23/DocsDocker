package com.vaultapp.files

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.provider.OpenableColumns
import android.util.Base64
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ArrayBuffer
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.vaultapp.specs.NativeVaultFilesSpec
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.security.MessageDigest
import java.util.concurrent.Executors

/** Brings documents in and out of Oritra, and draws and reads them. All of it in memory. */
class VaultFilesModule(private val context: ReactApplicationContext) :
    NativeVaultFilesSpec(context), ActivityEventListener {

  private class Refused(val code: String) : Exception(code)

  private val worker = Executors.newSingleThreadExecutor()
  @Volatile private var fetched: ByteArray? = null
  /** Waits for the person to choose a place for a backup, a backup, or a picture of a code. */
  private var choosing: Promise? = null

  init {
    context.addActivityEventListener(this)
    Arrival.onArrived = { emitOnArrived() }
  }

  override fun invalidate() {
    context.removeActivityEventListener(this)
    Arrival.onArrived = null
    fetched = null
    worker.shutdown()
    super.invalidate()
  }

  override fun pick(what: String, promise: Promise) {
    val photos = what == "photo"
    val intent =
        if (photos) {
          pickPicture()
        } else {
          Intent(Intent.ACTION_OPEN_DOCUMENT)
              .addCategory(Intent.CATEGORY_OPENABLE)
              .setType("*/*")
              .putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/pdf", "image/*"))
        }
    try {
      val activity = context.currentActivity ?: throw ActivityNotFoundException()
      activity.startActivityForResult(intent, if (photos) PICK_PHOTO else PICK_FILE)
      promise.resolve(null)
    } catch (e: ActivityNotFoundException) {
      promise.reject("nothing_to_pick_with", e)
    }
  }

  /** Android shows the photos itself, and Oritra gets only the one that is chosen. */
  private fun pickPicture(): Intent =
      PickVisualMedia()
          .createIntent(
              context,
              PickVisualMediaRequest.Builder().setMediaType(PickVisualMedia.ImageOnly).build(),
          )

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    val uri =
        (data?.data ?: data?.clipData?.getItemAt(0)?.uri).takeIf { resultCode == Activity.RESULT_OK }
    if (requestCode == SAVE_BACKUP || requestCode == CHOOSE_BACKUP) {
      val promise = choosing ?: return
      choosing = null
      if (uri == null) return promise.resolve(false)
      return work(promise) {
        if (requestCode == SAVE_BACKUP) putAway(working(BACKUP), uri)
        else copy({ context.contentResolver.openInputStream(uri) }, { working(RESTORE).outputStream() })
        true
      }
    }
    if (requestCode == PICK_CODE) {
      val promise = choosing ?: return
      choosing = null
      if (uri == null) return promise.resolve(null)
      return work(promise) {
        Arguments.createArray().apply { CodePicture.read(context, contents(uri)).forEach(::pushString) }
      }
    }
    if (uri == null) return
    when (requestCode) {
      PICK_PHOTO -> Arrival.offer(activity, uri, "photos on this phone")
      PICK_FILE -> {
        val drive = uri?.authority == "com.google.android.apps.docs.storage"
        Arrival.offer(activity, uri, if (drive) "Google Drive" else "files on this phone")
      }
    }
  }

  override fun onNewIntent(intent: Intent) = Unit // MainActivity passes shares on.

  override fun saveBackup(name: String, promise: Promise) =
      choose(
          Intent(Intent.ACTION_CREATE_DOCUMENT)
              .addCategory(Intent.CATEGORY_OPENABLE)
              .setType("application/octet-stream")
              .putExtra(Intent.EXTRA_TITLE, name),
          SAVE_BACKUP,
          promise,
      )

  override fun chooseBackup(promise: Promise) =
      choose(
          Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),
          CHOOSE_BACKUP,
          promise,
      )

  override fun pickCode(promise: Promise) = choose(pickPicture(), PICK_CODE, promise)

  private fun choose(intent: Intent, code: Int, promise: Promise) {
    choosing?.resolve(null)
    choosing = promise
    try {
      val activity = context.currentActivity ?: throw ActivityNotFoundException()
      activity.startActivityForResult(intent, code)
    } catch (e: ActivityNotFoundException) {
      choosing = null
      promise.reject("nothing_to_pick_with", e)
    }
  }

  override fun dropBackups() {
    for (name in listOf(BACKUP, RESTORE)) {
      for (end in listOf("", "-journal", "-wal", "-shm")) working(name + end).delete()
    }
  }

  override fun hasVault(): Boolean =
      working(BACKUP).parentFile?.list().orEmpty().any { it.startsWith("vault-") && it.endsWith(".db") }

  /** The working copies are next to the vault, where src/storage/backup.ts writes them. */
  private fun working(name: String): File = context.getDatabasePath(name)

  private fun putAway(from: File, to: Uri) {
    val files = context.contentResolver
    copy({ from.inputStream() }, { files.openOutputStream(to, "wt") })
    if (seal { from.inputStream() } != seal { files.openInputStream(to) }) throw IOException()
  }

  private fun copy(from: () -> InputStream?, to: () -> OutputStream?) {
    val input = from() ?: throw IOException()
    input.use { i -> (to() ?: throw IOException()).use { i.copyTo(it) } }
  }

  private fun seal(open: () -> InputStream?): String {
    val hash = MessageDigest.getInstance("SHA-256")
    val out = object : OutputStream() {
      override fun write(b: Int) = hash.update(b.toByte())
      override fun write(b: ByteArray, off: Int, len: Int) = hash.update(b, off, len)
    }
    copy(open, { out })
    return Base64.encodeToString(hash.digest(), Base64.NO_WRAP)
  }

  override fun fetch(promise: Promise) =
      work(promise) {
        val file = Arrival.waiting ?: return@work null
        fetched = contents(file.uri)
        Arguments.createMap().apply {
          putString("name", nameOf(file.uri))
          putString("from", file.from)
        }
      }

  override fun fetched(): ArrayBuffer {
    val bytes = checkNotNull(fetched) { "Nothing was fetched" }
    fetched = null
    return ArrayBuffer.arrayBufferWithCopiedBytes(bytes)
  }

  override fun forget() {
    Arrival.forget()
    fetched = null
  }

  override fun page(file: ArrayBuffer, password: String, index: Double, width: Double, promise: Promise) {
    val bytes = file.copy()
    work(promise) {
      val document = Document(context, bytes, password)
      val page = document.page(index.toInt(), width.toInt())
      val jpeg = ByteArrayOutputStream()
      page.picture.compress(Bitmap.CompressFormat.JPEG, 85, jpeg)
      Arguments.createMap().apply {
        putString("type", if (document.isPdf) "pdf" else "picture")
        putInt("count", page.count)
        putInt("width", page.picture.width)
        putInt("height", page.picture.height)
        putString("uri", "data:image/jpeg;base64," + Base64.encodeToString(jpeg.toByteArray(), Base64.NO_WRAP))
      }
    }
  }

  override fun details(file: ArrayBuffer, password: String, promise: Promise) {
    val bytes = file.copy()
    work(promise) {
      val found = DetailReader.read(Document(context, bytes, password).text())
      Arguments.createMap().apply {
        putString("kind", found.kind?.name)
        putString("number", found.number)
        putString("expiry", found.expiry?.toString())
        putBoolean("neverExpires", found.neverExpires)
      }
    }
  }

  override fun share(file: ArrayBuffer, name: String, promise: Promise) {
    val bytes = file.copy()
    work(promise) {
      val pdf = Document.isPdf(bytes)
      val type = if (pdf) "application/pdf" else Document.pictureType(bytes)
      send(name, type, bytes)
    }
  }

  override fun shareCode(rows: ReadableArray, words: String, name: String, promise: Promise) {
    val squares = List(rows.size()) { rows.getString(it).orEmpty() }
    work(promise) {
      val png = ByteArrayOutputStream()
      CodePicture.draw(squares, words).compress(Bitmap.CompressFormat.PNG, 100, png)
      send(name, "image/png", png.toByteArray())
    }
  }

  /** The phone's share menu. */
  private fun send(name: String, type: String, bytes: ByteArray): Any? {
    val uri = SharedFile.offer(context, name, type, bytes)
    val send =
        Intent(Intent.ACTION_SEND)
            .setType(type)
            .putExtra(Intent.EXTRA_STREAM, uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    send.clipData = ClipData.newRawUri(name, uri)
    val activity = context.currentActivity ?: throw Refused("closed")
    activity.startActivity(Intent.createChooser(send, null))
    return null
  }

  private fun ArrayBuffer.copy(): ByteArray {
    val from = bytes.duplicate().apply { clear() }
    return ByteArray(from.remaining()).also(from::get)
  }

  /** Runs [job] on the worker thread. Failures reach JS as a short code, never with file contents. */
  private fun work(promise: Promise, job: () -> Any?) {
    worker.execute {
      try {
        promise.resolve(job())
      } catch (e: Throwable) {
        val code =
            when (e) {
              is Refused -> e.code
              is LockedPdf -> "locked"
              is OutOfMemoryError -> "too_big"
              else -> "unreadable"
            }
        promise.reject(code, code)
      }
    }
  }

  private fun contents(uri: Uri): ByteArray {
    val input = context.contentResolver.openInputStream(uri) ?: throw IOException()
    input.use { from ->
      val out = ByteArrayOutputStream()
      val part = ByteArray(64 * 1024)
      while (true) {
        val n = from.read(part)
        if (n < 0) return out.toByteArray()
        if (out.size() + n > MAX_BYTES) throw Refused("too_big")
        out.write(part, 0, n)
      }
    }
  }

  private fun nameOf(uri: Uri): String? =
      runCatching {
            context.contentResolver
                .query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
                ?.use { if (it.moveToFirst()) it.getString(0) else null }
          }
          .getOrNull()

  private companion object {
    const val PICK_PHOTO = 7101
    const val PICK_FILE = 7102
    const val SAVE_BACKUP = 7103
    const val CHOOSE_BACKUP = 7104
    const val PICK_CODE = 7105
    const val BACKUP = "backup.tmp"
    const val RESTORE = "restore.tmp"
    const val MAX_BYTES = 20 * 1024 * 1024
  }
}
