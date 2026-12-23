package cn.toside.music.mobile.lyric;

import android.content.Context;
import android.graphics.Typeface;
import android.os.Handler;

public class Utils {
  public static final String FONT_HARMONY = "harmony";
  public static final String FONT_SERIF = "serif";
  public static final String FONT_SYSTEM = "system";

  private static volatile Typeface cachedHarmonyTypeface = null;
  private static volatile boolean harmonyLoadAttempted = false;

  public static Typeface loadFont(Context context, String fontFamily) {
    if (FONT_SERIF.equalsIgnoreCase(fontFamily)) {
      return Typeface.create(Typeface.SERIF, Typeface.BOLD);
    }
    if (FONT_SYSTEM.equalsIgnoreCase(fontFamily)) {
      return Typeface.DEFAULT_BOLD;
    }
    // 默认：华为 HarmonyOS Sans SC（assets/fonts/HarmonyOS_Sans_SC.ttf）
    if (!harmonyLoadAttempted && context != null) {
      harmonyLoadAttempted = true;
      try {
        cachedHarmonyTypeface = Typeface.createFromAsset(context.getAssets(), "fonts/HarmonyOS_Sans_SC.ttf");
      } catch (Throwable ignored) {
        cachedHarmonyTypeface = null;
      }
    }
    return cachedHarmonyTypeface != null ? cachedHarmonyTypeface : Typeface.DEFAULT_BOLD;
  }

  // https://gist.github.com/mathew-kurian/2bd2b8b3a2f6438d6786
  public static Object setTimeout(Runnable runnable, long delay) {
    return new TimeoutEvent(runnable, delay);
  }

  public static void clearTimeout(Object timeoutEvent) {
    if (timeoutEvent instanceof TimeoutEvent) {
      ((TimeoutEvent) timeoutEvent).cancelTimeout();
    }
  }

  private static class TimeoutEvent {
    private static final Handler handler = new Handler();
    private volatile Runnable runnable;

    private TimeoutEvent(Runnable task, long delay) {
      runnable = task;
      handler.postDelayed(() -> {
        if (runnable != null) {
          runnable.run();
        }
      }, delay);
    }

    private void cancelTimeout() {
      runnable = null;
    }
  }
}
