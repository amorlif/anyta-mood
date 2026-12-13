package com.anyta.mood;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

public class MoodWidgetProvider extends AppWidgetProvider {
  private static final String[] MOOD_IDS = {"joy", "calm", "tired", "sad"};
  private static final int[] MOOD_BUTTONS = {
    R.id.mood_btn_joy, R.id.mood_btn_calm, R.id.mood_btn_tired, R.id.mood_btn_sad
  };

  @Override
  public void onReceive(Context context, Intent intent) {
    String action = intent.getAction();
    if (MoodWidgetStore.ACTION_SET_MOOD.equals(action)) {
      String moodId = intent.getStringExtra(MoodWidgetStore.EXTRA_MOOD_ID);
      if (moodId != null && !moodId.isEmpty()) {
        MoodWidgetStore.setMyMood(context, moodId);
        refreshAll(context);
        MoodWidgetSync.pushPresenceAndRefresh(context);
      }
      return;
    }
    if (MoodWidgetStore.ACTION_CYCLE_BUSY.equals(action)) {
      MoodWidgetStore.cycleMyBusy(context);
      refreshAll(context);
      MoodWidgetSync.pushPresenceAndRefresh(context);
      return;
    }
    if (MoodWidgetStore.ACTION_REFRESH.equals(action)
        || AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(action)) {
      MoodWidgetSync.refreshPresence(context);
    }
    super.onReceive(context, intent);
  }

