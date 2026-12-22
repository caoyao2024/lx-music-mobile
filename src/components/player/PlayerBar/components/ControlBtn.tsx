import { TouchableOpacity, View } from 'react-native'
import { IonIcon } from '@/components/common/Icon'
import { useIsPlay } from '@/store/player/hook'
import { useTheme } from '@/store/theme/hook'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { createStyle } from '@/utils/tools'
import { useHorizontalMode } from '@/utils/hooks'

const handlePlayPrev = () => {
  void playPrev()
}
const handlePlayNext = () => {
  void playNext()
}

const SecondaryBtn = ({ icon, onPress, isCar }: {
  icon: string
  onPress: () => void
  isCar: boolean
}) => {
  const theme = useTheme()
  const btnBg = theme.isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(15, 23, 42, 0.06)'
  const size = isCar ? 42 : 38
  return (
    <TouchableOpacity
      style={[
        styles.circleBtn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: btnBg,
        },
      ]}
      activeOpacity={0.65}
      onPress={onPress}
    >
      <IonIcon name={icon} color={theme['c-font']} size={isCar ? 20 : 18} />
    </TouchableOpacity>
  )
}

const TogglePlayBtn = ({ isCar }: { isCar: boolean }) => {
  const isPlay = useIsPlay()
  const theme = useTheme()
  const size = isCar ? 48 : 42

  return (
    <TouchableOpacity
      style={[
        styles.circleBtn,
        styles.heroBtn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme['c-primary'],
        },
      ]}
      activeOpacity={0.75}
      onPress={togglePlay}
    >
      <IonIcon
        name={isPlay ? 'pause' : 'play'}
        color="#FFFFFF"
        size={isCar ? 23 : 20}
        style={isPlay ? undefined : { marginLeft: 2 }}
      />
    </TouchableOpacity>
  )
}

export default () => {
  const isHorizontalMode = useHorizontalMode()
  return (
    <View style={[styles.row, isHorizontalMode && styles.rowCar]}>
      {isHorizontalMode ? <SecondaryBtn icon="play-skip-back" onPress={handlePlayPrev} isCar={isHorizontalMode} /> : null}
      <TogglePlayBtn isCar={isHorizontalMode} />
      <SecondaryBtn icon="play-skip-forward" onPress={handlePlayNext} isCar={isHorizontalMode} />
    </View>
  )
}

const styles = createStyle({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowCar: {
    gap: 10,
  },
  circleBtn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroBtn: {
    elevation: 3,
  },
})
