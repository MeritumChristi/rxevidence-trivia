package com.rxevidence.trivia;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "NativeFileExport")
public class NativeFileExportPlugin extends Plugin {
    private String pendingContent = "";
    private String pendingFilename = "titrate_backup.json";

    private String sanitizeFilename(String raw, String extension) {
        String clean = raw == null ? "" : raw.trim().replaceAll("[\\\\/:*?\"<>|]+", "_");
        if (clean.isEmpty()) {
            clean = "titrate_backup" + extension;
        }
        if (!clean.toLowerCase().endsWith(extension)) {
            clean = clean + extension;
        }
        return clean;
    }

    @PluginMethod
    public void saveJsonFile(PluginCall call) {
        // Also saves the CSV export of the Review tab
        boolean csv = "text/csv".equals(call.getString("mimeType", "application/json"));
        String filename = sanitizeFilename(call.getString("filename", ""), csv ? ".csv" : ".json");
        String content = call.getString("content", "");
        if (content == null || content.isEmpty()) {
            call.reject("The file to save is empty.", "EMPTY_CONTENT");
            return;
        }
        pendingFilename = filename;
        pendingContent = content;

        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(csv ? "text/csv" : "application/json");
        intent.putExtra(Intent.EXTRA_TITLE, filename);
        startActivityForResult(call, intent, "handleSaveJsonResult");
    }

    @ActivityCallback
    private void handleSaveJsonResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        if (result == null || result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("saved", false);
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }
        Uri uri = result.getData().getData();
        if (uri == null) {
            JSObject ret = new JSObject();
            ret.put("saved", false);
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }
        try (OutputStream out = getContext().getContentResolver().openOutputStream(uri)) {
            if (out == null) {
                call.reject("Could not open destination file for writing.", "OPEN_STREAM_FAILED");
                return;
            }
            out.write(pendingContent.getBytes(StandardCharsets.UTF_8));
            out.flush();
            JSObject ret = new JSObject();
            ret.put("saved", true);
            ret.put("filename", pendingFilename);
            ret.put("uri", uri.toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to write the file: " + e.getMessage(), "WRITE_FAILED", e);
        } finally {
            pendingContent = "";
        }
    }

    @PluginMethod
    public void shareJsonFile(PluginCall call) {
        String filename = sanitizeFilename(call.getString("filename", "titrate_backup.json"), ".json");
        String content = call.getString("content", "");
        if (content == null || content.isEmpty()) {
            call.reject("Backup content is empty.", "EMPTY_CONTENT");
            return;
        }
        try {
            File outFile = new File(getContext().getCacheDir(), filename);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(content.getBytes(StandardCharsets.UTF_8));
                fos.flush();
            }
            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                outFile
            );
            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.setType("application/json");
            sendIntent.putExtra(Intent.EXTRA_STREAM, uri);
            sendIntent.putExtra(Intent.EXTRA_SUBJECT, filename);
            sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent chooser = Intent.createChooser(sendIntent, "Export Titrate. Backup");
            getActivity().startActivity(chooser);

            JSObject ret = new JSObject();
            ret.put("shared", true);
            ret.put("filename", filename);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to share backup file: " + e.getMessage(), "SHARE_FAILED", e);
        }
    }
}
