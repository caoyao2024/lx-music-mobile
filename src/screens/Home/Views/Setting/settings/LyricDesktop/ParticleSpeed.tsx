import { memo, useCallback, useState } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import Slider, { type SliderProps } from '../../components/Slider'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { setDesktopLyricParticleSpeed } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

const SPEED_LABELS: Record<number, string> = {
  1: '慢',
  2: '较慢',
  3: '适中',
  4: '较快',
  5: '快',
}

export default memo(() => {
  const isParticleEffect = useSettingValue('desktopLyric.particleEffect')
  const speed = useSettingValue('desktopLyric.particleSpeed')
  const theme = useTheme()
  const [sliderVal, setSliderVal] = useState(speed)
  const [isSliding, setSliding] = useState(false)

  const handleSlidingStart = useCallback<NonNullable<SliderProps['onSlidingStart']>>(() => {
    setSliderVal(speed)
    setSliding(true)
  }, [speed])

  const handleValueChange = useCallback<NonNullable<SliderProps['onValueChange']>>(value => {
    setSliderVal(Math.round(value))
  }, [])

  const handleSlidingComplete = useCallback<NonNullable<SliderProps['onSlidingComplete']>>(value => {
    const rounded = Math.max(1, Math.min(5, Math.round(value)))
    if (speed === rounded) {
      setSliding(false)
      return
    }
    void setDesktopLyricParticleSpeed(rounded).then(() => {
      updateSetting({ 'desktopLyric.particleSpeed': rounded })
    }).finally(() => {
      setSliding(false)
    })
  }, [speed])

  if (!isParticleEffect) return null

  const displayVal = isSliding ? sliderVal : speed

  return (
    <SubTitle title="粒子动画速度">
      <View style={styles.content}>
        <Text style={{ ...styles.valueText, color: theme['c-primary-font'] }}>
          {SPEED_LABELS[displayVal] ?? displayVal}
        </Text>
        <Slider
          minimumValue={1}
          maximumValue={5}
          step={1}
          value={speed}
          onSlidingStart={handleSlidingStart}
          onValueChange={handleValueChange}
          onSlidingComplete={handleSlidingComplete}
        />
      </View>
    </SubTitle>
  )
})

const styles = createStyle({
  content: {
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  valueText: {
    minWidth: 46,
    marginRight: 6,
  },
})
