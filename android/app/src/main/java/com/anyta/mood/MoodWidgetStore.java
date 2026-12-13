package com.anyta.mood;

import android.content.Context;
import android.content.SharedPreferences;

public final class MoodWidgetStore {
  public static final String PREFS = "mood_widget_prefs";

  public static final String ME_NAME = "meName";
  public static final String ME_EMOJI = "meEmoji";
  public static final String ME_MOOD = "meMood";
  public static final String ME_ACTIVITY = "meActivity";
  public static final String PARTNER_NAME = "partnerName";
  public static final String PARTNER_EMOJI = "partnerEmoji";
  public static final String PARTNER_MOOD = "partnerMood";
  public static final String PARTNER_ACTIVITY = "partnerActivity";
  public static final String PAIRED = "paired";
  public static final String UPDATED_AT = "updatedAt";

  private MoodWidgetStore() {}

  public static SharedPreferences prefs(Context context) {
    return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
  }

  public static void save(
      Context context,
      String meName,
      String meEmoji,
      String meMood,
      String meActivity,
      String partnerName,
      String partnerEmoji,
      String partnerMood,
      String partnerActivity,
      boolean paired,
      String updatedAt) {
    prefs(context)
        .edit()
        .putString(ME_NAME, meName)
        .putString(ME_EMOJI, meEmoji)
        .putString(ME_MOOD, meMood)
        .putString(ME_ACTIVITY, meActivity)
        .putString(PARTNER_NAME, partnerName)
        .putString(PARTNER_EMOJI, partnerEmoji)
        .putString(PARTNER_MOOD, partnerMood)
        .putString(PARTNER_ACTIVITY, partnerActivity)
        .putBoolean(PAIRED, paired)
        .putString(UPDATED_AT, updatedAt)
        .apply();
  }
}
