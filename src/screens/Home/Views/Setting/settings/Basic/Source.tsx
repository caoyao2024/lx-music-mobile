import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { View } from 'react-native'

import SubTitle from '../../components/SubTitle'
import CheckBox from '@/components/common/CheckBox'
import CheckBoxItem from '../../components/CheckBoxItem'
import { createStyle, toast } from '@/utils/tools'
import { setApiSource } from '@/core/apiSource'
import { updateSetting } from '@/core/common'
import {
  getSourceProbeResult,
  isRunningSourceSpeedTest,
  runUserApiSpeedTest,
  subscribeSourceProbe,
} from '@/core/autoSwitchSource'
import { useI18n } from '@/lang'
import apiSourceInfo from '@/utils/musicSdk/api-source-info'
import { useSettingValue } from '@/store/setting/hook'
import { useStatus, useUserApiList } from '@/store/userApi'
import Button from '../../components/Button'
import UserApiEditModal, { type UserApiEditModalType } from './UserApiEditModal'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'

const apiSourceList = apiSourceInfo.map(api => ({
  id: api.id,
  name: api.name,
  disabled: api.disabled,
}))

const useActive = (id: string) => {
  const activeLangId = useSettingValue('common.apiSource')
  const isActive = useMemo(() => activeLangId == id, [activeLangId, id])
  return isActive
}

const Item = ({ id, name, desc, statusLabel, change }: {
  id: string
  name: string
  desc?: string
  statusLabel?: string
  change: (id: string) => void
}) => {
  const isActive = useActive(id)
  const theme = useTheme()
  return (
    <CheckBox marginBottom={5} check={isActive} onChange={() => { change(id) }} need>
      <Text style={styles.sourceLabel}>
        {name}
        {
          desc ? <Text style={styles.sourceDesc} color={theme['c-500']} size={13}>  {desc}</Text> : null
        }
        {
          statusLabel ? <Text style={styles.sourceStatus} size={13}>  {statusLabel}</Text> : null
        }
      </Text>
    </CheckBox>
  )
}

export default memo(() => {
  const t = useI18n()
  const list = useMemo(() => apiSourceList.map(s => ({
    // @ts-expect-error
    name: t(`setting_basic_source_${s.id}`) || s.name,
    id: s.id,
  })), [t])
  const setApiSourceId = useCallback((id: string) => {
    setApiSource(id)
  }, [])
  const userApiListRaw = useUserApiList()
  const apiStatus = useStatus()
  const apiSourceSetting = useSettingValue('common.apiSource')
  const isAutoSwitch = useSettingValue('player.isAutoSwitchApiSource')
  const [probeTick, setProbeTick] = useState(0)
  const [testing, setTesting] = useState(isRunningSourceSpeedTest())

  useEffect(() => {
    return subscribeSourceProbe(() => {
      setProbeTick(v => v + 1)
      setTesting(isRunningSourceSpeedTest())
    })
  }, [])

  const handleToggleAutoSwitch = useCallback((enable: boolean) => {
    updateSetting({ 'player.isAutoSwitchApiSource': enable })
  }, [])

  const handleSpeedTest = useCallback(async() => {
    if (testing) return
    if (!userApiListRaw.length) {
      toast('请先在「自定义源管理」中导入至少一个自定义源')
      return
    }
    toast(`正在测速 ${userApiListRaw.length} 个自定义源...`)
    const res = await runUserApiSpeedTest()
    if (res.bestApiName) {
      toast(`测速完成：${res.okCount}/${res.tested} 可用，已优选「${res.bestApiName}」`, 'long')
    } else {
      toast(`测速完成：暂未检测到可用自定义源（${res.okCount}/${res.tested}）`, 'long')
    }
  }, [testing, userApiListRaw.length])

  const userApiList = useMemo(() => {
    const getApiStatus = () => {
      let status
      if (apiStatus.status) status = t('setting_basic_source_status_success')
      else if (apiStatus.message == 'initing') status = t('setting_basic_source_status_initing')
      else status = t('setting_basic_source_status_failed')

      return status
    }
    return userApiListRaw.map(api => {
      const probe = getSourceProbeResult(api.id)
      const probeText = probe
        ? (probe.ok ? (probe.latencyMs != null ? ` · ${probe.latencyMs}ms` : ' · 可用') : ' · 不可用')
        : ''
      const statusLabel = api.id == apiSourceSetting
        ? `[${getApiStatus()}${probeText}]`
        : (probe ? `[${probe.ok ? `${probe.latencyMs ?? 0}ms` : '不可用'}]` : '')
      return {
        id: api.id,
        name: api.name,
        label: `${api.name}${statusLabel}`,
        desc: [/^\d/.test(api.version) ? `v${api.version}` : api.version].filter(Boolean).join(', '),
        statusLabel,
      }
    })
  }, [userApiListRaw, apiStatus, apiSourceSetting, t, probeTick])

  const modalRef = useRef<UserApiEditModalType>(null)
  const handleShow = () => {
    modalRef.current?.show()
  }

  return (
    <SubTitle title={t('setting_basic_source')}>
      <View style={styles.list}>
        {
          list.map(({ id, name }) => <Item name={name} id={id} key={id} change={setApiSourceId} />)
        }
        {
          userApiList.map(({ id, name, desc, statusLabel }) => <Item name={name} desc={desc} statusLabel={statusLabel} id={id} key={id} change={setApiSourceId} />)
        }
      </View>
      <View style={styles.autoSwitchWrap}>
        <CheckBoxItem
          check={isAutoSwitch}
          onChange={handleToggleAutoSwitch}
          label="源自动切换（当前源失效时自动切换至其他可用自定义源）"
          helpDesc="播放获取链接失败或当前自定义源异常时，自动按测速优先级尝试已导入的其他自定义源并切换。"
        />
      </View>
      <View style={styles.btn}>
        <Button onPress={handleShow}>{t('setting_basic_source_user_api_btn')}</Button>
        {userApiListRaw.length > 0 ? (
          <View style={styles.speedBtn}>
            <Button onPress={() => { void handleSpeedTest() }}>
              {testing ? '正在测速…' : '一键测速优选源'}
            </Button>
          </View>
        ) : null}
      </View>
      <UserApiEditModal ref={modalRef} />
    </SubTitle>
  )
})

const styles = createStyle({
  list: {
    flexGrow: 0,
    flexShrink: 1,
  },
  autoSwitchWrap: {
    marginTop: 8,
    marginLeft: -25,
  },
  btn: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  speedBtn: {
    marginLeft: 10,
  },
  sourceLabel: {

  },
  sourceDesc: {

  },
  sourceStatus: {

  },
})
