package cn.toside.music.mobile.lyric;

import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Build;
import android.os.SystemClock;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;

import androidx.annotation.NonNull;

import java.util.List;
import java.util.Random;

/**
 * 车机轻量化原生 Canvas 悬浮歌词粒子引擎（支持得意黑艺术字体、行间距调节、车机粒子密度/速度 5 档调节）：
 * - 模式 1（converge）：粒子汇聚 — 散乱聚拢成字（全区散开 -> 直线径向加速减速 + 柔和拖尾 -> 精准落点成字）
 * - 模式 2（morph）：粒子替换 — 上句变下句（旧字形格点直接平滑动线 + 拖尾 -> 精准重组成新句）
 *
 * 性能保障：
 * 1. 默认车机推荐密度（2 档，上限 160 粒），支持 1~5 档按车机性能自由调节（100~380 粒）。
 * 2. Skia 批处理 drawPoints + drawLines，无需全屏离屏残影缓冲，透明底也能呈现丝滑拖尾。
 * 3. 切句结束立即停止帧回调，空闲 0% CPU/GPU 占用；全链路对象池与缓冲区复用。
 */
@SuppressLint("ViewConstructor")
public class ParticleLyricView extends View {
  public static final String STYLE_CONVERGE = "converge";
  public static final String STYLE_MORPH = "morph";

  public static final String FONT_HARMONY = "harmony";
  public static final String FONT_SERIF = "serif";
  public static final String FONT_SYSTEM = "system";

  private static final int MAX_POOL_PARTICLES = 380;
  private static final int MAX_DISSOLVE_PARTICLES = 32;
  private static final int POOL_CAPACITY = MAX_POOL_PARTICLES + MAX_DISSOLVE_PARTICLES;
  private static final int SAMPLE_BITMAP_MAX_WIDTH = 380;
  private static final int PALETTE_SIZE = 6;

