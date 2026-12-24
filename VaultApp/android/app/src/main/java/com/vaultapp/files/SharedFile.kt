package com.vaultapp.files

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.ParcelFileDescriptor
import android.os.ProxyFileDescriptorCallback
import android.os.storage.StorageManager
import android.provider.OpenableColumns
import java.io.FileNotFoundException
import java.util.UUID
import kotlin.math.min

/**
 * Hands one document to the app the person chose, straight from memory, so that no unencrypted copy
 * is written. Only the document shared last can be fetched, and only while Vault is running.
 */
class SharedFile : ContentProvider() {
  private class Shared(val id: String, val name: String, val type: String, val bytes: ByteArray)

  private val thread by lazy { Handler(HandlerThread("shared-file").apply { start() }.looper) }

  override fun onCreate() = true

  private fun find(uri: Uri): Shared? = shared?.takeIf { it.id == uri.pathSegments.firstOrNull() }

  override fun getType(uri: Uri): String? = find(uri)?.type

  override fun query(
      uri: Uri,
      projection: Array<out String>?,
      selection: String?,
      selectionArgs: Array<out String>?,
      sortOrder: String?,
  ): Cursor? {
    val file = find(uri) ?: return null
    val columns = projection ?: arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
    return MatrixCursor(columns, 1).apply {
      addRow(
          columns.map {
            when (it) {
              OpenableColumns.DISPLAY_NAME -> file.name
              OpenableColumns.SIZE -> file.bytes.size
              else -> null
            }
          }
      )
    }
  }

  override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
    val file = find(uri)
    if (file == null || mode != "r") throw FileNotFoundException()
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      return openPipeHelper(uri, file.type, null, file.bytes) { out, _, _, _, bytes ->
        ParcelFileDescriptor.AutoCloseOutputStream(out).use { it.write(bytes) }
      }
    }
    val storage = context!!.getSystemService(Context.STORAGE_SERVICE) as StorageManager
    return storage.openProxyFileDescriptor(
        ParcelFileDescriptor.MODE_READ_ONLY,
        object : ProxyFileDescriptorCallback() {
          override fun onGetSize() = file.bytes.size.toLong()

          override fun onRead(offset: Long, size: Int, data: ByteArray): Int {
            val length = min(size.toLong(), file.bytes.size - offset).toInt()
            if (length <= 0) return 0
            file.bytes.copyInto(data, 0, offset.toInt(), offset.toInt() + length)
            return length
          }

          override fun onRelease() = Unit
        },
        thread,
    )
  }

  override fun insert(uri: Uri, values: ContentValues?): Uri? = null

  override fun update(uri: Uri, values: ContentValues?, selection: String?, args: Array<out String>?) = 0

  override fun delete(uri: Uri, selection: String?, args: Array<out String>?) = 0

  companion object {
    @Volatile private var shared: Shared? = null

    fun offer(context: Context, name: String, type: String, bytes: ByteArray): Uri {
      val id = UUID.randomUUID().toString()
      shared = Shared(id, name, type, bytes)
      return Uri.parse("content://${context.packageName}.shared/$id")
    }
  }
}
