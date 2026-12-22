import { memo } from 'react'
import { StyleSheet, View, TouchableOpacity } from 'react-native'
import { updateSetting } from '@/core/common'
import { setDesktopLyricColor } from '@/core/desktopLyric'
import { useI18n } from '@/lang'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import Text from '@/components/common/Text'
import SubTitle from '../../components/SubTitle'

interface DuoTheme {
  id: string
  name: string
  played: string   // 当前播放行（主行）
  unplay: string   // 下一句 / 翻译行（副行双拼色）
  shadow: string
}

const DUO_THEMES: readonly DuoTheme[] = [
  { id: 'emerald_cyan', name: '翠绿×冰青', played: '#00F076', unplay: '#5CE1E6', shadow: 'rgba(0,0,0,0.88)' },
  { id: 'yellow_amber', name: '明黄×暖橙', played: '#FFE600', unplay: '#FF9F43', shadow: 'rgba(0,0,0,0.88)' },
  { id: 'sky_violet', name: '天蓝×丁香', played: '#29B6FF', unplay: '#C084FC', shadow: 'rgba(0,0,0,0.88)' },
  { id: 'crimson_gold', name: '珊瑚×鎏金', played: '#FF476F', unplay: '#FFD166', shadow: 'rgba(0,0,0,0.88)' },
  { id: 'sakura_aqua', name: '樱粉×天青', played: '#FF7EB3', unplay: '#67E8F9', shadow: 'rgba(0,0,0,0.88)' },
  { id: 'aurora_cyan', name: '极光×荧青', played: '#C77DFF', unplay: '#48CAE4', shadow: 'rgba(0,0,0,0.88)' },
  { id: 'sunset_lemon', name: '落日×柠黄', played: '#FF7A00', unplay: '#FFE066', shadow: 'rgba(0,0,0,0.88)' },
  { id: 'white_gold', name: '纯白×暖金', played: '#FFFFFF', unplay: '#FFD166', shadow: 'rgba(0,0,0,0.90)' },
  { id: 'ink_cobalt', name: '墨黑×宝蓝', played: '#111827', unplay: '#1D4ED8', shadow: 'rgba(255,255,255,0.92)' },
]

const ThemeItem = ({ item, active, activeBorderColor, labelColor, onSelect }: {
  item: DuoTheme
  active: boolean
  activeBorderColor: string
  labelColor: string
  onSelect: (theme: DuoTheme) => void
}) => {
  return (
    <TouchableOpacity
      style={styles.item}
      activeOpacity={0.65}
      onPress={() => { onSelect(item) }}
    >
      <View style={{
        ...styles.swatchFrame,
        borderColor: active ? activeBorderColor : 'rgba(128,128,128,0.28)',
        borderWidth: active ? 2 : 1,
      }}>
        <View style={{ ...styles.halfTop, backgroundColor: item.played }} />
        <View style={{ ...styles.halfBottom, backgroundColor: item.unplay }} />
      </View>
      <Text size={11} color={active ? activeBorderColor : labelColor} numberOfLines={1} style={styles.label}>
        {item.name}
      </Text>
    </TouchableOpacity>
  )
}

export default memo(() => {
  const t = useI18n()
  const appTheme = useTheme()
  const playedColor = useSettingValue('desktopLyric.style.lyricPlayedColor')
  const unplayColor = useSettingValue('desktopLyric.style.lyricUnplayColor')

  const setThemeDesktopLyric = (item: DuoTheme) => {
    void setDesktopLyricColor(item.unplay, item.played, item.shadow).then(() => {
      updateSetting({
        'desktopLyric.style.lyricUnplayColor': item.unplay,
        'desktopLyric.style.lyricPlayedColor': item.played,
        'desktopLyric.style.lyricShadowColor': item.shadow,
      })
    })
  }

  return (
    <SubTitle title={`${t('setting_lyric_desktop_theme')}（当前行 / 下一句双拼色）`}>
      <View style={styles.previewBox}>
        <Text size={15} style={{ fontWeight: 'bold' }} color={playedColor} numberOfLines={1}>
          当前播放歌词 · 清晰高亮主色
        </Text>
        <Text size={13} style={{ fontWeight: 'bold', marginTop: 3 }} color={unplayColor} numberOfLines={1}>
          下一句预告歌词 · 双拼高对比副色
        </Text>
      </View>
      <View style={styles.list}>
        {DUO_THEMES.map(item => {
          const active = playedColor?.toLowerCase() === item.played.toLowerCase() &&
            unplayColor?.toLowerCase() === item.unplay.toLowerCase()
          return (
            <ThemeItem
              key={item.id}
              item={item}
              active={active}
              activeBorderColor={appTheme['c-primary-font']}
              labelColor={appTheme['c-font-label']}
              onSelect={setThemeDesktopLyric}
            />
          )
        })}
      </View>
    </SubTitle>
  )
})

const styles = StyleSheet.create({
  previewBox: {
    backgroundColor: 'rgba(12, 14, 18, 0.72)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
    maxWidth: 360,
  },
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  item: {
    marginRight: 12,
    marginTop: 6,
    marginBottom: 4,
    alignItems: 'center',
    width: 64,
  },
  swatchFrame: {
    width: 44,
    height: 30,
    borderRadius: 6,
    overflow: 'hidden',
    elevation: 1,
  },
  halfTop: {
    flex: 1,
    width: '100%',
  },
  halfBottom: {
    flex: 1,
    width: '100%',
  },
  label: {
    marginTop: 4,
    textAlign: 'center',
  },
})