  @Override
  public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
    for (int appWidgetId : appWidgetIds) {
      updateAppWidget(context, appWidgetManager, appWidgetId);
    }
    MoodWidgetSync.refreshPresence(context);
  }

  static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
    SharedPreferences prefs = MoodWidgetStore.prefs(context);
    RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.mood_widget);

    String selectedMood = prefs.getString(MoodWidgetStore.ME_MOOD_ID, "");
    String meName = prefs.getString(MoodWidgetStore.ME_NAME, "Я");
    String meMood = prefs.getString(MoodWidgetStore.ME_MOOD, "тыкни ↓");
    String meActivity = prefs.getString(MoodWidgetStore.ME_ACTIVITY, "");
    String partnerName = prefs.getString(MoodWidgetStore.PARTNER_NAME, "Пара");
    String partnerMood = prefs.getString(MoodWidgetStore.PARTNER_MOOD, "ждёт");
    String partnerActivity = prefs.getString(MoodWidgetStore.PARTNER_ACTIVITY, "");
    boolean paired = prefs.getBoolean(MoodWidgetStore.PAIRED, false);

    views.setTextViewText(R.id.widget_title, context.getString(R.string.widget_title));

    views.setTextViewText(R.id.widget_me_name, emptyFallback(meName, "Я"));
    views.setTextViewText(R.id.widget_me_emoji, prefs.getString(MoodWidgetStore.ME_EMOJI, "·"));
    views.setTextViewText(R.id.widget_me_mood, emptyFallback(meMood, "тыкни ↓"));

    String meBusy = MoodWidgetStore.formatBusySubtitle(meActivity);
    boolean meBusyActive = !meBusy.isEmpty();
    views.setInt(
        R.id.widget_me_panel,
        "setBackgroundResource",
        meBusyActive ? R.drawable.mood_widget_panel_lit : R.drawable.mood_widget_panel);
    if (meBusyActive) {
      views.setTextViewText(R.id.widget_me_activity, meBusy);
      views.setTextColor(R.id.widget_me_activity, 0xB3B7C0C8);
    } else {
      views.setTextViewText(R.id.widget_me_activity, "тап · занятость");
      views.setTextColor(R.id.widget_me_activity, 0x668A4A54);
    }
    views.setViewVisibility(R.id.widget_me_activity, View.VISIBLE);
    // Re-bind pulse drawable so launchers that auto-start AnimationDrawable refresh it.
    views.setImageViewResource(R.id.widget_heart_pulse, R.drawable.mood_widget_heart_pulse);

    views.setTextViewText(R.id.widget_partner_name, paired ? emptyFallback(partnerName, "Пара") : "Пара");
    views.setTextViewText(
        R.id.widget_partner_emoji,
        prefs.getString(MoodWidgetStore.PARTNER_EMOJI, paired ? "♡" : "·"));
    views.setTextViewText(
        R.id.widget_partner_mood, paired ? emptyFallback(partnerMood, "пока тихо") : "пока тихо");
    String partnerBusy = MoodWidgetStore.formatBusySubtitle(partnerActivity);
    boolean partnerBusyActive = paired && !partnerBusy.isEmpty();
    views.setInt(
        R.id.widget_partner_panel,
        "setBackgroundResource",
        partnerBusyActive ? R.drawable.mood_widget_panel_lit : R.drawable.mood_widget_panel);
    if (partnerBusyActive) {
      views.setTextViewText(R.id.widget_partner_activity, partnerBusy);
      views.setViewVisibility(R.id.widget_partner_activity, View.VISIBLE);
    } else {
      views.setTextViewText(R.id.widget_partner_activity, "");
      views.setViewVisibility(R.id.widget_partner_activity, View.GONE);
    }

    Intent openApp = new Intent(context, MainActivity.class);
    openApp.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent openPending =
        PendingIntent.getActivity(
            context,
            requestCode(appWidgetId, 100),
            openApp,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    views.setOnClickPendingIntent(R.id.widget_header, openPending);
    views.setOnClickPendingIntent(R.id.widget_couple, openPending);

    // Tap activity subtitle to cycle busy — keeps 2×2 clean (no second emoji strip).
    Intent cycleBusy = new Intent(context, MoodWidgetProvider.class);
    cycleBusy.setAction(MoodWidgetStore.ACTION_CYCLE_BUSY);
    cycleBusy.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId);
    cycleBusy.setData(android.net.Uri.parse("anyta-mood://widget/" + appWidgetId + "/busy-cycle"));
    PendingIntent cyclePending =
        PendingIntent.getBroadcast(
            context,
            requestCode(appWidgetId, 150),
            cycleBusy,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    views.setOnClickPendingIntent(R.id.widget_me_activity, cyclePending);
    views.setOnClickPendingIntent(R.id.widget_me_panel, cyclePending);

    for (int i = 0; i < MOOD_IDS.length; i++) {
      String moodId = MOOD_IDS[i];
      int buttonId = MOOD_BUTTONS[i];
      boolean isSelected = moodId.equals(selectedMood);
      views.setInt(
          buttonId,
          "setBackgroundResource",
          isSelected ? R.drawable.mood_widget_btn_selected : R.drawable.mood_widget_btn);

      Intent moodIntent = new Intent(context, MoodWidgetProvider.class);
      moodIntent.setAction(MoodWidgetStore.ACTION_SET_MOOD);
      moodIntent.putExtra(MoodWidgetStore.EXTRA_MOOD_ID, moodId);
      moodIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId);
      moodIntent.setData(
          android.net.Uri.parse("anyta-mood://widget/" + appWidgetId + "/mood/" + moodId));
      PendingIntent moodPending =
          PendingIntent.getBroadcast(
              context,
              requestCode(appWidgetId, 200 + i),
              moodIntent,
              PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      views.setOnClickPendingIntent(buttonId, moodPending);
    }

    appWidgetManager.updateAppWidget(appWidgetId, views);
  }

  private static String emptyFallback(String value, String fallback) {
    return value == null || value.trim().isEmpty() ? fallback : value;
  }

  private static int requestCode(int appWidgetId, int base) {
    return (appWidgetId * 32) + base;
  }

  public static void refreshAll(Context context) {
    AppWidgetManager manager = AppWidgetManager.getInstance(context);
    ComponentName component = new ComponentName(context, MoodWidgetProvider.class);
    int[] ids = manager.getAppWidgetIds(component);
    if (ids == null || ids.length == 0) return;
    for (int id : ids) {
      updateAppWidget(context, manager, id);
    }
  }
}
