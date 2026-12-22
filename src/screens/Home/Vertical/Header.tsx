import { View, TouchableOpacity } from 'react-native'
import { useTheme } from '@/store/theme/hook'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { IonIcon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import StatusBar from '@/components/common/StatusBar'
import { useSettingValue } from '@/store/setting/hook'
import { scaleSizeH } from '@/utils/pixelRatio'
import { type InitState as CommonState } from '@/store/common/state'
import SearchTypeSelector from '@/screens/Home/Views/Search/SearchTypeSelector'

const headerComponents: Partial<Record<CommonState['navActiveId'], React.ReactNode>> = {
  nav_search: <SearchTypeSelector />,
}

const HEADER_HEIGHT = 48

const Header = () => {
  const theme = useTheme()
  const id = useNavActiveId()
  const t = useI18n()
  const statusBarHeight = useStatusbarHeight()
  const drawerLayoutPosition = useSettingValue('common.drawerLayoutPosition')

  const openMenu = () => {
    global.app_event.changeMenuVisible(true)
  }

  const dividerCol = theme.isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.06)'
  const menuBtnBg = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.05)'

  const menuBtn = (
    <TouchableOpacity
      style={[styles.btn, { backgroundColor: menuBtnBg }]}
      activeOpacity={0.7}
      onPress={openMenu}
    >
      <IonIcon color={theme['c-font']} name="menu-outline" size={22} />
    </TouchableOpacity>
  )

  return (
    <>
      <StatusBar />
      <View style={[
        styles.container,
        {
          height: scaleSizeH(HEADER_HEIGHT) + statusBarHeight,
          paddingTop: statusBarHeight,
          borderBottomColor: dividerCol,
        },
      ]}>
        {drawerLayoutPosition == 'left' ? menuBtn : null}
        <TouchableOpacity style={styles.titleBtn} activeOpacity={0.75} onPress={openMenu}>
          <Text style={styles.title} size={19} color={theme['c-font']}>{t(id)}</Text>
        </TouchableOpacity>
        {headerComponents[id] ?? null}
        {drawerLayoutPosition != 'left' ? menuBtn : null}
      </View>
    </>
  )
}

const styles = createStyle({
  container: {
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    gap: 10,
    zIndex: 10,
  },
  btn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBtn: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
  },
  title: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
})

export default Header
