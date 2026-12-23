import { memo, useMemo } from 'react'
import { TouchableOpacity, View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'
import { setDesktopLyricToggleAnimaStyle } from '@/core/desktopLyric'
import { createStyle } from '@/utils/tools'
import { updateSetting } from '@/core/common'

type ANIMA_STYLE = LX.AppSetting['desktopLyric.toggleAnimaStyle']

const ANIMA_LIST: ReadonlyArray<{ id: ANIMA_STYLE, label: string, tag: string, desc: string }> = [
  {
    id: 'spring_up',
    label: '苹果弹簧上浮',
    tag: '推荐',
    desc: '仿 Apple Music / 椒盐音乐：旧句轻盈微缩上隐，新句从下方顺滑弹入聚焦。',
  },
  {
    id: 'blur_fade',
    label: '柔焦景深呼吸',
    tag: 'GPU 景深',
    desc: '仿 Apple Music / 鸿蒙景深歌词：失焦柔化散去、清晰对焦浮现，柔和不晃眼。',
  },
  {
    id: 'flip_3d',
    label: '3D 滚筒翻页',
    tag: '座舱立体',
    desc: '车载仪表立体滚轮风格：旧句向上后仰翻出，新句从下方立体滚入回正。',
  },
  {
    id: 'wipe_reveal',
    label: '丝滑扫光揭幕',
    tag: '卡拉OK',
    desc: '仿 QQ 音乐 / 网易云扫字切入：新句带柔边羽化从左向右自然揭幕展开。',
  },
  {
    id: 'zoom_pop',
    label: '动感缩放聚焦',
    tag: '节奏感',
    desc: '仿 Spotify / 汽水音乐：旧句柔和退远，新句微弹性放大聚焦呈现。',
  },
  {
    id: 'slide_horizontal',
    label: '横滑流光切入',
    tag: '宽屏适配',
    desc: '仿状态栏横移歌词：旧句向左轻滑隐去，新句从右侧顺滑切入，适合宽屏条状歌词。',
  },
  {
    id: 'none',
    label: '关闭动画',
    tag: '即时切换',
    desc: '无过渡动效，歌词到点直接瞬切。',
  },
]

export default memo(() => {
  const theme = useTheme()
  const animaStyle = useSettingValue('desktopLyric.toggleAnimaStyle')

  const activeItem = useMemo(
    () => ANIMA_LIST.find(item => item.id === animaStyle) ?? ANIMA_LIST[0],
    [animaStyle],
  )

  const handleSelect = (id: ANIMA_STYLE) => {
    void setDesktopLyricToggleAnimaStyle(id).then(() => {
      updateSetting({
        'desktopLyric.toggleAnimaStyle': id,
        'desktopLyric.showToggleAnima': id !== 'none',
      })
    })
  }

  return (
    <SubTitle title="歌词切换动效">
      <View style={styles.grid}>
        {ANIMA_LIST.map(item => {
          const active = activeItem.id === item.id
          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.75}
              onPress={() => { handleSelect(item.id) }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme['c-primary-background-active'] : theme['c-primary-light-900-alpha-700'],
                  borderColor: active ? theme['c-primary'] : theme['c-border-background'],
                },
              ]}
            >
              <Text
                size={14}
                style={active ? styles.chipTitleActive : styles.chipTitle}
                color={active ? theme['c-primary-font'] : theme['c-font']}
              >
                {item.label}
              </Text>
              <Text
                size={11}
                style={styles.chipTag}
                color={active ? theme['c-primary-font'] : theme['c-font-label']}
              >
                {item.tag}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>
      <Text style={styles.desc} size={12.5} color={theme['c-font-label']}>
        {activeItem.desc}
      </Text>
    </SubTitle>
  )
})

const styles = createStyle({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 10,
    marginBottom: 10,
  },
  chipTitle: {
    fontWeight: '500',
  },
  chipTitleActive: {
    fontWeight: '700',
  },
  chipTag: {
    marginLeft: 6,
    opacity: 0.85,
  },
  desc: {
    marginTop: 2,
    lineHeight: 19,
  },
})
