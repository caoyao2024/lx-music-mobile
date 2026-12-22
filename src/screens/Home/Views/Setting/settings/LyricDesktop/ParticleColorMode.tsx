import { memo, useMemo } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { useSettingValue } from '@/store/setting/hook'
import { setDesktopLyricParticleColorMode } from '@/core/desktopLyric'
import { createStyle } from '@/utils/tools'
import { updateSetting } from '@/core/common'

type MODE_TYPE = LX.AppSetting['desktopLyric.particleColorMode']

const MODE_LIST: ReadonlyArray<{ id: MODE_TYPE, label: string }> = [
  { id: 'theme', label: '跟随歌词颜色' },
  { id: 'colorful', label: '多彩流光' },
]

const Item = ({ id, label, active, onSelect }: {
  id: MODE_TYPE
  label: string
  active: boolean
  onSelect: (id: MODE_TYPE) => void
}) => {
  return <CheckBox marginBottom={3} check={active} label={label} onChange={() => { onSelect(id) }} need />
}

export default memo(() => {
  const isParticleEffect = useSettingValue('desktopLyric.particleEffect')
  const mode = useSettingValue('desktopLyric.particleColorMode')

  const handleSelect = useMemo(() => (id: MODE_TYPE) => {
    void setDesktopLyricParticleColorMode(id).then(() => {
      updateSetting({ 'desktopLyric.particleColorMode': id })
    })
  }, [])

  if (!isParticleEffect) return null

  return (
    <SubTitle title="粒子配色模式">
      <View style={styles.list}>
        {MODE_LIST.map(item => (
          <Item
            key={item.id}
            id={item.id}
            label={item.label}
            active={mode === item.id}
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
