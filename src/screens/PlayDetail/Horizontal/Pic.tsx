import { memo, useEffect, useRef, useState } from 'react'
import { Animated, View } from 'react-native'
import { useIsPlay, usePlayerMusicInfo } from '@/store/player/hook'
import { useWindowSize } from '@/utils/hooks'
import { useNavigationComponentDidAppear } from '@/navigation'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { createStyle } from '@/utils/tools'
import { HEADER_HEIGHT } from './components/Header'
import Image from '@/components/common/Image'
import Text from '@/components/common/Text'
import { useStatusbarHeight } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import commonState from '@/store/common/state'
import CoverActions from '../components/CoverActions'

export default memo(({ componentId }: { componentId: string }) => {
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

  const usableHeight = Math.max(240, winHeight - statusBarHeight - HEADER_HEIGHT - 24)
  const leftWidth = winWidth * 0.44 - 36
  const imgSize = Math.max(120, Math.min(leftWidth * 0.72, usableHeight * 0.46, 250))

  const frameBorder = isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(15, 23, 42, 0.10)'
  const frameBg = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.7)'

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.coverFrame,
          {
            width: imgSize,
            height: imgSize,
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
            width: imgSize - 2,
            height: imgSize - 2,
            borderRadius: 19,
          }}
        />
      </Animated.View>

      <View style={styles.metaBlock}>
        <Text style={styles.songTitle} size={19} color={theme['c-font']} numberOfLines={1}>
          {musicInfo.name || '未播放歌曲'}
        </Text>
        <Text style={styles.songSub} size={13} color={theme['c-font-label']} numberOfLines={1}>
          {musicInfo.singer || '—'}
          {musicInfo.album ? ` · ${musicInfo.album}` : ''}
        </Text>
      </View>

      <CoverActions inlineQuality />
    </View>
  )
})

const styles = createStyle({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverFrame: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaBlock: {
    width: '100%',
    alignItems: 'center',
    marginTop: 14,
    paddingHorizontal: 8,
  },
  songTitle: {
    fontWeight: '700',
    textAlign: 'center',
  },
  songSub: {
    marginTop: 4,
    textAlign: 'center',
    opacity: 0.85,
  },
})
