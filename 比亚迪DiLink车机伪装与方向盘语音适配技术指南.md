# 比亚迪 DiLink 车机伪装、方向盘控制与小迪语音适配技术指南

> 本文基于开源音乐播放器 **LX Music Mobile (`v1.9.4`)** 在 **比亚迪 DiLink 5.0（设备型号 `BYD AUTO Di150VCP`，Android 14 / API 34）** 实车上的完整逆向分析、改造与真机实测经验整理而成。文中所列全部协议字段、清单配置、保活策略与避坑方案均已在实车上验证通过（方向盘上一曲/下一曲/播放暂停、车机默认播放器显示「洛雪音乐（第三方）」、小迪语音点歌与切歌全部正常）。

---

## 一、背景与整体架构

比亚迪 DiLink 车机的系统媒体中心（`com.byd.mediacenter`）、语音助手小迪（`com.byd.autovoice`）以及方向盘多功能按键网关，出于车机生态管控原因，**并非对所有第三方音乐 App 开放接入**，而是采用了 **「白名单包名校验 + 私有语音广播注册 + 标准 MediaSession 协同」** 的三层识别机制：

1. **身份准入层（白名单诱骗）**：车机在「默认音乐应用 / 音乐选择」列表以及按键路由表中，会对已安装应用的 `packageName`（`applicationId`）、组件清单及版本号进行校验。普通第三方包名即使实现了标准 `MediaSession`，也常被车机忽略，方向盘按键仍被强行劫持给原厂音乐 App。
2. **小迪语音协议层（私有双向广播）**：应用必须向 `com.byd.autovoice` 持续发送注册广播（声明自己可受控及对应 `MusicService`）并实时上报当前播放状态；同时通过静态 `BroadcastReceiver` + 透明中转 `Activity` 承接小迪下发的「比亚迪原生协议 + 酷我车机兼容协议」指令。
3. **方向盘与媒体焦点层（双通道协同）**：方向盘实体键与车机播控在不同固件/场景下，可能走 **私有 `MEDIA_BUTTON` 广播**，也可能走 **标准 Android `MediaSessionCompat` + `MediaButtonReceiver`**。两者必须同时打通、互不冲突，且确保不被 R8/ProGuard 混淆破坏。

### 端到端交互架构图

```mermaid
flowchart TD
    SW["方向盘实体按键 / 车机悬浮卡片"] -->|路径 A: 私有播控广播| VR["VoiceReceiver (静态广播)"]
    SW -->|路径 B: 标准媒体事件| MBR["MediaButtonReceiver + MediaSessionCompat"]
    XD["小迪语音 (com.byd.autovoice)"] -->|语音点歌/搜歌/播控 Intent| VR
    XD -->|部分车型/场景以 startActivity 拉起| VRA["VoiceRelayActivity (透明无闪烁中转)"]
    VRA -->|转发 Intent 并立即 finish| VR

    VR -->|1. 持久化防丢失| VPS["VoicePendingStore (SharedPreferences)"]
    VR -->|2a. 进程活跃| VE["VoiceEvent -> JS voice.ts"]
    VR -->|2b. 冷启动未就绪| MA["拉起 MainActivity -> consumePending()"]
    MA --> VE

    MBR --> MS["MusicService (TrackPlayer / ExoPlayer)"]
    VE -->|播控/搜歌/掉线自愈| MS

    MS -->|播放/切歌/暂停回调| VSR["VoiceStateReporter"]
    VSR -->|NOTIFY_AUTOVOICE_CURRENT_STATE| XD
    REG["VoiceRegistrar (冷启动/亮屏/5分钟心跳/切前台)"] -->|FUNCTION_UPDATE (ISCONTROL=true)| XD
    MS -->|AudioFocus + 非 Offload PCM 音频流| CAR["车机音频焦点 & 原车音乐律动氛围灯"]
    MS -->|MediaMetadataCompat (含 LYRICS)| HUD["车机仪表盘 / 蓝牙歌名歌词"]
```

---

## 二、车机白名单伪装（App Identity Spoofing）

### 2.1 包名伪装与源码解耦策略

