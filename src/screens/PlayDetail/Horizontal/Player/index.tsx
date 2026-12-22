import { memo } from 'react'
import { View } from 'react-native'
import { createStyle } from '@/utils/tools'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import CarProgressBar from '../../components/CarProgressBar'
import ControlBtn from './ControlBtn'

export default memo(() => {
  return (
    <View style={styles.container} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_player}>
      <CarProgressBar />
      <ControlBtn />
    </View>
  )
})

const styles = createStyle({
  container: {
    width: '100%',
    marginTop: 14,
    paddingHorizontal: 8,
  },
})
