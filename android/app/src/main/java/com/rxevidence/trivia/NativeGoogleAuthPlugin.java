package com.rxevidence.trivia;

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
            .requestIdToken(webClientId)
            .build();
        return GoogleSignIn.getClient(getActivity(), gso);
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        GoogleSignInClient client = buildClient(call);
        client.signOut().addOnCompleteListener(task -> {
            Intent signInIntent = client.getSignInIntent();
            startActivityForResult(call, signInIntent, "handleSignInResult");
        });
    }

    @ActivityCallback
    private void handleSignInResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        try {
            Intent data = result != null ? result.getData() : null;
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
            call.reject(
                "Google Sign-In error (code " + e.getStatusCode() + ")",
                String.valueOf(e.getStatusCode()),
                e
            );
        } catch (Exception e) {
            call.reject("Google Sign-In failed: " + e.getMessage(), "ERROR", e);
        }
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        GoogleSignInClient client = buildClient(call);
        client.signOut().addOnCompleteListener(task -> call.resolve());
    }
}
