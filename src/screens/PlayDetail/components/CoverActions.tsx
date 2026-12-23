import { memo, useCallback, useMemo, useRef } from 'react'
import { TouchableOpacity, View } from 'react-native'
import { IonIcon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { usePlayMusicInfo } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle, toast } from '@/utils/tools'
import { updateSetting } from '@/core/common'
import { MUSIC_TOGGLE_MODE } from '@/config/constant'
import { dislikeMusic } from '@/core/player/player'
import MusicToggleModal, { type MusicToggleModalType } from '@/screens/Home/Views/Mylist/MusicList/MusicToggleModal'
import QualityBadge from './QualityBadge'

const CAR_PLAY_MODES: ReadonlyArray<{
  id: LX.AppSetting['player.togglePlayMethod']
  icon: 'shuffle' | 'repeat'
  singleBadge?: boolean
  label: string
}> = [
  { id: MUSIC_TOGGLE_MODE.random, icon: 'shuffle', label: '随机播放' },
  { id: MUSIC_TOGGLE_MODE.listLoop, icon: 'repeat', label: '循环播放' },
  { id: MUSIC_TOGGLE_MODE.singleLoop, icon: 'repeat', singleBadge: true, label: '单曲循环' },
]

/**
 * 车载播放页快捷操作条：
 * - 音质切换胶囊 + 3 枚现代毛玻璃纯图标圆形按钮（播放顺序单键切换 / 不喜欢 / 换源）
 */
export default memo(({ inlineQuality = true, compact = false }: { inlineQuality?: boolean, compact?: boolean }) => {
  const playMusicInfo = usePlayMusicInfo()
  const togglePlayMethod = useSettingValue('player.togglePlayMethod')
  const theme = useTheme()
  const isDark = theme.isDark
  const toggleModalRef = useRef<MusicToggleModalType>(null)

  const hasMusic = !!playMusicInfo.musicInfo

  const handleDislike = useCallback(() => {
    if (!playMusicInfo.musicInfo) return
    void dislikeMusic().then(() => {
      toast('已标记不喜欢并切换下一首')
    })
  }, [playMusicInfo.musicInfo])

  const handleToggleSource = useCallback(() => {
    const cur = playMusicInfo.musicInfo
    if (!cur) return
    const rawMusic = 'progress' in cur ? cur.metadata.musicInfo : cur
    toggleModalRef.current?.show({
      musicInfo: rawMusic,
      listId: playMusicInfo.listId ?? '',
    })
  }, [playMusicInfo.listId, playMusicInfo.musicInfo])

  const currentModeInfo = useMemo(() => {
    return CAR_PLAY_MODES.find(m => m.id === togglePlayMethod) ?? CAR_PLAY_MODES[0]
  }, [togglePlayMethod])

  const handleCycleMode = useCallback(() => {
    const idx = CAR_PLAY_MODES.findIndex(m => m.id === togglePlayMethod)
    const next = CAR_PLAY_MODES[(idx + 1) % CAR_PLAY_MODES.length]
    updateSetting({ 'player.togglePlayMethod': next.id })
    toast(next.label)
  }, [togglePlayMethod])

  const glassBg = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.06)'
  const glassBorder = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(15, 23, 42, 0.12)'
  const iconColor = isDark ? 'rgba(255, 255, 255, 0.90)' : theme['c-font']

  const btnSize = compact ? 33 : 38
  const btnShape = {
    width: btnSize,
    height: btnSize,
    borderRadius: btnSize / 2,
  }
  const iconSize = compact ? 16 : 18

  return (
    <View style={styles.container}>
      {!inlineQuality ? <QualityBadge compact={compact} /> : null}
      <View style={[styles.row, { marginTop: compact ? 7 : 10, gap: compact ? 7 : 10 }]}>
        {inlineQuality ? <QualityBadge compact={compact} /> : null}
        <TouchableOpacity
          style={[styles.iconBtn, btnShape, { backgroundColor: glassBg, borderColor: glassBorder }]}
          activeOpacity={0.68}
          onPress={handleCycleMode}
          accessibilityLabel={currentModeInfo.label}
        >
          <IonIcon name={currentModeInfo.icon} rawSize={iconSize + 1} color={theme['c-primary-font']} />
          {currentModeInfo.singleBadge ? (
            <View style={[styles.singleDot, { backgroundColor: theme['c-primary'] }]}>
              <Text style={styles.singleDotText} size={8} color="#FFFFFF">1</Text>
            </View>
          ) : null}
        </TouchableOpacity>
        {hasMusic ? (
          <>
            <TouchableOpacity
              style={[styles.iconBtn, btnShape, { backgroundColor: glassBg, borderColor: glassBorder }]}
              activeOpacity={0.68}
              onPress={handleDislike}
              accessibilityLabel="不喜欢"
            >
              <IonIcon name="heart-dislike-outline" rawSize={iconSize} color={iconColor} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, btnShape, { backgroundColor: glassBg, borderColor: theme['c-primary-alpha-400'] }]}
              activeOpacity={0.68}
              onPress={handleToggleSource}
              accessibilityLabel="换源"
            >
              <IonIcon name="swap-horizontal" rawSize={iconSize} color={theme['c-primary-font']} />
            </TouchableOpacity>
          </>
        ) : null}
      </View>
      <MusicToggleModal ref={toggleModalRef} />
    </View>
  )
})

const styles = createStyle({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'nowrap',
  },
  iconBtn: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    flexShrink: 0,
  },
  singleDot: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  singleDotText: {
    fontWeight: '700',
    lineHeight: 11,
  },
})
