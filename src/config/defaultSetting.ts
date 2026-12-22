const defaultSetting: LX.AppSetting = {
  version: '2.7',
  'common.isAutoTheme': true,
  'common.langId': null,
  'common.apiSource': '',
  'common.sourceNameType': 'alias',
  'common.shareType': 'system',
  'common.isAgreePact': true,
  'common.autoHidePlayBar': false,
  'common.drawerLayoutPosition': 'left',
  'common.homePageScroll': true,
  'common.allowProgressBarSeek': true,
  'common.showBackBtn': false,
  'common.showExitBtn': true,
  'common.useSystemFileSelector': true,
  'common.alwaysKeepStatusbarHeight': false,

  'player.startupAutoPlay': false,
  'player.startupPushPlayDetailScreen': false,
  'player.togglePlayMethod': 'random',
  'player.playQuality': 'flac24bit',
  'player.isSavePlayTime': true,
  'player.volume': 1,
  'player.playbackRate': 1,
  'player.cacheSize': '1024',
  'player.timeoutExit': '',
  'player.timeoutExitPlayed': true,
  'player.isAutoCleanPlayedList': false,
  'player.isHandleAudioFocus': true,
  // 车机默认关闭音频卸载，保障 10 段 DSP 均衡器与原车「音乐律动」氛围灯稳定采集音频流
  'player.isEnableAudioOffload': false,
  'player.isShowLyricTranslation': false,
  'player.isShowLyricRoma': false,
  'player.isShowNotificationImage': true,
  'player.isS2t': false,
  'player.isShowBluetoothLyric': true,
  'player.isShowBluetoothFullLyric': true,
  'player.isAutoSwitchApiSource': true,

  // 播放详情页车机横屏默认值优化
  'playDetail.style.align': 'center',
  'playDetail.vertical.style.lrcFontSize': 220,
  'playDetail.horizontal.style.lrcFontSize': 260,
  'playDetail.isShowLyricProgressSetting': false,

  // 桌面悬浮歌词车机横屏默认值优化（大字号、居中双行、顶部留白、高对比阴影）
  'desktopLyric.enable': false,
  'desktopLyric.isLock': false,
  'desktopLyric.width': 80,
  'desktopLyric.maxLineNum': 2,
  'desktopLyric.isSingleLine': false,
  'desktopLyric.showToggleAnima': true,
  'desktopLyric.hideInForeground': true,
  'desktopLyric.particleEffect': true,
  'desktopLyric.particleColorMode': 'colorful',
  'desktopLyric.particleStyle': 'converge',
  'desktopLyric.particleDensity': 2,
  'desktopLyric.particleSpeed': 3,
  'desktopLyric.position.x': 10,
  'desktopLyric.position.y': 6,
  'desktopLyric.textPosition.x': 'center',
  'desktopLyric.textPosition.y': 'top',
  'desktopLyric.style.fontSize': 220,
  'desktopLyric.style.fontFamily': 'harmony',
  'desktopLyric.style.lineSpacing': 6,
  'desktopLyric.style.opacity': 100,
  'desktopLyric.style.bgOpacity': 35,
  'desktopLyric.style.lyricUnplayColor': '#5CE1E6',
  'desktopLyric.style.lyricPlayedColor': '#00F076',
  'desktopLyric.style.lyricShadowColor': 'rgba(0, 0, 0, 0.88)',

  'search.isShowHotSearch': false,
  'search.isShowHistorySearch': false,

  'list.isClickPlayList': false,
  'list.isShowSource': true,
  'list.isShowAlbumName': false,
  'list.isShowInterval': true,
  'list.isSaveScrollLocation': true,
  'list.addMusicLocationType': 'top',

  'download.fileName': '歌名 - 歌手',

  'sync.enable': false,

  // 比亚迪车机专属适配项
  'byd.voiceControl.enable': true, // 小迪语音双向对接开关：默认开启
  'byd.voiceControl.showTip': true, // 收到语音/车机播控指令时弹出提示
  'byd.lowBeamTheme.enable': true, // 近光灯自动日夜主题

  // 'theme.id': 'blue_plus',
  'theme.id': 'green',
  'theme.lightId': 'green',
  'theme.darkId': 'black',
  'theme.hideBgDark': false,
  'theme.dynamicBg': false,
  'theme.fontShadow': false,
}


export default defaultSetting