车机识别默认音乐软件的首要条件是 **包名命中白名单**。经实车验证，伪装为网易云音乐车机版包名即可被比亚迪 DiLink 识别并在车机「音乐选择」中展示为 **「洛雪音乐（第三方）」**：

| 配置项 | 设定值 | 作用说明 |
| :--- | :--- | :--- |
| `applicationId` | `com.netease.cloudmusic.iot` | 命中比亚迪 DiLink 音乐白名单，获得默认播放器、方向盘路由及小迪语音授权 |
| `namespace` | `cn.toside.music.mobile` | 保持 Android 资源 `R` 类与 Java/Kotlin 原生源码包路径不变，无需大规模重构业务包名 |
| `app_name` (`strings.xml`) | `洛雪音乐` | 决定桌面图标和车机「音乐选择」里的显示名称 |

在 `android/app/build.gradle` 中的关键写法：

```groovy
android {
    namespace "cn.toside.music.mobile"
    defaultConfig {
        applicationId "com.netease.cloudmusic.iot"
        minSdkVersion rootProject.ext.minSdkVersion
        targetSdkVersion rootProject.ext.targetSdkVersion // 关键：固定为 29
        versionCode verCode
        versionName verName
    }
}
```

### 2.2 为什么必须固定 `targetSdkVersion = 29`（Android 10）

即使车机系统已是 **Android 14（API 34）**，仍强烈建议保持 `compileSdkVersion = 36`、**`targetSdkVersion = 29`**（配置在 `android/build.gradle`）：

- **规避 Android 11（API 30）包可见性限制**：无需声明复杂 `<queries>` 即可直接与 `com.byd.autovoice`、`com.byd.carsettings` 等系统包交互。
- **规避 Android 12（API 31）后台前台服务限制**：在收到语音广播或方向盘按键后台唤醒时，可顺利拉起 `MusicService` 播放音乐而不触发 `ForegroundServiceStartNotAllowedException`。
- **规避 Android 13（API 33）通知运行时权限阻塞**：避免未授权 `POST_NOTIFICATIONS` 时媒体通知栏与 `MediaSession` 前台服务被静默拦截。
- **规避 Android 14（API 34）动态广播导出强制标志**：`MainApplication` 动态注册 `ACTION_SCREEN_ON` / `ACTION_USER_PRESENT` 广播时不会因缺少 `RECEIVER_EXPORTED` 崩溃。

### 2.3 `versionCode` 门槛与分架构覆盖逻辑

比亚迪车机媒体服务/应用管理在扫描白名单包名时，对版本码有隐性门槛与缓存刷新行为：

- 实测 `versionCode` 过低（如 `81003`）时，车机容易沿用旧缓存或拒绝更新语音控制注册；**将最终 APK 的 `versionCode` 保持在 `>= 100000`**（例如参考版为 `141003`，本项目当前为 `195003`），并在每次影响原生/清单的升级中严格递增。
- 分 ABI 打包时使用统一规则生成 `versionCodeOverride`（`arm64-v8a` 为比亚迪主流 64 位车机芯片架构）：

```groovy
def versionCodes = ["armeabi-v7a": 1, "x86": 2, "arm64-v8a": 3, "x86_64": 4]
output.versionCodeOverride = defaultConfig.versionCode * 1000 + versionCodes.get(abi)
// 例如 package.json 中 versionCode = 195，则 arm64-v8a 产出的最终 versionCode = 195003
```

### 2.4 `AndroidManifest.xml` 必备伪装与车机声明

1. **标准音乐播放器 Intent-Filter**（声明在 `MainActivity`）：
   ```xml
   <intent-filter>
     <action android:name="android.intent.action.MAIN" />
     <action android:name="android.intent.action.MUSIC_PLAYER" />
     <category android:name="android.intent.category.APP_MUSIC" />
     <category android:name="android.intent.category.DEFAULT" />
   </intent-filter>
   ```
2. **比亚迪分屏与多窗口白名单声明**（`<application>` 与 `<activity>`）：
   ```xml
   <application android:resizeableActivity="true" ...>
     <meta-data android:name="android.allow_multiple_resumed_activities" android:value="true" />
     <meta-data android:name="BYD_SUPPORT_SPLIT_ACTIVITY" android:value="@integer/byd_support_split_activity" />
   ```
   其中 `res/values/integers.xml` 定义 `<integer name="byd_support_split_activity">1</integer>`。
