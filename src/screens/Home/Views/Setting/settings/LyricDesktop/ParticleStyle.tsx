import { memo, useMemo } from 'react'
import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import { useSettingValue } from '@/store/setting/hook'
import { setDesktopLyricParticleStyle } from '@/core/desktopLyric'
import { createStyle } from '@/utils/tools'
import { updateSetting } from '@/core/common'

type STYLE_TYPE = LX.AppSetting['desktopLyric.particleStyle']

const STYLE_LIST: ReadonlyArray<{ id: STYLE_TYPE, label: string }> = [
  { id: 'converge', label: '粒子汇聚（散乱聚拢成字）' },
  { id: 'morph', label: '粒子替换（上句变下句）' },
]

const Item = ({ id, label, active, onSelect }: {
  id: STYLE_TYPE
  label: string
  active: boolean
  onSelect: (id: STYLE_TYPE) => void
}) => {
  return <CheckBox marginBottom={3} check={active} label={label} onChange={() => { onSelect(id) }} need />
}

export default memo(() => {
  const isParticleEffect = useSettingValue('desktopLyric.particleEffect')
  const style = useSettingValue('desktopLyric.particleStyle')

  const handleSelect = useMemo(() => (id: STYLE_TYPE) => {
    void setDesktopLyricParticleStyle(id).then(() => {
      updateSetting({ 'desktopLyric.particleStyle': id })
    })
  }, [])

  if (!isParticleEffect) return null

  return (
    <SubTitle title="粒子动效模式">
      <View style={styles.list}>
        {STYLE_LIST.map(item => (
          <Item
            key={item.id}
            id={item.id}
            label={item.label}
            active={style === item.id}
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
