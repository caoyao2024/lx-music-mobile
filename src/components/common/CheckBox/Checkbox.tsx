import * as React from 'react'
import {
  Animated,
  type GestureResponderEvent,
  View,
  Pressable,
} from 'react-native'

import { IonIcon } from '../Icon'
import { createStyle } from '@/utils/tools'
import { scaleSizeW } from '@/utils/pixelRatio'

export interface Props {
  status: 'checked' | 'unchecked' | 'indeterminate'
  disabled?: boolean
  onPress?: (e: GestureResponderEvent) => void
  size?: number
  tintColors: {
    true: string
    false: string
  }
}

const ANIMATION_DURATION = 160
const PADDING = scaleSizeW(4)

const Checkbox = ({
  status,
  disabled,
  size = 1,
  onPress,
  tintColors,
  ...rest
}: Props) => {
  const checked = status === 'checked'
  const indeterminate = status === 'indeterminate'
  const active = checked || indeterminate

  const { current: scaleAnim } = React.useRef<Animated.Value>(
    new Animated.Value(active ? 1 : 0),
  )

  const isFirstRendering = React.useRef<boolean>(true)

  React.useEffect(() => {
    if (isFirstRendering.current) {
      isFirstRendering.current = false
      return
    }

    Animated.timing(scaleAnim, {
      toValue: active ? 1 : 0,
      duration: ANIMATION_DURATION,
      useNativeDriver: true,
    }).start()
  }, [active, scaleAnim])

  const boxSize = Math.round(21 * size)
  const radius = Math.round(6.5 * size)

  return (
    <Pressable
      {...rest}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ disabled, checked }}
      accessibilityLiveRegion="polite"
      style={[styles.container, { padding: PADDING, marginLeft: -PADDING }]}
    >
      <View
        style={[
          styles.box,
          {
            width: boxSize,
            height: boxSize,
            borderRadius: radius,
            borderColor: active ? tintColors.true : tintColors.false,
            backgroundColor: active ? tintColors.true : 'transparent',
          },
        ]}
      >
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <IonIcon
            name={indeterminate ? 'remove' : 'checkmark'}
            size={Math.round(15 * size)}
            color="#FFFFFF"
          />
        </Animated.View>
      </View>
    </Pressable>
  )
}

Checkbox.displayName = 'Checkbox'

const styles = createStyle({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
})

export default Checkbox
