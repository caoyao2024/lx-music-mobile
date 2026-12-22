import { memo, useRef } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { pop } from '@/navigation'
import { IonIcon } from '@/components/common/Icon'
import { useTheme } from '@/store/theme/hook'
import { usePlayerMusicInfo } from '@/store/player/hook'
import Text from '@/components/common/Text'
import { scaleSizeH } from '@/utils/pixelRatio'
import { HEADER_HEIGHT as _HEADER_HEIGHT, NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import commonState from '@/store/common/state'
import SettingPopup, { type SettingPopupType } from '../../components/SettingPopup'
import TimeoutExitEditModal, { type TimeoutExitEditModalType, useTimeInfo } from '@/components/TimeoutExitEditModal'
import { useStatusbarHeight } from '@/store/common/hook'

export const HEADER_HEIGHT = Math.max(scaleSizeH(_HEADER_HEIGHT), 52)

export default memo(() => {
  const theme = useTheme()
  const isDark = theme.isDark
  const musicInfo = usePlayerMusicInfo()
  const statusBarHeight = useStatusbarHeight()
  const popupRef = useRef<SettingPopupType>(null)
  const timeoutModalRef = useRef<TimeoutExitEditModalType>(null)
  const timeInfo = useTimeInfo()

  const glassBg = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.06)'
  const glassBorder = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.11)'
  const iconColor = isDark ? 'rgba(255, 255, 255, 0.90)' : theme['c-font']

  const back = () => {
    void pop(commonState.componentIds.playDetail!)
  }

  return (
    <View style={{ height: HEADER_HEIGHT + statusBarHeight, paddingTop: statusBarHeight }} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_header}>
      <View style={styles.container}>
        <TouchableOpacity
          onPress={back}
          activeOpacity={0.68}
          style={[styles.glassBtn, { backgroundColor: glassBg, borderColor: glassBorder }]}
        >
          <IonIcon name="chevron-down" rawSize={21} color={iconColor} />
        </TouchableOpacity>
        <View style={styles.titleContent}>
          <Text numberOfLines={1} style={styles.title} size={16} color={theme['c-font']}>{musicInfo.name}</Text>
          <Text numberOfLines={1} style={styles.subTitle} size={12} color={theme['c-font-label']}>{musicInfo.singer}</Text>
        </View>
        <View style={styles.rightBtns}>
          <TouchableOpacity
            onPress={() => { timeoutModalRef.current?.show() }}
            activeOpacity={0.68}
            style={[
              styles.glassBtn,
              {
                backgroundColor: timeInfo.active ? theme['c-primary-alpha-800'] : glassBg,
                borderColor: timeInfo.active ? theme['c-primary-alpha-300'] : glassBorder,
              },
            ]}
          >
            <IonIcon name="timer-outline" rawSize={19} color={timeInfo.active ? theme['c-primary-font'] : iconColor} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { popupRef.current?.show() }}
            activeOpacity={0.68}
            style={[styles.glassBtn, { backgroundColor: glassBg, borderColor: glassBorder }]}
          >
            <IonIcon name="options-outline" rawSize={19} color={iconColor} />
          </TouchableOpacity>
        </View>
      </View>
      <SettingPopup ref={popupRef} direction="vertical" />
      <TimeoutExitEditModal ref={timeoutModalRef} timeInfo={timeInfo} />
    </View>
  )
})

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
    paddingHorizontal: 14,
    gap: 10,
  },
  titleContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  title: {
    fontWeight: '700',
  },
  subTitle: {
    marginTop: 1,
    opacity: 0.82,
  },
  rightBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  glassBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
