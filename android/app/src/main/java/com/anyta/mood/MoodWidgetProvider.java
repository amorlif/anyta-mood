package com.anyta.mood;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class MoodWidgetProvider extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
    for (int appWidgetId : appWidgetIds) {
      updateAppWidget(context, appWidgetManager, appWidgetId);
    }
  }

  static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
    SharedPreferences prefs = MoodWidgetStore.prefs(context);
    RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.mood_widget);

    views.setTextViewText(R.id.widget_title, "anyta<3");
    views.setTextViewText(R.id.widget_me_name, prefs.getString(MoodWidgetStore.ME_NAME, "Я"));
    views.setTextViewText(R.id.widget_me_emoji, prefs.getString(MoodWidgetStore.ME_EMOJI, "·"));
    views.setTextViewText(R.id.widget_me_mood, prefs.getString(MoodWidgetStore.ME_MOOD, "пока тихо"));
    views.setTextViewText(
        R.id.widget_me_activity, prefs.getString(MoodWidgetStore.ME_ACTIVITY, "чем занят(а) — не указано"));

    views.setTextViewText(
        R.id.widget_partner_name, prefs.getString(MoodWidgetStore.PARTNER_NAME, "Пара"));
    views.setTextViewText(
        R.id.widget_partner_emoji, prefs.getString(MoodWidgetStore.PARTNER_EMOJI, "·"));
    views.setTextViewText(
        R.id.widget_partner_mood, prefs.getString(MoodWidgetStore.PARTNER_MOOD, "ожидаем"));
    views.setTextViewText(
        R.id.widget_partner_activity,
        prefs.getString(MoodWidgetStore.PARTNER_ACTIVITY, "ещё не в комнате"));

    Intent intent = new Intent(context, MainActivity.class);
    intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent pendingIntent =
        PendingIntent.getActivity(
            context,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    views.setOnClickPendingIntent(R.id.widget_root, pendingIntent);

    appWidgetManager.updateAppWidget(appWidgetId, views);
  }

  public static void refreshAll(Context context) {
    AppWidgetManager manager = AppWidgetManager.getInstance(context);
    ComponentName component = new ComponentName(context, MoodWidgetProvider.class);
    int[] ids = manager.getAppWidgetIds(component);
    if (ids == null || ids.length == 0) return;
    Intent intent = new Intent(context, MoodWidgetProvider.class);
    intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
    intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
    context.sendBroadcast(intent);
  }
}
