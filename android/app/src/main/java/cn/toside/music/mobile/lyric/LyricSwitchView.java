package cn.toside.music.mobile.lyric;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.RenderEffect;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Build;
import android.text.TextPaint;
import android.text.TextUtils;
import android.view.View;
import android.view.animation.DecelerateInterpolator;
import android.view.animation.Interpolator;
import android.view.animation.OvershootInterpolator;
import android.view.animation.PathInterpolator;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.List;

/**
 * 高性能 GPU 硬件加速悬浮歌词切换视图（专为车机 60fps 丝滑体验优化）：
 * 支持 6 种精选主流音乐播放器切换动效 + 无动画模式：
 * 1. spring_up        - 苹果弹簧上浮（仿 Apple Music / 椒盐音乐）
 * 2. blur_fade        - 柔焦景深呼吸（Android 12+ 原生 GPU 高斯模糊）
 * 3. flip_3d          - 3D 滚筒翻页（车载仪表立体滚轮视角）
 * 4. wipe_reveal      - 丝滑扫光揭幕（左到右羽化柔边卡拉OK式展开）
 * 5. zoom_pop         - 动感缩放聚焦（仿 Spotify / 汽水音乐弹性缩放）
 * 6. slide_horizontal - 横滑流光切入（仿状态栏横移歌词）
 * 7. none             - 无动画（即时切换）
 */
@SuppressLint({"ViewConstructor"})
public final class LyricSwitchView extends FrameLayout {
  public static final String ANIMA_SPRING_UP = "spring_up";
  public static final String ANIMA_BLUR_FADE = "blur_fade";
  public static final String ANIMA_FLIP_3D = "flip_3d";
  public static final String ANIMA_WIPE_REVEAL = "wipe_reveal";
  public static final String ANIMA_ZOOM_POP = "zoom_pop";
  public static final String ANIMA_SLIDE_HORIZONTAL = "slide_horizontal";
  public static final String ANIMA_NONE = "none";

  private interface Revealable {
    void setRevealProgress(float progress);
  }

  @SuppressLint("AppCompatCustomView")
  private static final class RevealMultiLineTextView extends TextView implements Revealable {
    private float revealProgress = -1f;
    private final Paint maskPaint = new Paint(Paint.ANTI_ALIAS_FLAG);

