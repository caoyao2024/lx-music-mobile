import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, type LayoutChangeEvent, View } from 'react-native'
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
  const [boxSize, setBoxSize] = useState({ width: 0, height: 0 })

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

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout
    const w = Math.round(width)
    const h = Math.round(height)
    setBoxSize(prev => (prev.width === w && prev.height === h ? prev : { width: w, height: h }))
  }, [])

  const compact = (boxSize.width > 0 ? boxSize.width : winWidth) < 420 || (boxSize.height > 0 ? boxSize.height : winHeight) < 320

  const imgWidth = useMemo(() => {
    const availW = boxSize.width > 0 ? boxSize.width - 32 : winWidth * 0.72
    const availH = boxSize.height > 0
      ? boxSize.height - (compact ? 62 : 76)
      : (winHeight - statusBarHeight - HEADER_HEIGHT - 200) * 0.72
    return Math.floor(Math.max(100, Math.min(availW * 0.72, availH, compact ? 186 : 230)))
  }, [boxSize.height, boxSize.width, compact, statusBarHeight, winHeight, winWidth])

  const frameBorder = isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(15, 23, 42, 0.10)'
  const frameBg = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.7)'

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <Animated.View
        style={[
          styles.content,
          {
            width: imgWidth,
            height: imgWidth,
            borderColor: frameBorder,
            backgroundColor: frameBg,
            elevation: animated ? 12 : 0,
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
      <View style={[styles.actionsWrap, { marginTop: compact ? 6 : 10 }]}>
        <CoverActions inlineQuality compact={compact} />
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
    width: '100%',
  },
})
