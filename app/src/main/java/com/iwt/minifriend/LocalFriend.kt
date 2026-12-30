package com.iwt.minifriend

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.google.ai.edge.litertlm.*
import org.json.JSONObject
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

/** All inference goes through the on-device LiteRT engine. No HTTP client. */
class LocalFriend(private val activity: Activity, private val web: WebView) {
    companion object {
        const val PICK_MODEL = 624
        private const val MIC = 625
        private const val MODEL_URL = "https://huggingface.co/litert-community/Gemma3-1B-IT/tree/main"
        private const val QWEN_URL = "https://huggingface.co/litert-community/Qwen3-0.6B/blob/main/Qwen3-0.6B.litertlm"
    }
    private val worker = Executors.newSingleThreadExecutor()
    private val busy = AtomicBoolean(false)
    private val model = File(activity.filesDir, "friend.litertlm")
    private var engine: Engine? = null // worker thread only
    @Volatile private var closed = false
    private var recognizer: SpeechRecognizer? = null
    private var listening = false
    private var tts: TextToSpeech? = null
    private var ttsReady = false

    init {
        tts = TextToSpeech(activity) { status ->
            activity.runOnUiThread { if (!closed) ttsReady = status == TextToSpeech.SUCCESS }
        }
    }

    private fun emit(event: String, data: JSONObject = JSONObject()) {
        val payload = data.put("event", event).toString()
        activity.runOnUiThread {
            if (!closed) web.evaluateJavascript("window.localFriendEvent && window.localFriendEvent(" + payload + ")", null)
        }
    }
    private fun fail(message: String, request: String = "") {
        emit("error", JSONObject().put("message", message).put("request", request))
    }
    @JavascriptInterface fun modelReady(): Boolean = model.isFile && model.length() > 1024 * 1024
    @JavascriptInterface fun isBusy(): Boolean = busy.get()

