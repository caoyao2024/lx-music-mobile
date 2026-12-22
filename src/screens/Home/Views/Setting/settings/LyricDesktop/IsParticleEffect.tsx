import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'
import { createStyle } from '@/utils/tools'
import CheckBoxItem from '../../components/CheckBoxItem'
import { setDesktopLyricParticleEffect } from '@/core/desktopLyric'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const isParticleEffect = useSettingValue('desktopLyric.particleEffect')
  const setParticleEffect = (enable: boolean) => {
    void setDesktopLyricParticleEffect(enable).then(() => {
      updateSetting({ 'desktopLyric.particleEffect': enable })
    })
  }

  return (
    <View style={styles.content}>
      <CheckBoxItem
        check={isParticleEffect}
        onChange={setParticleEffect}
        label="启用悬浮歌词文本粒子效果"
        helpDesc="切句时采用原生 Canvas 字形采样实现平滑自然粒子汇聚过渡，切完即停零空闲耗电；支持在下方切换跟随主题色或多彩流光配色。"
      />
    </View>
  )
})

const styles = createStyle({
  content: {
    marginTop: 5,
  },
})
