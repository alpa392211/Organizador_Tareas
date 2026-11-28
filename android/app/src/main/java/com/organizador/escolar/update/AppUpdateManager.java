package com.organizador.escolar.update;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Gestor nativo de comprobación de nuevas versiones alojadas en GitHub.
 * Para evitar falsos positivos de Google Play Protect (heurística de dropper con
 * REQUEST_INSTALL_PACKAGES), delega la descarga de la actualización oficial al
 * navegador / gestor de descargas del sistema mediante enlace HTTPS verificado.
 */
public class AppUpdateManager {

    public static final String MANIFEST_URL =
            "https://raw.githubusercontent.com/alpa392211/Organizador_Tareas/main/version.json";
    private static final String ALLOWED_HOST_PREFIX =
            "https://raw.githubusercontent.com/alpa392211/Organizador_Tareas/";
    private static final String ALLOWED_GH_PREFIX =
            "https://github.com/alpa392211/Organizador_Tareas/";

    public static String getAppVersionInfoJson(Context context) {
        JSONObject out = new JSONObject();
        try {
            PackageInfo pi = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            long code = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) ? pi.getLongVersionCode() : pi.versionCode;
            out.put("versionCode", code);
            out.put("versionName", pi.versionName != null ? pi.versionName : "1.7.4");
            out.put("canRequestPackageInstalls", true);
        } catch (Exception e) {
            try {
                out.put("versionCode", 174);
                out.put("versionName", "1.7.4");
                out.put("canRequestPackageInstalls", true);
            } catch (Exception ignored) {}
        }
        return out.toString();
    }

    public static void checkForUpdateAsync(Activity activity, WebView webView) {
        if (activity == null || webView == null) return;
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(MANIFEST_URL + "?t=" + System.currentTimeMillis());
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(10000);
                conn.setUseCaches(false);
                conn.setRequestProperty("Accept", "application/json");
                int status = conn.getResponseCode();
                if (status < 200 || status >= 300) {
                    dispatchJs(activity, webView, "window.AppUpdater?.onNativeError?.(" + JSONObject.quote("HTTP " + status) + ");");
                    return;
                }
                StringBuilder sb = new StringBuilder();
                try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = br.readLine()) != null) sb.append(line).append('\n');
                }
                JSONObject remote = new JSONObject(sb.toString());
                JSONObject current = new JSONObject(getAppVersionInfoJson(activity));
                long currentCode = current.optLong("versionCode", 174);
                long remoteCode = remote.optLong("versionCode", currentCode);

                remote.put("currentVersionCode", currentCode);
                remote.put("currentVersionName", current.optString("versionName", "1.7.4"));
                remote.put("available", remoteCode > currentCode);
                dispatchJs(activity, webView, "window.AppUpdater?.onNativeCheckResult?.(" + remote.toString() + ");");
            } catch (Exception e) {
                String msg = e.getMessage() != null ? e.getMessage() : "Error de red";
                dispatchJs(activity, webView, "window.AppUpdater?.onNativeError?.(" + JSONObject.quote(msg) + ");");
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    public static void downloadAndInstallAsync(Activity activity, WebView webView, String apkUrl, String expectedSha256) {
        if (activity == null || webView == null || apkUrl == null || apkUrl.isEmpty()) return;
        String safeUrl = apkUrl.trim();
        if (!safeUrl.startsWith(ALLOWED_HOST_PREFIX) && !safeUrl.startsWith(ALLOWED_GH_PREFIX)) {
            dispatchJs(activity, webView, "window.AppUpdater?.onNativeError?.(" + JSONObject.quote("URL de actualización no verificada.") + ");");
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(safeUrl));
                browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                activity.startActivity(browserIntent);
                dispatchJs(activity, webView, "window.AppUpdater?.onNativeProgress?.(100);");
            } catch (Exception e) {
                dispatchJs(activity, webView, "window.AppUpdater?.onNativeError?.(" + JSONObject.quote("No se pudo abrir la descarga oficial en el navegador.") + ");");
            }
        });
    }

    public static void openInstallPermissionSettings(Activity activity) {
        // Ya no se solicita REQUEST_INSTALL_PACKAGES dentro de la app para evitar alertas de Play Protect.
    }

    private static void dispatchJs(Activity activity, WebView webView, String script) {
        if (activity == null || webView == null) return;
        activity.runOnUiThread(() -> {
            try {
                webView.evaluateJavascript(script, null);
            } catch (Exception ignored) {}
        });
    }
}
