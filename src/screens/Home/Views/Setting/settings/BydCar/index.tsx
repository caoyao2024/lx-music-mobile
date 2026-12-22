import { memo, useState } from 'react'
import { View } from 'react-native'

import Section from '../../components/Section'
import SubTitle from '../../components/SubTitle'
import CheckBoxItem from '../../components/CheckBoxItem'
import Button from '../../components/Button'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { createStyle, toast } from '@/utils/tools'
import { reportVoiceState, reregisterVoice } from '@/utils/nativeModules/voice'
import { showRemoteLyric } from '@/core/desktopLyric'
import { updateNowPlayingTitles } from '@/plugins/player/utils'
import playerState from '@/store/player/state'
import {
  getAmbientLightLux,
  getLowBeamState,
  openBydSettingsPage,
  type BydSettingsTarget,
} from '@/utils/nativeModules/utils'

export default memo(() => {
  const theme = useTheme()
  const voiceEnable = useSettingValue('byd.voiceControl.enable')
  const voiceTipEnable = useSettingValue('byd.voiceControl.showTip')
  const clusterLyricEnable = useSettingValue('player.isShowBluetoothLyric')
  const clusterFullLyricEnable = useSettingValue('player.isShowBluetoothFullLyric')
  const lowBeamEnable = useSettingValue('byd.lowBeamTheme.enable')
  const isAudioOffload = useSettingValue('player.isEnableAudioOffload')

  const [beamStatusText, setBeamStatusText] = useState('')

  const handleToggleVoice = (enable: boolean) => {
    updateSetting({ 'byd.voiceControl.enable': enable })
    toast(enable ? '已开启小迪语音点歌指令接收' : '已关闭小迪语音点歌（方向盘控制与默认播放器注册仍保持生效）')
  }

  const handleToggleVoiceTip = (enable: boolean) => {
    updateSetting({ 'byd.voiceControl.showTip': enable })
  }

  const handleReregisterVoice = () => {
    reregisterVoice()
    if (playerState.musicInfo.name) {
      reportVoiceState(playerState.isPlay, playerState.musicInfo.name, playerState.musicInfo.singer ?? '')
    }
    toast('已向比亚迪车机重新注册默认音乐播放器、语音与方向盘控制服务')
  }

  const handleToggleClusterLyric = (enable: boolean) => {
    updateSetting({ 'player.isShowBluetoothLyric': enable })
    void showRemoteLyric(enable)
    if (!enable && playerState.musicInfo.id) {
      void updateNowPlayingTitles({
        title: playerState.musicInfo.name,
        artist: playerState.musicInfo.singer ?? '',
        album: playerState.musicInfo.album ?? '',
      })
    }
    toast(enable ? '已开启仪表盘实时单行歌词推送' : '已关闭仪表盘实时单行歌词推送')
  }

  const handleToggleClusterFullLyric = (enable: boolean) => {
    updateSetting({ 'player.isShowBluetoothFullLyric': enable })
    if (enable && playerState.musicInfo.lrc) {
      void updateNowPlayingTitles({
        lyric: playerState.musicInfo.lrc,
      })
    }
    toast(enable ? '已开启仪表盘完整 LRC 歌词推送' : '已关闭仪表盘完整 LRC 歌词推送')
  }

  const handleToggleLowBeam = (enable: boolean) => {
    updateSetting({ 'byd.lowBeamTheme.enable': enable })
  }

  const handleCheckLowBeam = async() => {
    const [beam, lux] = await Promise.all([getLowBeamState(), getAmbientLightLux()])
    const beamDesc = beam.available
      ? (beam.state === 'on' ? '近光灯已开启（夜间深色）' : beam.state === 'off' ? '近光灯已关闭（日间浅色）' : `原始值=${beam.raw}`)
      : '未检测到比亚迪近光灯接口（将自动回退系统深浅色/环境光）'
    const luxDesc = lux >= 0 ? ` | 环境光 ${lux.toFixed(0)} lux` : ''
    const msg = `${beamDesc}${luxDesc}`
    setBeamStatusText(msg)
    toast(msg, 'long')
  }

  const handleOpenBydSettings = async(target: BydSettingsTarget, label: string) => {
    const ok = await openBydSettingsPage(target)
    if (!ok) {
      toast(`未能打开${label}，请在车机设置中手动开启`)
    }
  }

  return (
    <Section title="比亚迪车机适配">
      <SubTitle title="默认播放器 / 方向盘控制 & 小迪语音（包名伪装 com.netease.cloudmusic.iot）">
        <Text style={styles.tipText} size={13} color={theme['c-font-label']}>
          默认播放器注册、播放状态上报、方向盘上一曲/下一曲/播放暂停接管与小迪语音点歌均已默认开启。如小迪未立即识别，可点击下方按钮重新注册，或在车机默认音乐设置中选择「洛雪音乐 / 网易云音乐」。
        </Text>
        <CheckBoxItem
          check={voiceEnable}
          onChange={handleToggleVoice}
          label="开启小迪语音点歌指令接收（默认开启）"
          helpDesc="开启后可响应「你好小迪，播放xxx / 播放我喜欢的音乐 / 下一首 / 暂停」等语音指令；关闭后不影响方向盘切歌。"
        />
        <CheckBoxItem
          check={voiceTipEnable}
          onChange={handleToggleVoiceTip}
          label="收到小迪语音 / 车机播控指令时弹出提示"
        />
        <View style={styles.btnRow}>
          <Button onPress={handleReregisterVoice}>立即向比亚迪重新注册播放器</Button>
        </View>
      </SubTitle>

      <SubTitle title="仪表盘 / 蓝牙歌词推送（MediaSession）">
        <CheckBoxItem
          check={clusterLyricEnable}
          onChange={handleToggleClusterLyric}
          label="开启仪表盘实时单行歌词（默认开启）"
          helpDesc="通过车机 MediaSession 实时推送当前播放行歌词至仪表盘及多媒体卡片。"
        />
        <CheckBoxItem
          check={clusterFullLyricEnable}
          onChange={handleToggleClusterFullLyric}
          label="推送完整 LRC 歌词（供支持完整歌词的仪表盘/中控使用）"
        />
      </SubTitle>

      <SubTitle title="近光灯自动日夜主题">
        <CheckBoxItem
          check={lowBeamEnable}
          onChange={handleToggleLowBeam}
          label="联动车机近光灯/环境光自动切换深浅色主题"
          helpDesc="开近光灯或进入隧道自动切换暗黑主题，关闭近光灯自动恢复日间主题；非比亚迪设备自动回退系统深浅色。"
        />
        <View style={styles.btnRow}>
          <Button onPress={() => { void handleCheckLowBeam() }}>检测当前灯光状态</Button>
        </View>
        {beamStatusText ? (
          <Text style={styles.tipText} size={13} color={theme['c-font-label']}>{beamStatusText}</Text>
        ) : null}
      </SubTitle>

      <SubTitle title="原车「音乐律动」氛围灯联动">
        <Text style={styles.tipText} size={13} color={theme['c-font-label']}>
          {isAudioOffload
            ? '当前已开启「音频卸载」，可能导致原车氛围灯无法采集音频节拍，建议关闭。'
            : '当前已启用标准媒体 PCM 管线（USAGE_MEDIA + 音频卸载关闭）。在车机「车辆设置 → 灯光 → 氛围灯」中开启音乐律动即可随歌跳动。'}
        </Text>
        {isAudioOffload ? (
          <View style={styles.btnRow}>
            <Button onPress={() => {
              updateSetting({ 'player.isEnableAudioOffload': false })
              toast('已关闭音频卸载，重启播放后生效')
            }}>一键关闭音频卸载</Button>
          </View>
        ) : null}
      </SubTitle>

      <SubTitle title="比亚迪车机权限快捷跳转（兼容 com.byd.carsettings）">
        <Text style={styles.tipText} size={13} color={theme['c-font-label']}>
          针对比亚迪裁剪原生设置页的问题，已自动直达车机对应权限页面，避免弹出不支持提示：
        </Text>
        <View style={styles.presetWrap}>
          <View style={styles.presetItem}>
            <Button onPress={() => { void handleOpenBydSettings('overlay', '悬浮窗权限') }}>悬浮窗权限（歌词）</Button>
          </View>
          <View style={styles.presetItem}>
            <Button onPress={() => { void handleOpenBydSettings('notification', '通知权限') }}>通知权限</Button>
          </View>
          <View style={styles.presetItem}>
            <Button onPress={() => { void handleOpenBydSettings('battery', '后台保活设置') }}>电池优化 / 保活</Button>
          </View>
          <View style={styles.presetItem}>
            <Button onPress={() => { void handleOpenBydSettings('details', '应用详情页') }}>应用详情页</Button>
          </View>
        </View>
      </SubTitle>
    </Section>
  )
})

const styles = createStyle({
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    paddingLeft: 25,
  },
  tipText: {
    marginTop: 6,
    marginBottom: 4,
    paddingLeft: 25,
    lineHeight: 20,
  },
  presetWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    paddingLeft: 25,
  },
  presetItem: {
    marginRight: 8,
    marginBottom: 8,
  },
})
