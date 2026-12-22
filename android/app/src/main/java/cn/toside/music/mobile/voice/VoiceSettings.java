package cn.toside.music.mobile.voice;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * 比亚迪小迪语音对接开关存储：
 * - voice_enabled: 总开关，默认 true（开启，与参考车机版保持一致）
 * - voice_tip_enabled: 收到语音/按键指令时是否弹 Toast 提示，默认 true
 */
public final class VoiceSettings {
  private static final String PREF_NAME = "voice_settings";
  private static final String KEY_ENABLED = "voice_enabled_v2";
  private static final String KEY_TIP_ENABLED = "voice_tip_enabled";

  private VoiceSettings() {}

  private static SharedPreferences prefs(Context context) {
    return context.getApplicationContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
  }

  public static boolean isEnabled(Context context) {
    if (context == null) return true;
    return prefs(context).getBoolean(KEY_ENABLED, true);
  }

  public static void setEnabled(Context context, boolean enabled) {
    if (context == null) return;
    prefs(context).edit().putBoolean(KEY_ENABLED, enabled).apply();
  }

  public static boolean isTipEnabled(Context context) {
    if (context == null) return true;
    return prefs(context).getBoolean(KEY_TIP_ENABLED, true);
  }

  public static void setTipEnabled(Context context, boolean enabled) {
    if (context == null) return;
    prefs(context).edit().putBoolean(KEY_TIP_ENABLED, enabled).apply();
  }
}
