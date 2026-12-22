package cn.toside.music.mobile.lyric;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Bundle;
import android.util.Log;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.WritableMap;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Objects;

public class Lyric extends LyricPlayer {
  LyricView lyricView = null;
  LyricEvent lyricEvent = null;
  ReactApplicationContext reactAppContext;

  boolean isRunPlayer = false;
  // String lastText = "LX Music ^-^";
  int lastLine = 0;
  List lines = new ArrayList();
  boolean isShowTranslation;
  boolean isShowRoma;
  boolean isShowLyricView = false;
  boolean isSendLyricTextEvent = false;
  boolean isScreenOff = false;
  boolean isParticleEffect = false;
  boolean isOverlayVisible = true;
  int maxLineNum = 2;
  int preSwitchedLine = -1;
  float bgAlpha = 0.35f;
  String particleColorMode = "colorful";
  String particleStyle = ParticleLyricView.STYLE_CONVERGE;
  int particleDensity = 2;
  int particleSpeed = 3;
  String fontFamily = ParticleLyricView.FONT_HARMONY;
  float lineSpacingDp = 6f;
  String lyricText = "";
  String translationText = "";
  String romaLyricText = "";

  Lyric(ReactApplicationContext reactContext, boolean isShowTranslation, boolean isShowRoma, float playbackRate) {
    this.reactAppContext = reactContext;
    this.isShowTranslation = isShowTranslation;
    this.isShowRoma = isShowRoma;
    this.playbackRate = playbackRate;
    registerScreenBroadcastReceiver();
    // checkA2DPConnection(reactContext);
  }

  private void registerScreenBroadcastReceiver() {
    final IntentFilter theFilter = new IntentFilter();
    /** System Defined Broadcast */
    theFilter.addAction(Intent.ACTION_SCREEN_ON);
    theFilter.addAction(Intent.ACTION_SCREEN_OFF);

    BroadcastReceiver screenOnOffReceiver = new BroadcastReceiver() {
      @Override
      public void onReceive(Context context, Intent intent) {
        String strAction = intent.getAction();

        switch (Objects.requireNonNull(strAction)) {
          case Intent.ACTION_SCREEN_OFF:
            Log.d("Lyric", "ACTION_SCREEN_OFF");
            handleScreenOff();
            break;
          case Intent.ACTION_SCREEN_ON:
            Log.d("Lyric", "ACTION_SCREEN_ON");
            handleScreenOn();
            break;
        }
      }
    };

    reactAppContext.registerReceiver(screenOnOffReceiver, theFilter);
  }

  private boolean isDisableAutoPause() {
    return !isRunPlayer || isSendLyricTextEvent;
  }
  private void handleScreenOff() {
    isScreenOff = true;
    preSwitchedLine = -1;
    if (isDisableAutoPause()) return;
    setTempPause(true);
  }

  private void handleScreenOn() {
    isScreenOff = false;
    preSwitchedLine = -1;
    if (isDisableAutoPause()) return;
    if (lyricView == null) lyricView = new LyricView(reactAppContext, lyricEvent);
    lyricView.runOnMain(() -> {
      handleGetCurrentLyric(lastLine);
      setTempPause(false);
    });
  }

  private void pausePlayer() {
    if (!isRunPlayer || isShowLyricView || isSendLyricTextEvent) return;
    isRunPlayer = false;
    this.pause();
  }

  private ArrayList<String> collectUpcomingLines(int lineNum) {
    ArrayList<String> upcoming = new ArrayList<>();
    int needUpcoming = Math.max(0, maxLineNum - 1);
    for (int idx = lineNum + 1; idx < lines.size() && upcoming.size() < needUpcoming; idx++) {
      HashMap nextLine = (HashMap) lines.get(idx);
      if (nextLine != null) {
        String nextText = (String) nextLine.get("text");
        if (nextText != null && !nextText.trim().isEmpty()) {
          upcoming.add(nextText.trim());
        }
      }
    }
    return upcoming;
  }

  private void setCurrentLyric(String lyric, ArrayList<String> extendedLyrics, ArrayList<String> upcomingLyrics, boolean updateOverlay) {
    if (updateOverlay && isShowLyricView && !isScreenOff && lyricView != null) {
      lyricView.setLyric(lyric, extendedLyrics, upcomingLyrics);
    }
    if (isSendLyricTextEvent) {
      WritableMap params = Arguments.createMap();
      params.putString("text", lyric);
      params.putArray("extendedLyrics", Arguments.makeNativeArray(extendedLyrics));
      lyricEvent.sendEvent(lyricEvent.LYRIC_Line_PLAY, params);
    }
  }