3. **`FileProvider` 动态 Authority**：
   ```xml
   <provider
     android:name="androidx.core.content.FileProvider"
     android:authorities="${applicationId}.provider"
     android:exported="false"
     android:grantUriPermissions="true">
   ```
   > [!WARNING]
   > 切勿在 `AndroidManifest.xml` 中硬编码旧包名作为 `authorities`，否则修改 `applicationId` 后会导致安装冲突或文件分享/更新崩溃。

---

## 三、比亚迪小迪语音（`com.byd.autovoice`）双向协议详解

### 3.1 主动注册协议：`FUNCTION_UPDATE`

应用启动后，必须主动向小迪语音主包 `com.byd.autovoice` 发送定向广播，声明当前包名为可受控音乐应用，并绑定负责播控的服务全名。

- **Broadcast Action**：`com.byd.action.FUNCTION_UPDATE`
- **Target Package**：`com.byd.autovoice`
- **Extras 字段规范**：

| Extra 键名 | 类型 | 必填值 | 说明 |
| :--- | :--- | :--- | :--- |
| `EXTRA_PACKAGE_NAME` | `String` | `com.netease.cloudmusic.iot` | 当前应用 `context.getPackageName()` |
| `EXTRA_APPLICATION_TYPE` | `String` | `"MUSIC"` | 固定字符串，声明类型为音乐应用 |
| `ISCONTROL` | `String` | `"true"` | **必须始终为 `"true"`**（字符串，非布尔！） |
| `EXTRA_SERVICE_NAME` | `String` | `com.netease.cloudmusic.iot/com.guichaguri.trackplayer.service.MusicService` | 格式为 `<pkg>/<MediaBrowserService全类名>` |

> [!CAUTION]
> **切忌实现或调用 `ISCONTROL = "false"` 的注销逻辑！**
> 实车踩坑证实：只要向小迪发送过一次 `ISCONTROL = "false"`，车机就会将当前应用从受控媒体列表/默认音乐选择中摘除，甚至导致后续方向盘按键失效。即使设置页存在「小迪语音点歌开关」，关闭开关时也**只能拦截语音搜歌/点歌指令**，绝不能向车机发送 `ISCONTROL = "false"`！

#### 五重多时机保活注册策略

车机休眠唤醒或小迪进程重启后，内存注册表可能会被清空，因此必须在 5 个时机持续补发注册广播：

1. **进程冷启动**：`MainApplication.onCreate()` 立即调用 `VoiceRegistrar.register(this)`。
2. **亮屏与解锁唤醒**：在 `MainApplication` 中动态注册 `VoiceWakeReceiver`，监听 `Intent.ACTION_SCREEN_ON` 与 `Intent.ACTION_USER_PRESENT`，触发即重注册。
3. **周期性心跳保活**：主线程 `Handler` 每 **5 分钟（`300000L` ms）** 循环调用一次 `VoiceRegistrar.register(...)`。
4. **前后台切换**：`MainActivity.onResume()` 及 RN 层 `AppState === 'active'` 时触发 `reregisterVoice()`。
5. **业务事件触发**：`VoiceReceiver.onReceive()` 收到任意指令时、以及歌曲开始播放（`play` / `playerPlaying`）时立即补发注册。

### 3.2 播放状态实时上报协议：`NOTIFY_AUTOVOICE_CURRENT_STATE`

小迪语音需要知道当前音乐软件是在播放还是暂停、正在播哪首歌，从而决定「暂停/继续/下一首/收藏」等语音指令该路由给谁。

- **Broadcast Action**：`com.byd.action.NOTIFY_AUTOVOICE_CURRENT_STATE`
- **Target Package**：`com.byd.autovoice`
- **Extras 字段规范**：

