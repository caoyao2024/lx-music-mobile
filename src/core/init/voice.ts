import TrackPlayer from 'react-native-track-player'
import { AppState } from 'react-native'
import { LIST_IDS } from '@/config/constant'
import { pause, play, playList, playNext, playPrev, togglePlay } from '@/core/player/player'
import { addTempPlayList } from '@/core/player/tempPlayList'
import { search } from '@/core/search/music'
import { initial as initTrackPlayer, isInitialized as isPlayerInitialized } from '@/plugins/player'
import { getListMusics } from '@/utils/listManage'
import playerState from '@/store/player/state'
import settingState from '@/store/setting/state'
import { toast } from '@/utils/tools'
import {
  clearPendingVoiceCommand,
  consumePendingVoiceCommand,
  onVoiceCommand,
  reportVoiceState,
  reregisterVoice,
  setVoiceEnabled,
  setVoiceTipEnabled,
  type VoiceCommandPayload,
} from '@/utils/nativeModules/voice'

const normalizeText = (s?: string) => (s ?? '').trim().toLowerCase().replace(/\s+/g, '')

let lastDedupKey = ''
let lastDedupTime = 0

const recoverPlayerIfNeeded = async() => {
  if (isPlayerInitialized()) {
    try {
      await TrackPlayer.getState()
      return
    } catch {
      try {
        await TrackPlayer.destroy()
      } catch (err) {
        console.warn('TrackPlayer.destroy error:', err)
      }
      global.lx.playerStatus.isInitialized = false
      global.lx.playerStatus.isIniting = false
    }
  }
  try {
    const s = settingState.setting
    await initTrackPlayer({
      volume: s['player.volume'],
      playRate: s['player.playbackRate'],
      cacheSize: s['player.cacheSize'] ? parseInt(s['player.cacheSize']) : 0,
      isHandleAudioFocus: s['player.isHandleAudioFocus'],
      isEnableAudioOffload: s['player.isEnableAudioOffload'],
    })
  } catch (err) {
    console.warn('recoverPlayer error:', err)
  }
}

const handleSearchAndPlay = async(keyword: string, artist?: string) => {
  const query = artist ? `${artist} ${keyword}` : keyword
  try {
    const list = await search(query, 1, 'all')
    if (!list.length) {
      toast(`小迪点歌未找到: ${query}`)
      return
    }
    let target = list[0]
    if (artist) {
      const targetArtist = normalizeText(artist)
      const matched = list.find(item => normalizeText(item.singer).includes(targetArtist))
      if (matched) target = matched
    }
    addTempPlayList([{ listId: LIST_IDS.TEMP, musicInfo: target, isTop: true }])
    await playNext()
  } catch (err) {
    console.warn('Voice searchPlay failed:', err)
    toast(`小迪点歌失败: ${query}`)
  }
}

const handlePlayFavorite = async() => {
  const loveList = await getListMusics(LIST_IDS.LOVE)
  if (loveList.length) {
    await playList(LIST_IDS.LOVE, 0)
    return
  }
  const defaultList = await getListMusics(LIST_IDS.DEFAULT)
  if (defaultList.length) {
    await playList(LIST_IDS.DEFAULT, 0)
  }
}

const handleContinuePlay = async() => {
  if (playerState.playMusicInfo.musicInfo) {
    await play()
    return
  }
  await handlePlayFavorite()
}

const handlePlayerAction = async(action: string) => {
  const raw = action.trim()
  const upper = raw.toUpperCase()
  const lower = raw.toLowerCase()

  // 必须先判断组合键 MEDIA_PLAY_PAUSE / toggle，避免被 includes('pause') 误拦截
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
    await playNext()
    return
  }

  if (upper === 'MEDIA_PRE' || lower.includes('prev') || lower.includes('pre') || raw.includes('上一')) {
    await playPrev()
    return
  }

  if (upper === 'MEDIA_PAUSE' || lower.includes('pause') || lower.includes('stop') || raw.includes('暂停') || raw.includes('停止')) {
    await pause()
    return
  }

  if (upper === 'MEDIA_PLAY' || lower.includes('play') || lower.includes('resume') || lower.includes('start') || raw.includes('播放') || raw.includes('继续')) {
    await handleContinuePlay()
  }
}

