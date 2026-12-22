import { View } from 'react-native'

import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'


interface Props {
  title: string
  children: React.ReactNode | React.ReactNode[]
}

export default ({ title, children }: Props) => {
  const theme = useTheme()

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.accent, { backgroundColor: theme['c-primary'] }]} />
        <Text style={styles.title} size={18} color={theme['c-font']}>{title}</Text>
      </View>
      <View style={styles.body}>
        {children}
      </View>
    </View>
  )
}


const styles = createStyle({
  container: {
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  accent: {
    width: 4,
    height: 18,
    borderRadius: 2,
    marginRight: 10,
  },
  title: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  body: {
    gap: 2,
  },
})