  private void handleGetCurrentLyric(int lineNum) {
    lastLine = lineNum;
    boolean alreadyPreSwitched = (preSwitchedLine == lineNum && lineNum >= 0);
    preSwitchedLine = -1;
    if (lineNum >= 0 && lineNum < lines.size()) {
      HashMap line = (HashMap) lines.get(lineNum);
      if (line != null) {
        ArrayList<String> upcoming = collectUpcomingLines(lineNum);
        setCurrentLyric((String) line.get("text"), (ArrayList<String>) line.get("extendedLyrics"), upcoming, !alreadyPreSwitched);
        return;
      }
    }
    setCurrentLyric("", new ArrayList<>(0), new ArrayList<>(0), true);
  }

  public void setSendLyricTextEvent(boolean isSend) {
    if (isSendLyricTextEvent == isSend) return;
    isSendLyricTextEvent = isSend;
    if (isSend) {
      if (lyricEvent == null) lyricEvent = new LyricEvent(reactAppContext);
      isRunPlayer = true;
    } else {
      pausePlayer();
    }
  }

  public void showDesktopLyric(Bundle options, Promise promise) {
    if (options != null) {
      if (options.containsKey("maxLineNum")) {
        maxLineNum = Math.max(1, (int) options.getDouble("maxLineNum", maxLineNum));
      }
      if (options.containsKey("bgAlpha")) {
        bgAlpha = (float) options.getDouble("bgAlpha", bgAlpha);
      } else {
        options.putDouble("bgAlpha", bgAlpha);
      }
      if (options.containsKey("particleColorMode")) {
        particleColorMode = options.getString("particleColorMode", particleColorMode);
      } else {
        options.putString("particleColorMode", particleColorMode);
      }
      if (options.containsKey("particleStyle")) {
        particleStyle = options.getString("particleStyle", particleStyle);
      } else {
        options.putString("particleStyle", particleStyle);
      }
      if (options.containsKey("particleDensity")) {
        particleDensity = (int) options.getDouble("particleDensity", particleDensity);
      } else {
        options.putDouble("particleDensity", particleDensity);
      }
      if (options.containsKey("particleSpeed")) {
        particleSpeed = (int) options.getDouble("particleSpeed", particleSpeed);
      } else {
        options.putDouble("particleSpeed", particleSpeed);
      }
      setPreSwitchLeadMs(ParticleLyricView.preSwitchLeadForSpeed(particleSpeed));
      if (options.containsKey("fontFamily")) {
        fontFamily = options.getString("fontFamily", fontFamily);
      } else {
        options.putString("fontFamily", fontFamily);
      }
      if (options.containsKey("lineSpacing")) {
        lineSpacingDp = (float) options.getDouble("lineSpacing", lineSpacingDp);
      } else {
        options.putDouble("lineSpacing", lineSpacingDp);
      }
      if (options.containsKey("isParticleEffect")) {
        isParticleEffect = options.getBoolean("isParticleEffect", isParticleEffect);
      } else {
        options.putBoolean("isParticleEffect", isParticleEffect);
      }
      if (options.containsKey("visible")) {
        isOverlayVisible = options.getBoolean("visible", isOverlayVisible);
      } else {
        options.putBoolean("visible", isOverlayVisible);
      }
    }
    if (isShowLyricView) {
      if (lyricView != null) {
        lyricView.setParticleEffect(isParticleEffect);
        lyricView.setParticleColorMode(particleColorMode);
        lyricView.setParticleStyle(particleStyle);
        lyricView.setParticleDensity(particleDensity);
        lyricView.setParticleSpeed(particleSpeed);
        lyricView.setFontFamily(fontFamily);
        lyricView.setLineSpacing(lineSpacingDp);
        lyricView.setBgAlpha(bgAlpha);
        lyricView.setOverlayVisible(isOverlayVisible);
      }
      promise.resolve(null);
      return;
    }
    if (lyricEvent == null) lyricEvent = new LyricEvent(reactAppContext);
    isShowLyricView = true;
    if (lyricView == null) lyricView = new LyricView(reactAppContext, lyricEvent);
    final LyricView targetView = lyricView;
    targetView.runOnMain(() -> {
      try {
        targetView.showLyricView(options);
        isRunPlayer = true;
        promise.resolve(null);
      } catch (Exception e) {
        isShowLyricView = false;
        Log.e("Lyric", e.getMessage() != null ? e.getMessage() : "showDesktopLyric error");
        promise.reject(e);
      }
    });
  }

  public void hideDesktopLyric() {
    if (!isShowLyricView) return;
    isShowLyricView = false;
    preSwitchedLine = -1;
    pausePlayer();
    if (lyricView != null) {
      lyricView.destroy();
      lyricView = null;
    }
  }

  private void refreshLyric() {
    if (!isRunPlayer) return;
    ArrayList<String> extendedLyrics = new ArrayList<>(2);
    if (isShowTranslation && !"".equals(translationText)) extendedLyrics.add(translationText);
    if (isShowRoma && !"".equals(romaLyricText)) extendedLyrics.add(romaLyricText);
    super.setLyric(lyricText, extendedLyrics);
  }