const handleVoiceCommand = async(cmd: VoiceCommandPayload) => {
  clearPendingVoiceCommand()

  // 方向盘/车机媒体按键（上一曲/下一曲/播放/暂停）始终响应
  if (cmd.type === 'player') {
    if (cmd.playerAction) {
      await recoverPlayerIfNeeded()
      await handlePlayerAction(cmd.playerAction)
    }
    return
  }

  // 小迪语音点歌/搜歌等指令（默认开启）
  if (!settingState.setting['byd.voiceControl.enable']) return

  // 短时间内同一条非播控指令去重（避免 Broadcast + Activity 唤醒或 AppState 重复触发）
  const dedupKey = `${cmd.type}|${cmd.keyword ?? ''}|${cmd.artist ?? ''}`
  const now = Date.now()
  if (dedupKey === lastDedupKey && now - lastDedupTime < 1500) {
    return
  }
  lastDedupKey = dedupKey
  lastDedupTime = now

  await recoverPlayerIfNeeded()

  switch (cmd.type) {
    case 'searchPlay':
      if (cmd.keyword) await handleSearchAndPlay(cmd.keyword, cmd.artist)
      break
    case 'playFavorite':
      await handlePlayFavorite()
      break
    case 'continuePlay':
      await handleContinuePlay()
      break
    case 'openApp':
    default:
      break
  }
}

const syncCurrentPlayState = (isPlaying: boolean) => {
  const info = playerState.musicInfo
  if (!info.name) return
  if (isPlaying) reregisterVoice()
  reportVoiceState(isPlaying, info.name, info.singer ?? '')
}

const consumePending = async() => {
  const pending = await consumePendingVoiceCommand()
  if (!pending) return
  if (pending.type === 'player' || settingState.setting['byd.voiceControl.enable']) {
    void handleVoiceCommand(pending)
  } else {
    clearPendingVoiceCommand()
  }
}

export default async(setting: LX.AppSetting) => {
  // 始终向 BYD 车机注册媒体控制服务（默认音乐播放器识别 + 方向盘切歌接管）
  reregisterVoice()
  setVoiceEnabled(setting['byd.voiceControl.enable'])
  setVoiceTipEnabled(setting['byd.voiceControl.showTip'])

  onVoiceCommand((cmd) => {
    void handleVoiceCommand(cmd)
  })

  global.app_event.on('play', () => {
    syncCurrentPlayState(true)
  })
  global.app_event.on('playerPlaying', () => {
    syncCurrentPlayState(true)
  })
  global.app_event.on('pause', () => {
    syncCurrentPlayState(false)
  })
  global.app_event.on('playerPause', () => {
    syncCurrentPlayState(false)
  })
  global.app_event.on('stop', () => {
    syncCurrentPlayState(false)
  })
  global.app_event.on('musicToggled', () => {
    syncCurrentPlayState(playerState.isPlay)
  })

  // 回到前台时重新向比亚迪注册并消费可能积压的冷启动/后台唤醒语音指令
  AppState.addEventListener('change', (nextState) => {
    if (nextState === 'active') {
      reregisterVoice()
      if (playerState.musicInfo.name) {
        reportVoiceState(playerState.isPlay, playerState.musicInfo.name, playerState.musicInfo.singer ?? '')
      }
      void consumePending()
    }
  })

  global.state_event.on('configUpdated', (keys, settings) => {
    if (keys.includes('byd.voiceControl.enable')) {
      const enabled = Boolean(settings['byd.voiceControl.enable'])
      setVoiceEnabled(enabled)
      if (playerState.musicInfo.name) {
        reportVoiceState(playerState.isPlay, playerState.musicInfo.name, playerState.musicInfo.singer ?? '')
      }
    }
    if (keys.includes('byd.voiceControl.showTip')) {
      setVoiceTipEnabled(Boolean(settings['byd.voiceControl.showTip']))
    }
  })

  if (playerState.musicInfo.name) {
    syncCurrentPlayState(playerState.isPlay)
  }

  setTimeout(() => {
    void consumePending()
  }, 500)
}
