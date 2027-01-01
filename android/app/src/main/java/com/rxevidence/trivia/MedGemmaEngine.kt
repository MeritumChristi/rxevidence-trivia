package com.rxevidence.trivia

import android.app.ActivityManager
import android.content.Context
import com.google.ai.edge.litertlm.Backend
import com.google.ai.edge.litertlm.Conversation
import com.google.ai.edge.litertlm.ConversationConfig
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import com.google.ai.edge.litertlm.LiteRtLmJniException
import java.io.File
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException
import kotlin.math.ceil

/**
 * Runs MedGemma on the device through LiteRT-LM.
 *
 * One background thread owns every Engine and Conversation call, so nothing blocks the main thread
 * and requests run one at a time. Results are delivered on that background thread.
 */
class MedGemmaEngine(context: Context) {

    data class LoadResult(val success: Boolean, val backendUsed: String? = null, val error: String? = null)

    private class Request { @Volatile var cancelled = false }

    private class LoadedModel(val engine: Engine, val path: String, val backend: String)

    private val appContext = context.applicationContext
    private val executor = Executors.newSingleThreadExecutor { task -> Thread(task, "medgemma-engine") }

    // Written only on the executor thread; volatile so that status can be read from any thread
    @Volatile private var loaded: LoadedModel? = null

    // True whenever there is no open engine. Engine.close() throws if it is called twice.
    @Volatile private var isClosed = true

    @Volatile private var latestRequest: Request? = null

    // The lock keeps cancelGeneration() from touching a conversation that is being closed
    private val conversationLock = Any()
    private var activeConversation: Conversation? = null

    val isModelLoaded: Boolean get() = loaded != null
    val modelPath: String? get() = loaded?.path
    val backendUsed: String? get() = loaded?.backend

    /** Loads a local .litertlm file, trying the GPU first and then the CPU. Replaces any loaded model. */
    fun loadModel(modelPath: String, onResult: (LoadResult) -> Unit) {
        submit({ onResult(LoadResult(false, error = it)) }) { onResult(loadOnExecutor(modelPath)) }
    }

    /** Sends one prompt in its own Conversation and returns the raw response text. */
    fun generateMcq(prompt: String, onResult: (Result<String>) -> Unit) {
        val request = Request()
        latestRequest = request
        submit({ onResult(Result.failure(IllegalStateException(it))) }) { onResult(generateOnExecutor(prompt, request)) }
    }

    /** Stops the latest request, which then fails. Does nothing if it has already finished. */
    fun cancelGeneration() {
        latestRequest?.cancelled = true
        synchronized(conversationLock) {
            try {
                activeConversation?.cancelProcess()
            } catch (e: LiteRtLmJniException) {
                android.util.Log.w(TAG, "Cancel failed", e)
            } catch (e: IllegalStateException) {
                android.util.Log.w(TAG, "Cancel failed", e)
            }
        }
    }

    /** Frees the model's memory. Waits for a request that is already running. */
    fun unloadModel(onDone: () -> Unit) {
        submit({ onDone() }) {
            closeEngine()
            onDone()
        }
    }

    /** Frees the model and stops the background thread. The instance cannot be used afterwards. */
    fun shutdown() {
        submit({}) { closeEngine() }
        executor.shutdown()
    }

    /**
     * Total RAM in GB. Android reports slightly less than the advertised size (a 12 GB phone reports
     * about 11.3), so this rounds up to keep a "less than 12 GB" check accurate.
     */
    fun checkDeviceRamGb(): Int {
        val info = ActivityManager.MemoryInfo()
        (appContext.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(info)
        return ceil(info.totalMem / BYTES_PER_GB).toInt()
    }

    private fun submit(onRejected: (String) -> Unit, task: () -> Unit) {
        try {
            executor.execute(task)
        } catch (e: RejectedExecutionException) {
            onRejected("The on-device AI engine has been shut down.")
        }
    }

    private fun loadOnExecutor(modelPath: String): LoadResult {
        loaded?.let { if (it.path == modelPath) return LoadResult(true, it.backend) }

        val file = File(modelPath)
        if (!file.isAbsolute || !file.name.endsWith(".litertlm")) {
            return LoadResult(false, error = "The model path must be an absolute path to a .litertlm file.")
        }
        if (!file.isFile || !file.canRead()) {
            return LoadResult(false, error = "Model file not found or not readable: $modelPath")
        }

        closeEngine() // two models would not fit in memory
        return try {
            try {
                open(modelPath, Backend.GPU(), "GPU")
            } catch (gpuError: LiteRtLmJniException) {
                open(modelPath, Backend.CPU(), "CPU")
            }
        } catch (e: LiteRtLmJniException) {
            LoadResult(false, error = describe(e))
        } catch (e: IllegalStateException) {
            LoadResult(false, error = describe(e))
        } catch (e: LinkageError) {
            // The native engine is only available for 64-bit ARM
            LoadResult(false, error = "On-device AI is not supported on this device (64-bit ARM is required).")
        }
    }

    private fun open(modelPath: String, backend: Backend, backendName: String): LoadResult {
        val engine = Engine(
            EngineConfig(
                modelPath = modelPath,
                backend = backend,
                maxNumTokens = MAX_NUM_TOKENS,
                cacheDir = appContext.cacheDir.absolutePath
            )
        )
        // If this throws there is nothing to close: close() itself throws on an uninitialized engine
        engine.initialize()
        loaded = LoadedModel(engine, modelPath, backendName)
        isClosed = false
        return LoadResult(true, backendName)
    }

    private fun generateOnExecutor(prompt: String, request: Request): Result<String> {
        if (request.cancelled) return cancelledResult()
        val engine = loaded?.engine
            ?: return Result.failure(IllegalStateException("No model is loaded. Call loadModel first."))
        var conversation: Conversation? = null
        return try {
            conversation = engine.createConversation(ConversationConfig())
            synchronized(conversationLock) { activeConversation = conversation }
            if (request.cancelled) return cancelledResult()
            val text = conversation.sendMessage(prompt).toString()
            // A cancelled request may still return the part that was already written
            if (request.cancelled) cancelledResult() else Result.success(text)
        } catch (e: LiteRtLmJniException) {
            Result.failure(e)
        } catch (e: IllegalStateException) {
            Result.failure(e)
        } finally {
            synchronized(conversationLock) { activeConversation = null }
            closeQuietly(conversation)
        }
    }

    private fun cancelledResult(): Result<String> = Result.failure(IllegalStateException("The request was cancelled."))

    private fun closeEngine() {
        val engine = loaded?.engine
        loaded = null
        if (isClosed) return
        isClosed = true
        closeQuietly(engine)
    }

    private fun closeQuietly(resource: AutoCloseable?) {
        try {
            resource?.close()
        } catch (e: LiteRtLmJniException) {
            android.util.Log.w(TAG, "Close failed", e)
        } catch (e: IllegalStateException) {
            android.util.Log.w(TAG, "Close failed", e)
        }
    }

    companion object {
        private const val TAG = "MedGemmaEngine"
        private const val MAX_NUM_TOKENS = 4096 // prompt and response combined
        private const val BYTES_PER_GB = 1024.0 * 1024.0 * 1024.0

        fun describe(e: Throwable): String = e.message?.takeIf { it.isNotBlank() } ?: e.javaClass.simpleName
    }
}
