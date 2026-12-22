package cn.toside.music.mobile.voice;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

public class VoiceModule extends ReactContextBaseJavaModule {
  public VoiceModule(ReactApplicationContext reactContext) {
    super(reactContext);
  }

  @Override
  public String getName() {
    return "VoiceModule";
  }

  @ReactMethod
  public void addListener(String eventName) {
  }

  @ReactMethod
  public void removeListeners(Integer count) {
  }

  @ReactMethod
  public void setEnabled(boolean enabled) {
    ReactApplicationContext ctx = getReactApplicationContext();
    VoiceSettings.setEnabled(ctx, enabled);
    VoiceStateReporter.reset();
    VoiceRegistrar.register(ctx);
    if (!enabled) {
      VoicePendingStore.clear(ctx);
    }
  }

  @ReactMethod
  public void getEnabled(Promise promise) {
    promise.resolve(VoiceSettings.isEnabled(getReactApplicationContext()));
  }

  @ReactMethod
  public void setTipEnabled(boolean enabled) {
    VoiceSettings.setTipEnabled(getReactApplicationContext(), enabled);
  }

  @ReactMethod
  public void getTipEnabled(Promise promise) {
    promise.resolve(VoiceSettings.isTipEnabled(getReactApplicationContext()));
  }

  @ReactMethod
  public void reregisterVoice() {
    VoiceStateReporter.reset();
    VoiceRegistrar.register(getReactApplicationContext());
  }

  @ReactMethod
  public void reportState(boolean isPlaying, String songName, String artist) {
    VoiceStateReporter.report(getReactApplicationContext(), isPlaying, songName, artist);
  }

  @ReactMethod
  public void consumePendingCommand(Promise promise) {
    try {
      promise.resolve(VoicePendingStore.consume(getReactApplicationContext()));
    } catch (Exception e) {
      promise.reject("VOICE_ERR", e);
    }
  }

  @ReactMethod
  public void clearPendingCommand() {
    VoicePendingStore.clear(getReactApplicationContext());
  }
}