| Extra 键名 | 类型 | 值说明 | 注意事项 |
| :--- | :--- | :--- | :--- |
| `EXTRA_PACKAGE_NAME` | `String` | `context.getPackageName()` | 当前伪装包名 |
| `EXTRA_PALY_STATE` | `int` | `1` = 播放中，`0` = 暂停/停止 | **极易踩坑：比亚迪原协议拼写就是 `PALY` 而非 `PLAY`！** |
| `EXTRA_PROGRAM_NAME` | `String` | 当前歌曲名 | 非空才上报 |
| `EXTRA_PROGRAM_TAGS` | `String` | 当前歌手名 | 为空时传 `""` |
| `EXTRA_APPLICATION_TYPE` | `int` | `1` | 整型 `1` 表示音乐类节目 |

- **去重与强制刷新**：`VoiceStateReporter` 内部以 `(isPlaying ? "play" : "pause") + "|" + songName + "|" + artist` 做状态去重；当重新注册（`reregister`）时先调用 `VoiceStateReporter.reset()` 清空去重键，保证小迪能立即拿到最新状态。

### 3.3 双入口指令接收：静态广播 + 透明中转 Activity

比亚迪不同版本 DiLink 固件及小迪语音路由，对同一条语音意图可能采用 **`sendBroadcast`** 或 **`startActivity`** 两种下发方式，且混用了 **比亚迪原生 Action** 与 **酷我车机兼容 Action**。因此必须实现双入口承接：

#### 入口一：静态广播接收器 `VoiceReceiver`（`android:exported="true"`）

监听以下全部 22 个 Action：

- **比亚迪原生语音系（8 个）**：
  - 搜索/点歌：`com.byd.action.AUTOVOICE_SEARCH`、`com.byd.action.AUTOVOICE_SEARCH_PLUS`
    - 关键词字段：`EXTRA_KEYWORDS_SEARCH`
    - 歌手字段：`EXTRA_ARTIST_SEARCH`
    - 需剥离自然语言前缀（如 `播放一下`、`给我播放`、`我想听`、`来一首`、`播放`、`play ` 等）。
  - 播放收藏：`com.byd.action.AUTOVOICE_PLAY_FAVORITE`
  - 续播/随机/推荐/跳转：`com.byd.action.AUTOVOICE_PLAY_RANDOM`、`AUTOVOICE_PLAY_LATELY`、`AUTOVOICE_PLAY_DOWNLOAD`、`AUTOVOICE_RECOMMEND`、`AUTOVOICE_JUMP_TO`
- **酷我车机兼容系（14 个）**：
  - 播控核心：`cn.kuwo.kwmusicauto.action.MEDIA_BUTTON`
  - 搜歌/点歌：`SEARCH_MUSIC`、`PLAY_MUSIC`、`PLAY_MUSIC_BY_TYPE`、`PLAY_ALBUM`、`SEARCH_AND_PLAY_MUSIC_BY_SONGLISTID`、`PLAY_MUSIC_INDEX`（多键名兜底提取歌曲与歌手：`keyword`/`query`/`songName`/`song`/`singer`/`artist` 等）
  - 打开/跳转/续播：`STARTAPP`、`JUMP`、`PAGE_OPERATION`、`OPEN_FAVORITE_MUSIC`、`vip.PLAY_ALL_MUSIC`、`RANDOM_PLAY_MUSIC`、`cn.kuwo.music.car.actions`

#### 入口二：透明无闪烁中转 `VoiceRelayActivity`（`android:exported="true"`）

- 配置独立任务栈且不进入最近任务：`android:taskAffinity="${applicationId}.voicerelay"`、`android:excludeFromRecents="true"`、`android:noHistory="true"`。
- `onCreate()` 中将 `getIntent()` 直接交给 `new VoiceReceiver().onReceive(this, intent)` 统一处理，随后立刻 `finish()` 并调用 `overridePendingTransition(0, 0)`，全程用户无视觉闪烁。
- **主题强制要求**（`res/values/styles.xml`）：
  ```xml
  <style name="VoiceRelayTheme" parent="@android:style/Theme.Translucent.NoTitleBar">
      <item name="android:windowBackground">@android:color/transparent</item>
      <item name="android:windowAnimationStyle">@null</item>
      <item name="android:backgroundDimEnabled">false</item>
  </style>
  ```
  > [!IMPORTANT]
  > `VoiceRelayActivity` 继承的是原生 `android.app.Activity` 而非 `AppCompatActivity`，其 Theme **必须**继承 `@android:style/Theme.Translucent.NoTitleBar`，如果错配为 `Theme.AppCompat.*` 会在拉起瞬间直接崩溃。

