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
    String meMood = call.getString("meMood", "пока тихо");
    String meActivity = call.getString("meActivity", "чем занят(а) — не указано");
    String partnerName = call.getString("partnerName", "Пара");
    String partnerEmoji = call.getString("partnerEmoji", "·");
    String partnerMood = call.getString("partnerMood", "ожидаем");
    String partnerActivity = call.getString("partnerActivity", "ещё не в комнате");
    boolean paired = Boolean.TRUE.equals(call.getBoolean("paired", false));
    String updatedAt = call.getString("updatedAt", "");

    MoodWidgetStore.save(
        getContext(),
        meName,
        meEmoji,
        meMood,
        meActivity,
        partnerName,
        partnerEmoji,
        partnerMood,
        partnerActivity,
        paired,
        updatedAt);

    MoodWidgetProvider.refreshAll(getContext());

    JSObject result = new JSObject();
    result.put("ok", true);
    call.resolve(result);
  }
}
