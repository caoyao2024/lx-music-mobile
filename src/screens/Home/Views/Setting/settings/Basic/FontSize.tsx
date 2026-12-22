import { memo, useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import Slider, { type SliderProps } from '../../components/Slider'
import Button from '../../components/Button'
import { useI18n } from '@/lang'
import { setFontSize } from '@/core/common'
import { useFontSize } from '@/store/common/hook'
import Text from '@/components/common/Text'
import { getTextSize } from '@/utils/pixelRatio'
import { useTheme } from '@/store/theme/hook'

const MIN_PERCENT = 60
const MAX_PERCENT = 200
const DEFAULT_PERCENT = 100

export default memo(() => {
  const t = useI18n()
  const theme = useTheme()
  const fontSize = useFontSize()
  const currentPercent = Math.round(fontSize * 100)

  const [sliderPercent, setSliderPercent] = useState(currentPercent)
  const [isSliding, setSliding] = useState(false)

  const displayPercent = isSliding ? sliderPercent : currentPercent
  const previewSize = getTextSize(14) * (displayPercent / 100)

  const handleSlidingStart = useCallback<NonNullable<SliderProps['onSlidingStart']>>(() => {
    setSliderPercent(currentPercent)
    setSliding(true)
  }, [currentPercent])

  const handleValueChange = useCallback<NonNullable<SliderProps['onValueChange']>>(value => {
    setSliderPercent(Math.round(value))
  }, [])

  const handleSlidingComplete = useCallback<NonNullable<SliderProps['onSlidingComplete']>>(value => {
    const nextPercent = Math.round(value)
    setSliding(false)
    if (nextPercent === currentPercent) return
    setFontSize(nextPercent / 100)
  }, [currentPercent])

  const handleReset = useCallback(() => {
    if (currentPercent === DEFAULT_PERCENT) return
    setSliderPercent(DEFAULT_PERCENT)
    setFontSize(DEFAULT_PERCENT / 100)
  }, [currentPercent])

  return (
    <SubTitle title={t('setting_basic_font_size')}>
      <View style={styles.preview}>
        <Text style={{ fontSize: previewSize }} color={theme['c-primary']}>
          {t('setting_basic_font_size_preview')}
        </Text>
      </View>
      <View style={styles.sliderRow}>
        <Text style={styles.percentText} color={theme['c-primary-font']}>
          {displayPercent}%
        </Text>
        <Slider
          minimumValue={MIN_PERCENT}
          maximumValue={MAX_PERCENT}
          step={5}
          value={currentPercent}
          onSlidingStart={handleSlidingStart}
          onValueChange={handleValueChange}
          onSlidingComplete={handleSlidingComplete}
        />
      </View>
      <View style={styles.actionsRow}>
        <Text size={12} color={theme['c-font-label']} style={styles.rangeHint}>
          {MIN_PERCENT}% ~ {MAX_PERCENT}%
        </Text>
        <Button onPress={handleReset} disabled={currentPercent === DEFAULT_PERCENT}>
          恢复默认 (100%)
        </Button>
      </View>
    </SubTitle>
  )
})

const styles = StyleSheet.create({
  preview: {
    justifyContent: 'center',
    paddingTop: 4,
    paddingBottom: 10,
    minHeight: 60,
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  percentText: {
    minWidth: 48,
    marginRight: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    maxWidth: 356,
  },
  rangeHint: {
    marginRight: 12,
  },
})
