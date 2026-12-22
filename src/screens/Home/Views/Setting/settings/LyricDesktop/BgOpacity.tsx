import { memo, useCallback, useState } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import Slider, { type SliderProps } from '../../components/Slider'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { setDesktopLyricBgAlpha } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const bgOpacity = useSettingValue('desktopLyric.style.bgOpacity')
  const theme = useTheme()
  const [sliderSize, setSliderSize] = useState(bgOpacity)
  const [isSliding, setSliding] = useState(false)

  const handleSlidingStart = useCallback<NonNullable<SliderProps['onSlidingStart']>>(() => {
    setSliderSize(bgOpacity)
    setSliding(true)
  }, [bgOpacity])

  const handleValueChange = useCallback<NonNullable<SliderProps['onValueChange']>>(value => {
    const rounded = Math.round(value)
    setSliderSize(rounded)
    void setDesktopLyricBgAlpha(rounded)
  }, [])

  const handleSlidingComplete = useCallback<NonNullable<SliderProps['onSlidingComplete']>>(value => {
    const rounded = Math.round(value)
    if (bgOpacity === rounded) {
      setSliding(false)
      return
    }
    void setDesktopLyricBgAlpha(rounded).then(() => {
      updateSetting({ 'desktopLyric.style.bgOpacity': rounded })
    }).finally(() => {
      setSliding(false)
    })
  }, [bgOpacity])

  const displayVal = isSliding ? sliderSize : bgOpacity

  return (
    <SubTitle title="悬浮窗背景透明度（独立于字体透明度）">
      <View style={styles.content}>
        <Text style={{ ...styles.valueText, color: theme['c-primary-font'] }}>{displayVal}%</Text>
        <Slider
          minimumValue={0}
          maximumValue={100}
          onSlidingComplete={handleSlidingComplete}
          onValueChange={handleValueChange}
          onSlidingStart={handleSlidingStart}
          step={2}
          value={bgOpacity}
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
    minWidth: 42,
    marginRight: 6,
  },
})
