import { memo } from 'react'
import { TouchableOpacity, View } from 'react-native'

import { createStyle } from '@/utils/tools'
import { pop } from '@/navigation'
import { useTheme } from '@/store/theme/hook'
import commonState from '@/store/common/state'
import Text from '@/components/common/Text'
import { IonIcon } from '@/components/common/Icon'
import { handleCollect, handlePlay } from './listAction'
import songlistState from '@/store/songlist/state'
import { useI18n } from '@/lang'
import { useListInfo } from './state'

export default memo(() => {
  const theme = useTheme()
  const t = useI18n()
  const info = useListInfo()

  const back = () => {
    void pop(commonState.componentIds.songlistDetail!)
  }

  const handlePlayAll = () => {
    if (!songlistState.listDetailInfo.info.name) return
    void handlePlay(info.id, info.source, songlistState.listDetailInfo.list)
  }

  const handleCollection = () => {
    if (!songlistState.listDetailInfo.info.name) return
    void handleCollect(info.id, info.source, songlistState.listDetailInfo.info.name || info.name)
  }

  const pillBg = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)'

  return (
    <View style={styles.container}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={handlePlayAll}
        style={[styles.pillBtn, { backgroundColor: theme['c-primary'] }]}
      >
        <IonIcon name="play" size={16} color="#FFFFFF" style={styles.icon} />
        <Text style={styles.primaryLabel} size={13} color="#FFFFFF">{t('play_all')}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={handleCollection}
        style={[styles.pillBtn, { backgroundColor: pillBg }]}
      >
        <IonIcon name="heart-outline" size={16} color={theme['c-font']} style={styles.icon} />
        <Text style={styles.label} size={13} color={theme['c-font']}>{t('collect_songlist')}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={back}
        style={[styles.pillBtn, { backgroundColor: pillBg }]}
      >
        <IonIcon name="arrow-back" size={16} color={theme['c-font']} style={styles.icon} />
        <Text style={styles.label} size={13} color={theme['c-font']}>{t('back')}</Text>
      </TouchableOpacity>
    </View>
  )
})

const styles = createStyle({
  container: {
    flexDirection: 'row',
    width: '100%',
    paddingHorizontal: 16,
    gap: 10,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  icon: {
    marginRight: 6,
  },
  primaryLabel: {
    fontWeight: '600',
  },
  label: {
    fontWeight: '500',
  },
})
