package cn.toside.music.mobile.voice;

import android.content.Context;
import android.content.Intent;
import android.util.Log;

public final class VoiceStateReporter {
  private static final String ACTION_NOTIFY = "com.byd.action.NOTIFY_AUTOVOICE_CURRENT_STATE";
  private static final String PKG_AUTOVOICE = "com.byd.autovoice";
  private static final String TAG = "VoiceState";
  private static String sLastKey;

  private VoiceStateReporter() {}

  public static void reset() {
    sLastKey = null;
  }

  public static void report(Context context, boolean isPlaying, String songName, String artist) {
    if (context == null || songName == null || songName.isEmpty()) {
      return;
    }
    if (artist == null) {
      artist = "";
    }
    String key = (isPlaying ? "play" : "pause") + "|" + songName + "|" + artist;
    if (key.equals(sLastKey)) {
      return;
    }
    sLastKey = key;
    try {
      Intent intent = new Intent(ACTION_NOTIFY);
      intent.setPackage(PKG_AUTOVOICE);
      intent.putExtra("EXTRA_PACKAGE_NAME", context.getPackageName());
      // 比亚迪原始协议字段名即 EXTRA_PALY_STATE
      intent.putExtra("EXTRA_PALY_STATE", isPlaying ? 1 : 0);
      intent.putExtra("EXTRA_PROGRAM_NAME", songName);
      intent.putExtra("EXTRA_PROGRAM_TAGS", artist);
      intent.putExtra("EXTRA_APPLICATION_TYPE", 1);
      context.sendBroadcast(intent);
      Log.d(TAG, "reported: " + key);
    } catch (Exception e) {
      Log.w(TAG, "report failed", e);
    }
  }
}
