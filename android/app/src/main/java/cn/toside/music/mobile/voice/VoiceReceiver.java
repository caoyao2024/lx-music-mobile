package cn.toside.music.mobile.voice;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.KeyEvent;
import android.widget.Toast;

import com.facebook.react.ReactInstanceManager;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.ReactContext;
import com.facebook.react.bridge.WritableMap;

import cn.toside.music.mobile.MainActivity;
import cn.toside.music.mobile.MainApplication;

public class VoiceReceiver extends BroadcastReceiver {
  private static final String TAG = "VoiceCommand";
  private static final int MAX_LEN = 200;

  public static final String ACTION_BYD_JUMP_TO = "com.byd.action.AUTOVOICE_JUMP_TO";
  public static final String ACTION_BYD_PLAY_DOWNLOAD = "com.byd.action.AUTOVOICE_PLAY_DOWNLOAD";
  public static final String ACTION_BYD_PLAY_FAVORITE = "com.byd.action.AUTOVOICE_PLAY_FAVORITE";
  public static final String ACTION_BYD_PLAY_LATELY = "com.byd.action.AUTOVOICE_PLAY_LATELY";
  public static final String ACTION_BYD_PLAY_RANDOM = "com.byd.action.AUTOVOICE_PLAY_RANDOM";
  public static final String ACTION_BYD_RECOMMEND = "com.byd.action.AUTOVOICE_RECOMMEND";
  public static final String ACTION_BYD_SEARCH = "com.byd.action.AUTOVOICE_SEARCH";
  public static final String ACTION_BYD_SEARCH_PLUS = "com.byd.action.AUTOVOICE_SEARCH_PLUS";

  public static final String ACTION_CAR_ACTIONS = "cn.kuwo.music.car.actions";
  public static final String ACTION_JUMP = "cn.kuwo.kwmusicauto.action.JUMP";
  public static final String ACTION_MEDIA_BUTTON = "cn.kuwo.kwmusicauto.action.MEDIA_BUTTON";
  public static final String ACTION_OPEN_FAVORITE_MUSIC = "cn.kuwo.kwmusicauto.action.OPEN_FAVORITE_MUSIC";
  public static final String ACTION_PAGE_OPERATION = "cn.kuwo.kwmusicauto.action.PAGE_OPERATION";
  public static final String ACTION_PLAY_ALBUM = "cn.kuwo.kwmusicauto.action.PLAY_ALBUM";
  public static final String ACTION_PLAY_ALL_MUSIC = "cn.kuwo.kwmusicauto.action.vip.PLAY_ALL_MUSIC";
  public static final String ACTION_PLAY_MUSIC = "cn.kuwo.kwmusicauto.action.PLAY_MUSIC";
  public static final String ACTION_PLAY_MUSIC_BY_TYPE = "cn.kuwo.kwmusicauto.action.PLAY_MUSIC_BY_TYPE";
  public static final String ACTION_PLAY_MUSIC_INDEX = "cn.kuwo.kwmusicauto.action.PLAY_MUSIC_INDEX";
  public static final String ACTION_RANDOM_PLAY = "cn.kuwo.kwmusicauto.action.RANDOM_PLAY_MUSIC";
  public static final String ACTION_SEARCH_AND_PLAY_BY_SONGLISTID = "cn.kuwo.kwmusicauto.action.SEARCH_AND_PLAY_MUSIC_BY_SONGLISTID";
  public static final String ACTION_SEARCH_MUSIC = "cn.kuwo.kwmusicauto.action.SEARCH_MUSIC";
  public static final String ACTION_STARTAPP = "cn.kuwo.kwmusicauto.action.STARTAPP";

  public static final String EXTRA_BYD_ARTIST = "EXTRA_ARTIST_SEARCH";
  public static final String EXTRA_BYD_KEYWORDS = "EXTRA_KEYWORDS_SEARCH";

  public static final String TYPE_CONTINUE_PLAY = "continuePlay";
  public static final String TYPE_OPEN_APP = "openApp";
  public static final String TYPE_PLAYER = "player";
  public static final String TYPE_PLAY_FAVORITE = "playFavorite";
  public static final String TYPE_SEARCH_PLAY = "searchPlay";

