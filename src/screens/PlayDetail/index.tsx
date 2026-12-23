import { useCallback, useEffect, useState } from 'react'
import { type LayoutChangeEvent, View } from 'react-native'
import { useWindowSize } from '@/utils/hooks'
import { windowSizeTools } from '@/utils/windowSizeTools'

import Vertical from './Vertical'
import Horizontal from './Horizontal'
import PlayDetailBackdrop from './components/PlayDetailBackdrop'
import StatusBar from '@/components/common/StatusBar'
import { setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'

export default ({ componentId }: { componentId: string }) => {
  const winSize = useWindowSize()
  const [viewport, setViewport] = useState({ width: winSize.width, height: winSize.height })

  useEffect(() => {
    setComponentId(COMPONENT_IDS.playDetail, componentId)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout
    if (!width || !height) return
    const nextW = Math.round(width)
    const nextH = Math.round(height)
    setViewport(prev => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }))
    const cur = windowSizeTools.getSize()
    if (Math.abs(cur.width - nextW) > 2 || Math.abs(cur.height - nextH) > 2) {
      windowSizeTools.setWindowSize(nextW, nextH)
    }
  }, [])

  const activeW = viewport.width || winSize.width
  const activeH = viewport.height || winSize.height
  const isHorizontalMode = activeW >= 500 && activeW / Math.max(1, activeH) > 1.1

  return (
    <PlayDetailBackdrop>
      <View style={{ flex: 1 }} onLayout={handleLayout}>
        <StatusBar />
        {
          isHorizontalMode
            ? <Horizontal componentId={componentId} viewportWidth={activeW} viewportHeight={activeH} />
            : <Vertical componentId={componentId} />
        }
      </View>
    </PlayDetailBackdrop>
  )
}
