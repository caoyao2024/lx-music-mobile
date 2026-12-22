import { memo, useRef, useState } from 'react'
import { View, TouchableOpacity, FlatList, type FlatListProps } from 'react-native'

import { IonIcon } from '@/components/common/Icon'

import { useTheme } from '@/store/theme/hook'
import { createStyle } from '@/utils/tools'
import Text from '@/components/common/Text'
import { scaleSizeH } from '@/utils/pixelRatio'
import { SETTING_SCREENS, type SettingScreenIds } from '../Main'
import { useI18n } from '@/lang'

type FlatListType = FlatListProps<SettingScreenIds>

const ITEM_HEIGHT = scaleSizeH(50)

const SETTING_ICONS: Record<SettingScreenIds, { active: string, inactive: string }> = {
  byd_car: { active: 'car-sport', inactive: 'car-sport-outline' },
  basic: { active: 'options', inactive: 'options-outline' },
  player: { active: 'play-circle', inactive: 'play-circle-outline' },
  lyric_desktop: { active: 'text', inactive: 'text-outline' },
  search: { active: 'search', inactive: 'search-outline' },
  list: { active: 'list', inactive: 'list-outline' },
  backup: { active: 'cloud-upload', inactive: 'cloud-upload-outline' },
  other: { active: 'construct', inactive: 'construct-outline' },
  version: { active: 'sparkles', inactive: 'sparkles-outline' },
  about: { active: 'information-circle', inactive: 'information-circle-outline' },
}

const ListItem = memo(({ id, activeId, onPress }: {
  onPress: (item: SettingScreenIds) => void
  activeId: string
  id: SettingScreenIds
}) => {
  const theme = useTheme()
  const t = useI18n()

  const active = activeId == id
  const iconPair = SETTING_ICONS[id] ?? { active: 'ellipse', inactive: 'ellipse-outline' }
  const activeBg = theme.isDark ? 'rgba(255, 255, 255, 0.10)' : theme['c-primary-background']

  const handlePress = () => {
    onPress(id)
  }

  return (
    <View style={[styles.outerRow, { height: ITEM_HEIGHT }]}>
      <TouchableOpacity
        style={[styles.listItem, active && { backgroundColor: activeBg }]}
        activeOpacity={0.7}
        onPress={handlePress}
      >
        {active ? <View style={[styles.indicator, { backgroundColor: theme['c-primary-font-active'] }]} /> : null}
        <IonIcon
          name={active ? iconPair.active : iconPair.inactive}
          size={19}
          color={active ? theme['c-primary-font-active'] : theme['c-font-label']}
          style={styles.icon}
        />
        <Text
          style={[styles.listName, active && styles.activeName]}
          numberOfLines={1}
          size={15}
          color={active ? theme['c-primary-font-active'] : theme['c-font']}
        >
          {t(`setting_${id}`)}
        </Text>
      </TouchableOpacity>
    </View>
  )
}, (prevProps, nextProps) => {
  return !!(prevProps.id === nextProps.id &&
    prevProps.activeId != nextProps.id &&
    nextProps.activeId != nextProps.id
  )
})


export default ({ onChangeId }: {
  onChangeId: (id: SettingScreenIds) => void
}) => {
  const flatListRef = useRef<FlatList>(null)
  const [activeId, setActiveId] = useState(global.lx.settingActiveId)

  const handleChangeId = (id: SettingScreenIds) => {
    onChangeId(id)
    setActiveId(id)
    global.lx.settingActiveId = id
  }

  const renderItem: FlatListType['renderItem'] = ({ item }) => (
    <ListItem
      key={item}
      id={item}
      activeId={activeId}
      onPress={handleChangeId}
    />
  )
  const getkey: FlatListType['keyExtractor'] = item => item
  const getItemLayout: FlatListType['getItemLayout'] = (data, index) => {
    return { length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index }
  }

  return (
    <FlatList
      ref={flatListRef}
      style={styles.container}
      data={SETTING_SCREENS}
      maxToRenderPerBatch={12}
      windowSize={9}
      removeClippedSubviews={true}
      initialNumToRender={18}
      renderItem={renderItem}
      keyExtractor={getkey}
      getItemLayout={getItemLayout}
      showsVerticalScrollIndicator={false}
    />
  )
}


const styles = createStyle({
  container: {
    flexShrink: 1,
    flexGrow: 0,
  },
  outerRow: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  listItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  indicator: {
    width: 3,
    height: 18,
    borderRadius: 2,
    marginRight: 8,
  },
  icon: {
    marginRight: 10,
  },
  listName: {
    flexShrink: 1,
  },
  activeName: {
    fontWeight: '600',
  },
})
