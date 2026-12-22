import { useRef } from 'react'
import { ScrollView, View } from 'react-native'
import NavList from './NavList'
import Main, { type MainType } from '../Main'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'

const styles = createStyle({
  container: {
    flex: 1,
    flexDirection: 'row',
  },
  nav: {
    height: '100%',
    width: '23%',
    minWidth: 168,
    maxWidth: 230,
    borderRightWidth: 1,
    paddingTop: 8,
  },
  scroll: {
    flex: 1,
  },
  main: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 24,
    flex: 0,
  },
})

export default () => {
  const theme = useTheme()
  const mainRef = useRef<MainType>(null)

  const railBg = theme.isDark ? 'rgba(255, 255, 255, 0.025)' : 'rgba(15, 23, 42, 0.02)'
  const borderCol = theme.isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.07)'

  return (
    <View style={styles.container}>
      <View style={[styles.nav, { backgroundColor: railBg, borderRightColor: borderCol }]}>
        <NavList onChangeId={(id) => mainRef.current?.setActiveId(id)} />
      </View>
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps={'always'}>
        <View style={styles.main}>
          <Main ref={mainRef} />
        </View>
      </ScrollView>
    </View>
  )
}
