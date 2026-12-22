package cn.toside.music.mobile.voice;

import com.facebook.react.bridge.ReactContext;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

public final class VoiceEvent {
  public static final String EVENT_NAME = "voice-command";

  private VoiceEvent() {}

  public static void send(ReactContext reactContext, WritableMap data) {
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
      .emit(EVENT_NAME, data);
  }
}
