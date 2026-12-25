import { memo, useCallback, useEffect, useState } from 'react'
import { View, AppState, type LayoutChangeEvent } from 'react-native'
import { screenkeepAwake, screenUnkeepAwake } from '@/utils/nativeModules/utils'

import Header from './components/Header'
import { setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'
import commonState, { type InitState as CommonState } from '@/store/common/state'

import Pic from './Pic'
import Lyric from './Lyric'
import Player from './Player'
import { createStyle } from '@/utils/tools'
import { useStatusbarHeight } from '@/store/common/hook'
import { useTheme } from '@/store/theme/hook'

export default memo(({ componentId, viewportWidth, viewportHeight }: {
  componentId: string
  viewportWidth: number
  viewportHeight: number
}) => {
  const statusBarHeight = useStatusbarHeight()
  const theme = useTheme()
  const isDark = theme.isDark
  const [consoleSize, setConsoleSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    setComponentId(COMPONENT_IDS.playDetail, componentId)
    screenkeepAwake()
    let appstateListener = AppState.addEventListener('change', (state) => {
      switch (state) {
        case 'active':
          if (!commonState.componentIds.comment) screenkeepAwake()
          break
        case 'background':
          screenUnkeepAwake()
          break
      }
    })

    const handleComponentIdsChange = (ids: CommonState['componentIds']) => {
      if (ids.comment) screenkeepAwake()
      else if (AppState.currentState == 'active') screenkeepAwake()
    }

    global.state_event.on('componentIdsUpdated', handleComponentIdsChange)

    return () => {
      global.state_event.off('componentIdsUpdated', handleComponentIdsChange)
      appstateListener.remove()
      screenUnkeepAwake()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleConsoleLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout
    const w = Math.round(width)
    const h = Math.round(height)
    setConsoleSize(prev => (
      Math.abs(prev.width - w) <= 4 && Math.abs(prev.height - h) <= 4
        ? prev
        : { width: w, height: h }
    ))
  }, [])

  // 比亚迪七分屏（或较矮横屏窗口）自动切换为紧凑比例，防止封面过大与底部按钮被裁切
  const compact = viewportWidth < 880 || viewportHeight < 560
  const leftRatio = compact ? 0.46 : 0.42

  const effectiveConsoleWidth = consoleSize.width > 0 ? consoleSize.width : Math.round(viewportWidth * leftRatio) - (compact ? 24 : 36)
  const effectiveConsoleHeight = consoleSize.height > 0 ? consoleSize.height : Math.max(260, viewportHeight - statusBarHeight - (compact ? 64 : 84))

  const lyricCardBg = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.45)'
  const lyricCardBorder = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.07)'

  return (
    <View style={[styles.root, { paddingTop: statusBarHeight + (compact ? 2 : 6), paddingBottom: compact ? 10 : 18 }]}>
      <Header compact={compact} />
      <View
        style={[
          styles.stage,
          {
            paddingHorizontal: compact ? 14 : 24,
            paddingTop: compact ? 4 : 6,
            gap: compact ? 14 : 24,
          },
        ]}
      >
        <View
          onLayout={handleConsoleLayout}
          style={[
            styles.leftConsole,
            {
              width: `${leftRatio * 100}%`,
              paddingHorizontal: compact ? 4 : 8,
            },
          ]}
        >
          <Pic
            componentId={componentId}
            consoleWidth={effectiveConsoleWidth}
            consoleHeight={effectiveConsoleHeight}
            compact={compact}
          />
          <Player compact={compact} />
        </View>
        <View
          style={[
            styles.rightLyricCard,
            {
              backgroundColor: lyricCardBg,
              borderColor: lyricCardBorder,
              borderRadius: compact ? 18 : 24,
              paddingHorizontal: compact ? 10 : 14,
            },
          ]}
        >
          <Lyric />
        </View>
      </View>
    </View>
  )
})

const styles = createStyle({
  root: {
    flex: 1,
    flexDirection: 'column',
  },
  stage: {
    flex: 1,
    flexDirection: 'row',
  },
  leftConsole: {
    flexGrow: 0,
    flexShrink: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightLyricCard: {
    flex: 1,
    borderWidth: 1,
    overflow: 'hidden',
  },
})
