import { memo, useEffect, useRef, useState } from 'react'
import { Animated, View } from 'react-native'
import { useIsPlay, usePlayerMusicInfo } from '@/store/player/hook'
import { useNavigationComponentDidAppear } from '@/navigation'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { createStyle } from '@/utils/tools'
import Image from '@/components/common/Image'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import commonState from '@/store/common/state'
import CoverActions from '../components/CoverActions'

export default memo(({ componentId, consoleWidth, consoleHeight, compact = false }: {
  componentId: string
  consoleWidth: number
  consoleHeight: number
  compact?: boolean
}) => {
  const musicInfo = usePlayerMusicInfo()
  const isPlay = useIsPlay()
  const theme = useTheme()
  const isDark = theme.isDark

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

  // 严格按左侧控制区实际剩余高度扣除歌名 + 快捷条 + 进度条 + 播控三键，彻底杜绝封面过大或底部遮挡
  const reservedNonCoverHeight = compact ? 218 : 254
  const maxByHeight = Math.max(82, consoleHeight - reservedNonCoverHeight)
  const maxByWidth = Math.max(82, consoleWidth * (compact ? 0.56 : 0.60))
  const maxCap = compact ? 164 : 210
  const imgSize = Math.floor(Math.min(maxByHeight, maxByWidth, maxCap))
  const frameRadius = Math.max(14, Math.min(20, Math.round(imgSize * 0.11)))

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
            borderRadius: frameRadius,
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
            width: imgSize - 2,
            height: imgSize - 2,
            borderRadius: frameRadius - 1,
          }}
        />
      </Animated.View>

      <View style={[styles.metaBlock, { marginTop: compact ? 8 : 12 }]}>
        <Text style={styles.songTitle} size={compact ? 16 : 18} color={theme['c-font']} numberOfLines={1}>
          {musicInfo.name || '未播放歌曲'}
        </Text>
        <Text style={[styles.songSub, { marginTop: compact ? 2 : 4 }]} size={compact ? 12 : 13} color={theme['c-font-label']} numberOfLines={1}>
          {musicInfo.singer || '—'}
          {musicInfo.album ? ` · ${musicInfo.album}` : ''}
        </Text>
      </View>

      <CoverActions inlineQuality compact={compact} />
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
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaBlock: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  songTitle: {
    fontWeight: '700',
    textAlign: 'center',
  },
  songSub: {
    textAlign: 'center',
    opacity: 0.85,
  },
})
