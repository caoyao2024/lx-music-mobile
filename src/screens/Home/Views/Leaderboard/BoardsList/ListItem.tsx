import { useCallback, useRef } from 'react'
import { View } from 'react-native'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import Button, { type BtnType } from '@/components/common/Button'
import { createStyle } from '@/utils/tools'
import { type BoardItem } from '@/store/leaderboard/state'

export interface ListItemProps {
  item: BoardItem
  index: number
  longPressIndex: number
  activeId: string
  onShowMenu: (id: string, name: string, index: number, position: { x: number, y: number, w: number, h: number }) => void
  onBoundChange: (item: BoardItem) => void
}

export default ({ item, activeId, index, longPressIndex, onBoundChange, onShowMenu }: ListItemProps) => {
  const theme = useTheme()
  const buttonRef = useRef<BtnType>(null)

  const setPosition = useCallback(() => {
    if (buttonRef.current?.measure) {
      buttonRef.current.measure((fx, fy, width, height, px, py) => {
        onShowMenu(item.id, item.name, index, { x: Math.ceil(px), y: Math.ceil(py), w: Math.ceil(width), h: Math.ceil(height) })
      })
    }
  }, [index, item, onShowMenu])

  const active = activeId == item.id
  const activeBg = theme.isDark ? 'rgba(255, 255, 255, 0.10)' : theme['c-primary-background']

  return (
    <Button
      ref={buttonRef}
      style={[
        styles.button,
        {
          backgroundColor: index == longPressIndex
            ? theme['c-button-background-active']
            : active
              ? activeBg
              : 'transparent',
        },
      ]}
      key={item.id}
      onLongPress={setPosition}
      onPress={() => { onBoundChange(item) }}
    >
      {active ? <View style={[styles.indicator, { backgroundColor: theme['c-primary-font-active'] }]} /> : null}
      <Text
        style={[styles.listName, active && styles.activeName]}
        size={14}
        textBreakStrategy="simple"
        color={active ? theme['c-primary-font-active'] : theme['c-font']}
        numberOfLines={1}
      >
        {item.name}
      </Text>
    </Button>
  )
}

const styles = createStyle({
  button: {
    marginHorizontal: 8,
    marginVertical: 2,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
  },
  indicator: {
    width: 3,
    height: 16,
    borderRadius: 2,
    marginRight: 8,
  },
  listName: {
    flex: 1,
  },
  activeName: {
    fontWeight: '600',
  },
})
