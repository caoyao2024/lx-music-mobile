import { DeviceEventEmitter, NativeModules } from 'react-native'

const { VoiceModule } = NativeModules

export interface VoiceCommandPayload {
  type: 'searchPlay' | 'playFavorite' | 'continuePlay' | 'player' | 'openApp'
  keyword?: string
  artist?: string
  playerAction?: string
}

export const setVoiceEnabled = (enabled: boolean) => {
  VoiceModule?.setEnabled?.(enabled)
}

export const getVoiceEnabled = async(): Promise<boolean> => {
  if (!VoiceModule?.getEnabled) return true
  return VoiceModule.getEnabled()
}

export const setVoiceTipEnabled = (enabled: boolean) => {
  VoiceModule?.setTipEnabled?.(enabled)
}

export const reregisterVoice = () => {
  VoiceModule?.reregisterVoice?.()
}

export const reportVoiceState = (isPlaying: boolean, songName: string, artist: string) => {
  VoiceModule?.reportState?.(isPlaying, songName, artist)
}

export const consumePendingVoiceCommand = async(): Promise<VoiceCommandPayload | null> => {
  if (!VoiceModule?.consumePendingCommand) return null
  try {
    const raw = await VoiceModule.consumePendingCommand()
    if (!raw) return null
    return JSON.parse(raw) as VoiceCommandPayload
  } catch {
    return null
  }
}

export const clearPendingVoiceCommand = () => {
  VoiceModule?.clearPendingCommand?.()
}

export const onVoiceCommand = (handler: (cmd: VoiceCommandPayload) => void): () => void => {
  const sub = DeviceEventEmitter.addListener('voice-command', event => {
    if (event && typeof event === 'object') {
      handler(event as VoiceCommandPayload)
    }
  })
  return () => {
    sub.remove()
  }
}