### 3.4 冷启动缓存队列与跨层自愈时序

车机冷启动时，系统下发语音指令的瞬间，React Native（或业务主引擎）往往尚未完成 JS Bundle 加载。若只依赖内存事件派发，冷启动首条指令必丢。

```mermaid
sequenceDiagram
    participant BYD as 小迪语音 / 方向盘
    participant VR as VoiceReceiver (Native)
    participant SP as VoicePendingStore (SP)
    participant JS as voice.ts (JS Runtime)
    participant TP as TrackPlayer (MusicService)

    BYD->>VR: 发送语音/播控 Intent
    VR->>SP: save(type, keyword, artist, playerAction)
    alt ReactContext 已活跃
        VR->>JS: RCTDeviceEventEmitter("voice-command")
        JS->>SP: clearPendingVoiceCommand()
    else 应用处于冷启动/后台死亡
        VR->>JS: startActivity(MainActivity) 拉起主界面
        Note over JS: initVoice() 必须在 initPlayer() 之前注册!
        JS->>SP: 500ms 后 / AppState=active 时 consumePending()
    end
    JS->>TP: recoverPlayerIfNeeded() -> TrackPlayer.getState() 探活
    opt 后台被杀导致服务断连
        JS->>TP: destroy() -> 重新 setupPlayer()
    end
    JS->>TP: 执行 playNext / playPrev / togglePlay / 搜歌播放
```

关键工程要点：
1. **初始化优先级**：在 `src/core/init/index.ts` 中，**`initVoice()` 必须排在 `initPlayer()` 之前**，防止通知权限引导、歌单恢复或网络超时阻塞语音监听与待执行指令的消费。
2. **指令去重窗口**：非播控类语音指令（如点歌）在 JS 层做 `1500ms` 窗口去重（`type|keyword|artist`），防止广播 + Activity 或 `AppState` 切回前台重复触发同一首点歌；**方向盘播控指令（`type === 'player'`）不做窗口吞并**，保证连续快速按「下一曲」每次都生效。
3. **后台掉线自愈**：每次执行指令前调用 `recoverPlayerIfNeeded()`，用 `await TrackPlayer.getState()` 探活；若底层 `MusicService` 已被车机内存回收导致 Binder 断连，则主动 `TrackPlayer.destroy()` 并重新 `initTrackPlayer()`，杜绝“按键无响应”。

---

## 四、方向盘媒体按键与车机多媒体通道（双通道协同）

比亚迪车机方向盘按键（上一曲、下一曲、静音/播放暂停）在系统内部可能由两条链路分别派发，两者缺一不可。

### 4.1 通道 A：车机私有 `MEDIA_BUTTON` 广播通道

小迪语音与车机媒体网关在识别到当前默认音乐应用是白名单 App 后，会直接发送 `cn.kuwo.kwmusicauto.action.MEDIA_BUTTON` 广播（也可能发标准 `android.intent.action.MEDIA_BUTTON`）：

- **Native 解析（`VoiceReceiver.extractMediaCommand`）**：
  1. 优先按顺序读取字符串 Extra：`EXTRA`、`extra`、`cmd`、`command`、`action`、`key`、`media_cmd`。典型值为：
     - `MEDIA_PLAY`
     - `MEDIA_PAUSE`
     - `MEDIA_PLAY_PAUSE`
     - `MEDIA_NEXT`
     - `MEDIA_PRE`
  2. 兜底解析 `Intent.EXTRA_KEY_EVENT`（仅处理 `ACTION_DOWN` 且 `repeatCount == 0`），映射 `KEYCODE_MEDIA_NEXT` / `PREVIOUS` / `PLAY` / `PAUSE` / `PLAY_PAUSE` / `HEADSETHOOK` / `STOP`。
  3. **策略隔离**：方向盘硬件播控指令 **始终放行**，不受 UI 设置中「小迪语音点歌开关」关闭的影响。

