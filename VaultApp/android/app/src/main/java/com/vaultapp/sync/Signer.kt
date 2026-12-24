package com.vaultapp.sync

import org.bouncycastle.math.ec.rfc7748.X25519
import org.bouncycastle.math.ec.rfc8032.Ed25519

/**
 * Signatures (Ed25519) and the key two people share (X25519), from Bouncy Castle.
 * Android itself only has them from version 13 on.
 */
object Signer {
  private const val KEY = 32

  fun signKey(secret: ByteArray): ByteArray =
      ByteArray(KEY).also { Ed25519.generatePublicKey(checked(secret), 0, it, 0) }

  fun sign(secret: ByteArray, text: ByteArray): ByteArray =
      ByteArray(Ed25519.SIGNATURE_SIZE).also { Ed25519.sign(checked(secret), 0, text, 0, text.size, it, 0) }

  /** False for anything that is not a signature of this text by this key. */
  fun isSigned(key: ByteArray, text: ByteArray, signature: ByteArray): Boolean =
      key.size == KEY &&
          signature.size == Ed25519.SIGNATURE_SIZE &&
          Ed25519.verify(signature, 0, key, 0, text, 0, text.size)

  fun boxKey(secret: ByteArray): ByteArray =
      ByteArray(KEY).also { X25519.scalarMultBase(checked(secret), 0, it, 0) }

  /** The same for both sides. Refuses keys that would give the same to everybody. */
  fun agree(secret: ByteArray, key: ByteArray): ByteArray =
      ByteArray(KEY).also {
        require(X25519.calculateAgreement(checked(secret), 0, checked(key), 0, it, 0)) { "Not a key" }
      }

  private fun checked(key: ByteArray) = key.also { require(it.size == KEY) { "Not a key" } }
}
