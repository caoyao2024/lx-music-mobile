import { useEffect, useMemo, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'

import { createStyle } from '@/utils/tools'
import { type SearchType } from '@/store/search/state'
import { useI18n } from '@/lang'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { getSearchSetting } from '@/utils/data'

const SEARCH_TYPE_LIST = [
  'music',
  'songlist',
] as const

export default () => {
  const t = useI18n()
  const theme = useTheme()
  const [type, setType] = useState<SearchType>('music')

  useEffect(() => {
    void getSearchSetting().then(info => {
      setType(info.type)
    })
  }, [])

  const list = useMemo(() => {
    return SEARCH_TYPE_LIST.map(type => ({ label: t(`search_type_${type}`), id: type }))
  }, [t])

  const handleTypeChange = (nextType: SearchType) => {
    setType(nextType)
    global.app_event.searchTypeChanged(nextType)
  }

  const trackBg = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)'
  const activeBg = theme.isDark ? theme['c-primary-alpha-300'] : theme['c-content-background']

  return (
    <View style={[styles.container, { backgroundColor: trackBg }]}>
      {
        list.map(item => {
          const isActive = type == item.id
          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.75}
              style={[
                styles.segment,
                isActive && [styles.segmentActive, { backgroundColor: activeBg }],
              ]}
              onPress={() => { handleTypeChange(item.id) }}
            >
              <Text
                size={13}
                style={isActive ? styles.activeText : undefined}
                color={isActive ? theme['c-primary-font-active'] : theme['c-font-label']}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          )
        })
      }
    </View>
  )
}

const styles = createStyle({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  segment: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentActive: {
    elevation: 1,
  },
  activeText: {
    fontWeight: '600',
  },
})