- **JS 分发顺序陷阱（`src/core/init/voice.ts`）**：
  ```ts
  // ⚠️ 必须最先判断组合键 MEDIA_PLAY_PAUSE / toggle！
  // 若把 includes('pause') 放在前面，'MEDIA_PLAY_PAUSE'.toLowerCase().includes('pause') 会返回 true，
  // 导致方向盘播放/暂停键永远只能暂停、无法恢复播放！
  if (
    upper === 'MEDIA_PLAY_PAUSE'
    || lower.includes('play_pause')
    || lower.includes('playpause')
    || lower.includes('toggle')
    || raw === '播放暂停'
  ) {
    togglePlay()
    return
  }
  if (upper === 'MEDIA_NEXT' || lower.includes('next') || raw.includes('下一')) {
    await playNext(); return
  }
  if (upper === 'MEDIA_PRE' || lower.includes('prev') || lower.includes('pre') || raw.includes('上一')) {
    await playPrev(); return
  }
  if (upper === 'MEDIA_PAUSE' || lower.includes('pause') || lower.includes('stop')) {
    await pause(); return
  }
  if (upper === 'MEDIA_PLAY' || lower.includes('play') || lower.includes('resume')) {
    await handleContinuePlay()
  }
  ```

### 4.2 通道 B：标准 Android `MediaSessionCompat` + `MusicService`

部分比亚迪车型、蓝牙 AVRCP 协议以及车机「多媒体组件/桌面音乐卡片」直接通过系统 `MediaSessionManager` 路由媒体按键并抓取曲目元数据：

1. **Manifest 组件导出**（由 `react-native-track-player` 合并至最终 Manifest）：
   - `com.guichaguri.trackplayer.service.MusicService`：`android:exported="true"`，带 `android.intent.action.MEDIA_BUTTON` 与 `android.media.browse.MediaBrowserService`（视播放器库版本）。
   - `androidx.media.session.MediaButtonReceiver`：`android:exported="true"`，带 `android.intent.action.MEDIA_BUTTON`。
2. **`MediaSessionCompat` 标准初始化（核心对齐点）**：
   - 使用 `new MediaSessionCompat(service, "TrackPlayer", null, null)` —— 后两个参数传 `null, null`，让 AndroidX 自动查找清单中的 `MediaButtonReceiver` 并生成干净的 `PendingIntent`，**不要传入硬编码 `KeyEvent` 的自定义 PendingIntent**。
   - `session.setFlags(MediaSessionCompat.FLAG_HANDLES_QUEUE_COMMANDS)`，并保持 `session.setActive(true)`。
   - 回调类 `ButtonEvents extends MediaSessionCompat.Callback` **仅使用标准的 `onPlay`、`onPause`、`onSkipToNext`、`onSkipToPrevious`、`onStop`、`onSeekTo`**，**不要**在 `ButtonEvents` 中覆写多余的 `onMediaButtonEvent()`，也**不要**在 `MainActivity` 中拦截 `dispatchKeyEvent()`，避免破坏 AndroidX `MediaSessionCompat` 对 `ACTION_DOWN/ACTION_UP` 和双击切歌的内部状态机分发。
3. **音频焦点与原车氛围灯联动**：
   - 播放器配置标准音乐流属性：`AUDIO_CONTENT_TYPE_MUSIC` + `USAGE_MEDIA`。
   - 开启 `handleAudioFocus: true`：播放时抢占车机媒体焦点（自动暂停原车收音机/比亚迪多媒体，同时将系统媒体路由切换至本应用）；导航播报/来电时自动闪避或暂停。
   - 关闭 `audioOffload: false`（禁用硬件直通卸载）：确保解码后的音频流经过 Android AudioFlinger PCM 混音管线，从而让比亚迪原车「音乐律动」氛围灯可以实时采集声波频谱随节拍律动。
4. **仪表盘/蓝牙歌词推送**：
   - 切歌与逐句歌词变化时，通过 `MediaMetadataCompat` 持续刷新 `METADATA_KEY_TITLE`、`METADATA_KEY_ARTIST`、`METADATA_KEY_ALBUM` 及当前歌词文本，供车机仪表盘与蓝牙外设读取展示。

