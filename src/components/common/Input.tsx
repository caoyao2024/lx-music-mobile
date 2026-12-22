import { useRef, useImperativeHandle, forwardRef, useCallback } from 'react'
import { TextInput, View, TouchableOpacity, StyleSheet, type TextInputProps } from 'react-native'
import { IonIcon } from '@/components/common/Icon'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { setSpText } from '@/utils/pixelRatio'

const styles = createStyle({
  content: {
    flexDirection: 'row',
    flexGrow: 1,
    flexShrink: 1,
    alignItems: 'center',
  },
  input: {
    borderRadius: 6,
    paddingTop: 0,
    paddingBottom: 0,
    height: 36,
    paddingLeft: 8,
    paddingRight: 4,
    flexGrow: 1,
    flexShrink: 1,
    fontSize: 15,
  },
  clearBtnContent: {
    flexGrow: 0,
    flexShrink: 0,
  },
  clearBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
})

export interface InputProps extends TextInputProps {
  onChangeText?: (value: string) => void
  onClearText?: () => void
  clearBtn?: boolean
  size?: number
}


export interface InputType {
  blur: () => void
  focus: () => void
  clear: () => void
  isFocused: () => boolean
}

export default forwardRef<InputType, InputProps>(({ onChangeText, onClearText, clearBtn, style, size = 15, ...props }, ref) => {
  const inputRef = useRef<TextInput>(null)
  const theme = useTheme()

  useImperativeHandle(ref, () => ({
    blur() {
      inputRef.current?.blur()
    },
    focus() {
      inputRef.current?.focus()
    },
    clear() {
      inputRef.current?.clear()
    },
    isFocused() {
      return inputRef.current?.isFocused() ?? false
    },
  }))

  const clearText = useCallback(() => {
    inputRef.current?.clear()
    onChangeText?.('')
    onClearText?.()
  }, [onChangeText, onClearText])

  const changeText = useCallback((text: string) => {
    onChangeText?.(text)
  }, [onChangeText])

  const hasValue = typeof props.value === 'string' ? props.value.length > 0 : true

  return (
    <View style={styles.content}>
      <TextInput
        autoCapitalize="none"
        onChangeText={changeText}
        autoComplete="off"
        style={StyleSheet.compose({ ...styles.input, color: theme['c-font'], fontSize: setSpText(size) }, style)}
        placeholderTextColor={theme['c-font-label']}
        selectionColor={theme['c-primary-light-100-alpha-300']}
        ref={inputRef}
        {...props}
      />
      {clearBtn && hasValue
        ? <View style={styles.clearBtnContent}>
            <TouchableOpacity style={styles.clearBtn} activeOpacity={0.65} onPress={clearText}>
              <IonIcon name="close-circle" color={theme['c-font-label']} size={18} />
            </TouchableOpacity>
          </View>
        : null
      }
    </View>
  )
})
