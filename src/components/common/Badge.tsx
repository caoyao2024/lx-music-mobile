import { memo, useMemo } from 'react'
import { View } from 'react-native'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'

const styles = createStyle({
  pill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    marginRight: 6,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontWeight: '600',
    letterSpacing: 0.2,
  },
})

export type BadgeType = 'normal' | 'secondary' | 'tertiary'

export default memo(({ type = 'normal', children }: {
  type?: BadgeType
  children: string
}) => {
  const theme = useTheme()
  const colors = useMemo(() => {
    const bgAlpha = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.055)'
    switch (type) {
      case 'secondary':
        return {
          textColor: theme['c-badge-secondary'],
          bgColor: theme.isDark ? 'rgba(245, 158, 11, 0.16)' : 'rgba(245, 158, 11, 0.12)',
        }
      case 'tertiary':
        return {
          textColor: theme['c-badge-tertiary'],
          bgColor: bgAlpha,
        }
      case 'normal':
      default:
        return {
          textColor: theme['c-badge-primary'],
          bgColor: theme['c-primary-background'],
        }
    }
  }, [type, theme])

  return (
    <View style={[styles.pill, { backgroundColor: colors.bgColor }]}>
      <Text style={styles.text} size={10} color={colors.textColor}>{children}</Text>
    </View>
  )
})
