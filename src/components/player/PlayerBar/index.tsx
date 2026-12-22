import { memo, useMemo } from 'react'
import { View } from 'react-native'
import { useHorizontalMode, useKeyboard } from '@/utils/hooks'

import Pic from './components/Pic'
import Title from './components/Title'
import PlayInfo from './components/PlayInfo'
import ControlBtn from './components/ControlBtn'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'


export default memo(({ isHome = false }: { isHome?: boolean }) => {
  const { keyboardShown } = useKeyboard()
  const isHorizontalMode = useHorizontalMode()
  const theme = useTheme()
  const autoHidePlayBar = useSettingValue('common.autoHidePlayBar')

  const playerComponent = useMemo(() => {
    const dockBg = theme.isDark
      ? 'rgba(26, 30, 38, 0.96)'
      : 'rgba(255, 255, 255, 0.96)'
    const dockBorder = theme.isDark
      ? 'rgba(255, 255, 255, 0.11)'
      : 'rgba(15, 23, 42, 0.08)'

    return (
      <View style={isHorizontalMode ? styles.outerCar : styles.outer}>
        <View style={[
          styles.container,
          isHorizontalMode && styles.containerCar,
          {
            backgroundColor: dockBg,
            borderColor: dockBorder,
          },
        ]}>
          <Pic isHome={isHome} />
          <View style={styles.center}>
            <Title isHome={isHome} />
            <PlayInfo isHome={isHome} />
          </View>
          <View style={styles.right}>
            <ControlBtn />
          </View>
        </View>
      </View>
    )
  }, [theme, isHome, isHorizontalMode])

  return autoHidePlayBar && keyboardShown ? null : playerComponent
})


const styles = createStyle({
  outer: {
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 6,
  },
  outerCar: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
  },
  container: {
    width: '100%',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 6,
  },
  containerCar: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  center: {
    flexDirection: 'column',
    flexGrow: 1,
    flexShrink: 1,
    paddingLeft: 12,
    paddingRight: 10,
    justifyContent: 'center',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 0,
    flexShrink: 0,
  },
})
