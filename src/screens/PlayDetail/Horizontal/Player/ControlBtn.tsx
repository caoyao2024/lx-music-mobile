import { memo } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { IonIcon } from '@/components/common/Icon'
import { useTheme } from '@/store/theme/hook'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { useIsPlay } from '@/store/player/hook'

/**
 * 车载旗舰播控三键：
 * - 上一曲 / 下一曲：50dp 毛玻璃圆形大触控键
 * - 播放 / 暂停：64dp 主题实心高亮主圆键（带阴影与光学居中修正）
 */
export default memo(() => {
  const theme = useTheme()
  const isDark = theme.isDark
  const isPlay = useIsPlay()

  const sideBg = isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(15, 23, 42, 0.07)'
  const sideBorder = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(15, 23, 42, 0.12)'
  const sideIcon = isDark ? 'rgba(255, 255, 255, 0.94)' : theme['c-font']

  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={[styles.sideBtn, { backgroundColor: sideBg, borderColor: sideBorder }]}
        activeOpacity={0.65}
        onPress={() => { void playPrev() }}
        accessibilityLabel="上一曲"
      >
        <IonIcon name="play-skip-back" rawSize={24} color={sideIcon} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.heroBtn,
          {
            backgroundColor: theme['c-primary'],
            shadowColor: theme['c-primary'],
          },
        ]}
        activeOpacity={0.78}
        onPress={togglePlay}
        accessibilityLabel={isPlay ? '暂停' : '播放'}
      >
        <IonIcon
          name={isPlay ? 'pause' : 'play'}
          rawSize={31}
          color="#FFFFFF"
          style={isPlay ? undefined : styles.playOpticalOffset}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.sideBtn, { backgroundColor: sideBg, borderColor: sideBorder }]}
        activeOpacity={0.65}
        onPress={() => { void playNext() }}
        accessibilityLabel="下一曲"
      >
        <IonIcon name="play-skip-forward" rawSize={24} color={sideIcon} />
      </TouchableOpacity>
    </View>
  )
})

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    gap: 26,
  },
  sideBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
  playOpticalOffset: {
    marginLeft: 3,
  },
})
