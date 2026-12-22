import { AppState } from 'react-native'
import { getAppearance, getIsSupportedAutoTheme, onAppearanceChange } from '@/utils/tools'
import { setShouldUseDarkColors, applyTheme } from '@/core/theme'
import { getTheme } from '@/theme/themes/index'
import settingState from '@/store/setting/state'
import themeState from '@/store/theme/state'
import StatusBar from '@/components/common/StatusBar'
import { getAmbientLightLux, getLowBeamState, getSystemColorScheme } from '@/utils/nativeModules/utils'

const refreshBydDayNightTheme = async() => {
  if (!settingState.setting['byd.lowBeamTheme.enable']) return
  let dark: boolean | null = null
  const beam = await getLowBeamState()
  if (beam.available) {
    if (beam.state === 'on') dark = true
    else if (beam.state === 'off') dark = false
  }
  if (dark == null) {
    const scheme = await getSystemColorScheme()
    if (scheme.system === 'dark' || scheme.activity === 'dark') dark = true
    else if (scheme.system === 'light' || scheme.activity === 'light') dark = false
  }
  if (dark == null) {
    const lux = await getAmbientLightLux()
    if (lux >= 0) {
      dark = lux < 45
    }
  }
  if (dark == null) return
  if (themeState.shouldUseDarkColors !== dark) {
    setShouldUseDarkColors(dark)
  }
  const nextTheme = await getTheme()
  if (nextTheme.id !== themeState.theme.id) {
    applyTheme(nextTheme)
  }
}

export default async(setting: LX.AppSetting) => {
  if (getIsSupportedAutoTheme()) {
    setShouldUseDarkColors(getAppearance() == 'dark')

    onAppearanceChange(color => {
      if (settingState.setting['byd.lowBeamTheme.enable']) {
        void refreshBydDayNightTheme()
        return
      }
      setShouldUseDarkColors((color ?? 'light') == 'dark')
      if (settingState.setting['common.isAutoTheme']) void getTheme().then(applyTheme)
    })
  }

  if (setting['byd.lowBeamTheme.enable']) {
    await refreshBydDayNightTheme()
  }

  applyTheme(await getTheme())

  global.state_event.on('themeUpdated', (theme) => {
    StatusBar.setBarStyle(theme.isDark ? 'light-content' : 'dark-content')
  })

  global.state_event.on('configUpdated', (keys) => {
    if (keys.includes('byd.lowBeamTheme.enable')) {
      if (settingState.setting['byd.lowBeamTheme.enable']) {
        void refreshBydDayNightTheme()
      } else {
        setShouldUseDarkColors(getAppearance() == 'dark')
        void getTheme().then(applyTheme)
      }
    }
  })

  // 前台每 3 秒检测一次比亚迪近光灯状态，进出隧道/开关大灯自动切换深浅色
  let appActive = AppState.currentState === 'active'
  AppState.addEventListener('change', (state) => {
    appActive = state === 'active'
    if (appActive && settingState.setting['byd.lowBeamTheme.enable']) {
      void refreshBydDayNightTheme()
    }
  })
  setInterval(() => {
    if (appActive && settingState.setting['byd.lowBeamTheme.enable']) {
      void refreshBydDayNightTheme()
    }
  }, 3000)
}
