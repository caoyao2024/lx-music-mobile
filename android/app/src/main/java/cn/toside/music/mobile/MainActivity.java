package cn.toside.music.mobile;

import com.reactnativenavigation.NavigationActivity;

import cn.toside.music.mobile.voice.VoiceRegistrar;

public class MainActivity extends NavigationActivity {

  @Override
  protected void onResume() {
    super.onResume();
    VoiceRegistrar.register(this);
  }
}
