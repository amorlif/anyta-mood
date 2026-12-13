package com.anyta.mood;

import android.content.Context;
import android.content.SharedPreferences;

public final class MoodWidgetStore {
  public static final String PREFS = "mood_widget_prefs";
  public static final String ACTION_SET_MOOD = "com.anyta.mood.SET_MOOD";
  public static final String ACTION_REFRESH = "com.anyta.mood.REFRESH_PRESENCE";
  public static final String EXTRA_MOOD_ID = "moodId";

  public static final String ME_NAME = "meName";
  public static final String ME_EMOJI = "meEmoji";
  public static final String ME_MOOD = "meMood";
  public static final String ME_MOOD_ID = "meMoodId";
  public static final String ME_ACTIVITY = "meActivity";
  public static final String ME_NOTE = "meNote";
  public static final String PARTNER_NAME = "partnerName";
  public static final String PARTNER_EMOJI = "partnerEmoji";
  public static final String PARTNER_MOOD = "partnerMood";
  public static final String PARTNER_MOOD_ID = "partnerMoodId";
  public static final String PARTNER_ACTIVITY = "partnerActivity";
  public static final String PAIRED = "paired";
  public static final String ROOM_CODE = "roomCode";
  public static final String API_BASE = "apiBase";
  public static final String TOKEN = "token";
  public static final String UPDATED_AT = "updatedAt";

  private MoodWidgetStore() {}

  public static SharedPreferences prefs(Context context) {
    return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
  }

  public static String[] moodMeta(String moodId) {
    if (moodId == null || moodId.isEmpty()) return new String[] {"·", "пока тихо", ""};
    switch (moodId) {
      case "joy":
        return new String[] {"😊", "Радость", "joy"};
      case "calm":
        return new String[] {"😌", "Спокойствие", "calm"};
      case "inspired":
        return new String[] {"💼", "Занят/а", "inspired"};
      case "neutral":
        return new String[] {"😐", "Нейтрально", "neutral"};
      case "tired":
        return new String[] {"😴", "Усталость", "tired"};
      case "sad":
        return new String[] {"😔", "Грусть", "sad"};
      case "anxious":
        return new String[] {"😰", "Тревога", "anxious"};
      case "irritated":
        return new String[] {"😤", "Раздражение", "irritated"};
      default:
        return new String[] {"·", "пока тихо", ""};
    }
  }

  public static void setMyMood(Context context, String moodId) {
    String[] meta = moodMeta(moodId);
    prefs(context)
        .edit()
        .putString(ME_MOOD_ID, moodId)
        .putString(ME_EMOJI, meta[0])
        .putString(ME_MOOD, meta[1])
        .putString(UPDATED_AT, Long.toString(System.currentTimeMillis()))
        .apply();
  }

  public static void applyPresence(
      Context context,
      String meName,
      String meEmoji,
      String meMood,
      String meMoodId,
      String meActivity,
      String meNote,
      String partnerName,
      String partnerEmoji,
      String partnerMood,
      String partnerMoodId,
      String partnerActivity,
      boolean paired,
      String roomCode,
      String updatedAt) {
    prefs(context)
        .edit()
        .putString(ME_NAME, meName)
        .putString(ME_EMOJI, meEmoji)
        .putString(ME_MOOD, meMood)
        .putString(ME_MOOD_ID, meMoodId == null ? "" : meMoodId)
        .putString(ME_ACTIVITY, meActivity)
        .putString(ME_NOTE, meNote == null ? "" : meNote)
        .putString(PARTNER_NAME, partnerName)
        .putString(PARTNER_EMOJI, partnerEmoji)
        .putString(PARTNER_MOOD, partnerMood)
        .putString(PARTNER_MOOD_ID, partnerMoodId == null ? "" : partnerMoodId)
        .putString(PARTNER_ACTIVITY, partnerActivity)
        .putBoolean(PAIRED, paired)
        .putString(ROOM_CODE, roomCode == null ? "" : roomCode)
        .putString(UPDATED_AT, updatedAt)
        .apply();
  }

  public static void save(
      Context context,
      String meName,
      String meEmoji,
      String meMood,
      String meMoodId,
      String meActivity,
      String meNote,
      String partnerName,
      String partnerEmoji,
      String partnerMood,
      String partnerMoodId,
      String partnerActivity,
      boolean paired,
      String roomCode,
      String apiBase,
      String token,
      String updatedAt) {
    prefs(context)
        .edit()
        .putString(ME_NAME, meName)
        .putString(ME_EMOJI, meEmoji)
        .putString(ME_MOOD, meMood)
        .putString(ME_MOOD_ID, meMoodId == null ? "" : meMoodId)
        .putString(ME_ACTIVITY, meActivity)
        .putString(ME_NOTE, meNote == null ? "" : meNote)
        .putString(PARTNER_NAME, partnerName)
        .putString(PARTNER_EMOJI, partnerEmoji)
        .putString(PARTNER_MOOD, partnerMood)
        .putString(PARTNER_MOOD_ID, partnerMoodId == null ? "" : partnerMoodId)
        .putString(PARTNER_ACTIVITY, partnerActivity)
        .putBoolean(PAIRED, paired)
        .putString(ROOM_CODE, roomCode == null ? "" : roomCode)
        .putString(API_BASE, apiBase == null ? "" : apiBase)
        .putString(TOKEN, token == null ? "" : token)
        .putString(UPDATED_AT, updatedAt)
        .apply();
  }

  public static void clearAuth(Context context) {
    prefs(context).edit().putString(API_BASE, "").putString(TOKEN, "").putBoolean(PAIRED, false).apply();
  }
}
