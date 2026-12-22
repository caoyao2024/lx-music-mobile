import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { ScrollView, TouchableOpacity } from 'react-native'
import songlistState, { type SortInfo, type Source } from '@/store/songlist/state'
import { useI18n } from '@/lang'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'

export interface SortTabProps {
  onSortChange: (id: string) => void
}

export interface SortTabType {
  setSource: (source: Source, activeTab: SortInfo['id']) => void
}


export default forwardRef<SortTabType, SortTabProps>(({ onSortChange }, ref) => {
  const [sortList, setSortList] = useState<SortInfo[]>([])
  const [activeId, setActiveId] = useState<SortInfo['id']>('')
  const t = useI18n()
  const theme = useTheme()
  const scrollViewRef = useRef<ScrollView>(null)

  useImperativeHandle(ref, () => ({
    setSource(source, activeTab) {
      scrollViewRef.current?.scrollTo({ x: 0 })
      setSortList(songlistState.sortList[source]!)
      setActiveId(activeTab)
    },
  }))

  const sorts = useMemo(() => {
    return sortList.map(s => ({ label: t(`songlist_${s.tid}`), id: s.id }))
  }, [sortList, t])

  const handleSortChange = (id: string) => {
    onSortChange(id)
    setActiveId(id)
  }

  const activeBg = theme.isDark ? 'rgba(255, 255, 255, 0.12)' : theme['c-primary-background']

  return (
    <ScrollView
      ref={scrollViewRef}
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps={'always'}
      showsHorizontalScrollIndicator={false}
      horizontal
    >
      {
        sorts.map(s => {
          const isActive = activeId == s.id
          return (
            <TouchableOpacity
              style={[
                styles.pill,
                isActive && { backgroundColor: activeBg },
              ]}
              activeOpacity={0.7}
              onPress={() => { handleSortChange(s.id) }}
              key={s.id}
            >
              <Text
                size={13}
                style={isActive ? styles.activeText : undefined}
                color={isActive ? theme['c-primary-font-active'] : theme['c-font-label']}
              >
                {s.label}
              </Text>
            </TouchableOpacity>
          )
        })
      }
    </ScrollView>
  )
})


const styles = createStyle({
  container: {
    flexGrow: 1,
    flexShrink: 1,
  },
  content: {
    alignItems: 'center',
    gap: 6,
    paddingRight: 8,
  },
  pill: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeText: {
    fontWeight: '600',
  },
})
