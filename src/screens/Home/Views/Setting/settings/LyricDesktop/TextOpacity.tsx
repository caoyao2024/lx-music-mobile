import { memo, useCallback, useState } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import Slider, { type SliderProps } from '../../components/Slider'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { setDesktopLyricAlpha } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'


export default memo(() => {
  const t = useI18n()
  const opacity = useSettingValue('desktopLyric.style.opacity')
  const theme = useTheme()
  const [sliderSize, setSliderSize] = useState(opacity)
  const [isSliding, setSliding] = useState(false)
  const handleSlidingStart = useCallback<NonNullable<SliderProps['onSlidingStart']>>(() => {
    setSliderSize(opacity)
    setSliding(true)
  }, [opacity])
  const handleValueChange = useCallback<NonNullable<SliderProps['onValueChange']>>(value => {
    const rounded = Math.round(value)
    setSliderSize(rounded)
    void setDesktopLyricAlpha(rounded)
  }, [])
  const handleSlidingComplete = useCallback<NonNullable<SliderProps['onSlidingComplete']>>(value => {
    const rounded = Math.round(value)
    if (opacity == rounded) {
      setSliding(false)
      return
    }
    void setDesktopLyricAlpha(rounded).then(() => {
      updateSetting({ 'desktopLyric.style.opacity': rounded })
    }).finally(() => {
      setSliding(false)
    })
  }, [opacity])

  return (
    <SubTitle title={`${t('setting_lyric_desktop_text_opacity')}（独立于背景透明度）`}>
      <View style={styles.content}>
        <Text style={{ color: theme['c-primary-font'], minWidth: 42, marginRight: 6 }}>{isSliding ? sliderSize : opacity}%</Text>
        <Slider
          minimumValue={10}
          maximumValue={100}
          onSlidingComplete={handleSlidingComplete}
          onValueChange={handleValueChange}
          onSlidingStart={handleSlidingStart}
          step={2}
          value={opacity}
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
})