    RevealMultiLineTextView(Context context) {
      super(context);
      maskPaint.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.DST_IN));
    }

    @Override
    public void setRevealProgress(float progress) {
      this.revealProgress = progress;
      invalidate();
    }

    @Override
    public void draw(Canvas canvas) {
      if (revealProgress >= 0f && revealProgress < 1f) {
        int w = getWidth();
        int h = getHeight();
        if (w > 0 && h > 0) {
          float feather = Math.max(28f, w * 0.16f);
          float edge = revealProgress * (w + feather);
          int saveCount = canvas.saveLayer(0f, 0f, w, h, null);
          super.draw(canvas);
          maskPaint.setShader(new LinearGradient(
            edge - feather, 0f, edge, 0f,
            Color.WHITE, Color.TRANSPARENT, Shader.TileMode.CLAMP
          ));
          canvas.drawRect(0f, 0f, w, h, maskPaint);
          canvas.restoreToCount(saveCount);
          return;
        }
      }
      super.draw(canvas);
    }
  }

  @SuppressLint("AppCompatCustomView")
  private static final class RevealSingleLineTextView extends LyricTextView implements Revealable {
    private float revealProgress = -1f;
    private final Paint maskPaint = new Paint(Paint.ANTI_ALIAS_FLAG);

    RevealSingleLineTextView(Context context) {
      super(context);
      maskPaint.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.DST_IN));
    }

    @Override
    public void setRevealProgress(float progress) {
      this.revealProgress = progress;
      invalidate();
    }

    @Override
    public void draw(Canvas canvas) {
      if (revealProgress >= 0f && revealProgress < 1f) {
        int w = getWidth();
        int h = getHeight();
        if (w > 0 && h > 0) {
          float feather = Math.max(28f, w * 0.16f);
          float edge = revealProgress * (w + feather);
          int saveCount = canvas.saveLayer(0f, 0f, w, h, null);
          super.draw(canvas);
          maskPaint.setShader(new LinearGradient(
            edge - feather, 0f, edge, 0f,
            Color.WHITE, Color.TRANSPARENT, Shader.TileMode.CLAMP
          ));
          canvas.drawRect(0f, 0f, w, h, maskPaint);
          canvas.restoreToCount(saveCount);
          return;
        }
      }
      super.draw(canvas);
    }
  }

  private final TextView[] slots = new TextView[2];
  private final List<Animator> runningAnimators = new ArrayList<>(4);
  private final float density;

  private int activeIndex = 0;
  private boolean hasShownFirstText = false;
  private boolean isShowAnima;
  private String animaType = ANIMA_SPRING_UP;
  private CharSequence currentText = "";

  private static final Interpolator EASE_OUT_CUBIC = new PathInterpolator(0.22f, 1f, 0.36f, 1f);
  private static final Interpolator SPRING_OUT = new PathInterpolator(0.18f, 1.07f, 0.32f, 1f);
  private static final Interpolator SLIDE_EASE = new PathInterpolator(0.20f, 0.94f, 0.25f, 1f);
  private static final Interpolator ZOOM_POP_EASE = new OvershootInterpolator(1.30f);
  private static final Interpolator DECEL_EASE = new DecelerateInterpolator(1.8f);

  public LyricSwitchView(Context context, boolean isSingleLine, boolean isShowAnima, String animaType) {
    super(context);
    this.density = context.getResources().getDisplayMetrics().density;
    this.isShowAnima = isShowAnima;
    this.animaType = normalizeAnimaType(animaType);

    setClipChildren(false);
    setClipToPadding(false);

    int padH = Math.round(12f * density);
    int padV = Math.round(8f * density);
    float lineGap = 6f * density;

    for (int i = 0; i < 2; i++) {
      TextView tv;
      if (isSingleLine) {
        tv = new RevealSingleLineTextView(context);
      } else {
        tv = new RevealMultiLineTextView(context);
        tv.setEllipsize(TextUtils.TruncateAt.END);
        tv.setLineSpacing(lineGap, 1.0f);
      }
      tv.setPadding(padH, padV, padH, padV);
      tv.setIncludeFontPadding(false);
      tv.setVisibility(i == 0 ? View.VISIBLE : View.INVISIBLE);
      slots[i] = tv;
      addView(tv, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
    }
  }

  public static String normalizeAnimaType(String type) {
    if (type == null) return ANIMA_SPRING_UP;
    switch (type) {
      case ANIMA_SPRING_UP:
      case ANIMA_BLUR_FADE:
      case ANIMA_FLIP_3D:
      case ANIMA_WIPE_REVEAL:
      case ANIMA_ZOOM_POP:
      case ANIMA_SLIDE_HORIZONTAL:
      case ANIMA_NONE:
        return type;
      default:
        return ANIMA_SPRING_UP;
    }
  }

  private void cancelRunningAnimators() {
    if (!runningAnimators.isEmpty()) {
      List<Animator> copy = new ArrayList<>(runningAnimators);
      runningAnimators.clear();
      for (Animator anim : copy) {
        anim.cancel();
      }
    }
    for (TextView tv : slots) {
      tv.animate().cancel();
    }
  }

  private void resetViewState(TextView tv) {
    tv.setAlpha(1f);
    tv.setTranslationX(0f);
    tv.setTranslationY(0f);
    tv.setScaleX(1f);
    tv.setScaleY(1f);
    tv.setRotationX(0f);
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      tv.setRenderEffect(null);
    }
    if (tv instanceof Revealable) {
      ((Revealable) tv).setRevealProgress(-1f);
    }
  }

  private void applyBlur(TextView tv, float radius) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      if (radius >= 0.5f) {
        tv.setRenderEffect(RenderEffect.createBlurEffect(radius, radius, Shader.TileMode.CLAMP));
      } else {
        tv.setRenderEffect(null);
      }
    }
  }

  public void setText(CharSequence text) {
    CharSequence safeText = text == null ? "" : text;
    boolean isSame = TextUtils.equals(safeText, currentText);
    currentText = safeText;

    if (!hasShownFirstText) {
      hasShownFirstText = true;
      cancelRunningAnimators();
      TextView current = slots[activeIndex];
      TextView other = slots[1 - activeIndex];
      resetViewState(current);
      resetViewState(other);
      current.setText(safeText);
      current.setVisibility(View.VISIBLE);
      other.setVisibility(View.INVISIBLE);
      return;
    }

    if (isSame) {
      slots[activeIndex].setText(safeText);
      return;
    }

    switchToText(safeText);
  }

  /**
   * 在设置页切换动效风格时立即演示一次当前歌词的切换过渡效果
   */
  public void triggerPreviewAnimation() {
    if (!hasShownFirstText) return;
    CharSequence preview = TextUtils.isEmpty(currentText) ? "LX Music ^-^" : currentText;
    switchToText(preview);
  }

  private void switchToText(CharSequence nextText) {
    cancelRunningAnimators();

    TextView outView = slots[activeIndex];
    int nextIndex = 1 - activeIndex;
    TextView inView = slots[nextIndex];
    activeIndex = nextIndex;

    if (!isShowAnima || ANIMA_NONE.equals(animaType)) {
      resetViewState(outView);
      resetViewState(inView);
      outView.setVisibility(View.INVISIBLE);
      inView.setText(nextText);
      inView.setVisibility(View.VISIBLE);
      return;
    }

    resetViewState(outView);
    resetViewState(inView);
    inView.setText(nextText);
    outView.setVisibility(View.VISIBLE);
    inView.setVisibility(View.VISIBLE);
    inView.bringToFront();

    float h = getHeight() > 0 ? getHeight() : Math.max(slots[0].getTextSize() * 1.8f, 44f * density);
    float w = getWidth() > 0 ? getWidth() : 320f * density;
    outView.setPivotX(w * 0.5f);
    outView.setPivotY(h * 0.5f);
    inView.setPivotX(w * 0.5f);
    inView.setPivotY(h * 0.5f);

    switch (animaType) {
      case ANIMA_BLUR_FADE:
        playBlurFade(outView, inView);
        break;
      case ANIMA_FLIP_3D:
        playFlip3D(outView, inView, h);
        break;
      case ANIMA_WIPE_REVEAL:
        playWipeReveal(outView, inView);
        break;
      case ANIMA_ZOOM_POP:
        playZoomPop(outView, inView);
        break;
      case ANIMA_SLIDE_HORIZONTAL:
        playSlideHorizontal(outView, inView);
        break;
      case ANIMA_SPRING_UP:
      default:
        playSpringUp(outView, inView, h);
        break;
    }
  }

  /**
   * 1. 苹果弹簧上浮（仿 Apple Music / 椒盐音乐）
   */
  private void playSpringUp(TextView outView, TextView inView, float height) {
    float travel = Math.max(18f * density, Math.min(height * 0.55f, 44f * density));

    outView.animate()
      .translationY(-travel * 0.85f)
      .scaleX(0.93f)
      .scaleY(0.93f)
      .alpha(0f)
      .setDuration(300L)
      .setInterpolator(EASE_OUT_CUBIC)
      .withEndAction(() -> {
        outView.setVisibility(View.INVISIBLE);
        resetViewState(outView);
      })
      .start();

    inView.setTranslationY(travel);
    inView.setScaleX(0.91f);
    inView.setScaleY(0.91f);
    inView.setAlpha(0f);
    inView.animate()
      .translationY(0f)
      .scaleX(1f)
      .scaleY(1f)
      .alpha(1f)
      .setDuration(420L)
      .setInterpolator(SPRING_OUT)
      .start();
  }

  /**
   * 2. 柔焦景深呼吸（Android 12+ 原生 GPU 高斯模糊景深过渡，低版本自动降级为柔光缩放淡入）
   */
  private void playBlurFade(TextView outView, TextView inView) {
    float lift = 8f * density;

    ValueAnimator outAnim = ValueAnimator.ofFloat(0f, 1f);
    outAnim.setDuration(320L);
    outAnim.setInterpolator(EASE_OUT_CUBIC);
    outAnim.addUpdateListener(anim -> {
      float f = (float) anim.getAnimatedValue();
      outView.setAlpha(1f - f);
      float sc = 1f + 0.045f * f;
      outView.setScaleX(sc);
      outView.setScaleY(sc);
      outView.setTranslationY(-lift * f);
      applyBlur(outView, 14f * f);
    });
    outAnim.addListener(new AnimatorListenerAdapter() {
      @Override
      public void onAnimationEnd(Animator animation) {
        outView.setVisibility(View.INVISIBLE);
        resetViewState(outView);
        runningAnimators.remove(animation);
      }

      @Override
      public void onAnimationCancel(Animator animation) {
        resetViewState(outView);
        runningAnimators.remove(animation);
      }
    });

    inView.setAlpha(0f);
    inView.setScaleX(0.94f);
    inView.setScaleY(0.94f);
    inView.setTranslationY(lift);
    applyBlur(inView, 16f);

    ValueAnimator inAnim = ValueAnimator.ofFloat(0f, 1f);
    inAnim.setDuration(440L);
    inAnim.setStartDelay(40L);
    inAnim.setInterpolator(EASE_OUT_CUBIC);
    inAnim.addUpdateListener(anim -> {
      float f = (float) anim.getAnimatedValue();
      inView.setAlpha(f);
      float sc = 0.94f + 0.06f * f;
      inView.setScaleX(sc);
      inView.setScaleY(sc);
      inView.setTranslationY(lift * (1f - f));
      applyBlur(inView, 16f * (1f - f));
    });
    inAnim.addListener(new AnimatorListenerAdapter() {
      @Override
      public void onAnimationEnd(Animator animation) {
        resetViewState(inView);
        runningAnimators.remove(animation);
      }

      @Override
      public void onAnimationCancel(Animator animation) {
        resetViewState(inView);
        runningAnimators.remove(animation);
      }
    });

    runningAnimators.add(outAnim);
    runningAnimators.add(inAnim);
    outAnim.start();
    inAnim.start();
  }

  /**
   * 3. 3D 滚筒翻页（车载仪表立体滚轮视角）
   */
  private void playFlip3D(TextView outView, TextView inView, float height) {
    float camDist = 12f * density * Math.max(height, 72f * density);
    outView.setCameraDistance(camDist);
    inView.setCameraDistance(camDist);

    float offset = Math.max(12f * density, Math.min(height * 0.28f, 26f * density));

    outView.animate()
      .rotationX(72f)
      .translationY(-offset)
      .alpha(0f)
      .setDuration(280L)
      .setInterpolator(DECEL_EASE)
      .withEndAction(() -> {
        outView.setVisibility(View.INVISIBLE);
        resetViewState(outView);
      })
      .start();

    inView.setRotationX(-72f);
    inView.setTranslationY(offset);
    inView.setAlpha(0f);
    inView.animate()
      .rotationX(0f)
      .translationY(0f)
      .alpha(1f)
      .setStartDelay(50L)
      .setDuration(380L)
      .setInterpolator(EASE_OUT_CUBIC)
      .start();
  }

  /**
   * 4. 丝滑扫光揭幕（仿卡拉 OK 左向右柔边羽化展开）
   */
  private void playWipeReveal(TextView outView, TextView inView) {
    outView.animate()
      .translationX(-16f * density)
      .alpha(0f)
      .setDuration(220L)
      .setInterpolator(EASE_OUT_CUBIC)
      .withEndAction(() -> {
        outView.setVisibility(View.INVISIBLE);
        resetViewState(outView);
      })
      .start();

    if (inView instanceof Revealable) {
      final Revealable revealable = (Revealable) inView;
      revealable.setRevealProgress(0f);
      inView.setAlpha(1f);

      ValueAnimator wipeAnim = ValueAnimator.ofFloat(0f, 1f);
      wipeAnim.setDuration(440L);
      wipeAnim.setStartDelay(30L);
      wipeAnim.setInterpolator(EASE_OUT_CUBIC);
      wipeAnim.addUpdateListener(anim -> revealable.setRevealProgress((float) anim.getAnimatedValue()));
      wipeAnim.addListener(new AnimatorListenerAdapter() {
        @Override
        public void onAnimationEnd(Animator animation) {
          revealable.setRevealProgress(-1f);
          runningAnimators.remove(animation);
        }

        @Override
        public void onAnimationCancel(Animator animation) {
          revealable.setRevealProgress(-1f);
          runningAnimators.remove(animation);
        }
      });
      runningAnimators.add(wipeAnim);
      wipeAnim.start();
    } else {
      inView.setAlpha(0f);
      inView.animate().alpha(1f).setDuration(320L).start();
    }
  }

  /**
   * 5. 动感缩放聚焦（仿 Spotify / 汽水音乐节奏弹入）
   */
  private void playZoomPop(TextView outView, TextView inView) {
    outView.animate()
      .scaleX(0.84f)
      .scaleY(0.84f)
      .alpha(0f)
      .setDuration(240L)
      .setInterpolator(EASE_OUT_CUBIC)
      .withEndAction(() -> {
        outView.setVisibility(View.INVISIBLE);
        resetViewState(outView);
      })
      .start();

    inView.setScaleX(0.80f);
    inView.setScaleY(0.80f);
    inView.setAlpha(0f);
    inView.animate()
      .scaleX(1f)
      .scaleY(1f)
      .alpha(1f)
      .setStartDelay(30L)
      .setDuration(380L)
      .setInterpolator(ZOOM_POP_EASE)
      .start();
  }

  /**
   * 6. 横滑流光切入（仿魅族/小米状态栏横移歌词）
   */
  private void playSlideHorizontal(TextView outView, TextView inView) {
    float shift = 52f * density;

    outView.animate()
      .translationX(-shift)
      .alpha(0f)
      .setDuration(260L)
      .setInterpolator(SLIDE_EASE)
      .withEndAction(() -> {
        outView.setVisibility(View.INVISIBLE);
        resetViewState(outView);
      })
      .start();

    inView.setTranslationX(shift * 1.15f);
    inView.setAlpha(0f);
    inView.animate()
      .translationX(0f)
      .alpha(1f)
      .setDuration(380L)
      .setInterpolator(SLIDE_EASE)
      .start();
  }

  public void setShowAnima(boolean showAnima) {
    this.isShowAnima = showAnima;
  }

  public void setAnimaType(String type) {
    this.animaType = normalizeAnimaType(type);
    this.isShowAnima = !ANIMA_NONE.equals(this.animaType);
  }

  public CharSequence getText() {
    return currentText;
  }

  public TextPaint getPaint() {
    return slots[activeIndex].getPaint();
  }

  public void setWidth(int i) {
    for (TextView v : slots) v.setWidth(i);
  }

  public void setTextColor(int i) {
    for (TextView v : slots) v.setTextColor(i);
  }

  public void setShadowColor(int i) {
    for (TextView v : slots) v.setShadowLayer(1.8f, 1.4f, 1.4f, i);
  }

  public void setSourceText(CharSequence str) {
    currentText = str == null ? "" : str;
    for (TextView v : slots) v.setText(currentText);
  }

  public void setLetterSpacings(float letterSpacing) {
    for (TextView v : slots) v.setLetterSpacing(letterSpacing);
  }

  public void setHeight(int i) {
    for (TextView v : slots) v.setHeight(i);
  }

  public void setTypeface(Typeface typeface) {
    for (TextView v : slots) v.setTypeface(typeface);
  }

  public void setLineSpacingPx(float px) {
    for (TextView v : slots) v.setLineSpacing(px, 1.0f);
  }

  public void setSingleLine(boolean bool) {
    for (TextView v : slots) v.setSingleLine(bool);
  }

  public void setMaxLines(int i) {
    for (TextView v : slots) v.setMaxLines(i);
  }

  public void setTextSize(float f) {
    for (TextView v : slots) v.setTextSize(f);
  }

  public void setGravity(int i) {
    for (TextView v : slots) v.setGravity(i);
  }

  @Override
  protected void onDetachedFromWindow() {
    cancelRunningAnimators();
    super.onDetachedFromWindow();
  }
}
