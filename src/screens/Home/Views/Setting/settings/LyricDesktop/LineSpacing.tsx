import { memo, useCallback, useState } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import Slider, { type SliderProps } from '../../components/Slider'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { setDesktopLyricLineSpacing } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const lineSpacing = useSettingValue('desktopLyric.style.lineSpacing')
  const theme = useTheme()
  const [sliderSize, setSliderSize] = useState(lineSpacing)
  const [isSliding, setSliding] = useState(false)

  const handleSlidingStart = useCallback<NonNullable<SliderProps['onSlidingStart']>>(() => {
    setSliderSize(lineSpacing)
    setSliding(true)
  }, [lineSpacing])

  const handleValueChange = useCallback<NonNullable<SliderProps['onValueChange']>>(value => {
    const rounded = Math.round(value)
    setSliderSize(rounded)
    void setDesktopLyricLineSpacing(rounded)
  }, [])

  const handleSlidingComplete = useCallback<NonNullable<SliderProps['onSlidingComplete']>>(value => {
    const rounded = Math.round(value)
    if (lineSpacing === rounded) {
      setSliding(false)
      return
    }
    void setDesktopLyricLineSpacing(rounded).then(() => {
      updateSetting({ 'desktopLyric.style.lineSpacing': rounded })
    }).finally(() => {
      setSliding(false)
    })
  }, [lineSpacing])

  const displayVal = isSliding ? sliderSize : lineSpacing

  return (
    <SubTitle title="多行歌词上下间距">
      <View style={styles.content}>
        <Text style={{ ...styles.valueText, color: theme['c-primary-font'] }}>{displayVal} dp</Text>
        <Slider
          minimumValue={0}
          maximumValue={32}
          step={2}
          value={lineSpacing}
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
