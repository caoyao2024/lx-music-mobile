import { memo } from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'
import { IonIcon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { createStyle, exitApp as backHome } from '@/utils/tools'
import { NAV_MENUS } from '@/config/constant'
import type { InitState } from '@/store/common/state'
import { exitApp, setNavActiveId } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'

const NAV_WIDTH = 92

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
    flexGrow: 0,
    borderRightWidth: 1,
    paddingBottom: 12,
    width: NAV_WIDTH,
  },
  menus: {
    flex: 1,
  },
  list: {
    paddingTop: 8,
    paddingBottom: 12,
    gap: 4,
  },
  menuItem: {
    position: 'relative',
    flexDirection: 'column',
    paddingVertical: 11,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
    marginHorizontal: 8,
  },
  activeIndicator: {
    position: 'absolute',
    left: 2,
    top: '28%',
    bottom: '28%',
    width: 3.5,
    borderRadius: 2,
  },
  iconContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: 5,
    textAlign: 'center',
  },
  bottomDivider: {
    height: 1,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  bottomGroup: {
    gap: 4,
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
          <View style={[styles.activeIndicator, { backgroundColor: theme['c-primary-font-active'] }]} />
          <View style={styles.iconContent}>
            <IonIcon name={iconPair.active} size={23} color={theme['c-primary-font-active']} />
          </View>
          <Text style={[styles.label, { fontWeight: '600' }]} size={12} numberOfLines={1} color={theme['c-primary-font-active']}>
            {t(id)}
          </Text>
        </View>
      )
    : (
        <TouchableOpacity style={styles.menuItem} activeOpacity={0.65} onPress={() => { onPress(id) }}>
          <View style={styles.iconContent}>
            <IonIcon name={iconPair.inactive} size={23} color={theme['c-font-label']} />
          </View>
          <Text style={styles.label} size={12} numberOfLines={1} color={theme['c-font-label']}>
            {t(id)}
          </Text>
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

  const railBg = theme.isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(255, 255, 255, 0.55)'
  const borderCol = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.07)'

  return (
    <View style={[
      styles.container,
      {
        paddingTop: statusBarHeight + 8,
        backgroundColor: railBg,
        borderRightColor: borderCol,
      },
    ]}>
      <ScrollView style={styles.menus} showsVerticalScrollIndicator={false}>
        <View style={styles.list}>
          {NAV_MENUS.map(menu => <MenuItem key={menu.id} id={menu.id} onPress={handlePress} />)}
        </View>
      </ScrollView>
      {(showBackBtn || showExitBtn) ? (
        <>
          <View style={[styles.bottomDivider, { backgroundColor: borderCol }]} />
          <View style={styles.bottomGroup}>
            {showBackBtn ? <MenuItem id="back_home" onPress={handlePress} /> : null}
            {showExitBtn ? <MenuItem id="nav_exit" onPress={handlePress} /> : null}
          </View>
        </>
      ) : null}
    </View>
  )
})
