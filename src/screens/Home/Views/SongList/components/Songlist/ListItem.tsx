import { memo } from 'react'
import { View, Platform, TouchableOpacity } from 'react-native'
import { createStyle } from '@/utils/tools'
import { type ListInfoItem } from '@/store/songlist/state'
import Text from '@/components/common/Text'
import { IonIcon } from '@/components/common/Icon'
import { scaleSizeW } from '@/utils/pixelRatio'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useTheme } from '@/store/theme/hook'
import Image from '@/components/common/Image'

const gap = scaleSizeW(16)

export default memo(({ item, index, width, showSource, onPress }: {
  item: ListInfoItem
  index: number
  showSource: boolean
  width: number
  onPress: (item: ListInfoItem, index: number) => void
}) => {
  const theme = useTheme()
  const itemWidth = width - gap
  const handlePress = () => {
    onPress(item, index)
  }

  const cardBorder = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.07)'

  return (
    item.source
      ? (
          <TouchableOpacity activeOpacity={0.75} onPress={handlePress} style={[styles.listItem, { width: itemWidth }]}>
            <View style={[styles.listItemImg, { backgroundColor: theme['c-content-background'], borderColor: cardBorder }]}>
              <Image
                url={item.img}
                nativeID={`${NAV_SHEAR_NATIVE_IDS.songlistDetail_pic}_from_${item.id}`}
                style={{ width: itemWidth, height: itemWidth, borderRadius: 14 }}
              />
              {showSource ? (
                <View style={styles.sourceBadge}>
                  <Text style={styles.badgeText} size={10} color="#FFFFFF">{item.source.toUpperCase()}</Text>
                </View>
              ) : null}
              {item.play_count ? (
                <View style={styles.playCountBadge}>
                  <IonIcon name="headset-outline" size={11} color="#FFFFFF" style={styles.playCountIcon} />
                  <Text style={styles.badgeText} size={10} color="#FFFFFF">{item.play_count}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.listItemTitle} size={13} color={theme['c-font']} numberOfLines={2}>
              {item.name}
            </Text>
          </TouchableOpacity>
        )
      : <View style={[styles.listItem, { width: itemWidth }]} />
  )
})

const styles = createStyle({
  listItem: {
    margin: 8,
  },
  listItemImg: {
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.18,
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  sourceBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
  },
  playCountBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
  },
  playCountIcon: {
    marginRight: 3,
  },
  badgeText: {
    fontWeight: '600',
  },
  listItemTitle: {
    fontWeight: '500',
    lineHeight: 18,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
})
