import { memo, useRef } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { IonIcon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import CarProgressBar from '../../components/CarProgressBar'
import ControlBtn from '../../Horizontal/Player/ControlBtn'
import DesktopLyricEnable, { type DesktopLyricEnableType } from '@/components/DesktopLyricEnable'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { toggleDesktopLyricLock } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'
import settingState from '@/store/setting/state'
import playerState from '@/store/player/state'
import commonState from '@/store/common/state'
import { navigations } from '@/navigation'

export default memo(() => {
  const theme = useTheme()
  const isDark = theme.isDark
  const enabledLyric = useSettingValue('desktopLyric.enable')
  const desktopLyricEnableRef = useRef<DesktopLyricEnableType>(null)
  const musicAddModalRef = useRef<MusicAddModalType>(null)

  const glassBg = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.06)'
  const glassBorder = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.11)'
  const iconColor = isDark ? 'rgba(255, 255, 255, 0.90)' : theme['c-font']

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
  const handleComments = () => {
    navigations.pushCommentScreen(commonState.componentIds.playDetail!)
  }

  return (
    <View style={styles.container} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_player}>
      <CarProgressBar />
      <ControlBtn />
      <View style={styles.utilRow}>
        <TouchableOpacity
          onPress={handleToggleLyric}
          onLongPress={handleToggleLyricLock}
          activeOpacity={0.68}
          style={[
            styles.utilBtn,
            {
              backgroundColor: enabledLyric ? theme['c-primary-alpha-800'] : glassBg,
              borderColor: enabledLyric ? theme['c-primary-alpha-300'] : glassBorder,
            },
          ]}
        >
          <Text style={styles.lyricLabel} size={13} color={enabledLyric ? theme['c-primary-font'] : iconColor}>词</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleAddMusic}
          activeOpacity={0.68}
          style={[styles.utilBtn, { backgroundColor: glassBg, borderColor: glassBorder }]}
        >
          <IonIcon name="add-circle-outline" rawSize={20} color={iconColor} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleComments}
          activeOpacity={0.68}
          style={[styles.utilBtn, { backgroundColor: glassBg, borderColor: glassBorder }]}
        >
          <IonIcon name="chatbubble-ellipses-outline" rawSize={19} color={iconColor} />
        </TouchableOpacity>
      </View>
      <DesktopLyricEnable ref={desktopLyricEnableRef} />
      <MusicAddModal ref={musicAddModalRef} />
    </View>
  )
})

const styles = StyleSheet.create({
  container: {
    flex: 0,
    width: '100%',
    paddingHorizontal: 20,
    paddingBottom: 18,
    paddingTop: 6,
    flexDirection: 'column',
  },
  utilRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    gap: 24,
  },
  utilBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lyricLabel: {
    fontWeight: '700',
  },
})
