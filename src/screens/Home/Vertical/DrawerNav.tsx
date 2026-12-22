import { memo } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import { useI18n } from '@/lang'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import { IonIcon } from '@/components/common/Icon'
import { createStyle, exitApp as backHome } from '@/utils/tools'
import { NAV_MENUS } from '@/config/constant'
import type { InitState } from '@/store/common/state'
import { exitApp, setNavActiveId } from '@/core/common'
import Text from '@/components/common/Text'
import { useSettingValue } from '@/store/setting/hook'

type IdType = InitState['navActiveId'] | 'nav_exit' | 'back_home'

const ION_ICON_MAP: Record<IdType, { active: string, inactive: string }> = {
  nav_search: { active: 'search', inactive: 'search-outline' },
  nav_songlist: { active: 'musical-notes', inactive: 'musical-notes-outline' },
  nav_top: { active: 'trophy', inactive: 'trophy-outline' },
  nav_love: { active: 'heart', inactive: 'heart-outline' },
  nav_setting: { active: 'settings', inactive: 'settings-outline' },
  back_home: { active: 'home', inactive: 'home-outline' },
  nav_exit: { active: 'power', inactive: 'power-outline' },
}

const styles = createStyle({
  container: {
    flex: 1,
    paddingBottom: 16,
  },
  menus: {
    flex: 1,
  },
  list: {
    paddingTop: 12,
    paddingBottom: 10,
    gap: 4,
  },
  menuItem: {
    flexDirection: 'row',
    paddingVertical: 13,
    paddingHorizontal: 18,
    marginHorizontal: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  iconContent: {
    width: 26,
    alignItems: 'center',
  },
  text: {
    paddingLeft: 16,
  },
  bottomDivider: {
    height: 1,
    marginHorizontal: 20,
    marginVertical: 8,
  },
})

const MenuItem = ({ id, onPress }: {
  id: IdType
  onPress: (id: IdType) => void
}) => {
  const t = useI18n()
  const activeId = useNavActiveId()
  const theme = useTheme()
  const isActive = activeId == id
  const iconPair = ION_ICON_MAP[id] ?? { active: 'ellipse', inactive: 'ellipse-outline' }

  const activeBg = theme.isDark
    ? 'rgba(255, 255, 255, 0.10)'
    : theme['c-primary-background']

  return isActive
    ? (
        <View style={[styles.menuItem, { backgroundColor: activeBg }]}>
          <View style={styles.iconContent}>
            <IonIcon name={iconPair.active} size={22} color={theme['c-primary-font-active']} />
          </View>
          <Text style={[styles.text, { fontWeight: '600' }]} size={15} color={theme['c-primary-font-active']}>{t(id)}</Text>
        </View>
      )
    : (
        <TouchableOpacity style={styles.menuItem} activeOpacity={0.65} onPress={() => { onPress(id) }}>
          <View style={styles.iconContent}>
            <IonIcon name={iconPair.inactive} size={22} color={theme['c-font-label']} />
          </View>
          <Text style={styles.text} size={15}>{t(id)}</Text>
        </TouchableOpacity>
      )
}

export default memo(() => {
  const theme = useTheme()
  const statusBarHeight = useStatusbarHeight()
  const showBackBtn = useSettingValue('common.showBackBtn')
  const showExitBtn = useSettingValue('common.showExitBtn')

  const handlePress = (id: IdType) => {
    switch (id) {
      case 'nav_exit':
        exitApp('Exit Btn')
        return
      case 'back_home':
        backHome()
        return
    }

    global.app_event.changeMenuVisible(false)
    setNavActiveId(id)
  }

  const dividerCol = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.07)'

  return (
    <View style={[styles.container, { paddingTop: statusBarHeight + 8, backgroundColor: theme['c-content-background'] }]}>
      <ScrollView style={styles.menus} showsVerticalScrollIndicator={false}>
        <View style={styles.list}>
          {NAV_MENUS.map(menu => <MenuItem key={menu.id} id={menu.id} onPress={handlePress} />)}
        </View>
      </ScrollView>

      {(showBackBtn || showExitBtn) ? (
        <>
          <View style={[styles.bottomDivider, { backgroundColor: dividerCol }]} />
          {showBackBtn ? <MenuItem id="back_home" onPress={handlePress} /> : null}
          {showExitBtn ? <MenuItem id="nav_exit" onPress={handlePress} /> : null}
        </>
      ) : null}
    </View>
  )
})