---

## 五、R8 / ProGuard 防混淆关键规则

> [!WARNING]
> **Debug 包正常、Release 包方向盘/语音完全失效**，90% 以上是由 R8 混淆裁剪引起！

当 `enableProguardInReleaseBuilds = true`（`minifyEnabled true`）时，R8 会混淆或裁掉通过反射调用的 `VoiceReceiver`、`VoiceModule`、`TrackPlayer` 服务以及 `androidx.media` / `MediaSessionCompat` 回调类，导致系统找不到 `MusicService` 或广播触发静默异常。

必须在 `android/app/proguard-rules.pro` 中显式保留以下包名：

```proguard
# 保留应用自身原生代码（含 VoiceRegistrar / VoiceReceiver / VoiceRelayActivity / VoiceModule 等）
-keep class cn.toside.music.mobile.** { *; }

# 保留 TrackPlayer 媒体服务与 MediaSession 回调（核心！）
-keep class com.guichaguri.trackplayer.** { *; }

# 保留 AndroidX 与旧版 Support MediaSession / MediaButtonReceiver
-keep class androidx.media.** { *; }
-keep class android.support.v4.media.** { *; }

# 比亚迪车机硬件 SDK（如灯光控制反射调用，编译期不存在真实 jar）
-dontwarn android.hardware.bydauto.**
```

---

## 六、实车联调踩坑与避坑清单（血泪总结）

以下是本次在 `BYD AUTO Di150VCP` 实车测试中踩过并逐一定位修复的 **7 个高频致命坑点**：

| # | 踩坑现象 | 根本原因 | 解决方案 |
| :-: | :--- | :--- | :--- |
| **1** | Release 版安装后方向盘按键无效、语音不响应 | `minifyEnabled = true` 下 R8 混淆了 `TrackPlayer`、`androidx.media` 与 `cn.toside.music.mobile.voice.*` | 在 `proguard-rules.pro` 中完整 `-keep` 上述 4 个包 |
| **2** | 车机「音乐选择」里找不到应用，或升级覆盖后方向盘失灵 | ① 曾发送过 `ISCONTROL="false"` 把应用注销出车机受控表；② `versionCode` 过低（如 `81003`）或覆盖安装未递增 `versionCode` | 彻底删除 `unregister()`；将最终 `versionCode` 提升至 `>= 100000` 并每次升级递增；重装后在车机「音乐选择」重新勾选「洛雪音乐（第三方）」 |
| **3** | 小迪能点歌但无法感知当前是否正在播放，说「暂停/下一首」误控原厂音乐 | `VoiceStateReporter` 中把字段拼写“纠正”成了 `EXTRA_PLAY_STATE` | 必须严格按比亚迪原厂拼写发送 **`EXTRA_PALY_STATE`**（`1`=播放，`0`=暂停） |
| **4** | 按方向盘播放/暂停键只能暂停，再按无法继续播放 | JS 层先判断 `lower.includes('pause')`，把 `MEDIA_PLAY_PAUSE` 误匹配为纯暂停 | 必须将 `MEDIA_PLAY_PAUSE` / `play_pause` / `toggle` 判定置于最前面 |
| **5** | 小迪通过 Activity 拉起应用时闪退 | `VoiceRelayActivity` 继承普通 `Activity`，却配了 `Theme.AppCompat.*` 主题 | `VoiceRelayTheme` 必须继承 `@android:style/Theme.Translucent.NoTitleBar` |
| **6** | 冷启动语音点歌无反应，进 App 后才偶尔触发 | `initVoice()` 排在 `initPlayer()` 之后，被权限弹窗或恢复播放阻塞，错过事件或未及时消费 Pending 指令 | 将 `initVoice()` 提前至 `initPlayer()` 之前，并配合 `VoicePendingStore` + `AppState` 回前台补消费 |
| **7** | 车机提示安装失败 / 解析包冲突 / 升级覆写失败 | 车机已有正版网易云音乐车机版或不同签名的伪装版（同为 `com.netease.cloudmusic.iot`） | 首次安装前先卸载同包名旧应用；后续迭代必须使用同一份 Release Keystore 签名并递增 `versionCode` |