  @Override
  public void onReceive(Context context, Intent intent) {
    if (context == null || intent == null) return;
    VoiceRegistrar.register(context);
    String action = intent.getAction();
    Log.d(TAG, "receive action=" + action);
    Bundle extras = intent.getExtras();
    if (extras != null) {
      for (String k : extras.keySet()) {
        Log.d(TAG, "extra[" + k + "] = " + extras.get(k));
      }
    }
    if (action == null) return;

    // 方向盘/车机硬件切歌与播控指令始终响应，不受小迪语音点歌开关限制
    if (ACTION_MEDIA_BUTTON.equals(action) || Intent.ACTION_MEDIA_BUTTON.equals(action)) {
      String cmd = extractMediaCommand(intent, extras);
      Log.d(TAG, "MEDIA_BUTTON cmd=" + cmd);
      if (cmd != null && !cmd.isEmpty()) {
        if (VoiceSettings.isTipEnabled(context)) {
          showToast(context, "车机播控: " + cmd);
        }
        dispatch(context, TYPE_PLAYER, null, null, cmd);
      }
      return;
    }

    // 小迪语音点歌/搜歌等指令（默认开启，可在设置中关闭）
    if (!VoiceSettings.isEnabled(context)) {
      return;
    }

    if (VoiceSettings.isTipEnabled(context)) {
      showToast(context, "语音指令已到: " + action);
    }

    if (ACTION_STARTAPP.equals(action) || ACTION_JUMP.equals(action) || ACTION_PAGE_OPERATION.equals(action)) {
      dispatch(context, TYPE_OPEN_APP, null, null, null);
      return;
    }

    if (ACTION_BYD_SEARCH.equals(action) || ACTION_BYD_SEARCH_PLUS.equals(action)) {
      String kw = extras == null ? null : extras.getString(EXTRA_BYD_KEYWORDS);
      String artist = extras == null ? null : extras.getString(EXTRA_BYD_ARTIST);
      if (kw == null || kw.trim().isEmpty()) {
        dispatchKeywordFallback(context, artist);
        return;
      }
      String cleaned = stripPlayPrefix(kw.trim());
      if (cleaned.isEmpty()) {
        dispatchKeywordFallback(context, artist);
      } else {
        dispatch(context, TYPE_SEARCH_PLAY, cleaned, trimText(artist), null);
      }
      return;
    }

    if (ACTION_BYD_PLAY_FAVORITE.equals(action)) {
      dispatch(context, TYPE_PLAY_FAVORITE, null, null, null);
      return;
    }

    if (ACTION_BYD_PLAY_RANDOM.equals(action)
      || ACTION_BYD_PLAY_LATELY.equals(action)
      || ACTION_BYD_PLAY_DOWNLOAD.equals(action)
      || ACTION_BYD_RECOMMEND.equals(action)
      || ACTION_BYD_JUMP_TO.equals(action)
      || ACTION_OPEN_FAVORITE_MUSIC.equals(action)
      || ACTION_PLAY_ALL_MUSIC.equals(action)
      || ACTION_CAR_ACTIONS.equals(action)
      || ACTION_RANDOM_PLAY.equals(action)) {
      dispatch(context, TYPE_CONTINUE_PLAY, null, null, null);
      return;
    }

    if (ACTION_SEARCH_MUSIC.equals(action)
      || ACTION_PLAY_MUSIC.equals(action)
      || ACTION_SEARCH_AND_PLAY_BY_SONGLISTID.equals(action)
      || ACTION_PLAY_MUSIC_INDEX.equals(action)
      || ACTION_PLAY_MUSIC_BY_TYPE.equals(action)
      || ACTION_PLAY_ALBUM.equals(action)) {
      String query = extractQuery(extras);
      String singer = extractSinger(extras);
      if (query == null || query.isEmpty()) {
        dispatchKeywordFallback(context, singer);
      } else {
        dispatch(context, TYPE_SEARCH_PLAY, query, singer, null);
      }
    }
  }

  private String extractMediaCommand(Intent intent, Bundle extras) {
    String[] keys = {"EXTRA", "extra", "cmd", "command", "action", "key", "media_cmd"};
    for (String k : keys) {
      String v = intent.getStringExtra(k);
      if (v != null && !v.trim().isEmpty()) {
        return v.trim();
      }
    }
    KeyEvent ke = intent.getParcelableExtra(Intent.EXTRA_KEY_EVENT);
    if (ke != null) {
      if (ke.getAction() != KeyEvent.ACTION_DOWN || ke.getRepeatCount() != 0) {
        return null;
      }
      switch (ke.getKeyCode()) {
        case KeyEvent.KEYCODE_MEDIA_NEXT: return "MEDIA_NEXT";
        case KeyEvent.KEYCODE_MEDIA_PREVIOUS: return "MEDIA_PRE";
        case KeyEvent.KEYCODE_MEDIA_PLAY: return "MEDIA_PLAY";
        case KeyEvent.KEYCODE_MEDIA_PAUSE: return "MEDIA_PAUSE";
        case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
        case KeyEvent.KEYCODE_HEADSETHOOK: return "MEDIA_PLAY_PAUSE";
        case KeyEvent.KEYCODE_MEDIA_STOP: return "MEDIA_PAUSE";
        default: break;
      }
    }
    if (extras != null) {
      for (String k : extras.keySet()) {
        Object val = extras.get(k);
        if (val instanceof String) {
          String s = ((String) val).trim();
          if (!s.isEmpty()) return s;
        }
      }
    }
    return null;
  }

