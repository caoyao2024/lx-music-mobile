import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { IonIcon } from '@/components/common/Icon'
import Dialog, { type DialogType } from '@/components/common/Dialog'
import { usePlayerMusicInfo, usePlayMusicInfo } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle, toast } from '@/utils/tools'
import { updateSetting } from '@/core/common'
import { switchCurrentPlayQuality } from '@/core/player/player'
import { formatQualityLabel } from '@/core/music/quality'

const QUALITY_OPTIONS: ReadonlyArray<{ id: LX.Quality, title: string, desc: string }> = [
  { id: 'flac24bit', title: 'Hi-Res 24bit', desc: '超清母带无损' },
  { id: 'flac', title: 'FLAC 无损', desc: 'CD 级无损音质' },
  { id: '320k', title: 'HQ 320k', desc: '高品质 MP3' },
  { id: '128k', title: '标准 128k', desc: '流畅标准音质' },
]

export default memo(({ compact = false }: { compact?: boolean }) => {
  const { quality } = usePlayerMusicInfo()
  const playMusicInfo = usePlayMusicInfo()
  const preferredQuality = useSettingValue('player.playQuality')
  const theme = useTheme()
  const isDark = theme.isDark
  const dialogRef = useRef<DialogType>(null)
  const [switching, setSwitching] = useState(false)

  const rawOnlineMusic = useMemo<LX.Music.MusicInfoOnline | null>(() => {
    const cur = playMusicInfo.musicInfo
    if (!cur) return null
    const raw = 'progress' in cur ? cur.metadata.musicInfo : cur
    if (raw.source === 'local') return null
    return raw.meta.toggleMusicInfo ?? raw
  }, [playMusicInfo.musicInfo])

  const handleOpen = useCallback(() => {
    if (!rawOnlineMusic) {
      toast('本地音频无需切换音质')
      return
    }
    dialogRef.current?.setVisible(true)
  }, [rawOnlineMusic])

  const handleSelectQuality = useCallback(async(q: LX.Quality, title: string) => {
    dialogRef.current?.setVisible(false)
    updateSetting({ 'player.playQuality': q })
    if (!rawOnlineMusic || switching) return

    setSwitching(true)
    toast(`正在切换至 ${title}...`)
    try {
      const res = await switchCurrentPlayQuality(q)
      if (res.ok) {
        toast(`已切换至 ${res.resolvedLabel ?? title}`)
      } else {
        toast(`当前源暂不支持 ${title}，已设为默认优先音质`, 'long')
      }
    } finally {
      setSwitching(false)
    }
  }, [rawOnlineMusic, switching])

  if (!quality) return null

  const isHiRes = quality.includes('Hi-Res')
  const isLossless = isHiRes || quality.includes('无损') || quality.includes('FLAC') || quality.includes('WAV') || quality.includes('APE')

  const badgeBg = isHiRes
    ? (isDark ? 'rgba(245, 180, 65, 0.18)' : 'rgba(230, 150, 20, 0.14)')
    : isLossless
      ? (isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(15, 23, 42, 0.07)')
      : (isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)')
  const badgeBorder = isHiRes
    ? 'rgba(245, 180, 65, 0.55)'
    : isLossless
      ? theme['c-primary-alpha-400']
      : (isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(15, 23, 42, 0.14)')
  const textColor = isHiRes
    ? (isDark ? '#F5C451' : '#C27A0E')
    : (isLossless ? theme['c-primary-font'] : theme['c-font'])

  const apiSupportedList = rawOnlineMusic ? global.lx.qualityList?.[rawOnlineMusic.source] : undefined
  const songQualities = rawOnlineMusic?.meta._qualitys

  return (
    <View style={compact ? styles.wrapCompact : styles.wrap}>
      <TouchableOpacity
        style={[
          styles.badge,
          compact ? styles.badgeCompact : null,
          { backgroundColor: badgeBg, borderColor: badgeBorder },
        ]}
        activeOpacity={0.68}
        onPress={handleOpen}
      >
        <Text style={styles.badgeText} size={compact ? 10.5 : 11} color={textColor} numberOfLines={1}>
          {switching ? '切换中…' : quality}
        </Text>
        {rawOnlineMusic && !switching ? (
          <IonIcon name="chevron-down" rawSize={compact ? 11 : 12} color={textColor} style={styles.chevron} />
        ) : null}
      </TouchableOpacity>

      <Dialog ref={dialogRef}>
        <View style={styles.dialogContent}>
          <Text style={styles.dialogTitle} size={16} color={theme['c-font']}>切换播放音质</Text>
          <Text style={styles.dialogSub} size={12} color={theme['c-font-label']}>
            当前实际播放：{quality}
          </Text>
          <View style={styles.optionList}>
            {QUALITY_OPTIONS.map(opt => {
              const size = songQualities?.[opt.id]?.size
              const apiSupported = !apiSupportedList?.length || apiSupportedList.includes(opt.id)
              const songHasQuality = !songQualities || !Object.keys(songQualities).length || !!songQualities[opt.id]
              const isSelected = preferredQuality === opt.id
              const isCurrentActual = quality.startsWith(formatQualityLabel(opt.id))
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={{
                    ...styles.optionItem,
                    backgroundColor: isSelected ? theme['c-button-background-selected'] : theme['c-button-background'],
                    borderColor: isSelected ? theme['c-primary-font'] : theme['c-border-background'],
                  }}
                  activeOpacity={0.65}
                  onPress={() => { void handleSelectQuality(opt.id, opt.title) }}
                >
                  <View style={styles.optionLeft}>
                    <Text size={14} color={isSelected ? theme['c-primary-font'] : theme['c-font']}>
                      {opt.title}{size ? ` · ${size}` : ''}
                    </Text>
                    <Text size={11} color={theme['c-font-label']}>
                      {opt.desc}
                      {!apiSupported ? '（当前自定义源未声明支持）' : (!songHasQuality ? '（该歌曲可能无此音质）' : '')}
                    </Text>
                  </View>
                  <Text size={12} color={theme['c-primary-font']}>
                    {isCurrentActual ? '播放中' : (isSelected ? '默认' : '')}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
      </Dialog>
    </View>
  )
})

const styles = createStyle({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrapCompact: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 15,
    borderWidth: 1,
  },
  badgeCompact: {
    height: 27,
    paddingHorizontal: 8,
    borderRadius: 13.5,
  },
  badgeText: {
    fontWeight: '600',
  },
  chevron: {
    marginLeft: 3,
    opacity: 0.85,
  },
  dialogContent: {
    width: 340,
    maxWidth: '100%',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dialogTitle: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  dialogSub: {
    marginBottom: 12,
  },
  optionList: {
    gap: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 0.8,
  },
  optionLeft: {
    flexShrink: 1,
    paddingRight: 8,
  },
})
