import { memo, useRef } from 'react'
import { View, TouchableOpacity } from 'react-native'
import { LIST_ITEM_HEIGHT } from '@/config/constant'
import { IonIcon } from '@/components/common/Icon'
import { createStyle, type RowInfo } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import { useAssertApiSupport } from '@/store/common/hook'
import { scaleSizeH } from '@/utils/pixelRatio'
import Text from '@/components/common/Text'
import Badge from '@/components/common/Badge'

export const ITEM_HEIGHT = scaleSizeH(LIST_ITEM_HEIGHT)


export default memo(({ item, index, activeIndex, onPress, onShowMenu, onLongPress, selectedList, rowInfo, isShowAlbumName, isShowInterval }: {
  item: LX.Music.MusicInfo
  index: number
  activeIndex: number
  onPress: (item: LX.Music.MusicInfo, index: number) => void
  onLongPress: (item: LX.Music.MusicInfo, index: number) => void
  onShowMenu: (item: LX.Music.MusicInfo, index: number, position: { x: number, y: number, w: number, h: number }) => void
  selectedList: LX.Music.MusicInfo[]
  rowInfo: RowInfo
  isShowAlbumName: boolean
  isShowInterval: boolean
}) => {
  const theme = useTheme()

  const isSelected = selectedList.includes(item)
  const isSupported = useAssertApiSupport(item.source)
  const moreButtonRef = useRef<TouchableOpacity>(null)
  const handleShowMenu = () => {
    if (moreButtonRef.current?.measure) {
      moreButtonRef.current.measure((fx, fy, width, height, px, py) => {
        onShowMenu(item, index, { x: Math.ceil(px), y: Math.ceil(py), w: Math.ceil(width), h: Math.ceil(height) })
      })
    }
  }
  const active = activeIndex == index
  const singer = `${item.singer}${isShowAlbumName && item.meta.albumName ? ` · ${item.meta.albumName}` : ''}`
  const dividerCol = theme.isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(15, 23, 42, 0.045)'
  const activeRowBg = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : theme['c-primary-background']

  return (
    <View style={[styles.outerRow, { width: rowInfo.rowWidth, height: ITEM_HEIGHT, opacity: isSupported ? 1 : 0.45 }]}>
      <View style={[
        styles.listItem,
        {
          backgroundColor: isSelected
            ? theme['c-primary-background-hover']
            : active
              ? activeRowBg
              : 'transparent',
          borderBottomColor: (isSelected || active) ? 'transparent' : dividerCol,
        },
      ]}>
        <TouchableOpacity
          style={styles.listItemLeft}
          activeOpacity={0.65}
          onPress={() => { onPress(item, index) }}
          onLongPress={() => { onLongPress(item, index) }}
        >
          <View style={styles.snWrap}>
            {
              active
                ? <IonIcon name="volume-high" size={16} color={theme['c-primary-font-active']} />
                : <Text size={13} color={theme['c-font-label']}>{index + 1}</Text>
            }
          </View>
          <View style={styles.itemInfo}>
            <Text style={[styles.title, active && styles.activeTitle]} size={15} color={active ? theme['c-primary-font-active'] : theme['c-font']} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={styles.listItemSingle}>
              <Badge>{item.source.toUpperCase()}</Badge>
              <Text style={styles.listItemSingleText} size={12} color={active ? theme['c-primary-font'] : theme['c-font-label']} numberOfLines={1}>
                {singer}
              </Text>
            </View>
          </View>
          {
            isShowInterval ? (
              <Text style={styles.interval} size={12} color={active ? theme['c-primary-font'] : theme['c-font-label']} numberOfLines={1}>
                {item.interval}
              </Text>
            ) : null
          }
        </TouchableOpacity>
        <TouchableOpacity onPress={handleShowMenu} ref={moreButtonRef} activeOpacity={0.6} style={styles.moreButton}>
          <IonIcon name="ellipsis-horizontal" color={theme['c-font-label']} size={18} />
        </TouchableOpacity>
      </View>
    </View>
  )
}, (prevProps, nextProps) => {
  return !!(prevProps.item === nextProps.item &&
    prevProps.index === nextProps.index &&
    prevProps.isShowAlbumName === nextProps.isShowAlbumName &&
    prevProps.isShowInterval === nextProps.isShowInterval &&
    prevProps.activeIndex != nextProps.index &&
    nextProps.activeIndex != nextProps.index &&
    nextProps.selectedList.includes(nextProps.item) == prevProps.selectedList.includes(nextProps.item)
  )
})


const styles = createStyle({
  outerRow: {
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  listItem: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
    borderRadius: 12,
    borderBottomWidth: 1,
    paddingRight: 4,
  },
  listItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
  },
  snWrap: {
    width: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flexGrow: 1,
    flexShrink: 1,
    paddingRight: 8,
  },
  title: {
    fontWeight: '500',
  },
  activeTitle: {
    fontWeight: '600',
  },
  listItemSingle: {
    paddingTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  listItemSingleText: {
    flexGrow: 0,
    flexShrink: 1,
  },
  interval: {
    marginRight: 4,
    opacity: 0.75,
  },
  moreButton: {
    width: 42,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
