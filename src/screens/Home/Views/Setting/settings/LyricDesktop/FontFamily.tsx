import { memo, useMemo } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { useSettingValue } from '@/store/setting/hook'
import { setDesktopLyricFontFamily } from '@/core/desktopLyric'
import { createStyle } from '@/utils/tools'
import { updateSetting } from '@/core/common'

type FONT_TYPE = LX.AppSetting['desktopLyric.style.fontFamily']

const FONT_LIST: ReadonlyArray<{ id: FONT_TYPE, label: string }> = [
  { id: 'harmony', label: 'HarmonyOS Sans（推荐）' },
  { id: 'serif', label: '优雅衬线体' },
  { id: 'system', label: '系统默认粗体' },
]

const Item = ({ id, label, active, onSelect }: {
  id: FONT_TYPE
  label: string
  active: boolean
  onSelect: (id: FONT_TYPE) => void
}) => {
  return <CheckBox marginBottom={3} check={active} label={label} onChange={() => { onSelect(id) }} need />
}

export default memo(() => {
  const fontFamily = useSettingValue('desktopLyric.style.fontFamily')

  const handleSelect = useMemo(() => (id: FONT_TYPE) => {
    void setDesktopLyricFontFamily(id).then(() => {
      updateSetting({ 'desktopLyric.style.fontFamily': id })
    })
  }, [])

  return (
    <SubTitle title="悬浮歌词字体">
      <View style={styles.list}>
        {FONT_LIST.map(item => (
          <Item
            key={item.id}
            id={item.id}
            label={item.label}
            active={fontFamily === item.id}
            onSelect={handleSelect}
          />
        ))}
      </View>
    </SubTitle>
  )
})

const styles = createStyle({
  list: {
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
})