  private static final int[] DENSITY_MAX_PARTICLES = new int[]{100, 160, 220, 300, 380};
  private static final float[] DENSITY_STRIDE_DIV = new float[]{6.2f, 7.6f, 9.0f, 10.6f, 12.2f};
  private static final long[] SPEED_DURATION_MS = new long[]{900L, 720L, 560L, 430L, 320L};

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
    if (!harmonyLoadAttempted) {
      harmonyLoadAttempted = true;
      try {
        cachedHarmonyTypeface = Typeface.createFromAsset(context.getAssets(), "fonts/HarmonyOS_Sans_SC.ttf");
      } catch (Throwable ignored) {
        cachedHarmonyTypeface = null;
      }
    }
    return cachedHarmonyTypeface != null ? cachedHarmonyTypeface : Typeface.DEFAULT_BOLD;
  }

  public static int preSwitchLeadForSpeed(int speedLevel) {
    int idx = Math.max(1, Math.min(5, speedLevel)) - 1;
    final int[] leads = new int[]{240, 210, 180, 140, 110};
    return leads[idx];
  }

  // 参考网页 aurora / violet / ember 灵感的多彩粒子色板（随机分布于每个采样点）
  private static final int[] COLORFUL_PALETTE = new int[]{
    Color.rgb(52, 211, 153),  // 极光绿
    Color.rgb(79, 195, 247),  // 天青蓝
    Color.rgb(167, 139, 250), // 魅影紫
    Color.rgb(251, 113, 133), // 樱桃粉
    Color.rgb(251, 191, 36),  // 琥珀金
    Color.rgb(125, 211, 252), // 冰晶蓝
  };

  private static final class Particle {
    float sx, sy;       // 起点坐标
    float tx, ty;       // 终点坐标（规则字形格点）
    float delay;        // 轻微随机起动错峰 0..0.11
    int bucketIdx;      // 颜色桶索引 0..PALETTE_SIZE-1
    boolean largeDot;   // 大小两档错落圆点
    boolean dissolving; // morph 模式多余旧粒子柔和消散
  }

  private final TextPaint primaryPaint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
  private final TextPaint secondaryPaint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
  private final Paint dotPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
  private final Paint trailPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
  private final Random random = new Random();

  private final Particle[] particlePool = new Particle[POOL_CAPACITY];
  private int activeParticleCount = 0;

  // 批处理渲染缓冲（按颜色桶分大/小点 + 拖尾线段）
  private final float[][] bucketSmallPts = new float[PALETTE_SIZE][POOL_CAPACITY * 2];
  private final int[] bucketSmallCounts = new int[PALETTE_SIZE];
  private final float[][] bucketLargePts = new float[PALETTE_SIZE][POOL_CAPACITY * 2];
  private final int[] bucketLargeCounts = new int[PALETTE_SIZE];
  private final float[][] bucketTrailLines = new float[PALETTE_SIZE][POOL_CAPACITY * 4];
  private final int[] bucketTrailCounts = new int[PALETTE_SIZE];
  private final float[] dissolvePts = new float[MAX_DISSOLVE_PARTICLES * 2];

  // 复用的新旧格点坐标缓冲
  private final float[] settledPts = new float[MAX_POOL_PARTICLES * 2];
  private int settledPtCount = 0;
  private final float[] oldPtsScratch = new float[MAX_POOL_PARTICLES * 2];
  private final float[] rawPtsScratch = new float[MAX_POOL_PARTICLES * 16];

  // 复用离屏采样 Bitmap 与像素缓冲
  private Bitmap sampleBitmap = null;
  private int sampleBmpW = 0;
  private int sampleBmpH = 0;
  private int[] samplePixels = null;
  private float baseDotDiameter = 4.6f;

  private String primaryText = "";
  private String secondaryText = "";
  private int primaryColor = Color.rgb(0, 240, 118);
  private int secondaryColor = Color.rgb(92, 225, 230);
  private int themeLightColor = Color.WHITE;
  private int themeMidColor = Color.rgb(120, 255, 190);
  private int shadowColor = Color.argb(225, 0, 0, 0);
  private int gravity = Gravity.CENTER_HORIZONTAL | Gravity.TOP;
  private int maxLines = 2;
  private boolean isSingleLine = false;
  private boolean isColorful = true;
  private String particleStyle = STYLE_CONVERGE;
  private int densityLevel = 2; // 1..5，默认 2（较疏·车机推荐）
  private int speedLevel = 3;   // 1..5，默认 3（适中）
  private int layoutWidth = 0;
  private int layoutHeight = 0;

  private StaticLayout primaryLayout = null;
  private StaticLayout prevPrimaryLayout = null;
  private StaticLayout secondaryLayout = null;
  private StaticLayout prevSecondaryLayout = null;
  private float layoutDrawX = 0f;
  private float primaryDrawY = 0f;
  private float prevPrimaryDrawY = 0f;
  private float secondaryDrawY = 0f;
  private float prevSecondaryDrawY = 0f;
  private float lineGapPx = 6f;
  private float padHorizontalPx = 12f;
  private float padVerticalPx = 8f;

  private long animStartTime = 0L;
  private boolean isAnimating = false;
  private final Runnable frameRunnable = this::onAnimationFrame;

  public ParticleLyricView(Context context) {
    super(context);
    float density = getResources().getDisplayMetrics().density;
    padHorizontalPx = 12f * density;
    padVerticalPx = 8f * density;
    lineGapPx = 6f * density;

    for (int i = 0; i < POOL_CAPACITY; i++) {
      particlePool[i] = new Particle();
    }

    Typeface tf = loadFont(context, FONT_HARMONY);
    float defaultPx = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 22f, getResources().getDisplayMetrics());
    primaryPaint.setColor(primaryColor);
    primaryPaint.setTextSize(defaultPx);
    primaryPaint.setTypeface(tf);
    primaryPaint.setShadowLayer(2.4f, 1.5f, 1.5f, shadowColor);

    secondaryPaint.setColor(secondaryColor);
    secondaryPaint.setTextSize(defaultPx * 0.86f);
    secondaryPaint.setTypeface(tf);
    secondaryPaint.setShadowLayer(2.2f, 1.4f, 1.4f, shadowColor);

    dotPaint.setStyle(Paint.Style.STROKE);
    dotPaint.setStrokeCap(Paint.Cap.ROUND);

    trailPaint.setStyle(Paint.Style.STROKE);
    trailPaint.setStrokeCap(Paint.Cap.ROUND);

    updateThemeShades();
  }

  private void updateThemeShades() {
    int r = Color.red(primaryColor);
    int g = Color.green(primaryColor);
    int b = Color.blue(primaryColor);
    themeMidColor = Color.rgb(
      Math.min(255, (r * 7 + 255 * 3) / 10),
      Math.min(255, (g * 7 + 255 * 3) / 10),
      Math.min(255, (b * 7 + 255 * 3) / 10)
    );
    themeLightColor = Color.rgb(
      Math.min(255, (r * 4 + 255 * 6) / 10),
      Math.min(255, (g * 4 + 255 * 6) / 10),
      Math.min(255, (b * 4 + 255 * 6) / 10)
    );
  }

  public TextPaint getPaint() {
    return primaryPaint;
  }

  public void setFontFamily(String family) {
    Typeface tf = loadFont(getContext(), family);
    primaryPaint.setTypeface(tf);
    secondaryPaint.setTypeface(tf);
    rebuildLayouts();
    settledPtCount = 0;
    invalidate();
  }

  public void setLineSpacingDp(float dp) {
    float density = getResources().getDisplayMetrics().density;
    this.lineGapPx = Math.max(0f, Math.min(40f, dp)) * density;
    rebuildLayouts();
    settledPtCount = 0;
    invalidate();
  }

  public void setParticleDensity(int level) {
    this.densityLevel = Math.max(1, Math.min(5, level));
    settledPtCount = 0;
  }

  public void setParticleSpeed(int level) {
    this.speedLevel = Math.max(1, Math.min(5, level));
  }

  private int getMaxParticles() {
    return DENSITY_MAX_PARTICLES[Math.max(1, Math.min(5, densityLevel)) - 1];
  }

  private float getStrideDivisor() {
    return DENSITY_STRIDE_DIV[Math.max(1, Math.min(5, densityLevel)) - 1];
  }

  private long getMorphDurationMs() {
    return SPEED_DURATION_MS[Math.max(1, Math.min(5, speedLevel)) - 1];
  }

  public void setTextSize(float spSize) {
    float px = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, spSize, getResources().getDisplayMetrics());
    primaryPaint.setTextSize(px);
    secondaryPaint.setTextSize(px * 0.86f);
    rebuildLayouts();
    settledPtCount = 0;
    invalidate();
  }

  public void setTextColor(int color) {
    this.primaryColor = color;
    primaryPaint.setColor(color);
    updateThemeShades();
    invalidate();
  }

  public void setSecondaryTextColor(int color) {
    int a = Math.min(255, Math.round(Color.alpha(color) * 0.96f));
    this.secondaryColor = Color.argb(a, Color.red(color), Color.green(color), Color.blue(color));
    secondaryPaint.setColor(this.secondaryColor);
    invalidate();
  }

  public void setShadowColor(int color) {
    this.shadowColor = color;
    primaryPaint.setShadowLayer(2.4f, 1.5f, 1.5f, color);
    secondaryPaint.setShadowLayer(2.2f, 1.4f, 1.4f, color);
    invalidate();
  }

  public void setColorful(boolean colorful) {
    this.isColorful = colorful;
    invalidate();
  }

  public void setStyle(String style) {
    this.particleStyle = STYLE_MORPH.equalsIgnoreCase(style) ? STYLE_MORPH : STYLE_CONVERGE;
  }

  public void setGravity(int gravity) {
    this.gravity = gravity;
    rebuildLayouts();
    settledPtCount = 0;
    invalidate();
  }

  public void setMaxLines(int maxLines) {
    this.maxLines = Math.max(1, maxLines);
    rebuildLayouts();
    invalidate();
  }

  public void setSingleLine(boolean singleLine) {
    this.isSingleLine = singleLine;
    rebuildLayouts();
    invalidate();
  }

  public void setWidth(int widthPx) {
    this.layoutWidth = Math.max(0, widthPx);
    rebuildLayouts();
    invalidate();
  }

  public void setHeight(int heightPx) {
    this.layoutHeight = Math.max(0, heightPx);
    rebuildLayouts();
    invalidate();
  }

  public void setText(String text) {
    setLyricLines(text, null);
  }

  public void setLyricLines(String primary, List<String> secondaryLines) {
    String nextPrimary = primary == null ? "" : primary;
    StringBuilder secBuilder = new StringBuilder();
    if (!isSingleLine && maxLines > 1 && secondaryLines != null && !secondaryLines.isEmpty()) {
      int cap = maxLines - 1;
      for (int i = 0; i < secondaryLines.size() && cap > 0; i++) {
        String s = secondaryLines.get(i);
        if (s == null || s.trim().isEmpty()) continue;
        if (secBuilder.length() > 0) secBuilder.append('\n');
        secBuilder.append(s.trim());
        cap--;
      }
    }
    String nextSecondary = secBuilder.toString();

    boolean primaryChanged = !nextPrimary.equals(this.primaryText);
    boolean secondaryChanged = !nextSecondary.equals(this.secondaryText);
    if (!primaryChanged && !secondaryChanged) return;

    StaticLayout oldPrimary = this.primaryLayout;
    float oldPrimaryY = this.primaryDrawY;
    StaticLayout oldSecondary = this.secondaryLayout;
    float oldSecondaryY = this.secondaryDrawY;

    this.primaryText = nextPrimary;
    this.secondaryText = nextSecondary;
    rebuildLayouts();

    if (!primaryChanged) {
      invalidate();
      return;
    }

    if (getVisibility() != View.VISIBLE || getEffectiveWidth() <= 0 || getEffectiveHeight() <= 0) {
      stopAnimation();
      prevPrimaryLayout = null;
      prevSecondaryLayout = null;
      settledPtCount = 0;
      invalidate();
      return;
    }

    this.prevPrimaryLayout = oldPrimary;
    this.prevPrimaryDrawY = oldPrimaryY;
    this.prevSecondaryLayout = oldSecondary;
    this.prevSecondaryDrawY = oldSecondaryY;
    startParticleTransition();
  }

  @Override
  public void setVisibility(int visibility) {
    super.setVisibility(visibility);
    if (visibility != View.VISIBLE) {
      stopAnimation();
      prevPrimaryLayout = null;
      prevSecondaryLayout = null;
    } else {
      rebuildLayouts();
      if (!primaryText.isEmpty() && settledPtCount == 0 && getEffectiveWidth() > 0 && getEffectiveHeight() > 0) {
        settledPtCount = samplePrimaryPoints(settledPts);
      }
      invalidate();
    }
  }

  @Override
  protected void onDetachedFromWindow() {
    stopAnimation();
    prevPrimaryLayout = null;
    prevSecondaryLayout = null;
    settledPtCount = 0;
    recycleSampleBuffer();
    super.onDetachedFromWindow();
  }

  private void recycleSampleBuffer() {
    if (sampleBitmap != null && !sampleBitmap.isRecycled()) {
      sampleBitmap.recycle();
    }
    sampleBitmap = null;
    samplePixels = null;
    sampleBmpW = 0;
    sampleBmpH = 0;
  }

  @Override
  protected void onSizeChanged(int w, int h, int oldw, int oldh) {
    super.onSizeChanged(w, h, oldw, oldh);
    if (w > 0 && h > 0) {
      rebuildLayouts();
      if (!primaryText.isEmpty() && getVisibility() == View.VISIBLE) {
        settledPtCount = samplePrimaryPoints(settledPts);
      }
    }
  }

  private int getEffectiveWidth() {
    int w = getWidth();
    return w > 0 ? w : layoutWidth;
  }

  private int getEffectiveHeight() {
    int h = getHeight();
    return h > 0 ? h : layoutHeight;
  }

  private Layout.Alignment resolveAlignment() {
    int hGrav = gravity & Gravity.RELATIVE_HORIZONTAL_GRAVITY_MASK;
    if (hGrav == Gravity.CENTER_HORIZONTAL || (gravity & Gravity.HORIZONTAL_GRAVITY_MASK) == Gravity.CENTER_HORIZONTAL) {
      return Layout.Alignment.ALIGN_CENTER;
    }
    if (hGrav == Gravity.END || hGrav == Gravity.RIGHT) {
      return Layout.Alignment.ALIGN_OPPOSITE;
    }
    return Layout.Alignment.ALIGN_NORMAL;
  }

  @SuppressWarnings("deprecation")
  private StaticLayout buildLayoutWithPaint(String text, int width, TextPaint paint, int lineCap) {
    if (width <= 0 || text == null || text.isEmpty()) return null;
    int cap = Math.max(1, lineCap);
    Layout.Alignment align = resolveAlignment();
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      return StaticLayout.Builder.obtain(text, 0, text.length(), paint, width)
        .setAlignment(align)
        .setLineSpacing(lineGapPx, 1.0f)
        .setIncludePad(false)
        .setMaxLines(cap)
        .setEllipsize(TextUtils.TruncateAt.END)
        .build();
    } else {
      return new StaticLayout(text, paint, width, align, 1.0f, lineGapPx, false);
    }
  }

  private void rebuildLayouts() {
    int w = getEffectiveWidth();
    int h = getEffectiveHeight();
    if (w <= 0) {
      primaryLayout = null;
      secondaryLayout = null;
      return;
    }

    int padX = Math.min(Math.round(padHorizontalPx), Math.max(4, w / 16));
    int availW = Math.max(1, w - padX * 2);
    layoutDrawX = padX;

    boolean hasSecondary = !isSingleLine && maxLines > 1 && !secondaryText.isEmpty();
    int primaryMaxLines = isSingleLine ? 1 : (hasSecondary ? Math.max(1, maxLines == 2 ? 1 : 2) : Math.max(1, maxLines));
    primaryLayout = primaryText.isEmpty() ? null : buildLayoutWithPaint(primaryText, availW, primaryPaint, primaryMaxLines);

    int usedByPrimary = primaryLayout != null ? primaryLayout.getLineCount() : 0;
    int remainingLines = isSingleLine ? 0 : Math.max(0, maxLines - Math.max(1, usedByPrimary));
    if (hasSecondary && remainingLines > 0) {
      secondaryLayout = buildLayoutWithPaint(secondaryText, availW, secondaryPaint, remainingLines);
    } else {
      secondaryLayout = null;
    }

    int pH = primaryLayout != null ? primaryLayout.getHeight() : 0;
    int sH = secondaryLayout != null ? secondaryLayout.getHeight() : 0;
    float gap = (pH > 0 && sH > 0) ? lineGapPx : 0f;
    float totalH = pH + gap + sH;

    if (h <= 0) {
      primaryDrawY = padVerticalPx;
      secondaryDrawY = primaryDrawY + pH + gap;
      return;
    }

    int vGrav = gravity & Gravity.VERTICAL_GRAVITY_MASK;
    float topY;
    if (vGrav == Gravity.CENTER_VERTICAL) {
      topY = Math.max(padVerticalPx * 0.5f, (h - totalH) * 0.5f);
    } else if (vGrav == Gravity.BOTTOM) {
      topY = Math.max(padVerticalPx * 0.5f, h - totalH - padVerticalPx);
    } else {
      topY = padVerticalPx;
    }
    primaryDrawY = topY;
    secondaryDrawY = topY + pH + gap;
  }

  private int samplePrimaryPoints(float[] outXY) {
    int w = getEffectiveWidth();
    int h = getEffectiveHeight();
    if (primaryLayout == null || w <= 0 || h <= 0 || primaryText.trim().isEmpty()) {
      return 0;
    }

    int regionH = Math.min(h, Math.max(1, Math.round(primaryDrawY + primaryLayout.getHeight() + padVerticalPx)));
    float scale = w > SAMPLE_BITMAP_MAX_WIDTH ? ((float) SAMPLE_BITMAP_MAX_WIDTH / (float) w) : 1.0f;
    int bw = Math.max(1, Math.round(w * scale));
    int bh = Math.max(1, Math.round(regionH * scale));

    try {
      if (sampleBitmap == null || sampleBitmap.isRecycled() || sampleBmpW != bw || sampleBmpH != bh) {
        recycleSampleBuffer();
        sampleBitmap = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888);
        samplePixels = new int[bw * bh];
        sampleBmpW = bw;
        sampleBmpH = bh;
      } else {
        sampleBitmap.eraseColor(Color.TRANSPARENT);
      }

      Canvas c = new Canvas(sampleBitmap);
      c.scale(scale, scale);
      c.translate(layoutDrawX, primaryDrawY);

      TextPaint maskPaint = new TextPaint(primaryPaint);
      maskPaint.clearShadowLayer();
      maskPaint.setColor(Color.WHITE);
      StaticLayout maskLayout = buildLayoutWithPaint(primaryText, primaryLayout.getWidth(), maskPaint, primaryLayout.getLineCount());
      if (maskLayout != null) {
        maskLayout.draw(c);
      }

      sampleBitmap.getPixels(samplePixels, 0, bw, 0, 0, bw, bh);

      int maxP = getMaxParticles();
      int stride = Math.max(2, Math.round(primaryPaint.getTextSize() * scale / getStrideDivisor()));
      int rawCount = 0;
      int maxRaw = rawPtsScratch.length / 2;
      float invScale = 1.0f / scale;

      for (int y = 0; y < bh; y += stride) {
        int rowOffset = y * bw;
        for (int x = 0; x < bw; x += stride) {
          int alphaVal = (samplePixels[rowOffset + x] >>> 24) & 0xFF;
          if (alphaVal > 105) {
            if (rawCount < maxRaw) {
              rawPtsScratch[rawCount * 2] = x * invScale;
              rawPtsScratch[rawCount * 2 + 1] = y * invScale;
              rawCount++;
            }
          }
        }
      }

      if (rawCount == 0) return 0;

      float screenStep = stride * invScale;
      baseDotDiameter = Math.max(3.2f, Math.min(6.4f, screenStep * 0.72f));

      int picked;
      if (rawCount <= maxP) {
        picked = rawCount;
        System.arraycopy(rawPtsScratch, 0, outXY, 0, picked * 2);
      } else {
        picked = maxP;
        float step = (float) rawCount / (float) maxP;
        for (int i = 0; i < maxP; i++) {
          int idx = Math.min(rawCount - 1, (int) (i * step));
          outXY[i * 2] = rawPtsScratch[idx * 2];
          outXY[i * 2 + 1] = rawPtsScratch[idx * 2 + 1];
        }
      }

      for (int i = 1; i < picked; i++) {
        float kx = outXY[i * 2];
        float ky = outXY[i * 2 + 1];
        int j = i - 1;
        while (j >= 0 && (outXY[j * 2] > kx || (outXY[j * 2] == kx && outXY[j * 2 + 1] > ky))) {
          outXY[(j + 1) * 2] = outXY[j * 2];
          outXY[(j + 1) * 2 + 1] = outXY[j * 2 + 1];
          j--;
        }
        outXY[(j + 1) * 2] = kx;
        outXY[(j + 1) * 2 + 1] = ky;
      }

      return picked;
    } catch (Throwable ignored) {
      return 0;
    }
  }

  private void startParticleTransition() {
    int oldN = settledPtCount;
    if (oldN > 0) {
      System.arraycopy(settledPts, 0, oldPtsScratch, 0, oldN * 2);
    }

    int newN = samplePrimaryPoints(settledPts);
    settledPtCount = newN;

    activeParticleCount = 0;
    int w = Math.max(1, getEffectiveWidth());
    int h = Math.max(1, getEffectiveHeight());
    boolean isConvergeMode = STYLE_CONVERGE.equals(particleStyle);
    int maxP = getMaxParticles();

    float scatterPadX = Math.min(18f, w * 0.04f);
    float scatterMinX = scatterPadX;
    float scatterSpanX = Math.max(1f, w - scatterPadX * 2f);
    float scatterMaxY = Math.max(1f, h * 0.92f);

    float minX = w;
    float maxX = 0f;
    for (int i = 0; i < newN; i++) {
      float x = settledPts[i * 2];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
    float spanX = Math.max(1f, maxX - minX);

    for (int i = 0; i < newN && activeParticleCount < maxP; i++) {
      Particle p = particlePool[activeParticleCount++];
      p.tx = settledPts[i * 2];
      p.ty = settledPts[i * 2 + 1];
      float normX = (p.tx - minX) / spanX;

      if (isConvergeMode || oldN == 0) {
        p.sx = scatterMinX + random.nextFloat() * scatterSpanX;
        p.sy = random.nextFloat() * scatterMaxY;
        p.delay = random.nextFloat() * 0.11f;
      } else {
        int srcIdx = Math.min(oldN - 1, Math.round(normX * (oldN - 1)));
        p.sx = oldPtsScratch[srcIdx * 2];
        p.sy = oldPtsScratch[srcIdx * 2 + 1];
        p.delay = normX * 0.10f + random.nextFloat() * 0.03f;
      }

      p.dissolving = false;
      p.largeDot = (random.nextFloat() < 0.38f);
      p.bucketIdx = isColorful ? random.nextInt(PALETTE_SIZE) : random.nextInt(3);
    }

    if (!isConvergeMode && oldN > newN) {
      int dissolveCount = Math.min(MAX_DISSOLVE_PARTICLES, oldN - newN);
      float step = (float) oldN / (float) Math.max(1, dissolveCount);
      float drift = Math.max(16f, primaryPaint.getTextSize() * 0.55f);
      for (int i = 0; i < dissolveCount && activeParticleCount < POOL_CAPACITY; i++) {
        int srcIdx = Math.min(oldN - 1, (int) (i * step));
        Particle p = particlePool[activeParticleCount++];
        p.sx = oldPtsScratch[srcIdx * 2];
        p.sy = oldPtsScratch[srcIdx * 2 + 1];
        p.tx = Math.max(0f, Math.min(w, p.sx + (random.nextFloat() - 0.5f) * drift));
        p.ty = Math.max(0f, Math.min(h, p.sy - drift * (0.35f + random.nextFloat() * 0.5f)));
        p.delay = random.nextFloat() * 0.08f;
        p.dissolving = true;
        p.largeDot = false;
        p.bucketIdx = 0;
      }
    }

    animStartTime = SystemClock.uptimeMillis();
    isAnimating = activeParticleCount > 0 || prevPrimaryLayout != null;
    removeCallbacks(frameRunnable);
    if (isAnimating) {
      postOnAnimation(frameRunnable);
    }
    invalidate();
  }

  private void stopAnimation() {
    isAnimating = false;
    activeParticleCount = 0;
    removeCallbacks(frameRunnable);
  }

  private void onAnimationFrame() {
    if (!isAnimating || getVisibility() != View.VISIBLE) {
      stopAnimation();
      return;
    }
    long elapsed = SystemClock.uptimeMillis() - animStartTime;
    if (elapsed >= getMorphDurationMs()) {
      isAnimating = false;
      activeParticleCount = 0;
      prevPrimaryLayout = null;
      prevSecondaryLayout = null;
      invalidate();
      return;
    }
    invalidate();
    postOnAnimation(frameRunnable);
  }

  private static int blendColor(int from, int to, float ratio) {
    float t = Math.max(0f, Math.min(1f, ratio));
    int r = Math.round(Color.red(from) + (Color.red(to) - Color.red(from)) * t);
    int g = Math.round(Color.green(from) + (Color.green(to) - Color.green(from)) * t);
    int b = Math.round(Color.blue(from) + (Color.blue(to) - Color.blue(from)) * t);
    return Color.rgb(r, g, b);
  }

  private static float easeOutConverge(float t) {
    float inv = 1.0f - t;
    return 1.0f - inv * inv * inv;
  }

  private static float easeInOutMorph(float t) {
    if (t < 0.5f) {
      return 4f * t * t * t;
    }
    float u = -2f * t + 2f;
    return 1f - (u * u * u) * 0.5f;
  }

  private void drawStaticLayoutWithAlpha(Canvas canvas, StaticLayout layout, TextPaint paint,
                                         int baseColor, float drawX, float drawY, float alphaRatio) {
    if (layout == null || alphaRatio <= 0.01f) return;
    int a = Math.max(0, Math.min(255, Math.round(Color.alpha(baseColor) * alphaRatio)));
    if (a <= 2) return;
    paint.setColor(baseColor);
    paint.setAlpha(a);
    int sAlpha = Math.max(0, Math.min(255, Math.round(Color.alpha(shadowColor) * alphaRatio)));
    int fadedShadow = Color.argb(sAlpha, Color.red(shadowColor), Color.green(shadowColor), Color.blue(shadowColor));
    paint.setShadowLayer(2.2f, 1.4f, 1.4f, fadedShadow);

    canvas.save();
    canvas.translate(drawX, drawY);
    layout.draw(canvas);
    canvas.restore();
  }

  @Override
  protected void onDraw(@NonNull Canvas canvas) {
    super.onDraw(canvas);
    if (primaryLayout == null && secondaryLayout == null && !isAnimating) return;

    float globalT = 1.0f;
    if (isAnimating) {
      globalT = Math.min(1.0f, Math.max(0f, (float) (SystemClock.uptimeMillis() - animStartTime) / (float) getMorphDurationMs()));
    }

    boolean isConvergeMode = STYLE_CONVERGE.equals(particleStyle);

    if (isAnimating && prevPrimaryLayout != null && globalT < 0.18f) {
      float oldRatio = Math.max(0f, 1.0f - globalT / 0.16f);
      drawStaticLayoutWithAlpha(canvas, prevPrimaryLayout, primaryPaint, primaryColor, layoutDrawX, prevPrimaryDrawY, oldRatio);
    }

    if (primaryLayout != null) {
      float newRatio = isAnimating
        ? Math.max(0f, Math.min(1f, (globalT - 0.62f) / 0.33f))
        : 1.0f;
      float easedNew = newRatio * newRatio * (3f - 2f * newRatio);
      drawStaticLayoutWithAlpha(canvas, primaryLayout, primaryPaint, primaryColor, layoutDrawX, primaryDrawY, easedNew);
    }

    if (isAnimating && activeParticleCount > 0) {
      int bucketLimit = isColorful ? PALETTE_SIZE : 3;
      for (int b = 0; b < bucketLimit; b++) {
        bucketSmallCounts[b] = 0;
        bucketLargeCounts[b] = 0;
        bucketTrailCounts[b] = 0;
      }
      int dissolveCount = 0;

      for (int i = 0; i < activeParticleCount; i++) {
        Particle p = particlePool[i];
        float localT = (globalT - p.delay) / (1.0f - p.delay);
        if (localT < 0f) localT = 0f;
        else if (localT > 1f) localT = 1f;

        float ease = isConvergeMode ? easeOutConverge(localT) : easeInOutMorph(localT);
        float x = p.sx + (p.tx - p.sx) * ease;
        float y = p.sy + (p.ty - p.sy) * ease;

        if (p.dissolving) {
          if (localT < 0.80f && dissolveCount < MAX_DISSOLVE_PARTICLES) {
            dissolvePts[dissolveCount * 2] = x;
            dissolvePts[dissolveCount * 2 + 1] = y;
            dissolveCount++;
          }
          continue;
        }

        int b = p.bucketIdx < bucketLimit ? p.bucketIdx : 0;
        if (p.largeDot) {
          int idx = bucketLargeCounts[b]++;
          bucketLargePts[b][idx * 2] = x;
          bucketLargePts[b][idx * 2 + 1] = y;
        } else {
          int idx = bucketSmallCounts[b]++;
          bucketSmallPts[b][idx * 2] = x;
          bucketSmallPts[b][idx * 2 + 1] = y;
        }

        if (localT > 0.02f && localT < 0.84f) {
          float prevT = Math.max(0f, localT - 0.095f);
          float prevEase = isConvergeMode ? easeOutConverge(prevT) : easeInOutMorph(prevT);
          float px = p.sx + (p.tx - p.sx) * prevEase;
          float py = p.sy + (p.ty - p.sy) * prevEase;
          float dx = x - px;
          float dy = y - py;
          if (dx * dx + dy * dy > 4.0f) {
            int tIdx = bucketTrailCounts[b]++;
            int off = tIdx * 4;
            bucketTrailLines[b][off] = px;
            bucketTrailLines[b][off + 1] = py;
            bucketTrailLines[b][off + 2] = x;
            bucketTrailLines[b][off + 3] = y;
          }
        }
      }

      float fadeIn = Math.min(1.0f, globalT / 0.10f);
      float fadeOut = globalT > 0.72f ? Math.max(0f, 1.0f - (globalT - 0.72f) / 0.28f) : 1.0f;
      float particleAlphaRatio = fadeIn * fadeOut;
      int baseAlpha = Color.alpha(primaryColor);
      int mainAlpha = Math.max(0, Math.min(255, Math.round(baseAlpha * particleAlphaRatio)));

      if (mainAlpha > 4) {
        int trailAlpha = Math.max(0, Math.min(255, Math.round(mainAlpha * 0.34f)));
        float colorSettle = globalT > 0.68f ? Math.max(0f, 1.0f - (globalT - 0.68f) / 0.32f) : 1.0f;

        float smallWidth = baseDotDiameter * 0.82f;
        float largeWidth = baseDotDiameter * 1.24f;
        trailPaint.setStrokeWidth(Math.max(1.8f, smallWidth * 0.72f));

        for (int b = 0; b < bucketLimit; b++) {
          int targetColor;
          if (isColorful) {
            targetColor = blendColor(primaryColor, COLORFUL_PALETTE[b], colorSettle);
          } else {
            int shade = (b == 0) ? primaryColor : (b == 1 ? themeMidColor : themeLightColor);
            targetColor = blendColor(primaryColor, shade, colorSettle);
          }

          int tCount = bucketTrailCounts[b];
          if (tCount > 0 && trailAlpha > 5) {
            trailPaint.setColor(targetColor);
            trailPaint.setAlpha(trailAlpha);
            canvas.drawLines(bucketTrailLines[b], 0, tCount * 4, trailPaint);
          }

          int sCount = bucketSmallCounts[b];
          if (sCount > 0) {
            dotPaint.setStrokeWidth(smallWidth);
            dotPaint.setColor(targetColor);
            dotPaint.setAlpha(mainAlpha);
            canvas.drawPoints(bucketSmallPts[b], 0, sCount * 2, dotPaint);
          }

          int lCount = bucketLargeCounts[b];
          if (lCount > 0) {
            dotPaint.setStrokeWidth(largeWidth);
            dotPaint.setColor(targetColor);
            dotPaint.setAlpha(mainAlpha);
            canvas.drawPoints(bucketLargePts[b], 0, lCount * 2, dotPaint);
          }
        }
      }

      if (dissolveCount > 0 && globalT < 0.72f) {
        float disAlphaRatio = Math.min(1f, globalT / 0.12f) * Math.max(0f, 1.0f - globalT / 0.72f) * 0.65f;
        int disAlpha = Math.max(0, Math.min(255, Math.round(baseAlpha * disAlphaRatio)));
        if (disAlpha > 4) {
          dotPaint.setStrokeWidth(baseDotDiameter * 0.78f);
          dotPaint.setColor(themeLightColor);
          dotPaint.setAlpha(disAlpha);
          canvas.drawPoints(dissolvePts, 0, dissolveCount * 2, dotPaint);
        }
      }
    }

    if (isAnimating && prevSecondaryLayout != null && globalT < 0.32f) {
      float oldSecRatio = Math.max(0f, 1.0f - globalT / 0.32f);
      float driftUp = -5f * (1.0f - oldSecRatio);
      drawStaticLayoutWithAlpha(canvas, prevSecondaryLayout, secondaryPaint, secondaryColor, layoutDrawX, prevSecondaryDrawY + driftUp, oldSecRatio);
    }
    if (secondaryLayout != null) {
      float secT = isAnimating ? Math.max(0f, Math.min(1f, (globalT - 0.30f) / 0.48f)) : 1.0f;
      float secEase = secT * secT * (3f - 2f * secT);
      float secSlide = isAnimating ? (6f * (1.0f - secEase)) : 0f;
      drawStaticLayoutWithAlpha(canvas, secondaryLayout, secondaryPaint, secondaryColor, layoutDrawX, secondaryDrawY + secSlide, secEase);
    }
  }
}
