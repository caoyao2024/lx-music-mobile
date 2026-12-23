import { memo } from 'react'
import { View } from 'react-native'
import { createStyle } from '@/utils/tools'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import CarProgressBar from '../../components/CarProgressBar'
import ControlBtn from './ControlBtn'

export default memo(({ compact = false }: { compact?: boolean }) => {
  return (
    <View
      style={[
        styles.container,
        {
          marginTop: compact ? 8 : 12,
          paddingHorizontal: compact ? 4 : 8,
        },
      ]}
      nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_player}
    >
      <CarProgressBar compact={compact} />
      <ControlBtn compact={compact} />
    </View>
  )
})

const styles = createStyle({
  container: {
    width: '100%',
  },
})