    @JavascriptInterface fun modelPage(alternative: Boolean) {
        activity.runOnUiThread {
            try { activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(if (alternative) QWEN_URL else MODEL_URL))) }
            catch (_: Exception) { fail("Не удалось открыть браузер.") }
        }
    }

    @JavascriptInterface fun pickModel() {
        activity.runOnUiThread {
            if (busy.get()) { fail("Дождись завершения текущей операции."); return@runOnUiThread }
            try {
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    type = "*/*"; addCategory(Intent.CATEGORY_OPENABLE)
                }
                activity.startActivityForResult(intent, PICK_MODEL)
            } catch (_: Exception) { fail("Не удалось открыть выбор файла.") }
        }
    }

    fun onModelPicked(result: Int, data: Intent?) {
        val uri = data?.data
        if (result != Activity.RESULT_OK || uri == null || closed) return
        if (!busy.compareAndSet(false, true)) { fail("Движок занят."); return }
        emit("importing")
        worker.execute {
            val tmp = File(activity.filesDir, "friend-import.tmp")
            try {
                activity.contentResolver.openInputStream(uri).use { input ->
                    requireNotNull(input) { "Не удалось открыть файл" }
                    tmp.outputStream().use { out ->
                        val buffer = ByteArray(1024 * 1024)
                        var total = 0L
                        while (true) {
                            if (closed) throw IllegalStateException("Отменено")
                            val n = input.read(buffer)
                            if (n < 0) break
                            total += n
                            require(total <= 4L * 1024 * 1024 * 1024) { "Файл больше 4 ГБ" }
                            out.write(buffer, 0, n)
                        }
                        require(total > 1024 * 1024) { "Файл слишком маленький для модели" }
                    }
                }
                engine?.close()
                engine = null
                Files.move(tmp.toPath(), model.toPath(), StandardCopyOption.REPLACE_EXISTING)
                busy.set(false)
                emit("model", JSONObject().put("message","Файл импортирован. Модель загрузится при первом сообщении."))
            } catch (e: Exception) {
                busy.set(false)
                fail("Не удалось импортировать модель: " + (e.message ?: "ошибка"))
            } finally { tmp.delete(); busy.set(false) }
        }
    }

    @JavascriptInterface fun ask(raw: String) {
        val input = try { JSONObject(raw) } catch (_: Exception) { fail("Неверный запрос."); return }
        val request = input.optString("request").take(100)
        if (!modelReady()) { fail("Сначала выбери файл модели .litertlm.", request); return }
        if (!busy.compareAndSet(false, true)) { fail("Друг ещё думает.", request); return }
        worker.execute {
            try {
                val current = input.optString("text").trim().take(500)
                require(current.isNotBlank()) { "Пустое сообщение" }
                val system = input.optString("system").take(1000)
                val history = input.optJSONArray("history")
                val initial = mutableListOf<Message>()
                if (history != null) {
                    for (i in maxOf(0, history.length() - 6) until history.length()) {
                        val item = history.optJSONObject(i) ?: continue
                        val body = item.optString("text").takeLast(260)
                        if (body.isBlank()) continue
                        if (item.optString("role") == "user") initial.add(Message.user(body))
                        else if (item.optString("role") == "assistant") initial.add(Message.model(body))
                    }
                }
                if (engine == null) {
                    val candidate = Engine(EngineConfig(
                        modelPath = model.absolutePath,
                        backend = Backend.CPU(threadCount = 4),
                        maxNumTokens = 3072,
                        cacheDir = activity.cacheDir.absolutePath
                    ))
                    try { candidate.initialize(); engine = candidate }
                    catch (e: Throwable) { runCatching { candidate.close() }; throw e }
                }
                val config = ConversationConfig(
                    systemInstruction = Contents.of(system),
                    initialMessages = initial,
                    samplerConfig = SamplerConfig(topK = 40, topP = 0.9, temperature = 0.8),
                    maxOutputToken = 240,
                    thinkingConfig = ThinkingConfig(enableThinking = false)
                )
                val answer = engine!!.createConversation(config).use { conversation ->
                    conversation.sendMessage(current).toString().trim()
                }
                require(answer.isNotEmpty()) { "Модель вернула пустой ответ" }
                busy.set(false)
                emit("answer", JSONObject().put("request", request).put("text", answer.take(3000)))
            } catch (e: Throwable) {
                runCatching { engine?.close() }
                engine = null
                busy.set(false)
                fail("Локальная модель не ответила: " + (e.message ?: e.javaClass.simpleName), request)
            } finally { busy.set(false) }
        }
    }

    @JavascriptInterface fun speak(text: String, pitch: Float, speed: Float) {
        activity.runOnUiThread {
            val voice = tts
            if (voice == null || !ttsReady) { fail("Синтез речи ещё не готов."); return@runOnUiThread }
            val russian = voice.voices?.filter { it.locale.language == "ru" && !it.isNetworkConnectionRequired }
                ?.maxByOrNull { it.quality }
            if (russian == null) { fail("Установи русский офлайн-голос в настройках Android."); return@runOnUiThread }
            voice.setVoice(russian)
            voice.setPitch(pitch.coerceIn(0.7f, 1.4f))
            voice.setSpeechRate(speed.coerceIn(0.7f, 1.4f))
            if (voice.speak(text.take(3000), TextToSpeech.QUEUE_FLUSH, null, "mf-reply") == TextToSpeech.ERROR)
                fail("Не удалось озвучить ответ.")
        }
    }
    @JavascriptInterface fun stopSpeaking() { activity.runOnUiThread { tts?.stop() } }

    @JavascriptInterface fun listen() {
        activity.runOnUiThread {
            if (Build.VERSION.SDK_INT < 31 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(activity)) {
                fail("Офлайн-распознавание недоступно на этом телефоне. Используй текст или установи языковые пакеты.")
                return@runOnUiThread
            }
            if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                activity.requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), MIC)
            } else startListening()
        }
    }
    fun onPermission(request: Int, results: IntArray) {
        if (request != MIC) return
        if (results.firstOrNull() == PackageManager.PERMISSION_GRANTED) startListening()
        else fail("Без разрешения микрофона голосовой ввод недоступен.")
    }

    private fun startListening() {
        if (closed || listening || Build.VERSION.SDK_INT < 31) return
        tts?.stop()
        try {
            recognizer?.destroy()
            val r = SpeechRecognizer.createOnDeviceSpeechRecognizer(activity)
            recognizer = r
            r.setRecognitionListener(object: RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) { emit("listening") }
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
                override fun onError(error: Int) {
                    listening = false; emit("listenEnd")
                    fail("Офлайн-распознавание не удалось (код " + error + "). Проверь русский языковой пакет.")
                }
                override fun onResults(results: Bundle?) {
                    listening = false
                    val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
                    emit("listenEnd")
                    if (!text.isNullOrBlank()) emit("transcript", JSONObject().put("text",text.take(500)))
                }
            })
            listening = true
            r.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ru-RU")
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
            })
        } catch (_: Exception) { listening = false; emit("listenEnd"); fail("Микрофон недоступен.") }
    }

    fun close() {
        closed = true
        recognizer?.destroy()
        tts?.stop(); tts?.shutdown()
        worker.execute { runCatching { engine?.close() }; engine = null }
        worker.shutdown()
    }
}
