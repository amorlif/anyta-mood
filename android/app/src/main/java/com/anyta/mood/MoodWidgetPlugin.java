package com.anyta.mood;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MoodWidget")
public class MoodWidgetPlugin extends Plugin {
  @PluginMethod
  public void update(PluginCall call) {
    String meName = call.getString("meName", "Я");
    String meEmoji = call.getString("meEmoji", "·");
    String meMood = call.getString("meMood", "тыкни ↓");
    String meMoodId = call.getString("meMoodId", "");
    String meActivity = call.getString("meActivity", "");
    String meNote = call.getString("meNote", "");
    String partnerName = call.getString("partnerName", "Пара");
    String partnerEmoji = call.getString("partnerEmoji", "♡");
    String partnerMood = call.getString("partnerMood", "ждёт");
    String partnerMoodId = call.getString("partnerMoodId", "");
    String partnerActivity = call.getString("partnerActivity", "");
    boolean paired = Boolean.TRUE.equals(call.getBoolean("paired", false));
    String roomCode = call.getString("roomCode", "");
    String apiBase = call.getString("apiBase", "");
    String token = call.getString("token", "");
    String updatedAt = call.getString("updatedAt", "");

    MoodWidgetStore.save(
        getContext(),
        meName,
        meEmoji,
        meMood,
        meMoodId,
        meActivity,
        meNote,
        partnerName,
        partnerEmoji,
        partnerMood,
        partnerMoodId,
        partnerActivity,
        paired,
        roomCode,
        apiBase,
        token,
        updatedAt);

    MoodWidgetProvider.refreshAll(getContext());
    if (token != null && !token.isEmpty()) {
      MoodWidgetSync.refreshPresence(getContext());
    }

    JSObject result = new JSObject();
    result.put("ok", true);
    call.resolve(result);
  }

  @PluginMethod
  public void getState(PluginCall call) {
    android.content.SharedPreferences prefs = MoodWidgetStore.prefs(getContext());
    JSObject result = new JSObject();
    result.put("meMoodId", prefs.getString(MoodWidgetStore.ME_MOOD_ID, ""));
    result.put("meActivity", prefs.getString(MoodWidgetStore.ME_ACTIVITY, ""));
    result.put("meName", prefs.getString(MoodWidgetStore.ME_NAME, "Я"));
    result.put("partnerMoodId", prefs.getString(MoodWidgetStore.PARTNER_MOOD_ID, ""));
    result.put("partnerName", prefs.getString(MoodWidgetStore.PARTNER_NAME, ""));
    result.put("updatedAt", prefs.getString(MoodWidgetStore.UPDATED_AT, ""));
    call.resolve(result);
  }
}
