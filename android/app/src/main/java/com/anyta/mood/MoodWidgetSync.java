package com.anyta.mood;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Lightweight pair presence sync from the home-screen widget. */
public final class MoodWidgetSync {
  private static final ExecutorService EXEC = Executors.newSingleThreadExecutor();
  private static final Handler MAIN = new Handler(Looper.getMainLooper());

  private MoodWidgetSync() {}

  /** Push current mood + busy/activity from widget prefs to the pair API. */
  public static void pushPresenceAndRefresh(Context context) {
    EXEC.execute(
        () -> {
          try {
            SharedPreferences prefs = MoodWidgetStore.prefs(context);
            String apiBase = prefs.getString(MoodWidgetStore.API_BASE, "");
            String token = prefs.getString(MoodWidgetStore.TOKEN, "");
            if (apiBase == null) apiBase = "";
            if (token == null || token.isEmpty()) {
              MAIN.post(() -> MoodWidgetProvider.refreshAll(context));
              return;
            }

            String moodId = prefs.getString(MoodWidgetStore.ME_MOOD_ID, "");
            String activity = prefs.getString(MoodWidgetStore.ME_ACTIVITY, "");
            String note = prefs.getString(MoodWidgetStore.ME_NOTE, "");
            JSONObject body = new JSONObject();
            if (moodId == null || moodId.isEmpty()) body.put("moodId", JSONObject.NULL);
            else body.put("moodId", moodId);
            body.put("activity", activity == null ? "" : activity);
            body.put("note", note == null ? "" : note);

            JSONObject response = request(apiBase, "/api/pair/presence", "PUT", token, body);
            if (response != null) applySnapshot(context, response);
          } catch (Exception ignored) {
            /* keep local widget state */
          }
          MAIN.post(() -> MoodWidgetProvider.refreshAll(context));
        });
  }

  /** @deprecated use {@link #pushPresenceAndRefresh(Context)} */
  public static void pushMoodAndRefresh(Context context, String moodId) {
    if (moodId != null && !moodId.isEmpty()) {
      MoodWidgetStore.setMyMood(context, moodId);
    }
    pushPresenceAndRefresh(context);
  }

  public static void refreshPresence(Context context) {
    EXEC.execute(
        () -> {
          boolean changed = false;
          try {
            SharedPreferences prefs = MoodWidgetStore.prefs(context);
            String apiBase = prefs.getString(MoodWidgetStore.API_BASE, "");
            String token = prefs.getString(MoodWidgetStore.TOKEN, "");
            if (apiBase == null) apiBase = "";
            if (token == null || token.isEmpty()) return;

            JSONObject response = request(apiBase, "/api/pair/presence", "GET", token, null);
            if (response != null) {
              applySnapshot(context, response);
              changed = true;
            }
          } catch (Exception ignored) {
            /* keep last known */
          }
          if (changed) MAIN.post(() -> MoodWidgetProvider.refreshAll(context));
        });
  }

  private static void applySnapshot(Context context, JSONObject response) throws Exception {
    JSONObject me = response.optJSONObject("me");
    JSONObject partner = response.optJSONObject("partner");
    if (me == null) return;

    String meMoodId = me.isNull("moodId") ? "" : me.optString("moodId", "");
    String[] meMeta = MoodWidgetStore.moodMeta(meMoodId);
    String meActivity = me.optString("activity", "");
    String meNote = me.optString("note", "");
    String meName = me.optString("name", "Я");

    String partnerName = "Пара";
    String partnerEmoji = "♡";
    String partnerMood = "ждёт";
    String partnerMoodId = "";
    String partnerActivity = "";
    boolean paired = partner != null;

    if (partner != null) {
      partnerName = partner.optString("name", "Пара");
      partnerMoodId = partner.isNull("moodId") ? "" : partner.optString("moodId", "");
      String[] pMeta = MoodWidgetStore.moodMeta(partnerMoodId);
      partnerEmoji = partnerMoodId.isEmpty() ? "♡" : pMeta[0];
      partnerMood = partnerMoodId.isEmpty() ? "пока тихо" : pMeta[1];
      partnerActivity = partner.optString("activity", "");
    }

    MoodWidgetStore.applyPresence(
        context,
        meName,
        meMeta[0],
        meMoodId.isEmpty() ? "тыкни настроение" : meMeta[1],
        meMoodId,
        meActivity,
        meNote,
        partnerName,
        partnerEmoji,
        partnerMood,
        partnerMoodId,
        partnerActivity,
        paired,
        response.optString("code", ""),
        Long.toString(System.currentTimeMillis()));
  }

  private static JSONObject request(
      String apiBase, String path, String method, String token, JSONObject body) throws Exception {
    String base = apiBase == null ? "" : apiBase.trim().replaceAll("/$", "");
    URL url = new URL(base.isEmpty() ? path : base + path);
    HttpURLConnection conn = (HttpURLConnection) url.openConnection();
    conn.setConnectTimeout(4000);
    conn.setReadTimeout(5000);
    conn.setRequestMethod(method);
    conn.setRequestProperty("Authorization", "Bearer " + token);
    conn.setRequestProperty("Accept", "application/json");
    if (body != null) {
      conn.setDoOutput(true);
      conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
      byte[] bytes = body.toString().getBytes(StandardCharsets.UTF_8);
      try (OutputStream os = conn.getOutputStream()) {
        os.write(bytes);
      }
    }
    int code = conn.getResponseCode();
    InputStream stream = code >= 200 && code < 300 ? conn.getInputStream() : conn.getErrorStream();
    if (stream == null) return null;
    StringBuilder sb = new StringBuilder();
    try (BufferedReader reader =
        new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
      String line;
      while ((line = reader.readLine()) != null) sb.append(line);
    }
    if (code < 200 || code >= 300) return null;
    return new JSONObject(sb.toString());
  }
}
