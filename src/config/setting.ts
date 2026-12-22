import { DEFAULT_SETTING, storageDataPrefix, storageDataPrefixOld } from '@/config/constant'
import defaultSetting from '@/config/defaultSetting'
import { getData, removeData, saveData } from '@/plugins/storage'
import { migrateOldSetting, migrateSetting } from './migrateSetting'
import settingState from '@/store/setting/state'
import { migrateMetaData, migrateListData } from './migrate'
import { exitApp, tipDialog } from '@/utils/tools'
import { compareVer } from '@/utils'

// 业务相关工具方法


const primitiveType = ['string', 'boolean', 'number']
const checkPrimitiveType = (val: any): boolean => val === null || primitiveType.includes(typeof val)

const mergeSetting = (originSetting: LX.AppSetting, targetSetting?: Partial<LX.AppSetting> | null): {
  setting: LX.AppSetting
  updatedSettingKeys: Array<keyof LX.AppSetting>
  updatedSetting: Partial<LX.AppSetting>
} => {
  let originSettingCopy: LX.AppSetting = { ...originSetting }
  // const defaultVersion = targetSettingCopy.version
  const updatedSettingKeys: Array<keyof LX.AppSetting> = []
  const updatedSetting: Partial<LX.AppSetting> = {}

  if (targetSetting) {
    const originSettingKeys = Object.keys(originSettingCopy)
    const targetSettingKeys = Object.keys(targetSetting)

    if (originSettingKeys.length > targetSettingKeys.length) {
      for (const key of targetSettingKeys as Array<keyof LX.AppSetting>) {
        const targetValue: any = targetSetting[key]
        const isPrimitive = checkPrimitiveType(targetValue)
        // if (checkPrimitiveType(value)) {
        if (!isPrimitive || targetValue == originSettingCopy[key] || originSettingCopy[key] === undefined) continue
        updatedSettingKeys.push(key)
        updatedSetting[key] = targetValue
        // @ts-expect-error
        originSettingCopy[key] = targetValue
        // } else {
        //   if (!isPrimitive && currentValue != undefined) handleMergeSetting(value, currentValue)
        // }
      }
    } else {
      for (const key of originSettingKeys as Array<keyof LX.AppSetting>) {
        const targetValue: any = targetSetting[key]
        const isPrimitive = checkPrimitiveType(targetValue)
        // if (checkPrimitiveType(value)) {
        if (!isPrimitive || targetValue == originSettingCopy[key]) continue
        updatedSettingKeys.push(key)
        updatedSetting[key] = targetValue
        // @ts-expect-error
        originSettingCopy[key] = targetValue
        // } else {
        //   if (!isPrimitive && currentValue != undefined) handleMergeSetting(value, currentValue)
        // }
      }
    }
  }

  return {
    setting: originSettingCopy,
    updatedSettingKeys,
    updatedSetting,
  }
}
export const updateSetting = (setting?: Partial<LX.AppSetting> | null, isInit: boolean = false) => {
  let originSetting: LX.AppSetting
  if (isInit) {
    originSetting = { ...defaultSetting }
  } else originSetting = settingState.setting

  const result = mergeSetting(originSetting, setting)

  result.setting.version = defaultSetting.version

  return result
}

export const initSetting = async() => {
  let setting: Partial<LX.AppSetting> | null = await getData(storageDataPrefix.setting)
  const rawVersion = setting?.version


  // try migrate setting before v1
  if (setting) {
    setting = migrateSetting(setting)
  } else {
    const config = await getData<{ setting?: any }>(storageDataPrefixOld.setting)
    if (config != null) {
      setting = migrateOldSetting(config)
      try {
        await migrateListData()
        await migrateMetaData()
      } catch (err: any) {
        void tipDialog({
          title: '数据迁移失败 (Failed to migrate data)',
          message: `请截图并在 GitHub 反馈。为了防止数据丢失，应用将停止运行。错误信息：\n${(err.stack ?? err.message) as string}`,
          btnText: 'Exit',
          bgClose: false,
        }).then(() => {
          exitApp()
        })
        throw err
      }
      await removeData(storageDataPrefixOld.setting)
    }
  }

  const updatedSetting = updateSetting(setting, true)
  // 旧版得意黑字体平滑迁移为 HarmonyOS Sans
  if ((updatedSetting.setting['desktopLyric.style.fontFamily'] as string) === 'smiley') {
    updatedSetting.setting['desktopLyric.style.fontFamily'] = 'harmony'
  }
  // 从旧版升级到 2.5 时，一次性修正旧默认 128k/320k 音质 -> flac24bit，并切换默认乐源到小枸音乐 (kg)
  if (rawVersion && compareVer(rawVersion, '2.5') < 0) {
    if (
      updatedSetting.setting['player.playQuality'] === '128k' ||
      updatedSetting.setting['player.playQuality'] === '320k'
    ) {
      updatedSetting.setting['player.playQuality'] = 'flac24bit'
    }
    if (updatedSetting.setting['player.togglePlayMethod'] === 'listLoop') {
      updatedSetting.setting['player.togglePlayMethod'] = 'random'
    }
    updatedSetting.setting['player.isShowBluetoothLyric'] = true
    updatedSetting.setting['player.isShowBluetoothFullLyric'] = true
    updatedSetting.setting['player.isAutoSwitchApiSource'] = true
    await Promise.all([
      saveData(storageDataPrefix.searchSetting, { ...DEFAULT_SETTING.search }),
      saveData(storageDataPrefix.songListSetting, { ...DEFAULT_SETTING.songList }),
      saveData(storageDataPrefix.leaderboardSetting, { ...DEFAULT_SETTING.leaderboard }),
    ])
  }
  // 自动将旧版默认的纯白副行色升级为高对比双拼副色，避免覆盖安装后下一句仍发白不清
  if (
    updatedSetting.setting['desktopLyric.style.lyricUnplayColor'] === 'rgba(255, 255, 255, 1)'
  ) {
    const played = updatedSetting.setting['desktopLyric.style.lyricPlayedColor']?.toLowerCase() ?? ''
    if (played === '#ffffff' || played === 'rgba(255, 255, 255, 1)') {
      updatedSetting.setting['desktopLyric.style.lyricUnplayColor'] = '#FFD166'
    } else if (played === '#000000') {
      updatedSetting.setting['desktopLyric.style.lyricUnplayColor'] = '#1D4ED8'
    } else {
      updatedSetting.setting['desktopLyric.style.lyricUnplayColor'] = defaultSetting['desktopLyric.style.lyricUnplayColor']
    }
    updatedSetting.setting['desktopLyric.style.lyricShadowColor'] = defaultSetting['desktopLyric.style.lyricShadowColor']
  }
  void saveData(storageDataPrefix.setting, updatedSetting.setting)

  return updatedSetting
}
