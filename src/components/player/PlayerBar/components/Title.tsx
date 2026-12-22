import { TouchableOpacity, View } from 'react-native'
import { navigations } from '@/navigation'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { useTheme } from '@/store/theme/hook'
import commonState from '@/store/common/state'
import playerState from '@/store/player/state'
import Text from '@/components/common/Text'
import { LIST_IDS } from '@/config/constant'
import { createStyle } from '@/utils/tools'


export default ({ isHome }: { isHome: boolean }) => {
  const musicInfo = usePlayerMusicInfo()
  const theme = useTheme()

  const handlePress = () => {
    if (!musicInfo.id) return
    navigations.pushPlayDetailScreen(commonState.componentIds.home!)
  }

  const handleLongPress = () => {
    if (!isHome) return
    const listId = playerState.playMusicInfo.listId
    if (!listId || listId == LIST_IDS.DOWNLOAD) return
    global.app_event.jumpListPosition()
  }

  return (
    <TouchableOpacity style={styles.container} onLongPress={handleLongPress} onPress={handlePress} activeOpacity={0.75}>
      <View style={styles.row}>
        <Text style={styles.name} size={15} color={theme['c-font']} numberOfLines={1}>
          {musicInfo.id ? musicInfo.name : '洛雪音乐'}
        </Text>
        {musicInfo.id && musicInfo.singer ? (
          <Text style={styles.singer} size={12} color={theme['c-font-label']} numberOfLines={1}>
            · {musicInfo.singer}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  )
}

const styles = createStyle({
  container: {
    width: '100%',
    paddingBottom: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  name: {
    fontWeight: '600',
    flexShrink: 1,
  },
  singer: {
    marginLeft: 6,
    flexShrink: 2,
  },
})
