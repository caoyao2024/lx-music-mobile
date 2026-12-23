import { memo, useRef } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { IonIcon } from '@/components/common/Icon'
import { pop, navigations } from '@/navigation'
import { useTheme } from '@/store/theme/hook'
import { usePlayMusicInfo } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import Text from '@/components/common/Text'
import { scaleSizeH } from '@/utils/pixelRatio'
import { HEADER_HEIGHT as _HEADER_HEIGHT, NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import commonState from '@/store/common/state'
import playerState from '@/store/player/state'
import SettingPopup, { type SettingPopupType } from '../../components/SettingPopup'
import DesktopLyricEnable, { type DesktopLyricEnableType } from '@/components/DesktopLyricEnable'
import TimeoutExitEditModal, { type TimeoutExitEditModalType, useTimeInfo } from '@/components/TimeoutExitEditModal'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { toggleDesktopLyricLock } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'
import settingState from '@/store/setting/state'

export const HEADER_HEIGHT = Math.max(scaleSizeH(_HEADER_HEIGHT), 52)

const SOURCE_LABELS: Record<string, string> = {
  kg: '小枸音乐',
  kw: '小蜗音乐',
  tx: '小秋音乐',
  wy: '小芸音乐',
  mg: '小蜜音乐',
  local: '本地音频',
}

/**
 * 车载横屏顶部悬浮毛玻璃工具栏：
 * - 左侧：圆角返回收起按钮 + 当前来源平台徽章
 * - 右侧：桌面悬浮歌词 / 定时关闭 / 添加歌单 / 评论 / 播放设置（统一 40dp 触控玻璃圆钮）
 */
export default memo(({ compact = false }: { compact?: boolean }) => {
  const theme = useTheme()
  const isDark = theme.isDark
  const playMusicInfo = usePlayMusicInfo()
  const enabledLyric = useSettingValue('desktopLyric.enable')
  const timeInfo = useTimeInfo()

  const popupRef = useRef<SettingPopupType>(null)
  const desktopLyricEnableRef = useRef<DesktopLyricEnableType>(null)
  const timeoutModalRef = useRef<TimeoutExitEditModalType>(null)
  const musicAddModalRef = useRef<MusicAddModalType>(null)

  const rawSource = playMusicInfo.musicInfo
    ? ('progress' in playMusicInfo.musicInfo ? playMusicInfo.musicInfo.metadata.musicInfo.source : playMusicInfo.musicInfo.source)
    : ''
  const sourceLabel = SOURCE_LABELS[rawSource] ?? ''

  const glassBg = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.06)'
  const glassBorder = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.11)'
  const activeBg = theme['c-primary-alpha-800']
  const activeBorder = theme['c-primary-alpha-300']
  const iconColor = isDark ? 'rgba(255, 255, 255, 0.90)' : theme['c-font']

  const btnSize = compact ? 35 : 40
  const btnStyle = {
    width: btnSize,
    height: btnSize,
    borderRadius: btnSize / 2,
  }
  const headerH = compact ? 42 : HEADER_HEIGHT

  const handleBack = () => {
    void pop(commonState.componentIds.playDetail!)
  }

  const handleToggleLyric = () => {
    desktopLyricEnableRef.current?.setEnabled(!enabledLyric)
  }

  const handleToggleLyricLock = () => {
    const isLock = !settingState.setting['desktopLyric.isLock']
    void toggleDesktopLyricLock(isLock).then(() => {
      updateSetting({ 'desktopLyric.isLock': isLock })
    })
  }

  const handleAddMusic = () => {
    const musicInfo = playerState.playMusicInfo.musicInfo
    if (!musicInfo) return
    musicAddModalRef.current?.show({
      musicInfo: 'progress' in musicInfo ? musicInfo.metadata.musicInfo : musicInfo,
      isMove: false,
      listId: playerState.playMusicInfo.listId!,
    })
  }

  const handleOpenComments = () => {
    navigations.pushCommentScreen(commonState.componentIds.playDetail!)
  }

  return (
    <View style={[styles.wrapper, { height: headerH, paddingHorizontal: compact ? 14 : 22 }]} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_header}>
      <View style={[styles.leftGroup, { gap: compact ? 8 : 12 }]}>
        <TouchableOpacity
          onPress={handleBack}
          activeOpacity={0.68}
          style={[styles.glassBtn, btnStyle, { backgroundColor: glassBg, borderColor: glassBorder }]}
        >
          <IonIcon name="chevron-down" rawSize={compact ? 20 : 22} color={iconColor} />
        </TouchableOpacity>
        {sourceLabel ? (
          <View style={[styles.sourcePill, { height: compact ? 26 : 30, backgroundColor: glassBg, borderColor: glassBorder }]}>
            <View style={[styles.sourceDot, { backgroundColor: theme['c-primary'] }]} />
            <Text size={compact ? 11 : 12} color={theme['c-font-label']}>{sourceLabel}</Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.rightGroup, { gap: compact ? 8 : 10 }]}>
        <TouchableOpacity
          onPress={handleToggleLyric}
          onLongPress={handleToggleLyricLock}
          activeOpacity={0.68}
          style={[
            styles.lyricPill,
            btnStyle,
            {
              backgroundColor: enabledLyric ? activeBg : glassBg,
              borderColor: enabledLyric ? activeBorder : glassBorder,
            },
          ]}
        >
          <Text
            style={styles.lyricLabel}
            size={compact ? 12 : 13}
            color={enabledLyric ? theme['c-primary-font'] : iconColor}
          >
            词
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => { timeoutModalRef.current?.show() }}
          activeOpacity={0.68}
          style={[
            styles.glassBtn,
            btnStyle,
            {
              backgroundColor: timeInfo.active ? activeBg : glassBg,
              borderColor: timeInfo.active ? activeBorder : glassBorder,
            },
          ]}
        >
          <IonIcon name="timer-outline" rawSize={compact ? 18 : 20} color={timeInfo.active ? theme['c-primary-font'] : iconColor} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleAddMusic}
          activeOpacity={0.68}
          style={[styles.glassBtn, btnStyle, { backgroundColor: glassBg, borderColor: glassBorder }]}
        >
          <IonIcon name="add-circle-outline" rawSize={compact ? 19 : 21} color={iconColor} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleOpenComments}
          activeOpacity={0.68}
          style={[styles.glassBtn, btnStyle, { backgroundColor: glassBg, borderColor: glassBorder }]}
        >
          <IonIcon name="chatbubble-ellipses-outline" rawSize={compact ? 17 : 19} color={iconColor} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => { popupRef.current?.show() }}
          activeOpacity={0.68}
          style={[styles.glassBtn, btnStyle, { backgroundColor: glassBg, borderColor: glassBorder }]}
        >
          <IonIcon name="options-outline" rawSize={compact ? 18 : 20} color={iconColor} />
        </TouchableOpacity>
      </View>

      <SettingPopup ref={popupRef} position="left" direction="horizontal" />
      <DesktopLyricEnable ref={desktopLyricEnableRef} />
      <TimeoutExitEditModal ref={timeoutModalRef} timeInfo={timeInfo} />
      <MusicAddModal ref={musicAddModalRef} />
    </View>
  )
})

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  glassBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricLabel: {
    fontWeight: '700',
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 15,
    borderWidth: 1,
    gap: 6,
  },
  sourceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
})
