package com.vaultapp.speech

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.ParcelFileDescriptor
import java.io.IOException
import kotlin.math.log10
import kotlin.math.sqrt

/**
 * Reads the microphone and streams it to the recogniser through a pipe.
 *
 * On some phones the on-device recogniser hears almost nothing when it opens the microphone itself,
 * yet works when it is given the sound. This also lets a new session start with the last moments of
 * sound, so that words spoken while the recogniser restarts are not lost.
 */
class MicFeed {

  /** One recogniser session's end of the feed. */
  private class Sink(val stream: ParcelFileDescriptor.AutoCloseOutputStream) {
    /** Touched only by the microphone thread. */
    var replayed = false
  }

  private class Mic(val record: AudioRecord) {
    @Volatile var open = true
  }

  private var mic: Mic? = null
  @Volatile private var sink: Sink? = null
  /** Loudest moment since the last [attach], in dB below full scale. */
  @Volatile
  var loudest = SILENT
    private set

  /** The app only listens once the permission has been given. */
  @SuppressLint("MissingPermission")
  fun start(): Boolean {
    if (mic != null) return true
    val size =
        AudioRecord.getMinBufferSize(
            SAMPLE_RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
        )
    if (size <= 0) return false
    val record =
        try {
          AudioRecord(
              MediaRecorder.AudioSource.VOICE_RECOGNITION,
              SAMPLE_RATE,
              AudioFormat.CHANNEL_IN_MONO,
              AudioFormat.ENCODING_PCM_16BIT,
              maxOf(size, CHUNK * 4),
          )
        } catch (e: RuntimeException) {
          return false
        }
    try {
      if (record.state == AudioRecord.STATE_INITIALIZED) record.startRecording()
    } catch (e: IllegalStateException) {
      // Reported just below.
    }
    if (record.recordingState != AudioRecord.RECORDSTATE_RECORDING) {
      record.release()
      return false
    }
    val next = Mic(record)
    mic = next
    Thread({ pump(next) }, "VaultMic").start()
    return true
  }

  fun stop() {
    mic?.open = false
    mic = null
    detach()
  }

  /** Streams to a new session; the caller closes the returned end when the session is over. */
  fun attach(): ParcelFileDescriptor {
    detach()
    val (read, write) = ParcelFileDescriptor.createPipe()
    loudest = SILENT
    sink = Sink(ParcelFileDescriptor.AutoCloseOutputStream(write))
    return read
  }

  /** Tells the recogniser that there is no more sound. */
  fun detach() {
    val old = sink ?: return
    sink = null
    close(old)
  }

  private fun close(old: Sink) {
    try {
      old.stream.close()
    } catch (e: IOException) {
      // Already closed from the other side.
    }
  }

  private fun pump(mic: Mic) {
    val recent = ArrayDeque<ByteArray>()
    while (mic.open) {
      val chunk = ByteArray(CHUNK)
      val count = mic.record.read(chunk, 0, CHUNK)
      if (count <= 0) break
      val sound = if (count == CHUNK) chunk else chunk.copyOf(count)
      loudest = maxOf(loudest, level(sound))
      recent.addLast(sound)
      if (recent.size > REPLAY_CHUNKS) recent.removeFirst()

      val target = sink ?: continue
      try {
        if (target.replayed) {
          target.stream.write(sound)
        } else {
          target.replayed = true
          recent.forEach { target.stream.write(it) }
        }
      } catch (e: IOException) {
        // The recogniser has finished with this session.
        if (sink === target) sink = null
        close(target)
      }
    }
    mic.record.release()
  }

  private fun level(sound: ByteArray): Float {
    var sum = 0.0
    for (i in 0 until sound.size - 1 step 2) {
      val sample = (sound[i + 1].toInt() shl 8) or (sound[i].toInt() and 0xff)
      sum += sample.toDouble() * sample
    }
    val rms = sqrt(sum / maxOf(1, sound.size / 2))
    return if (rms < 1) SILENT else (20 * log10(rms / 32768)).toFloat()
  }

  companion object {
    const val SAMPLE_RATE = 16000
    const val SILENT = -96f
    /** A tenth of a second of 16-bit sound. */
    private const val CHUNK = SAMPLE_RATE / 10 * 2
    private const val REPLAY_CHUNKS = 15
  }
}
