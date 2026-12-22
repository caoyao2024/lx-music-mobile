import { memo } from 'react'
import { View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'
import { createStyle } from '@/utils/tools'
import CheckBoxItem from '../../components/CheckBoxItem'
import { updateSetting } from '@/core/common'

export default memo(() => {
  const hideInForeground = useSettingValue('desktopLyric.hideInForeground')
  const setHideInForeground = (enable: boolean) => {
    updateSetting({ 'desktopLyric.hideInForeground': enable })
  }

  return (
    <View style={styles.content}>
      <CheckBoxItem
        check={hideInForeground}
        onChange={setHideInForeground}
        label="应用前台时自动隐藏（切至桌面或其他应用时显示）"
        helpDesc="开启后，在洛雪音乐界面内自动隐藏悬浮歌词；切换到车机桌面、导航或其他应用时自动显示。需要拖动调整歌词位置时可暂时关闭此开关。"
      />
    </View>
  )
})

const styles = createStyle({
  content: {
    marginTop: 5,
  },
})
