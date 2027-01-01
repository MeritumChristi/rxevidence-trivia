package com.rxevidence.trivia

import android.content.Context
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.util.Locale

/**
 * Keeps the imported MedGemma model in app-internal storage and remembers its path.
 * Calls do file I/O, so use a background thread.
 */
class ModelFileStore(context: Context) {

    private val cacheDir = context.cacheDir
    private val modelsDir = File(context.filesDir, "models")
    private val modelFile = File(modelsDir, MODEL_FILE_NAME)
    private val prefs = context.getSharedPreferences("medgemma", Context.MODE_PRIVATE)

    /** Path of the imported model, or null if there is none. */
    val savedPath: String?
        get() = prefs.getString(KEY_MODEL_PATH, null)?.takeIf { File(it).isFile }

    /** Deletes partial copies left behind if the app was killed during an import. */
    fun deletePartialCopies() {
        modelsDir.listFiles { file -> file.name.endsWith(PARTIAL_SUFFIX) }?.forEach { it.delete() }
    }

    /**
     * Copies the model to a temporary file and returns it. Nothing changes for an existing model until
     * [commit]. [size] is the expected length in bytes, or -1 if unknown.
     */
    fun copyToPartial(
        input: InputStream,
        size: Long,
        isCancelled: () -> Boolean,
        onProgress: (copiedBytes: Long) -> Unit
    ): File {
        if (!modelsDir.isDirectory && !modelsDir.mkdirs()) throw IOException("Could not create the models folder.")
        val needed = size + FREE_SPACE_MARGIN
        val available = modelsDir.usableSpace
        if (size > 0 && available < needed) {
            throw IOException("Not enough storage. The import needs ${gb(needed)} GB free, and ${gb(available)} GB is available.")
        }
        val partial = File.createTempFile("model", PARTIAL_SUFFIX, modelsDir)
        try {
            var copied = 0L
            FileOutputStream(partial).use { output ->
                val buffer = ByteArray(BUFFER_BYTES)
                while (true) {
                    if (isCancelled()) throw IOException("The import was cancelled.")
                    val read = input.read(buffer)
                    if (read < 0) break
                    output.write(buffer, 0, read)
                    copied += read
                    onProgress(copied)
                }
                output.fd.sync()
            }
            if (copied == 0L || (size > 0 && copied != size)) {
                throw IOException("The file could not be read completely. Try downloading it again.")
            }
            return partial
        } catch (e: Exception) {
            partial.delete()
            throw e
        }
    }

    /** Makes a finished copy the current model and saves its path. The model must not be loaded. */
    fun commit(partial: File): String {
        deleteEngineCache()
        if (!partial.renameTo(modelFile)) {
            partial.delete()
            throw IOException("Could not save the model file.")
        }
        prefs.edit().putString(KEY_MODEL_PATH, modelFile.absolutePath).apply()
        return modelFile.absolutePath
    }

    /** Deletes the model and forgets its path. The model must not be loaded. */
    fun remove() {
        deleteEngineCache()
        if (modelFile.exists() && !modelFile.delete()) throw IOException("Could not delete the model file.")
        prefs.edit().remove(KEY_MODEL_PATH).apply()
    }

    // LiteRT-LM keeps prepared weights and GPU programs in cacheDir, in files named after the model.
    // They belong to the old model once it is replaced.
    private fun deleteEngineCache() {
        cacheDir.listFiles { file -> file.name.startsWith(MODEL_NAME) }?.forEach { it.deleteRecursively() }
    }

    private fun gb(bytes: Long) = String.format(Locale.US, "%.1f", bytes / 1e9)

    companion object {
        const val MODEL_EXTENSION = ".litertlm"
        private const val MODEL_NAME = "medgemma-2-e4b-it"
        private const val MODEL_FILE_NAME = MODEL_NAME + MODEL_EXTENSION
        private const val PARTIAL_SUFFIX = ".part"
        private const val KEY_MODEL_PATH = "model_path"
        private const val BUFFER_BYTES = 1024 * 1024
        private const val FREE_SPACE_MARGIN = 500_000_000L
    }
}
