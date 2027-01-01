package com.rxevidence.trivia

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONObject

/** Exposes [MedGemmaEngine] to the web app as Capacitor.Plugins.MedGemma. */
@CapacitorPlugin(name = "MedGemma")
class MedGemmaPlugin : Plugin() {

    private lateinit var engine: MedGemmaEngine

    override fun load() {
        engine = MedGemmaEngine(context)
    }

    override fun handleOnDestroy() {
        engine.shutdown()
        super.handleOnDestroy()
    }

    @PluginMethod
    fun getDeviceStatus(call: PluginCall) {
        call.resolve(
            JSObject()
                .put("isAndroid", true)
                .put("totalRamGb", engine.checkDeviceRamGb())
                .put("modelLoaded", engine.isModelLoaded)
                .put("modelPath", engine.modelPath ?: JSONObject.NULL)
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

    @PluginMethod
    fun unloadModel(call: PluginCall) {
        engine.unloadModel { call.resolve(JSObject().put("success", true)) }
    }

    private fun PluginCall.fail(error: String?) {
        resolve(JSObject().put("success", false).put("error", error ?: "Unknown error"))
    }
}
