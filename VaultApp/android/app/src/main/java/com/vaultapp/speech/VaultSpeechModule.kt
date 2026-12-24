package com.vaultapp.speech

import android.content.Intent
import android.media.AudioFormat
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.vaultapp.specs.NativeVaultSpeechSpec
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.UiThreadUtil
import java.util.Locale

/**
 * On-device-first speech recognition and spoken read-back. SpeechRecognizer must be used from the
 * main thread, so everything here runs there.
 */
class VaultSpeechModule(context: ReactApplicationContext) : NativeVaultSpeechSpec(context) {

  private val main = Handler(Looper.getMainLooper())
  private var recognizer: SpeechRecognizer? = null
  /** The listener of the session under way; events from any other are out of date. */
  private var listener: Listener? = null

  private val mic = MicFeed()
  /** The recogniser's end of the feed, or null when it opens the microphone itself. */
  private var feed: ParcelFileDescriptor? = null
  /** Set if the recogniser turns out not to accept sound from the app. */
  private var feedRefused = false
  /** Attempts to start the session under way. */
  private var attempts = 0
  /** Set once the on-device recogniser turns out not to have the language. */
  private var onDeviceLacksLanguage = false

  private var tts: TextToSpeech? = null
  private var ttsReady = false
  private var unspoken: Pair<String, String>? = null
  /** The read-back being spoken: its id, and the promise to resolve when it ends. */
  private var utterance = 0
  private var spoken: Promise? = null

  /** Android asks through PermissionsAndroid in JS. */
  override fun requestPermission(promise: Promise) = promise.resolve(true)

  override fun startListening(
      session: Double,
      locale: String,
      phrases: ReadableArray,
      promise: Promise,
  ) {
    val hints = ArrayList(phrases.toArrayList().map { it.toString() })
    UiThreadUtil.runOnUiThread {
      tts?.stop()
      prepareVoice()
      attempts = 0
      if (listen(session, locale, hints)) {
        promise.resolve(null)
      } else {
        promise.reject("unavailable", "Speech recognition is not available")
      }
    }
  }