  private void dispatch(Context context, String type, String keyword, String artist, String playerAction) {
    Log.d(TAG, "dispatch: type=" + type + " keyword=" + keyword + " artist=" + artist + " cmd=" + playerAction);
    String kw = keyword == null ? null : truncate(keyword, MAX_LEN);
    String ar = artist == null ? null : truncate(artist, MAX_LEN);
    if (TYPE_SEARCH_PLAY.equals(type)
      || TYPE_PLAYER.equals(type)
      || TYPE_CONTINUE_PLAY.equals(type)
      || TYPE_PLAY_FAVORITE.equals(type)) {
      VoicePendingStore.save(context, type, kw, ar, playerAction);
    }

    ReactContext reactContext = getReactContext(context);
    if (reactContext == null || !reactContext.hasActiveReactInstance()) {
      launchApp(context);
      return;
    }

    WritableMap map = Arguments.createMap();
    map.putString("type", type);
    if (kw != null) map.putString("keyword", kw);
    if (ar != null) map.putString("artist", ar);
    if (playerAction != null) map.putString("playerAction", playerAction);
    VoiceEvent.send(reactContext, map);
  }

  private void dispatchKeywordFallback(Context context, String artist) {
    String trimmed = trimText(artist);
    if (trimmed == null) {
      dispatch(context, TYPE_OPEN_APP, null, null, null);
    } else {
      dispatch(context, TYPE_SEARCH_PLAY, stripPlayPrefix(trimmed), null, null);
    }
  }

  private String extractQuery(Bundle bundle) {
    if (bundle == null) return null;
    String[] keys = {"keyword", "query", "songname", "songName", "song", "name", "value", "content", "key", "search", "title", "word", "searchKey"};
    for (String key : keys) {
      Object v = bundle.get(key);
      if (v != null) {
        String s = v.toString().trim();
        if (!s.isEmpty()) return stripPlayPrefix(s);
      }
    }
    for (String key : bundle.keySet()) {
      if ("android.intent.extra.TEXT".equals(key) || key.startsWith("android.")) continue;
      Object v = bundle.get(key);
      if (v instanceof String) {
        String s = ((String) v).trim();
        if (!s.isEmpty() && !s.startsWith("cn.kuwo") && !s.startsWith("com.kuwo") && !s.startsWith("http")) {
          return stripPlayPrefix(s);
        }
      }
    }
    return null;
  }

  private String extractSinger(Bundle bundle) {
    if (bundle == null) return null;
    String[] keys = {"singer", "singerName", "singername", "singer_name", "singers", "artist", "artistName", "artist_name", "artists", "albumArtist", "album_artist"};
    for (String key : keys) {
      Object v = bundle.get(key);
      if (v != null) {
        String s = v.toString().trim();
        if (!s.isEmpty()) return s;
      }
    }
    return null;
  }

  private String stripPlayPrefix(String str) {
    String trim = str.trim();
    String[] prefixes = {"播放一下", "给我播放", "我想听", "来一首", "放一首", "播放", "来首", "放首", "想听", "听听", "来听"};
    for (String prefix : prefixes) {
      if (trim.startsWith(prefix)) {
        return trim.substring(prefix.length()).trim();
      }
    }
    String lower = trim.toLowerCase();
    String[] enPrefixes = {"play ", "play:", "song ", "search "};
    for (String prefix : enPrefixes) {
      if (lower.startsWith(prefix)) {
        return trim.substring(prefix.length()).trim();
      }
    }
    return trim;
  }

  private String trimText(String str) {
    if (str == null) return null;
    String t = str.trim();
    return t.isEmpty() ? null : t;
  }

  private String truncate(String str, int max) {
    return str.length() > max ? str.substring(0, max) : str;
  }

  private ReactContext getReactContext(Context context) {
    try {
      ReactInstanceManager mgr = ((MainApplication) context.getApplicationContext())
        .getReactNativeHost()
        .getReactInstanceManager();
      return mgr == null ? null : mgr.getCurrentReactContext();
    } catch (Exception ignored) {
      return null;
    }
  }

  private void launchApp(Context context) {
    try {
      Intent intent = new Intent(context, MainActivity.class);
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
      context.startActivity(intent);
    } catch (Exception e) {
      Log.w(TAG, "launchApp failed", e);
    }
  }

  private void showToast(final Context context, final String msg) {
    try {
      new Handler(Looper.getMainLooper()).post(() ->
        Toast.makeText(context.getApplicationContext(), msg, Toast.LENGTH_SHORT).show()
      );
    } catch (Exception ignored) {
    }
  }
}
