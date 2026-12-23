<p align="center"><a href="https://github.com/lyswhut/lx-music-mobile"><img width="200" src="https://github.com/lyswhut/lx-music-mobile/blob/master/doc/images/icon.png" alt="lx-music logo"></a></p>

<h1 align="center">LX Music 移动版 · 比亚迪 DiLink 车机适配版</h1>

<p align="center">
  <img src="https://img.shields.io/badge/base-lx--music--mobile%20v1.9.4-blue" alt="Base version">
  <img src="https://img.shields.io/badge/BYD-DiLink%205.0-red" alt="BYD DiLink">
  <img src="https://img.shields.io/badge/Android-14%20(API%2034)-green" alt="Android 14">
  <img src="https://img.shields.io/badge/ABI-arm64--v8a-orange" alt="arm64-v8a">
</p>

<p align="center">基于 <a href="https://github.com/lyswhut/lx-music-mobile">lyswhut/lx-music-mobile</a> v1.9.4 二次开发，针对比亚迪 DiLink 车机（横屏车机平板）深度适配的个人自用版本</p>

> [!IMPORTANT]
> 本仓库是非官方的个人 Fork，仅用于技术学习与交流，与原项目作者无关。原项目的使用问题请前往 [上游仓库](https://github.com/lyswhut/lx-music-mobile)。本项目同样遵守文末的原项目协议。

## 实测环境

| 项目 | 说明 |
| :--- | :--- |
| 车机型号 | BYD AUTO Di150VCP（DiLink 5.0） |
| 系统版本 | Android 14 / API 34 |
| 安装包 | `lx-music-byd-v1.9.4-arm64-v8a.apk`（`versionCode 195003`） |
| 应用包名 | `com.netease.cloudmusic.iot`（伪装成网易云音乐车机版） |
| 实测结果 | 方向盘上一曲/下一曲/播放暂停 ✅　车机「音乐选择」显示「洛雪音乐（第三方）」✅　小迪语音点歌与播控 ✅ |

## 相对上游的主要改动

### 🚗 车机系统集成

- **白名单包名伪装**：`applicationId` 改为 `com.netease.cloudmusic.iot`，`namespace` 与源码包路径保持 `cn.toside.music.mobile` 不变；`targetSdkVersion = 29`，`versionCode` 提升到 `>= 100000`。
- **方向盘媒体按键**：同时打通车机私有 `cn.kuwo.kwmusicauto.action.MEDIA_BUTTON` 广播和标准 `MediaSessionCompat` / `MediaButtonReceiver` 两条通道。
- **小迪语音双向对接**：
  - 通过 `com.byd.action.FUNCTION_UPDATE` 注册（`ISCONTROL="true"`），在冷启动、亮屏解锁、每 5 分钟、回到前台时都会重新注册；
  - 通过 `com.byd.action.NOTIFY_AUTOVOICE_CURRENT_STATE` 上报播放状态；
  - 兼容比亚迪原生 `AUTOVOICE_*` 和酷我车机 `cn.kuwo.kwmusicauto.action.*` 两套指令，提供开关。
- **冷启动不丢指令**：指令先存到 `SharedPreferences`，App 启动后再执行；播放服务被系统回收时会自动重建。
- **比亚迪分屏**：声明 `BYD_SUPPORT_SPLIT_ACTIVITY`，7:3 分屏下播放页按实际窗口尺寸自适应。
- **仪表盘 / 蓝牙歌词**：通过 `MediaMetadataCompat` 推送歌名、歌手和当前歌词。
- **原车「音乐律动」氛围灯**：默认开启音频焦点、关闭 Audio Offload，原车氛围灯可以采集到音频流。
- **近光灯自动切换日夜主题**；**比亚迪设置页跳转兼容**（悬浮窗、应用详情等权限入口）。

### 🎨 车机平板 UI 重设计

- 全局界面针对横屏车机平板重新设计，按钮更大、布局更简洁；
- 播放页：封面下方显示当前音质（可点击切换），提供一键不喜欢、一键换源（源列表显示音质），播放模式（随机 / 列表循环 / 单曲循环）合并为一个按钮，默认随机播放；
- 侧滑面板去掉 Logo，直接显示搜索等入口；
- 去掉多余的确认弹窗（如退出确认、免责提示等），去掉数据同步设置。

### 🎤 桌面悬浮歌词

- 打开洛雪界面时自动隐藏，切到桌面或其他 App 时显示；
- 字体大小、行间距用滑动条调节，背景透明度和文字透明度分开调节，多行显示，当前行与下一行使用双拼主题色；
- 使用 HarmonyOS Sans 字体；
- 6 种 GPU 加速的歌词切换动效（上弹、模糊淡入、3D 翻转、擦除显现、缩放、横向滑动），可以关闭。

### 🎵 播放与音源

- 默认音质 FLAC 24bit，当前音质不可用时逐级降级（而不是直接选最低音质）；
- 音源失效时自动切换到其他源；
- 默认音源为小枸音乐。

## 文档

- [比亚迪 DiLink 车机伪装与方向盘语音适配技术指南](./比亚迪DiLink车机伪装与方向盘语音适配技术指南.md)：白名单伪装、小迪语音协议、方向盘双通道、R8 防混淆规则、实车踩坑清单与源码索引。

## 车机安装与使用

1. **卸载冲突应用**：如果车机上装过官方网易云音乐车机版或其他签名的同包名修改版（都是 `com.netease.cloudmusic.iot`），先卸载。
2. **安装 APK**：用 U 盘或车机文件管理器安装 `arm64-v8a` 版本。之后升级要用同一个签名，覆盖安装。
3. **导入自定义源**：洛雪本身不带音源，需要在「设置 → 自定义源」里导入音源脚本。
4. **授权悬浮窗**：要用悬浮歌词的话，在车机设置里给洛雪开悬浮窗权限。
5. **设为默认音乐**：先打开洛雪播放一首歌，然后在车机的「音乐选择 / 默认音乐应用」里选「洛雪音乐（第三方）」，之后方向盘按键和小迪语音就会控制洛雪。

> [!WARNING]
> - 不要在代码里给小迪发送 `ISCONTROL="false"`，否则车机会把应用从受控列表里移除。
> - 播放状态字段名就是比亚迪原协议里的 `EXTRA_PALY_STATE`（PALY），不要改成 PLAY。
> - Release 包必须保留 `proguard-rules.pro` 里的 keep 规则，否则方向盘和语音会失效。

## 从源码构建

环境要求：Node.js 22、JDK 17、Android SDK（`compileSdk 36`、Build Tools `35.0.0`）、NDK `26.1.10909125`。

```bash
git clone -b byd-car-adaptation https://github.com/caoyao2024/lx-music-mobile.git
cd lx-music-mobile
npm install
# 在 android/keystore.properties 中配置你自己的签名（storeFile / storePassword / keyAlias / keyPassword）
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
# 产物：android/app/build/outputs/apk/release/lx-music-byd-v1.9.4-arm64-v8a.apk
```

## 致谢

- [lyswhut/lx-music-mobile](https://github.com/lyswhut/lx-music-mobile)：原项目
- LuoXue-Music-BYD 的作者：本仓库的车机伪装与方向盘适配参考了该 APK 的公开分析
- [HarmonyOS Sans](https://developer.huawei.com/consumer/cn/design/resource-V1/)：悬浮歌词字体

## 项目协议（沿用原项目）

本项目基于 [Apache License 2.0](https://github.com/lyswhut/lx-music-mobile/blob/master/LICENSE) 许可证发行，以下协议是对于 Apache License 2.0 的补充，如有冲突，以以下协议为准。

---

*词语约定：本协议中的“本项目”指 LX Music（洛雪音乐）移动版项目；“使用者”指签署本协议的使用者；“官方音乐平台”指对本项目内置的包括酷我、酷狗、咪咕等音乐源的官方平台统称；“版权数据”指包括但不限于图像、音频、名字等在内的他人拥有所属版权的数据。*

### 一、数据来源

1.1 本项目的各官方平台在线数据来源原理是从其公开服务器中拉取数据（与未登录状态在官方平台 APP 获取的数据相同），经过对数据简单地筛选与合并后进行展示，因此本项目不对数据的合法性、准确性负责。

1.2 本项目本身没有获取某个音频数据的能力，本项目使用的在线音频数据来源来自软件设置内“自定义源”设置所选择的“源”返回的在线链接。例如播放某首歌，本项目所做的只是将希望播放的歌曲名、艺术家等信息传递给“源”，若“源”返回了一个链接，则本项目将认为这就是该歌曲的音频数据而进行使用，至于这是不是正确的音频数据本项目无法校验其准确性，所以使用本项目的过程中可能会出现希望播放的音频与实际播放的音频不对应或者无法播放的问题。

1.3 本项目的非官方平台数据（例如“我的列表”内列表）来自使用者本地系统或者使用者连接的同步服务，本项目不对这些数据的合法性、准确性负责。

### 二、版权数据

2.1 使用本项目的过程中可能会产生版权数据。对于这些版权数据，本项目不拥有它们的所有权。为了避免侵权，使用者务必在 **24 小时内** 清除使用本项目的过程中所产生的版权数据。

### 三、音乐平台别名

3.1 本项目内的官方音乐平台别名为本项目内对官方音乐平台的一个称呼，不包含恶意。如果官方音乐平台觉得不妥，可联系本项目更改或移除。

### 四、资源使用

4.1 本项目内使用的部分包括但不限于字体、图片等资源来源于互联网。如果出现侵权可联系本项目移除。

### 五、免责声明

5.1 由于使用本项目产生的包括由于本协议或由于使用或无法使用本项目而引起的任何性质的任何直接、间接、特殊、偶然或结果性损害（包括但不限于因商誉损失、停工、计算机故障或故障引起的损害赔偿，或任何及所有其他商业损害或损失）由使用者负责。

### 六、使用限制

6.1 本项目完全免费，且开源发布于 GitHub 面向全世界人用作对技术的学习交流。本项目不对项目内的技术可能存在违反当地法律法规的行为作保证。

6.2 **禁止在违反当地法律法规的情况下使用本项目。** 对于使用者在明知或不知当地法律法规不允许的情况下使用本项目所造成的任何违法违规行为由使用者承担，本项目不承担由此造成的任何直接、间接、特殊、偶然或结果性责任。

### 七、版权保护

7.1 音乐平台不易，请尊重版权，支持正版。

### 八、非商业性质

8.1 本项目仅用于对技术可行性的探索及研究，不接受任何商业（包括但不限于广告等）合作及捐赠。

### 九、接受协议

9.1 若你使用了本项目，即代表你接受本协议。

---

若对此有疑问请 mail to: lyswhut+qq.com (请将 `+` 替换成 `@`)
