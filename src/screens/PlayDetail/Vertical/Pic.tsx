import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, View } from 'react-native'
import { createStyle } from '@/utils/tools'
import { useIsPlay, usePlayerMusicInfo } from '@/store/player/hook'
import { useWindowSize } from '@/utils/hooks'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useNavigationComponentDidAppear } from '@/navigation'
import { HEADER_HEIGHT } from './components/Header'
import Image from '@/components/common/Image'
import { useStatusbarHeight } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import commonState from '@/store/common/state'
import CoverActions from '../components/CoverActions'

export default ({ componentId }: { componentId: string }) => {
  const musicInfo = usePlayerMusicInfo()
  const isPlay = useIsPlay()
  const theme = useTheme()
  const isDark = theme.isDark
  const { width: winWidth, height: winHeight } = useWindowSize()
  const statusBarHeight = useStatusbarHeight()

  const [animated, setAnimated] = useState(!!commonState.componentIds.playDetail)
  const [pic, setPic] = useState(musicInfo.pic)
  const scaleAnim = useRef(new Animated.Value(isPlay ? 1 : 0.94)).current

  useEffect(() => {
    if (animated) setPic(musicInfo.pic)
  }, [musicInfo.pic, animated])

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: isPlay ? 1 : 0.94,
      useNativeDriver: true,
      speed: 14,
      bounciness: 5,
    }).start()
  }, [isPlay, scaleAnim])

  useNavigationComponentDidAppear(componentId, () => {
    setAnimated(true)
  })

  const imgWidth = useMemo(() => {
    return Math.max(150, Math.min(winWidth * 0.72, (winHeight - statusBarHeight - HEADER_HEIGHT) * 0.42))
  }, [statusBarHeight, winHeight, winWidth])

  const frameBorder = isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(15, 23, 42, 0.10)'
  const frameBg = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.7)'

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            width: imgWidth,
            height: imgWidth,
            borderColor: frameBorder,
            backgroundColor: frameBg,
            elevation: animated ? 14 : 0,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Image
          url={pic}
          nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_pic}
          style={{
            width: imgWidth - 2,
            height: imgWidth - 2,
            borderRadius: 19,
          }}
        />
      </Animated.View>
      <View style={styles.actionsWrap}>
        <CoverActions inlineQuality />
      </View>
    </View>
  )
}

const styles = createStyle({
  container: {
    flexGrow: 1,
    flexShrink: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  content: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsWrap: {
    marginTop: 10,
    width: '100%',
  },
})
