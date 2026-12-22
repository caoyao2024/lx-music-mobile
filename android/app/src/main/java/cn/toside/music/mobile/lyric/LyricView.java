package cn.toside.music.mobile.lyric;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.TextPaint;
import android.text.style.ForegroundColorSpan;
import android.text.style.RelativeSizeSpan;
import android.text.style.StyleSpan;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Display;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.OrientationEventListener;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.WritableMap;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class LyricView extends Activity implements View.OnTouchListener {
  FrameLayout overlayContainer = null;
  LyricSwitchView textView = null;
  ParticleLyricView particleView = null;
  WindowManager windowManager = null;
  WindowManager.LayoutParams layoutParams = null;
  final private ReactApplicationContext reactContext;
  final private LyricEvent lyricEvent;

  private float lastX; //上一次位置的X.Y坐标
  private float lastY;
  private float nowX;  //当前移动位置的X.Y坐标
  private float nowY;
  private float tranX; //悬浮窗移动位置的相对值
  private float tranY;
  private float prevViewPercentageX = 0;
  private float prevViewPercentageY = 0;
  private float widthPercentage = 1f;

  private float preY = 0;

  private boolean isLock = false;
  private boolean isSingleLine = false;
  private boolean isShowToggleAnima = false;
  private boolean isParticleEffect = false;
  private boolean isColorfulParticles = true;
  private String particleStyle = ParticleLyricView.STYLE_CONVERGE;
  private int particleDensity = 2;
  private int particleSpeed = 3;
  private String fontFamily = ParticleLyricView.FONT_HARMONY;
  private float lineSpacingDp = 6f;
  private boolean isOverlayVisible = true;
  private String unplayColor = "#5CE1E6";
  private String playedColor = "#00F076";
  private String shadowColor = "rgba(0, 0, 0, 0.88)";
  private String textX = "CENTER";
  private String textY = "TOP";
  private float alpha = 1f;       // 歌词文字透明度（独立于背景）
  private float bgAlpha = 0.35f;  // 悬浮窗背景透明度（独立于歌词文字）
  private float textSize = 22f;
  private int maxWidth = 0;
  private int maxHeight = 0;

  private int maxLineNum = 2;
  private String currentLyric = "LX Music ^-^";
  private ArrayList<String> currentExtendedLyrics = new ArrayList<>();
  private ArrayList<String> currentUpcomingLyrics = new ArrayList<>();

  private int mLastRotation;
  private OrientationEventListener orientationEventListener = null;

  final Handler mainHandler;
  final Runnable fixViewPositionRunnable = this::updateViewPosition;

  LyricView(ReactApplicationContext reactContext, LyricEvent lyricEvent) {
    this.reactContext = reactContext;
    this.lyricEvent = lyricEvent;
    this.mainHandler = new Handler(Looper.getMainLooper());
  }

  public void runOnMain(Runnable action) {
    if (Looper.myLooper() == Looper.getMainLooper()) {
      action.run();
    } else {
      mainHandler.post(action);
    }
  }

  private void listenOrientationEvent() {
    if (orientationEventListener == null) {
      orientationEventListener = new OrientationEventListener(reactContext, SensorManager.SENSOR_DELAY_NORMAL) {
        @Override
        public void onOrientationChanged(int orientation) {
          if (windowManager == null) return;
          Display display = windowManager.getDefaultDisplay();
          int rotation = display.getRotation();
          if (rotation != mLastRotation) {
            mainHandler.postDelayed(fixViewPositionRunnable, 300);
          }
          mLastRotation = rotation;
        }
      };
    }
    if (orientationEventListener.canDetectOrientation()) {
      orientationEventListener.enable();
    }
  }

  private void removeOrientationEvent() {
    if (orientationEventListener == null) return;
    orientationEventListener.disable();
  }

  private int getLayoutParamsFlags() {
    int flag = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
      WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL |
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN |
      WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS;

    if (isLock) {
      flag = flag | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
    }

    return flag;
  }

  /**
   * update screen width and height
   * @return has updated
   */
  private boolean updateWH() {
    if (windowManager == null) return false;
    Display display = windowManager.getDefaultDisplay();
    Point size = new Point();
    display.getRealSize(size);
    if (maxWidth == size.x && maxHeight == size.y) return false;
    maxWidth = size.x;
    maxHeight = size.y;
    return true;
  }

  private TextPaint getActivePaint() {
    if (isParticleEffect && particleView != null) {
      return particleView.getPaint();
    }
    if (textView != null) {
      return textView.getPaint();
    }
    return null;
  }

  private void setLayoutParamsHeight() {
    if (overlayContainer == null || layoutParams == null) return;
    float density = reactContext.getResources().getDisplayMetrics().density;
    TextPaint paint = getActivePaint();
    int lineHeight = paint != null ? paint.getFontMetricsInt(null) : Math.round(32f * density);
    int lineSpacing = Math.round(Math.max(0f, lineSpacingDp) * density);
    int verticalPad = Math.round((isParticleEffect ? 24f : 18f) * density);
    int effectiveLines = isSingleLine ? 1 : Math.max(1, maxLineNum);
    int height = lineHeight * effectiveLines + lineSpacing * Math.max(0, effectiveLines - 1) + verticalPad + Math.round(6f * density);
    if (maxHeight > 100 && height > maxHeight - 100) height = maxHeight - 100;
    layoutParams.height = height;
    if (particleView != null) {
      particleView.setHeight(height);
    }
    if (textView != null) {
      textView.setHeight(height);
    }
  }

  private void fixViewPosition() {
    if (layoutParams == null) return;
    int maxX = Math.max(0, maxWidth - layoutParams.width);
    int x = (int) (maxWidth * prevViewPercentageX);
    if (x < 0) x = 0;
    else if (x > maxX) x = maxX;
    if (layoutParams.x != x) layoutParams.x = x;

    setLayoutParamsHeight();

    int maxY = Math.max(0, maxHeight - layoutParams.height);
    int y = (int) (maxHeight * prevViewPercentageY);
    if (y < 0) y = 0;
    else if (y > maxY) y = maxY;
    if (layoutParams.y != y) layoutParams.y = y;
  }

  private void updateViewPosition() {
    if (overlayContainer == null || windowManager == null || layoutParams == null) return;
    if (!updateWH()) return;

    int width = (int) (maxWidth * widthPercentage);
    if (layoutParams.width != width) {
      layoutParams.width = width;
      if (particleView != null) particleView.setWidth(width);
      if (textView != null) textView.setWidth(width);
    }

    fixViewPosition();
    safeUpdateViewLayout();
  }

  private void safeUpdateViewLayout() {
    if (windowManager == null || overlayContainer == null || layoutParams == null) return;
    try {
      windowManager.updateViewLayout(overlayContainer, layoutParams);
    } catch (Exception e) {
      Log.e("Lyric", "updateViewLayout error: " + e.getMessage());
    }
  }

  public void sendPositionEvent(float x, float y) {
    WritableMap params = Arguments.createMap();
    params.putDouble("x", x);
    params.putDouble("y", y);
    lyricEvent.sendEvent(lyricEvent.SET_VIEW_POSITION, params);
  }

  public void showLyricView(Bundle options) {
    isLock = options.getBoolean("isLock", isLock);
    isSingleLine = options.getBoolean("isSingleLine", isSingleLine);
    isShowToggleAnima = options.getBoolean("isShowToggleAnima", isShowToggleAnima);
    isParticleEffect = options.getBoolean("isParticleEffect", isParticleEffect);
    String colorMode = options.getString("particleColorMode", isColorfulParticles ? "colorful" : "theme");
    isColorfulParticles = !"theme".equalsIgnoreCase(colorMode);
    particleStyle = options.getString("particleStyle", particleStyle);
    particleDensity = (int) options.getDouble("particleDensity", particleDensity);
    particleSpeed = (int) options.getDouble("particleSpeed", particleSpeed);
    fontFamily = options.getString("fontFamily", fontFamily);
    lineSpacingDp = (float) options.getDouble("lineSpacing", lineSpacingDp);
    isOverlayVisible = options.getBoolean("visible", isOverlayVisible);
    unplayColor = options.getString("unplayColor", unplayColor);
    playedColor = options.getString("playedColor", playedColor);
    shadowColor = options.getString("shadowColor", shadowColor);
    prevViewPercentageX = (float) options.getDouble("lyricViewX", 0f) / 100f;
    prevViewPercentageY = (float) options.getDouble("lyricViewY", 0f) / 100f;
    textX = options.getString("textX", textX);
    textY = options.getString("textY", textY);
    alpha = (float) options.getDouble("alpha", alpha);
    bgAlpha = clamp01((float) options.getDouble("bgAlpha", bgAlpha));
    textSize = (float) options.getDouble("textSize", textSize);
    widthPercentage = (float) options.getDouble("width", 100) / 100f;
    maxLineNum = (int) options.getDouble("maxLineNum", maxLineNum);
    handleShowLyric();
    listenOrientationEvent();
  }

  public void showLyricView() {
    try {
      handleShowLyric();
    } catch (Exception e) {
      Log.e("Lyric", e.getMessage() != null ? e.getMessage() : "showLyricView error");
      return;
    }
    listenOrientationEvent();
  }

  private static float clamp01(float v) {
    return Math.max(0f, Math.min(1f, v));
  }

  public static int parseColor(String input) {
    if (input == null || input.isEmpty()) return Color.parseColor("#000000");
    if (input.startsWith("#")) return Color.parseColor(input);
    Pattern c = Pattern.compile("rgba? *\\( *(\\d+), *(\\d+), *(\\d+)(?:, *([\\d.]+))? *\\)");
    Matcher m = c.matcher(input);
    if (m.matches()) {
      int red = Integer.parseInt(m.group(1));
      int green = Integer.parseInt(m.group(2));
      int blue = Integer.parseInt(m.group(3));
      float a = 1;
      if (m.group(4) != null) a = Float.parseFloat(m.group(4));
      return Color.argb((int) (a * 255), red, green, blue);
    }
    return Color.parseColor("#000000");
  }

  private int resolveGravity() {
    int textPositionX;
    int textPositionY;
    switch (textX == null ? "" : textX.toUpperCase()) {
      case "CENTER":
        textPositionX = Gravity.CENTER_HORIZONTAL;
        break;
      case "RIGHT":
        textPositionX = Gravity.END;
        break;
      case "LEFT":
      default:
        textPositionX = Gravity.START;
        break;
    }
    switch (textY == null ? "" : textY.toUpperCase()) {
      case "CENTER":
        textPositionY = Gravity.CENTER_VERTICAL;
        break;
      case "BOTTOM":
        textPositionY = Gravity.BOTTOM;
        break;
      case "TOP":
      default:
        textPositionY = Gravity.TOP;
        break;
    }
    return textPositionX | textPositionY;
  }

  /**
   * 汇总副行歌词：优先当前行翻译/罗马音，剩余行数自动补齐后续即将演唱的歌词（真正支持多行显示）
   */
  private List<String> buildSecondaryLines(ArrayList<String> extendedLyrics, ArrayList<String> upcomingLyrics) {
    List<String> result = new ArrayList<>();
    if (isSingleLine || maxLineNum <= 1) return result;
    int remaining = maxLineNum - 1;
    if (extendedLyrics != null) {
      for (String lrc : extendedLyrics) {
        if (remaining <= 0) break;
        if (lrc != null && !lrc.trim().isEmpty()) {
          result.add(lrc.trim());
          remaining--;
        }
      }
    }
    if (upcomingLyrics != null) {
      for (String nextLrc : upcomingLyrics) {
        if (remaining <= 0) break;
        if (nextLrc != null && !nextLrc.trim().isEmpty()) {
          result.add(nextLrc.trim());
          remaining--;
        }
      }
    }
    return result;
  }

  /**
   * 为经典模式构建多行富文本：首行高亮加粗，后续翻译/下句以柔和未播放色和 0.85x 字号呈现
   */
  private CharSequence buildStyledClassicText(String primary, List<String> secondaryLines) {
    String base = primary == null ? "" : primary;
    if (secondaryLines == null || secondaryLines.isEmpty()) {
      return base;
    }
    SpannableStringBuilder ssb = new SpannableStringBuilder();
    int pColor = parseColor(playedColor);
    int rawUnplay = parseColor(unplayColor);
    int sAlpha = Math.round(Color.alpha(rawUnplay) * 0.96f);
    int sColor = Color.argb(sAlpha, Color.red(rawUnplay), Color.green(rawUnplay), Color.blue(rawUnplay));

    ssb.append(base);
    if (!base.isEmpty()) {
      ssb.setSpan(new ForegroundColorSpan(pColor), 0, base.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
      ssb.setSpan(new StyleSpan(Typeface.BOLD), 0, base.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    }
    for (String sec : secondaryLines) {
      if (ssb.length() > 0) ssb.append('\n');
      int start = ssb.length();
      ssb.append(sec);
      int end = ssb.length();
      ssb.setSpan(new ForegroundColorSpan(sColor), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
      ssb.setSpan(new StyleSpan(Typeface.BOLD), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
      ssb.setSpan(new RelativeSizeSpan(0.86f), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    }
    return ssb;
  }

  /**
   * 独立背景绘制：背景透明度完全由 bgAlpha 决定，与歌词文字 alpha 彻底解耦。
   * 未锁定状态下附加柔和边框便于车机拖动定位；锁定后完全无边框（bgAlpha=0 时彻底透明）。
   */
  private void applyContainerAppearance() {
    if (overlayContainer == null || layoutParams == null) return;
    layoutParams.flags = getLayoutParamsFlags();

    float density = reactContext.getResources().getDisplayMetrics().density;
    int bgA = Math.round(clamp01(bgAlpha) * 255f);

    if (isLock) {
      // Android 12+ 穿透点击系统上限要求窗口 alpha <= 0.8f
      if (Build.VERSION.SDK_INT > Build.VERSION_CODES.R) {
        layoutParams.alpha = 0.8f;
      }
      if (bgA <= 1) {
        overlayContainer.setBackgroundColor(Color.TRANSPARENT);
      } else {
        GradientDrawable bg = new GradientDrawable();
        bg.setShape(GradientDrawable.RECTANGLE);
        bg.setCornerRadius(12f * density);
        bg.setColor(Color.argb(bgA, 12, 14, 18));
        overlayContainer.setBackground(bg);
      }
    } else {
      if (Build.VERSION.SDK_INT > Build.VERSION_CODES.R) {
        layoutParams.alpha = 1.0f;
      }
      GradientDrawable bg = new GradientDrawable();
      bg.setShape(GradientDrawable.RECTANGLE);
      bg.setCornerRadius(12f * density);
      bg.setColor(Color.argb(bgA, 12, 14, 18));
      // 解锁拖动模式给予柔和边框提示，即便 bgAlpha=0 也能准确按住拖动
      bg.setStroke(Math.max(1, Math.round(1.2f * density)), Color.argb(120, 255, 255, 255));
      overlayContainer.setBackground(bg);
    }
  }

  private void attachActiveChildView() {
    if (overlayContainer == null) return;
    overlayContainer.removeAllViews();
    textView = null;
    particleView = null;

    int vis = isOverlayVisible ? View.VISIBLE : View.GONE;
    List<String> secondaryLines = buildSecondaryLines(currentExtendedLyrics, currentUpcomingLyrics);
    int grav = resolveGravity();

    if (isParticleEffect) {
      particleView = new ParticleLyricView(reactContext);
      particleView.setVisibility(vis);
      particleView.setTextColor(parseColor(playedColor));
      particleView.setSecondaryTextColor(parseColor(unplayColor));
      particleView.setShadowColor(parseColor(shadowColor));
      particleView.setColorful(isColorfulParticles);
      particleView.setStyle(particleStyle);
      particleView.setParticleDensity(particleDensity);
      particleView.setParticleSpeed(particleSpeed);
      particleView.setFontFamily(fontFamily);
      particleView.setLineSpacingDp(lineSpacingDp);
      particleView.setAlpha(alpha);
      particleView.setTextSize(textSize);
      particleView.setGravity(grav);
      particleView.setSingleLine(isSingleLine);
      particleView.setMaxLines(maxLineNum);
      if (layoutParams != null) {
        if (layoutParams.width > 0) particleView.setWidth(layoutParams.width);
        if (layoutParams.height > 0) particleView.setHeight(layoutParams.height);
      }
      overlayContainer.addView(
        particleView,
        new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
      );
      particleView.setLyricLines(currentLyric, secondaryLines);
    } else {
      float density = reactContext.getResources().getDisplayMetrics().density;
      textView = new LyricSwitchView(reactContext, isSingleLine, isShowToggleAnima);
      textView.setVisibility(vis);
      textView.setText("");
      textView.setTypeface(ParticleLyricView.loadFont(reactContext, fontFamily));
      textView.setLineSpacingPx(Math.max(0f, lineSpacingDp) * density);
      textView.setTextColor(parseColor(playedColor));
      textView.setShadowColor(parseColor(shadowColor));
      textView.setAlpha(alpha);
      textView.setTextSize(textSize);
      textView.setGravity(grav);
      if (!isSingleLine) {
        textView.setMaxLines(maxLineNum);
      }
      if (layoutParams != null) {
        if (layoutParams.width > 0) textView.setWidth(layoutParams.width);
        if (layoutParams.height > 0) textView.setHeight(layoutParams.height);
      }
      overlayContainer.addView(
        textView,
        new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
      );
      textView.setText(buildStyledClassicText(currentLyric, secondaryLines));
    }
  }

  private void renderCurrentLines() {
    if (overlayContainer == null) return;
    List<String> secondaryLines = buildSecondaryLines(currentExtendedLyrics, currentUpcomingLyrics);
    if (isParticleEffect && particleView != null) {
      particleView.setLyricLines(currentLyric, secondaryLines);
    } else if (textView != null) {
      textView.setText(buildStyledClassicText(currentLyric, secondaryLines));
    }
  }

  private void handleShowLyric() {
    if (windowManager == null) {
      windowManager = (WindowManager) reactContext.getSystemService(Context.WINDOW_SERVICE);
      layoutParams = new WindowManager.LayoutParams();

      DisplayMetrics outMetrics = new DisplayMetrics();
      windowManager.getDefaultDisplay().getMetrics(outMetrics);
    }

    if (overlayContainer != null) {
      try {
        windowManager.removeView(overlayContainer);
      } catch (Exception ignored) {
      }
      overlayContainer = null;
      textView = null;
      particleView = null;
    }

    overlayContainer = new FrameLayout(reactContext);
    overlayContainer.setOnTouchListener(this);
    overlayContainer.setVisibility(isOverlayVisible ? View.VISIBLE : View.GONE);

    layoutParams.type = Build.VERSION.SDK_INT < Build.VERSION_CODES.O ?
      WindowManager.LayoutParams.TYPE_SYSTEM_ALERT :
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY;

    applyContainerAppearance();

    layoutParams.gravity = Gravity.TOP | Gravity.START;
    updateWH();

    layoutParams.width = (int) (maxWidth * widthPercentage);
    attachActiveChildView();
    setLayoutParamsHeight();

    layoutParams.x = (int) (maxWidth * prevViewPercentageX);
    layoutParams.y = (int) (maxHeight * prevViewPercentageY);

    fixViewPosition();

    layoutParams.format = PixelFormat.TRANSPARENT;

    windowManager.addView(overlayContainer, layoutParams);
  }

  public void setLyric(String text, ArrayList<String> extendedLyrics) {
    setLyric(text, extendedLyrics, null);
  }

  public void setLyric(String text, ArrayList<String> extendedLyrics, ArrayList<String> upcomingLyrics) {
    final String safeText = text == null ? "" : text;
    final ArrayList<String> safeExt = extendedLyrics == null ? new ArrayList<>() : new ArrayList<>(extendedLyrics);
    final ArrayList<String> safeUpcoming = upcomingLyrics == null ? new ArrayList<>() : new ArrayList<>(upcomingLyrics);
    runOnMain(() -> {
      if (safeText.equals("") && safeText.equals(currentLyric) && safeExt.isEmpty() && safeUpcoming.isEmpty()) return;
      currentLyric = safeText;
      currentExtendedLyrics = safeExt;
      currentUpcomingLyrics = safeUpcoming;
      renderCurrentLines();
    });
  }

  public void setOverlayVisible(boolean visible) {
    runOnMain(() -> {
      this.isOverlayVisible = visible;
      if (overlayContainer == null) return;
      int vis = visible ? View.VISIBLE : View.GONE;
      overlayContainer.setVisibility(vis);
      if (particleView != null) {
        particleView.setVisibility(vis);
      }
      if (textView != null) {
        textView.setVisibility(vis);
      }
    });
  }

  public void setParticleEffect(boolean enabled) {
    runOnMain(() -> {
      if (this.isParticleEffect == enabled) return;
      this.isParticleEffect = enabled;
      if (overlayContainer == null || windowManager == null) return;
      attachActiveChildView();
      setLayoutParamsHeight();

      int maxY = Math.max(0, maxHeight - layoutParams.height);
      if (layoutParams.y < 0) layoutParams.y = 0;
      else if (layoutParams.y > maxY) layoutParams.y = maxY;

      safeUpdateViewLayout();
    });
  }

  public void setParticleColorMode(String mode) {
    runOnMain(() -> {
      this.isColorfulParticles = !"theme".equalsIgnoreCase(mode);
      if (particleView != null) {
        particleView.setColorful(this.isColorfulParticles);
      }
    });
  }

  public void setParticleStyle(String style) {
    runOnMain(() -> {
      this.particleStyle = ParticleLyricView.STYLE_MORPH.equalsIgnoreCase(style)
        ? ParticleLyricView.STYLE_MORPH
        : ParticleLyricView.STYLE_CONVERGE;
      if (particleView != null) {
        particleView.setStyle(this.particleStyle);
      }
    });
  }

  public void setParticleDensity(int level) {
    runOnMain(() -> {
      this.particleDensity = Math.max(1, Math.min(5, level));
      if (particleView != null) {
        particleView.setParticleDensity(this.particleDensity);
      }
    });
  }

  public void setParticleSpeed(int level) {
    runOnMain(() -> {
      this.particleSpeed = Math.max(1, Math.min(5, level));
      if (particleView != null) {
        particleView.setParticleSpeed(this.particleSpeed);
      }
    });
  }

  public void setLineSpacing(float dp) {
    runOnMain(() -> {
      this.lineSpacingDp = Math.max(0f, Math.min(40f, dp));
      if (overlayContainer == null) return;
      float density = reactContext.getResources().getDisplayMetrics().density;
      if (particleView != null) {
        particleView.setLineSpacingDp(this.lineSpacingDp);
      }
      if (textView != null) {
        textView.setLineSpacingPx(this.lineSpacingDp * density);
      }
      setLayoutParamsHeight();
      int maxY = Math.max(0, maxHeight - layoutParams.height);
      if (layoutParams.y > maxY) layoutParams.y = maxY;
      safeUpdateViewLayout();
    });
  }

  public void setFontFamily(String family) {
    runOnMain(() -> {
      this.fontFamily = family == null ? ParticleLyricView.FONT_HARMONY : family;
      if (overlayContainer == null) return;
      if (particleView != null) {
        particleView.setFontFamily(this.fontFamily);
      }
      if (textView != null) {
        textView.setTypeface(ParticleLyricView.loadFont(reactContext, this.fontFamily));
      }
      setLayoutParamsHeight();
      safeUpdateViewLayout();
    });
  }

  public void setBgAlpha(float bgAlpha) {
    runOnMain(() -> {
      this.bgAlpha = clamp01(bgAlpha);
      if (overlayContainer == null || layoutParams == null) return;
      applyContainerAppearance();
    });
  }

  public void setMaxLineNum(int maxLineNum) {
    runOnMain(() -> {
      this.maxLineNum = Math.max(1, maxLineNum);
      if (overlayContainer == null) return;
      if (particleView != null) {
        particleView.setMaxLines(this.maxLineNum);
      }
      if (textView != null && !isSingleLine) {
        textView.setMaxLines(this.maxLineNum);
      }
      setLayoutParamsHeight();

      int maxY = Math.max(0, maxHeight - layoutParams.height);
      int y = layoutParams.y;
      if (y < 0) y = 0;
      else if (y > maxY) y = maxY;
      if (layoutParams.y != y) layoutParams.y = y;

      safeUpdateViewLayout();
      renderCurrentLines();
    });
  }

  public void setWidth(int width) {
    runOnMain(() -> {
      widthPercentage = width / 100f;
      if (overlayContainer == null || layoutParams == null) return;
      layoutParams.width = (int) (maxWidth * widthPercentage);
      if (particleView != null) particleView.setWidth(layoutParams.width);
      if (textView != null) textView.setWidth(layoutParams.width);

      int maxX = Math.max(0, maxWidth - layoutParams.width);
      int x = layoutParams.x;
      if (x < 0) x = 0;
      else if (x > maxX) x = maxX;
      if (layoutParams.x != x) layoutParams.x = x;

      safeUpdateViewLayout();
    });
  }

  @Override
  public boolean onTouch(View v, MotionEvent event) {
    if (layoutParams == null || overlayContainer == null || windowManager == null) return false;
    int maxX = Math.max(0, maxWidth - layoutParams.width);
    int maxY = Math.max(0, maxHeight - layoutParams.height);

    switch (event.getAction()) {
      case MotionEvent.ACTION_DOWN:
        lastX = event.getRawX();
        lastY = event.getRawY();
        preY = lastY;
        break;
      case MotionEvent.ACTION_MOVE:
        nowX = event.getRawX();
        nowY = event.getRawY();
        if (preY == 0) {
          preY = nowY;
        }
        tranX = nowX - lastX;
        tranY = nowY - lastY;

        int x = layoutParams.x + (int) tranX;
        if (x < 0) x = 0;
        else if (x > maxX) x = maxX;
        int y = layoutParams.y + (int) tranY;
        if (y < 0) y = 0;
        else if (y > maxY) y = maxY;

        layoutParams.x = x;
        layoutParams.y = y;
        safeUpdateViewLayout();
        lastX = nowX;
        lastY = nowY;
        break;
      case MotionEvent.ACTION_UP:
        tranY = 0;
        if (maxWidth > 0 && maxHeight > 0) {
          float percentageX = (float) layoutParams.x / (float) maxWidth * 100f;
          float percentageY = (float) layoutParams.y / (float) maxHeight * 100f;
          if (percentageX != prevViewPercentageX || percentageY != prevViewPercentageY) {
            prevViewPercentageX = percentageX / 100f;
            prevViewPercentageY = percentageY / 100f;
            sendPositionEvent(percentageX, percentageY);
          }
        }
        break;
    }
    return true;
  }

  public void lockView() {
    runOnMain(() -> {
      isLock = true;
      if (windowManager == null || overlayContainer == null) return;
      applyContainerAppearance();
      safeUpdateViewLayout();
    });
  }

  public void unlockView() {
    runOnMain(() -> {
      isLock = false;
      if (windowManager == null || overlayContainer == null) return;
      applyContainerAppearance();
      safeUpdateViewLayout();
    });
  }

  public void setColor(String unplayColor, String playedColor, String shadowColor) {
    runOnMain(() -> {
      this.unplayColor = unplayColor;
      this.playedColor = playedColor;
      this.shadowColor = shadowColor;
      int pColor = parseColor(playedColor);
      int uColor = parseColor(unplayColor);
      int sColor = parseColor(shadowColor);
      if (particleView != null) {
        particleView.setTextColor(pColor);
        particleView.setSecondaryTextColor(uColor);
        particleView.setShadowColor(sColor);
      }
      if (textView != null) {
        textView.setTextColor(pColor);
        textView.setShadowColor(sColor);
        renderCurrentLines();
      }
    });
  }

  public void setLyricTextPosition(String textX, String textY) {
    runOnMain(() -> {
      this.textX = textX;
      this.textY = textY;
      if (windowManager == null || overlayContainer == null) return;
      int grav = resolveGravity();
      if (particleView != null) {
        particleView.setGravity(grav);
      }
      if (textView != null) {
        textView.setGravity(grav);
      }
      safeUpdateViewLayout();
    });
  }

  public void setAlpha(float alpha) {
    runOnMain(() -> {
      this.alpha = clamp01(alpha);
      if (particleView != null) particleView.setAlpha(this.alpha);
      if (textView != null) textView.setAlpha(this.alpha);
    });
  }

  public void setSingleLine(boolean isSingleLine) {
    runOnMain(() -> {
      this.isSingleLine = isSingleLine;
      if (overlayContainer == null) return;
      attachActiveChildView();
      setLayoutParamsHeight();
      safeUpdateViewLayout();
    });
  }

  public void setShowToggleAnima(boolean showToggleAnima) {
    runOnMain(() -> {
      isShowToggleAnima = showToggleAnima;
      if (textView != null) {
        textView.setShowAnima(showToggleAnima);
      }
    });
  }

  public void setTextSize(float size) {
    runOnMain(() -> {
      this.textSize = size;
      if (windowManager == null || overlayContainer == null) return;
      if (particleView != null) particleView.setTextSize(size);
      if (textView != null) textView.setTextSize(size);
      setLayoutParamsHeight();
      safeUpdateViewLayout();
    });
  }

  public void destroyView() {
    runOnMain(() -> {
      if (overlayContainer != null && windowManager != null) {
        try {
          windowManager.removeView(overlayContainer);
        } catch (Exception ignored) {
        }
      }
      overlayContainer = null;
      textView = null;
      particleView = null;
      removeOrientationEvent();
    });
  }

  public void destroy() {
    runOnMain(() -> {
      if (overlayContainer != null && windowManager != null) {
        try {
          windowManager.removeView(overlayContainer);
        } catch (Exception ignored) {
        }
      }
      overlayContainer = null;
      textView = null;
      particleView = null;
      removeOrientationEvent();
      windowManager = null;
      layoutParams = null;
    });
  }
}