---

## 七、车机部署、验证清单与核心源码索引

### 7.1 实车安装与首次启用步骤

1. **清理冲突包**：若车机已安装官方「网易云音乐车机版」或其他签名的同包名修改版，先在车机应用管理中将其卸载。
2. **安装 APK**：通过 U 盘或车机文件管理器安装已签名的 `arm64-v8a` Release APK。
3. **车机侧绑定默认播放器**：
   - 先打开一次「洛雪音乐」，触发首次 `VoiceRegistrar.register()` 注册广播并正常播放一首歌（建议导入自定义音源后播放）。
   - 进入比亚迪车机设置 / 语音设置 / 媒体中心的 **「音乐选择 / 默认音乐应用」**，勾选 **「洛雪音乐（第三方）」**。
4. **实车功能验收 Checklist**：
   - [ ] 车机「默认音乐 / 音乐选择」列表中可见「洛雪音乐（第三方）」并可勾选。
   - [ ] 播放状态下按方向盘 **下一曲 / 上一曲 / 播放暂停（静音键）** 均精准控制本应用，不再唤醒原厂音乐。
   - [ ] 唤醒「你好小迪，播放周杰伦的晴天」可自动搜索并切歌播放；说「下一首 / 暂停播放 / 继续播放」正常响应。
   - [ ] 应用退到后台或车机休眠再亮屏后，方向盘与小迪语音依然可用（验证 5 分钟心跳 + 亮屏重注册 + `recoverPlayerIfNeeded` 自愈）。
   - [ ] 车机开启 7:3 分屏（导航 + 音乐）可正常分屏运行。
   - [ ] 开启车机原厂「音乐律动」氛围灯后，随歌曲节拍正常闪烁（验证非 Offload PCM 音频管线）。

### 7.2 本项目核心适配源码索引

| 适配模块 | 核心文件路径 | 主要职责 |
| :--- | :--- | :--- |
| 包名 / `versionCode` / ABI | `android/app/build.gradle`、`android/build.gradle`、`package.json` | 伪装 `com.netease.cloudmusic.iot`、`targetSdkVersion=29`、`versionCodeOverride` |
| 清单组件与分屏声明 | `android/app/src/main/AndroidManifest.xml`、`res/values/styles.xml` | 音乐 Intent-Filter、`BYD_SUPPORT_SPLIT_ACTIVITY`、`VoiceReceiver`、`VoiceRelayActivity`、`FileProvider` |
| 小迪注册保活 | `android/app/src/main/java/cn/toside/music/mobile/voice/VoiceRegistrar.java`、`VoiceWakeReceiver.java`、`MainApplication.java` | `FUNCTION_UPDATE` 广播发送、亮屏监听与 5 分钟心跳保活 |
| 播放状态上报 | `android/app/src/main/java/cn/toside/music/mobile/voice/VoiceStateReporter.java` | `NOTIFY_AUTOVOICE_CURRENT_STATE`（`EXTRA_PALY_STATE`）去重上报 |
| 语音与播控接收 | `android/app/src/main/java/cn/toside/music/mobile/voice/VoiceReceiver.java`、`VoiceRelayActivity.java`、`VoicePendingStore.java` | 双协议 Action 解析、方向盘 `MEDIA_BUTTON` 提取、冷启动 SP 缓存 |
| 开关与 RN 桥接 | `android/app/src/main/java/cn/toside/music/mobile/voice/VoiceSettings.java`、`VoiceModule.java`、`VoiceEvent.java` | 语音开关持久化（`voice_enabled_v2`）及原生与 JS 双向通信 |
| JS 语音执行与自愈 | `src/core/init/voice.ts`、`src/core/init/index.ts` | 播控/点歌执行、`MEDIA_PLAY_PAUSE` 优先解析、`TrackPlayer` 探活与重建 |
| 播放器焦点与防混淆 | `src/plugins/player/index.ts`、`android/app/proguard-rules.pro` | 音频焦点/关闭 Offload 配置、R8 防混淆 Keep 规则 |
