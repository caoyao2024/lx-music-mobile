import settingState from '@/store/setting/state'
import { getPlayQuality } from './utils'

const QUALITY_LABELS: Record<string, string> = {
  flac24bit: 'Hi-Res 24bit',
  flac: 'FLAC 无损',
  wav: 'WAV 无损',
  ape: 'APE 无损',
  '320k': 'HQ 320k',
  '192k': '192k',
  '128k': '标准 128k',
}

export const formatQualityLabel = (quality?: string | null, size?: string | null): string => {
  if (!quality) return ''
  let label: string
  if (quality.startsWith('local:')) {
    const ext = quality.slice(6).replace(/^\./, '').trim().toUpperCase()
    label = ext ? `本地 ${ext}` : '本地音频'
  } else if (quality === 'local') {
    label = '本地音频'
  } else {
    label = QUALITY_LABELS[quality] ?? quality.toUpperCase()
  }
  const cleanSize = size?.trim()
  return cleanSize ? `${label} · ${cleanSize}` : label
}

export const resolveExpectedQuality = (musicInfo: LX.Music.MusicInfo | LX.Download.ListItem | null): string => {
  if (!musicInfo) return ''
  if ('progress' in musicInfo) {
    const q = musicInfo.metadata.quality || getPlayQuality(settingState.setting['player.playQuality'], musicInfo.metadata.musicInfo)
    const size = musicInfo.metadata.musicInfo.meta._qualitys?.[q]?.size
    return formatQualityLabel(q, size)
  }
  if (musicInfo.source === 'local') {
    let ext = musicInfo.meta.ext?.trim()
    if (!ext && musicInfo.meta.filePath) {
      const idx = musicInfo.meta.filePath.lastIndexOf('.')
      if (idx > -1) ext = musicInfo.meta.filePath.slice(idx + 1)
    }
    return formatQualityLabel(ext ? `local:${ext}` : 'local')
  }
  const q = getPlayQuality(settingState.setting['player.playQuality'], musicInfo)
  const size = musicInfo.meta._qualitys?.[q]?.size
  return formatQualityLabel(q, size)
}
