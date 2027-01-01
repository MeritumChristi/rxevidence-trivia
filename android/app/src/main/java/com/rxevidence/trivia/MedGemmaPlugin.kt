package com.rxevidence.trivia

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import android.widget.Toast
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.IOException
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import org.json.JSONObject

/** Exposes [MedGemmaEngine] and [ModelFileStore] to the web app as Capacitor.Plugins.MedGemma. */
@CapacitorPlugin(name = "MedGemma")
class MedGemmaPlugin : Plugin() {

    private class PickedFile(val name: String, val size: Long)

    private lateinit var engine: MedGemmaEngine
    private lateinit var store: ModelFileStore
    private val fileExecutor = Executors.newSingleThreadExecutor { task -> Thread(task, "medgemma-files") }
    private val importing = AtomicBoolean(false)
    @Volatile private var destroyed = false

    override fun load() {
        engine = MedGemmaEngine(context)
        store = ModelFileStore(context)
        fileExecutor.execute { store.deletePartialCopies() }
    }

    override fun handleOnDestroy() {
        destroyed = true // stops a running import
        fileExecutor.shutdown()
        engine.shutdown()
        super.handleOnDestroy()
    }

    /** modelPath is the loaded model, or else the imported file that is ready to load. */
    @PluginMethod
    fun getDeviceStatus(call: PluginCall) {
        call.resolve(
            JSObject()
                .put("isAndroid", true)
                .put("totalRamGb", engine.checkDeviceRamGb())
                .put("modelLoaded", engine.isModelLoaded)
                .put("modelPath", engine.modelPath ?: store.savedPath ?: JSONObject.NULL)
                .put("backendUsed", engine.backendUsed ?: JSONObject.NULL)
        )
    }

    @PluginMethod
    fun loadModel(call: PluginCall) {
        val modelPath = call.getString("modelPath")?.trim()
        if (modelPath.isNullOrEmpty()) return call.fail("modelPath is required.")
        engine.loadModel(modelPath) { result ->
            if (result.success) {
                call.resolve(JSObject().put("success", true).put("backendUsed", result.backendUsed))
            } else {
                call.fail(result.error)
            }
        }
    }

    @PluginMethod
    fun generateQuestion(call: PluginCall) {
        val prompt = call.getString("prompt")
        if (prompt.isNullOrBlank()) return call.fail("prompt is required.")
        engine.generateMcq(prompt) { result ->
            result.fold(
                onSuccess = { call.resolve(JSObject().put("success", true).put("responseText", it)) },
                onFailure = { call.fail(MedGemmaEngine.describe(it)) }
            )
        }
    }

    /** Stops the running generateQuestion call, which then fails. */
    @PluginMethod
    fun cancelGeneration(call: PluginCall) {
        engine.cancelGeneration()
        call.resolve(JSObject().put("success", true))
    }

    @PluginMethod
    fun unloadModel(call: PluginCall) {
        engine.unloadModel { call.resolve(JSObject().put("success", true)) }
    }

    /**
     * Lets the user choose a .litertlm file and copies it into the app. Resolves when the copy is done and
     * sends "modelImportProgress" events ({ copiedBytes, totalBytes, percent }) while it runs.
     */
    @PluginMethod
    fun pickModelFile(call: PluginCall) {
        if (importing.get()) return call.fail(IMPORT_RUNNING)
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*")
        try {
            startActivityForResult(call, intent, "onModelFilePicked")
        } catch (e: ActivityNotFoundException) {
            call.fail("This device has no file picker.")
        }
    }

    @ActivityCallback
    private fun onModelFilePicked(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) {
            call.resolve(JSObject().put("success", false).put("cancelled", true))
            return
        }
        if (!importing.compareAndSet(false, true)) return call.fail(IMPORT_RUNNING)
        fileExecutor.execute { importModel(call, uri) }
    }

    /** Unloads the model, deletes the imported copy and clears the saved path. */
    @PluginMethod
    fun removeModelFile(call: PluginCall) {
        if (importing.get()) return call.fail(IMPORT_RUNNING)
        engine.unloadModel {
            try {
                store.remove()
                call.resolve(JSObject().put("success", true))
            } catch (e: IOException) {
                call.fail(e.message)
            }
        }
    }

    /** Shows a native Android toast. */
    @PluginMethod
    fun showToast(call: PluginCall) {
        call.getString("message")?.takeIf { it.isNotBlank() }?.let { toast(it) }
        call.resolve(JSObject().put("success", true))
    }

    private fun importModel(call: PluginCall, uri: Uri) {
        try {
            val file = describe(uri)
            if (!file.name.endsWith(ModelFileStore.MODEL_EXTENSION, ignoreCase = true)) {
                return finishImport(call, error = "Choose a ${ModelFileStore.MODEL_EXTENSION} model file.")
            }
            toast("Importing the AI model. Keep Titrate open; this can take a few minutes.")
            val input = context.contentResolver.openInputStream(uri) ?: throw IOException("Could not open the file.")
            var lastStep = -1L
            val partial = input.use {
                store.copyToPartial(it, file.size, { destroyed }) { copied ->
                    // Report each percent, or every 50 MB if the size is unknown
                    val step = if (file.size > 0) copied * 100 / file.size else copied / 50_000_000
                    if (step != lastStep) {
                        lastStep = step
                        notifyProgress(copied, file.size)
                    }
                }
            }
            // Runs on the engine thread, so the old model can't be in use while its file is replaced
            engine.unloadModel {
                try {
                    finishImport(call, modelPath = store.commit(partial))
                } catch (e: IOException) {
                    finishImport(call, error = e.message)
                }
            }
        } catch (e: Exception) {
            // The file comes from another app's provider, which can fail in any way
            finishImport(call, error = MedGemmaEngine.describe(e))
        }
    }

    private fun finishImport(call: PluginCall, modelPath: String? = null, error: String? = null) {
        importing.set(false)
        if (modelPath != null) {
            toast("AI model imported.")
            call.resolve(JSObject().put("success", true).put("modelPath", modelPath))
        } else {
            toast(error ?: "The import failed.")
            call.fail(error)
        }
    }

    private fun describe(uri: Uri): PickedFile {
        val columns = arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
        context.contentResolver.query(uri, columns, null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) {
                val name = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                val size = cursor.getColumnIndex(OpenableColumns.SIZE)
                return PickedFile(
                    if (name >= 0) cursor.getString(name).orEmpty() else "",
                    if (size >= 0 && !cursor.isNull(size)) cursor.getLong(size) else -1
                )
            }
        }
        return PickedFile("", -1)
    }

    private fun notifyProgress(copied: Long, total: Long) {
        val percent: Any = if (total > 0) copied * 100 / total else JSONObject.NULL
        notifyListeners(
            "modelImportProgress",
            JSObject()
                .put("copiedBytes", copied)
                .put("totalBytes", if (total > 0) total else JSONObject.NULL)
                .put("percent", percent)
        )
    }

    private fun toast(message: String) {
        if (destroyed) return
        bridge.executeOnMainThread { Toast.makeText(context, message, Toast.LENGTH_LONG).show() }
    }

    private fun PluginCall.fail(error: String?) {
        resolve(JSObject().put("success", false).put("error", error ?: "Unknown error"))
    }

    private companion object {
        const val IMPORT_RUNNING = "A model import is already running."
    }
}
