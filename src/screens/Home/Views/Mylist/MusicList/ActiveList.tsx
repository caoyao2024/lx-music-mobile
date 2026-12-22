import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react'
import { TouchableOpacity, View } from 'react-native'

import { IonIcon } from '@/components/common/Icon'
import { useTheme } from '@/store/theme/hook'
import { useHorizontalMode } from '@/utils/hooks'
import { useActiveListId, useListFetching } from '@/store/list/hook'
import listState from '@/store/list/state'
import { createStyle } from '@/utils/tools'
import { getListPrevSelectId } from '@/utils/data'
import { setActiveList } from '@/core/list'
import Text from '@/components/common/Text'
import { LIST_IDS } from '@/config/constant'
import Loading from '@/components/common/Loading'
import { useSettingValue } from '@/store/setting/hook'

export interface ActiveListProps {
  onShowSearchBar: () => void
  onScrollToTop: () => void
}
export interface ActiveListType {
  setVisibleBar: (visible: boolean) => void
}

export default forwardRef<ActiveListType, ActiveListProps>(({ onShowSearchBar, onScrollToTop }, ref) => {
  const theme = useTheme()
  const isHorizontalMode = useHorizontalMode()
  const currentListId = useActiveListId()
  const fetching = useListFetching(currentListId)
  const langId = useSettingValue('common.langId')
  const currentListName = useMemo(() => {
    switch (currentListId) {
      case LIST_IDS.TEMP:
        return global.i18n.t('list_name_temp')
      case LIST_IDS.DEFAULT:
        return global.i18n.t('list_name_default')
      case LIST_IDS.LOVE:
        return global.i18n.t('list_name_love')
      default:
        return listState.allList.find(l => l.id === currentListId)?.name ?? ''
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentListId, langId])
  const [visibleBar, setVisibleBar] = useState(true)

  useImperativeHandle(ref, () => ({
    setVisibleBar(visible) {
      setVisibleBar(visible)
    },
  }))

  const showList = () => {
    if (isHorizontalMode) {
      onScrollToTop()
      return
    }
    global.app_event.changeLoveListVisible(true)
  }

  useEffect(() => {
    void getListPrevSelectId().then((id) => {
      setActiveList(id)
    })
  }, [])

  const dividerCol = theme.isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.06)'
  const btnBg = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.05)'

  return (
    <View style={[styles.currentList, { opacity: visibleBar ? 1 : 0, borderBottomColor: dividerCol }]}>
      <TouchableOpacity style={styles.titleArea} activeOpacity={0.7} onPress={showList} onLongPress={onScrollToTop}>
        {!isHorizontalMode ? (
          <IonIcon style={styles.currentListIcon} color={theme['c-primary-font']} name="list-outline" size={18} />
        ) : null}
        {fetching ? <Loading color={theme['c-primary-font']} style={styles.loading} /> : null}
        <Text style={styles.currentListText} size={15} numberOfLines={1} color={theme['c-font']}>
          {currentListName}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.searchBtn, { backgroundColor: btnBg }]} activeOpacity={0.7} onPress={onShowSearchBar}>
        <IonIcon color={theme['c-font']} name="search-outline" size={16} />
        <Text style={styles.searchBtnText} size={12} color={theme['c-font-label']}>列表内搜索</Text>
      </TouchableOpacity>
    </View>
  )
})


const styles = createStyle({
  currentList: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    height: 46,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  titleArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
    paddingRight: 10,
  },
  currentListIcon: {
    marginRight: 8,
  },
  currentListText: {
    fontWeight: '600',
    flexShrink: 1,
  },
  loading: {
    marginRight: 6,
  },
  searchBtn: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  searchBtnText: {
    fontWeight: '500',
  },
})