  public void setLyric(String lyric, String translation, String romaLyric) {
    lyricText = lyric;
    translationText = translation;
    romaLyricText = romaLyric;
    refreshLyric();
  }

  @Override
  public void onSetLyric(List lines) {
    this.lines = lines;
    preSwitchedLine = -1;
    handleGetCurrentLyric(-1);
  }

  @Override
  public void onPreSwitch(int nextLineNum) {
    if (!isShowLyricView || !isParticleEffect || isScreenOff || lyricView == null) return;
    if (nextLineNum < 0 || nextLineNum >= lines.size()) return;
    HashMap nextLine = (HashMap) lines.get(nextLineNum);
    if (nextLine == null) return;
    preSwitchedLine = nextLineNum;
    ArrayList<String> upcoming = collectUpcomingLines(nextLineNum);
    lyricView.setLyric((String) nextLine.get("text"), (ArrayList<String>) nextLine.get("extendedLyrics"), upcoming);
  }

  @Override
  public void onPlay(int lineNum) {
    handleGetCurrentLyric(lineNum);
  }

  public void pauseLyric() {
    preSwitchedLine = -1;
    pause();
    if (!isRunPlayer) return;
    handleGetCurrentLyric(-1);
  }

  public void lockLyric() {
    if (lyricView == null) return;
    lyricView.lockView();
  }

  public void unlockLyric() {
    if (lyricView == null) return;
    lyricView.unlockView();
  }

  public void setMaxLineNum(int maxLineNum) {
    this.maxLineNum = Math.max(1, maxLineNum);
    if (lyricView == null) return;
    lyricView.setMaxLineNum(this.maxLineNum);
    if (isShowLyricView && lastLine >= 0 && lastLine < lines.size()) {
      handleGetCurrentLyric(lastLine);
    }
  }

  public void setWidth(int width) {
    if (lyricView == null) return;
    lyricView.setWidth(width);
  }

  public void setSingleLine(boolean singleLine) {
    if (lyricView == null) return;
    lyricView.setSingleLine(singleLine);
  }

  public void setShowToggleAnima(boolean showToggleAnima) {
    if (lyricView == null) return;
    lyricView.setShowToggleAnima(showToggleAnima);
  }

  public void toggleTranslation(boolean isShowTranslation) {
    this.isShowTranslation = isShowTranslation;
    refreshLyric();
  }

  public void toggleRoma(boolean isShowRoma) {
    this.isShowRoma = isShowRoma;
    refreshLyric();
  }

  public void setPlayedColor(String unplayColor, String playedColor, String shadowColor) {
    if (lyricView == null) return;
    lyricView.setColor(unplayColor, playedColor, shadowColor);
  }

  public void setAlpha(float alpha) {
    if (lyricView == null) return;
    lyricView.setAlpha(alpha);
  }

  public void setBgAlpha(float bgAlpha) {
    this.bgAlpha = bgAlpha;
    if (lyricView == null) return;
    lyricView.setBgAlpha(bgAlpha);
  }

  public void setTextSize(float size) {
    if (lyricView == null) return;
    lyricView.setTextSize(size);
  }

  public void setLyricTextPosition(String positionX, String positionY) {
    if (lyricView == null) return;
    lyricView.setLyricTextPosition(positionX, positionY);
  }

  public void setParticleEffect(boolean enabled) {
    this.isParticleEffect = enabled;
    if (lyricView == null) return;
    lyricView.setParticleEffect(enabled);
  }

  public void setParticleColorMode(String mode) {
    this.particleColorMode = mode;
    if (lyricView == null) return;
    lyricView.setParticleColorMode(mode);
  }

  public void setParticleStyle(String style) {
    this.particleStyle = style;
    if (lyricView == null) return;
    lyricView.setParticleStyle(style);
  }

  public void setParticleDensity(int level) {
    this.particleDensity = Math.max(1, Math.min(5, level));
    if (lyricView == null) return;
    lyricView.setParticleDensity(this.particleDensity);
  }

  public void setParticleSpeed(int level) {
    this.particleSpeed = Math.max(1, Math.min(5, level));
    setPreSwitchLeadMs(ParticleLyricView.preSwitchLeadForSpeed(this.particleSpeed));
    if (lyricView == null) return;
    lyricView.setParticleSpeed(this.particleSpeed);
  }

  public void setLineSpacing(float dp) {
    this.lineSpacingDp = Math.max(0f, Math.min(40f, dp));
    if (lyricView == null) return;
    lyricView.setLineSpacing(this.lineSpacingDp);
  }

  public void setFontFamily(String family) {
    this.fontFamily = family;
    if (lyricView == null) return;
    lyricView.setFontFamily(family);
  }

  public void setOverlayVisible(boolean visible) {
    this.isOverlayVisible = visible;
    if (lyricView == null) return;
    lyricView.setOverlayVisible(visible);
  }
}
