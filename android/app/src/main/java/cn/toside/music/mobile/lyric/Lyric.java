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
  int lastLine = 0;
  List lines = new ArrayList();
  boolean isShowTranslation;
  boolean isShowRoma;
  boolean isShowLyricView = false;
  boolean isSendLyricTextEvent = false;
  boolean isScreenOff = false;
  boolean isOverlayVisible = true;
  int maxLineNum = 2;
  float bgAlpha = 0.35f;
  String toggleAnimaStyle = LyricSwitchView.ANIMA_SPRING_UP;
  String fontFamily = Utils.FONT_HARMONY;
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
    if (isDisableAutoPause()) return;
    setTempPause(true);
  }

  private void handleScreenOn() {
    isScreenOff = false;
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

  private void setCurrentLyric(String lyric, ArrayList<String> extendedLyrics, ArrayList<String> upcomingLyrics) {
    if (isShowLyricView && !isScreenOff && lyricView != null) {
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
    if (lineNum >= 0 && lineNum < lines.size()) {
      HashMap line = (HashMap) lines.get(lineNum);
      if (line != null) {
        ArrayList<String> upcoming = collectUpcomingLines(lineNum);
        setCurrentLyric((String) line.get("text"), (ArrayList<String>) line.get("extendedLyrics"), upcoming);
        return;
      }
    }
    setCurrentLyric("", new ArrayList<>(0), new ArrayList<>(0));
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
      if (options.containsKey("toggleAnimaStyle")) {
        toggleAnimaStyle = LyricSwitchView.normalizeAnimaType(options.getString("toggleAnimaStyle", toggleAnimaStyle));
      } else {
        options.putString("toggleAnimaStyle", toggleAnimaStyle);
      }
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
      if (options.containsKey("visible")) {
        isOverlayVisible = options.getBoolean("visible", isOverlayVisible);
      } else {
        options.putBoolean("visible", isOverlayVisible);
      }
    }
    if (isShowLyricView) {
      if (lyricView != null) {
        lyricView.setToggleAnimaStyle(toggleAnimaStyle);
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
    handleGetCurrentLyric(-1);
  }

  @Override
  public void onPlay(int lineNum) {
    handleGetCurrentLyric(lineNum);
  }

  public void pauseLyric() {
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

  public void setToggleAnimaStyle(String style) {
    this.toggleAnimaStyle = LyricSwitchView.normalizeAnimaType(style);
    if (lyricView == null) return;
    lyricView.setToggleAnimaStyle(this.toggleAnimaStyle);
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
