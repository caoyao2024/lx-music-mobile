import { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import ImageBackground from '@/components/common/ImageBackground'
import { defaultHeaders } from '@/components/common/Image'
import SizeView from '@/components/SizeView'
import { useTheme } from '@/store/theme/hook'
import { usePlayerMusicInfo } from '@/store/player/hook'

interface Props {
  children: React.ReactNode
}

/**
 * 车机沉浸式专辑弥散玻璃背景：
 * - 自动采集当前播放歌曲封面作为大半径模糊氛围底图；
 * - 随比亚迪近光灯日夜主题切换深色黑曜玻璃 / 浅色磨砂玻璃，兼顾夜间沉浸感与白天强光可读性。
 */
export default memo(({ children }: Props) => {
  const theme = useTheme()
  const { pic } = usePlayerMusicInfo()
  const isDark = theme.isDark

  const baseBg = isDark ? '#0B0F17' : theme['c-content-background']
  const scrimColor = isDark ? 'rgba(9, 13, 22, 0.72)' : 'rgba(246, 249, 252, 0.80)'
  const accentVeil = isDark ? theme['c-primary-dark-500-alpha-800'] : theme['c-primary-light-900-alpha-700']

  return (
    <View style={[styles.root, { backgroundColor: baseBg }]}>
      <SizeView />
      {pic ? (
        <ImageBackground
          style={StyleSheet.absoluteFill}
          source={{ uri: pic, headers: defaultHeaders }}
          resizeMode="cover"
          blurRadius={42}
        >
          <View style={[StyleSheet.absoluteFill, { backgroundColor: scrimColor }]} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: accentVeil, opacity: isDark ? 0.25 : 0.16 }]} />
        </ImageBackground>
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme['c-main-background'] }]} />
      )}
      <View style={styles.content}>
        {children}
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    flexDirection: 'column',
  },
})
