package com.vaultapp.sync

import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/** AES-256-GCM as Android provides it. The result starts with 12 random bytes. */
object Scrambler {
  private const val NONCE = 12
  private const val SEAL_BITS = 128

  /** [name] is sealed in, so that one file cannot be passed off as another. */
  fun scramble(plain: ByteArray, key: ByteArray, name: String): ByteArray {
    val nonce = ByteArray(NONCE).also(SecureRandom()::nextBytes)
    return nonce + cipher(Cipher.ENCRYPT_MODE, key, nonce, name).doFinal(plain)
  }

  /** Throws if a single bit is different, or the key or name is another one. */
  fun unscramble(scrambled: ByteArray, key: ByteArray, name: String): ByteArray {
    require(scrambled.size > NONCE) { "Too short" }
    val nonce = scrambled.copyOf(NONCE)
    return cipher(Cipher.DECRYPT_MODE, key, nonce, name).doFinal(scrambled, NONCE, scrambled.size - NONCE)
  }

  private fun cipher(mode: Int, key: ByteArray, nonce: ByteArray, name: String): Cipher {
    require(key.size == 32) { "Not a key" }
    return Cipher.getInstance("AES/GCM/NoPadding").apply {
      init(mode, SecretKeySpec(key, "AES"), GCMParameterSpec(SEAL_BITS, nonce))
      updateAAD(name.toByteArray())
    }
  }

  fun fromHex(text: String): ByteArray {
    require(text.length % 2 == 0) { "Not hex" }
    return ByteArray(text.length / 2) { text.substring(2 * it, 2 * it + 2).toInt(16).toByte() }
  }
}
