import { memo, useCallback, useState } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import Slider, { type SliderProps } from '../../components/Slider'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { setDesktopLyricParticleDensity } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

const DENSITY_LABELS: Record<number, string> = {
  1: '极疏 (省性能)',
  2: '较疏 (车机推荐)',
  3: '适中',
  4: '较密',
  5: '细腻',
}

export default memo(() => {
  const isParticleEffect = useSettingValue('desktopLyric.particleEffect')
  const density = useSettingValue('desktopLyric.particleDensity')
  const theme = useTheme()
  const [sliderVal, setSliderVal] = useState(density)
  const [isSliding, setSliding] = useState(false)

  const handleSlidingStart = useCallback<NonNullable<SliderProps['onSlidingStart']>>(() => {
    setSliderVal(density)
    setSliding(true)
  }, [density])

  const handleValueChange = useCallback<NonNullable<SliderProps['onValueChange']>>(value => {
    setSliderVal(Math.round(value))
  }, [])

  const handleSlidingComplete = useCallback<NonNullable<SliderProps['onSlidingComplete']>>(value => {
    const rounded = Math.max(1, Math.min(5, Math.round(value)))
    if (density === rounded) {
      setSliding(false)
      return
    }
    void setDesktopLyricParticleDensity(rounded).then(() => {
      updateSetting({ 'desktopLyric.particleDensity': rounded })
    }).finally(() => {
      setSliding(false)
    })
  }, [density])

  if (!isParticleEffect) return null

  const displayVal = isSliding ? sliderVal : density

  return (
    <SubTitle title="粒子密度（按车机性能调节）">
      <View style={styles.content}>
        <Text style={{ ...styles.valueText, color: theme['c-primary-font'] }}>
          {DENSITY_LABELS[displayVal] ?? displayVal}
        </Text>
        <Slider
          minimumValue={1}
          maximumValue={5}
          step={1}
          value={density}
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
    minWidth: 108,
    marginRight: 6,
  },
})
