package com.rxevidence.trivia;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

@CapacitorPlugin(name = "NativeGoogleAuth")
public class NativeGoogleAuthPlugin extends Plugin {
    private static final String FALLBACK_WEB_CLIENT_ID =
        "369478502567-1kat0ed2b5po4sno7hmufn9va2kuvct5.apps.googleusercontent.com";

    private GoogleSignInClient buildClient(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            return null;
        }
        String webClientId = call != null ? call.getString("serverClientId") : null;
        if (webClientId == null || webClientId.trim().isEmpty()) {
            int resId = getContext().getResources().getIdentifier(
                "default_web_client_id", "string", getContext().getPackageName()
            );
            if (resId != 0) {
                webClientId = getContext().getString(resId);
            }
        }
        if (webClientId == null || webClientId.trim().isEmpty()) {
            webClientId = FALLBACK_WEB_CLIENT_ID;
        }
        GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestEmail()
            .requestProfile()
            .requestIdToken(webClientId)
            .build();
        return GoogleSignIn.getClient(activity, gso);
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        GoogleSignInClient client = buildClient(call);
        if (client == null) {
            call.reject("Activity unavailable for Google Sign-In.", "NO_ACTIVITY");
            return;
        }
        client.signOut().addOnCompleteListener(task -> {
            if (getActivity() == null) {
                call.reject("Activity unavailable for Google Sign-In.", "NO_ACTIVITY");
                return;
            }
            Intent signInIntent = client.getSignInIntent();
            startActivityForResult(call, signInIntent, "handleSignInResult");
        });
    }

    @ActivityCallback
    private void handleSignInResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        Intent data = result != null ? result.getData() : null;
        boolean wasCanceledResult = (result != null && result.getResultCode() == Activity.RESULT_CANCELED);
        if (wasCanceledResult && data == null) {
            call.reject("Google sign-in canceled", "12501");
            return;
        }
        try {
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
            GoogleSignInAccount account = task.getResult(ApiException.class);
            if (account == null || account.getIdToken() == null || account.getIdToken().trim().isEmpty()) {
                call.reject("Google Sign-In succeeded but did not return an ID token.", "NO_ID_TOKEN");
                return;
            }
            JSObject ret = new JSObject();
            ret.put("idToken", account.getIdToken());
            ret.put("email", account.getEmail() != null ? account.getEmail() : "");
            ret.put("displayName", account.getDisplayName() != null ? account.getDisplayName() : "");
            call.resolve(ret);
        } catch (ApiException e) {
            int code = e.getStatusCode();
            if (code == 12501 || code == 16 || (wasCanceledResult && (code == 13 || code == 8))) {
                call.reject("Google sign-in canceled", "12501", e);
            } else {
                call.reject(
                    "Google Sign-In error (code " + code + ")",
                    String.valueOf(code),
                    e
                );
            }
        } catch (Exception e) {
            call.reject("Google Sign-In failed: " + e.getMessage(), "ERROR", e);
        }
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        GoogleSignInClient client = buildClient(call);
        if (client == null) {
            call.resolve();
            return;
        }
        client.signOut().addOnCompleteListener(task -> call.resolve());
    }
}
