package com.vaultapp.sync

import com.facebook.react.bridge.ArrayBuffer
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import com.vaultapp.BuildConfig
import com.vaultapp.specs.NativeVaultSyncSpec
import java.io.IOException
import java.security.GeneralSecurityException
import java.util.concurrent.Executors

class VaultSyncModule(context: ReactApplicationContext) : NativeVaultSyncSpec(context) {
  private val worker = Executors.newSingleThreadExecutor()
  private val files = FileServer(BuildConfig.SERVER_URL, BuildConfig.SERVER_KEY)
  @Volatile private var received: ByteArray? = null

  override fun server(): WritableMap =
      Arguments.createMap().apply {
        putString("url", BuildConfig.SERVER_URL)
        putString("key", BuildConfig.SERVER_KEY)
      }

  override fun send(file: ArrayBuffer, fileKey: String, path: String, session: String, promise: Promise) {
    val from = file.bytes.duplicate().apply { clear() }
    val plain = ByteArray(from.remaining()).also(from::get)
    work(promise) { files.put(path, Scrambler.scramble(plain, Scrambler.fromHex(fileKey), path), session) }
  }

  override fun receive(path: String, fileKey: String, session: String, promise: Promise) {
    received = null
    work(promise) {
      val (status, scrambled) = files.get(path, session)
      received = scrambled?.let { Scrambler.unscramble(it, Scrambler.fromHex(fileKey), path) }
      status
    }
  }

  override fun received(): ArrayBuffer {
    val bytes = checkNotNull(received) { "Nothing was received" }
    received = null
    return ArrayBuffer.arrayBufferWithCopiedBytes(bytes)
  }

  override fun signKey(secret: String): String = Signer.signKey(Scrambler.fromHex(secret)).hex()

  override fun sign(secret: String, text: String): String =
      Signer.sign(Scrambler.fromHex(secret), text.toByteArray()).hex()

  override fun isSigned(key: String, text: String, signature: String): Boolean =
      runCatching { Signer.isSigned(Scrambler.fromHex(key), text.toByteArray(), Scrambler.fromHex(signature)) }
          .getOrDefault(false)

  override fun boxKey(secret: String): String = Signer.boxKey(Scrambler.fromHex(secret)).hex()

  override fun agree(secret: String, key: String): String =
      Signer.agree(Scrambler.fromHex(secret), Scrambler.fromHex(key)).hex()

  /** Google Play services shows the camera, so Oritra needs no permission for it. */
  override fun scan(promise: Promise) {
    val options = GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).enableAutoZoom().build()
    GmsBarcodeScanning.getClient(reactApplicationContext, options)
        .startScan()
        .addOnSuccessListener { promise.resolve(it.rawValue) }
        .addOnCanceledListener { promise.resolve(null) }
        .addOnFailureListener { promise.reject("no_scanner", "no_scanner") }
  }

  private fun ByteArray.hex() = joinToString("") { "%02x".format(it) }

  override fun invalidate() {
    received = null
    worker.shutdown()
    super.invalidate()
  }

  /** Failures reach JS as a short code, never with addresses or contents. */
  private fun work(promise: Promise, job: () -> Int) {
    worker.execute {
      try {
        promise.resolve(job())
      } catch (_: IOException) {
        promise.reject("offline", "offline")
      } catch (_: GeneralSecurityException) {
        promise.reject("damaged", "damaged")
      } catch (_: Throwable) {
        promise.reject("failed", "failed")
      }
    }
  }
}
