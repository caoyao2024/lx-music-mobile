import { memo } from 'react'
import { View } from 'react-native'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'

export default memo(({ title, children }: {
  title: string
  children: React.ReactNode | React.ReactNode[]
}) => {
  const theme = useTheme()
  const cardBg = theme.isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.78)'
  const cardBorder = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.07)'

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
      <Text style={styles.title} size={15} color={theme['c-font']}>{title}</Text>
      <View style={styles.content}>
        {children}
      </View>
    </View>
  )
})


const styles = createStyle({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 14,
  },
  title: {
    fontWeight: '600',
    marginBottom: 12,
  },
  content: {
    gap: 4,
  },
})
