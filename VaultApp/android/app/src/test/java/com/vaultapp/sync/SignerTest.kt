package com.vaultapp.sync

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class SignerTest {
  private fun hex(text: String) = Scrambler.fromHex(text)

  /** The second example in RFC 8032, 7.1. */
  @Test
  fun signaturesFollowTheStandard() {
    val secret = hex("4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb")
    val key = hex("3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c")
    val signature =
        hex(
            "92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da" +
                "085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00")
    val text = byteArrayOf(0x72)
    assertArrayEquals(key, Signer.signKey(secret))
    assertArrayEquals(signature, Signer.sign(secret, text))
    assertTrue(Signer.isSigned(key, text, signature))
    assertFalse(Signer.isSigned(key, byteArrayOf(0x73), signature))
    assertFalse(Signer.isSigned(Signer.signKey(ByteArray(32)), text, signature))
    assertFalse(Signer.isSigned(key, text, signature.copyOf().also { it[5] = 0 }))
    assertFalse(Signer.isSigned(key, text, ByteArray(3)))
  }

  /** The example in RFC 7748, 6.1. */
  @Test
  fun bothSidesGetTheSameKey() {
    val alice = hex("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a")
    val bob = hex("5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb")
    val shared = hex("4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742")
    assertArrayEquals(shared, Signer.agree(alice, Signer.boxKey(bob)))
    assertArrayEquals(shared, Signer.agree(bob, Signer.boxKey(alice)))
    assertEquals(32, shared.size)
    assertThrows(IllegalArgumentException::class.java) { Signer.agree(alice, ByteArray(32)) }
  }
}
