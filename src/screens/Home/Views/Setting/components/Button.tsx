import { memo } from 'react'

import Button, { type BtnProps } from '@/components/common/Button'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'

type ButtonProps = BtnProps

export default memo(({ disabled, onPress, children }: ButtonProps) => {
  const theme = useTheme()
  const borderCol = theme.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)'

  return (
    <Button
      style={[
        styles.button,
        {
          backgroundColor: theme['c-button-background'],
          borderColor: borderCol,
        },
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={styles.label} size={14} color={theme['c-button-font']}>{children}</Text>
    </Button>
  )
})

const styles = createStyle({
  button: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    marginRight: 10,
    marginBottom: 6,
  },
  label: {
    fontWeight: '500',
  },
})