  private fun listen(session: Double, locale: String, hints: ArrayList<String>): Boolean {
    release()
    val context = reactApplicationContext
    val onDevice =
        !onDeviceLacksLanguage &&
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            SpeechRecognizer.isOnDeviceRecognitionAvailable(context)
    val next =
        when {
          onDevice -> SpeechRecognizer.createOnDeviceSpeechRecognizer(context)
          SpeechRecognizer.isRecognitionAvailable(context) ->
              SpeechRecognizer.createSpeechRecognizer(context)
          else -> return false
        }
    recognizer = next
    val canFeed = onDevice && !feedRefused && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
    if (canFeed && mic.start()) feed = mic.attach() else mic.stop()
    val current = Listener(session, locale, hints, onDevice, feed != null)
    listener = current
    next.setRecognitionListener(current)
    next.startListening(
        Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
          putExtra(
              RecognizerIntent.EXTRA_LANGUAGE_MODEL,
              RecognizerIntent.LANGUAGE_MODEL_FREE_FORM,
          )
          putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
          putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
          putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, hints)
            feed?.let {
              putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE, it)
              putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT, 1)
              putExtra(
                  RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING,
                  AudioFormat.ENCODING_PCM_16BIT,
              )
              putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE, MicFeed.SAMPLE_RATE)
            }
          }
        }
    )
    return true
  }

  override fun stopListening() {
    UiThreadUtil.runOnUiThread { stopMic() }
  }

  /** Ends the session. The microphone stays open, in case another one follows at once. */
  private fun release() {
    main.removeCallbacksAndMessages(null)
    listener = null
    mic.detach()
    recognizer?.destroy()
    recognizer = null
    feed?.close()
    feed = null
  }

  private fun stopMic() {
    release()
    mic.stop()
  }

  override fun speak(text: String, locale: String, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      stopMic()
      finishedSpeaking(utterance)
      utterance++
      spoken = promise
      unspoken = text to locale
      prepareVoice()
      speakNow()
    }
  }

  /** Loading the voice is slow, so it starts with listening, before the first read-back. */
  private fun prepareVoice() {
    if (tts != null) return
    tts =
        TextToSpeech(reactApplicationContext) { status ->
          UiThreadUtil.runOnUiThread {
            ttsReady = status == TextToSpeech.SUCCESS
            if (ttsReady) {
              tts?.setOnUtteranceProgressListener(speechListener)
              speakNow()
            } else {
              // Try again next time rather than staying silent for good.
              tts?.shutdown()
              tts = null
              finishedSpeaking(utterance)
            }
          }
        }
  }

  private fun speakNow() {
    val (text, locale) = unspoken ?: return
    if (!ttsReady) return
    unspoken = null
    tts?.setLanguage(Locale.forLanguageTag(locale))
    val result = tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, utterance.toString())
    if (result != TextToSpeech.SUCCESS) finishedSpeaking(utterance)
  }

  /** Ignores an utterance that a later one has already replaced. */
  private fun finishedSpeaking(id: Int) {
    if (id != utterance) return
    spoken?.resolve(null)
    spoken = null
  }

  /** Called on a speech engine thread. */
  private val speechListener =
      object : UtteranceProgressListener() {
        override fun onStart(utteranceId: String?) = Unit

        override fun onDone(utteranceId: String?) = ended(utteranceId)

        override fun onStop(utteranceId: String?, interrupted: Boolean) = ended(utteranceId)

        @Deprecated("Deprecated in Java")
        override fun onError(utteranceId: String?) = ended(utteranceId)

        override fun onError(utteranceId: String?, errorCode: Int) = ended(utteranceId)

        private fun ended(utteranceId: String?) {
          val id = utteranceId?.toIntOrNull() ?: return
          UiThreadUtil.runOnUiThread { finishedSpeaking(id) }
        }
      }

  override fun stopSpeaking() {
    UiThreadUtil.runOnUiThread {
      unspoken = null
      tts?.stop()
      finishedSpeaking(utterance)
    }
  }

  override fun invalidate() {
    UiThreadUtil.runOnUiThread {
      stopMic()
      tts?.shutdown()
      tts = null
      ttsReady = false
    }
    super.invalidate()
  }

  private inner class Listener(
      private val id: Double,
      private val locale: String,
      private val hints: ArrayList<String>,
      private val onDevice: Boolean,
      private val fed: Boolean,
  ) : RecognitionListener {

    private val isCurrent
      get() = listener === this

    private val startedAt = SystemClock.elapsedRealtime()

    /** What the recogniser did, for `adb logcat -s VaultSpeech`. Never what was said. */
    private fun log(event: String) {
      val ms = SystemClock.elapsedRealtime() - startedAt
      val engine = if (onDevice) "on-device" else "default"
      val sound = if (fed) "loudest ${mic.loudest.toInt()} dB" else "own microphone"
      Log.i("VaultSpeech", "${id.toInt()} $engine +${ms}ms $event, $sound")
    }

    override fun onPartialResults(results: Bundle?) = heard(results, isFinal = false)

    override fun onResults(results: Bundle?) = heard(results, isFinal = true)

    private fun heard(results: Bundle?, isFinal: Boolean) {
      if (!isCurrent) return
      // Best guess first, but it can be blank with real ones behind it.
      val guesses =
          results
              ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
              .orEmpty()
              .filterNot { it.isNullOrBlank() }
              .distinct()
      val text = guesses.firstOrNull().orEmpty()
      log("${if (isFinal) "result" else "partial"}, letters per guess ${guesses.map { it.length }}")
      if (text.isEmpty()) {
        if (isFinal) ended("silence")
        return
      }
      emitOnHeard(
          Arguments.createMap().apply {
            putDouble("session", id)
            putString("text", text)
            putArray("others", Arguments.fromList(guesses.drop(1)))
            putBoolean("isFinal", isFinal)
          }
      )
    }

    override fun onError(error: Int) {
      if (!isCurrent) return
      log("error $error")
      when (error) {
        SpeechRecognizer.ERROR_NO_MATCH,
        SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> ended("silence")
        SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED,
        SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE -> {
          val retry = onDevice
          onDeviceLacksLanguage = true
          if (!retry || !listen(id, locale, hints)) ended("error")
        }
        // For a moment after a session ends by itself, the next one is turned away.
        SpeechRecognizer.ERROR_RECOGNIZER_BUSY,
        SpeechRecognizer.ERROR_SERVER_DISCONNECTED ->
            if (++attempts < MAX_ATTEMPTS) {
              release()
              main.postDelayed(
                  { if (!listen(id, locale, hints)) ended("error") },
                  ATTEMPT_MS,
              )
            } else {
              ended("error")
            }
        SpeechRecognizer.ERROR_AUDIO,
        SpeechRecognizer.ERROR_CLIENT -> {
          if (fed) feedRefused = true
          if (!fed || !listen(id, locale, hints)) ended("error")
        }
        else -> ended("error")
      }
    }

    private fun ended(reason: String) {
      release()
      // Listening normally starts again well before this.
      main.postDelayed({ mic.stop() }, MIC_LINGER_MS)
      emitOnEnded(
          Arguments.createMap().apply {
            putDouble("session", id)
            putString("reason", reason)
          }
      )
    }

    override fun onReadyForSpeech(params: Bundle?) = log("ready")

    override fun onBeginningOfSpeech() = log("speech began")

    override fun onRmsChanged(rmsdB: Float) = Unit

    override fun onBufferReceived(buffer: ByteArray?) = Unit

    override fun onEndOfSpeech() {
      if (!isCurrent) return
      log("speech ended")
      // It hears nothing after this. If no words come of it, finish so the next session can begin.
      if (fed) main.postDelayed({ mic.detach() }, AFTER_SPEECH_MS)
    }

    override fun onEvent(eventType: Int, params: Bundle?) = Unit
  }

  private companion object {
    const val MAX_ATTEMPTS = 12
    const val ATTEMPT_MS = 80L
    const val MIC_LINGER_MS = 1000L
    /** Longer than the pause after which voiceSession.ts acts on the words. */
    const val AFTER_SPEECH_MS = 1000L
  }
}
