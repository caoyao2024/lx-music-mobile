import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { PanResponder, StyleSheet, View } from 'react-native'
import { useDrag } from '@/utils/hooks'
import { useTheme } from '@/store/theme/hook'
import { useProgress, useStatusText } from '@/store/player/hook'
import { useBufferProgress } from '@/plugins/player'
import Text from '@/components/common/Text'
import { formatPlayTime2 } from '@/utils/common'

/**
 * 车载大触控进度条：
 * - 30dp 宽大纵向触摸热区，行车颠簸时也能轻松拖拽
 * - 圆角轨道 + 缓冲层 + 主题高亮进度层 + 拖拽放大圆点
 * - 时间轴左右分列，状态文本居中显示，互不重叠
 */
export default memo(({ compact = false }: { compact?: boolean }) => {
  const theme = useTheme()
  const isDark = theme.isDark
  const { maxPlayTimeStr, nowPlayTimeStr, progress, maxPlayTime } = useProgress()
  const buffered = useBufferProgress()
  const statusText = useStatusText()

  const [dragging, setDragging] = useState(false)
  const [dragProgress, setDragProgress] = useState(0)

  const durationRef = useRef(maxPlayTime)
  useEffect(() => {
    durationRef.current = maxPlayTime
  }, [maxPlayTime])

  const onSetProgress = useCallback((p: number) => {
    global.app_event.setProgress(p * durationRef.current)
  }, [])

  const { onLayout, onDragStart, onDragEnd, onDrag } = useDrag(
    onSetProgress,
    setDragging,
    setDragProgress,
  )

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: (evt, gestureState) => {
        onDragStart(gestureState.dx, evt.nativeEvent.locationX)
      },
      onPanResponderMove: (_evt, gestureState) => {
        onDrag(gestureState.dx)
      },
      onPanResponderRelease: () => {
        onDragEnd()
      },
      onPanResponderTerminate: () => {
        onDragEnd()
      },
    }),
  ).current

  const activeProgress = Math.max(0, Math.min(1, dragging ? dragProgress : progress))
  const safeBuffered = Math.max(0, Math.min(1, buffered))
  const displayTime = dragging ? formatPlayTime2(dragProgress * maxPlayTime) : nowPlayTimeStr

  const trackBg = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.14)'
  const bufferBg = isDark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(15, 23, 42, 0.22)'
  const fillColor = theme['c-primary']
  const thumbSize = dragging ? 15 : 11

  return (
    <View style={styles.container}>
      <View style={[styles.touchArea, { height: compact ? 22 : 28 }]} onLayout={onLayout} {...panResponder.panHandlers}>
        <View style={[styles.track, { backgroundColor: trackBg }]}>
          <View style={[styles.bufferBar, { width: `${safeBuffered * 100}%`, backgroundColor: bufferBg }]} />
          <View style={[styles.fillBar, { width: `${activeProgress * 100}%`, backgroundColor: fillColor }]} />
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              left: `${activeProgress * 100}%`,
              width: thumbSize,
              height: thumbSize,
              borderRadius: thumbSize / 2,
              marginLeft: -thumbSize / 2,
              backgroundColor: '#FFFFFF',
              borderColor: fillColor,
            },
          ]}
        />
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.timeText} size={compact ? 11 : 12} color={theme['c-font-label']}>{displayTime}</Text>
        <Text style={styles.statusText} size={compact ? 10.5 : 11} color={theme['c-font-label']} numberOfLines={1}>
          {statusText || ''}
        </Text>
        <Text style={styles.timeText} size={compact ? 11 : 12} color={theme['c-font-label']}>{maxPlayTimeStr}</Text>
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  touchArea: {
    height: 28,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    width: '100%',
  },
  bufferBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 3,
  },
  fillBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 3,
  },
  thumb: {
    position: 'absolute',
    borderWidth: 2.5,
    elevation: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  timeText: {
    fontVariant: ['tabular-nums'],
  },
  statusText: {
    flex: 1,
    textAlign: 'center',
    paddingHorizontal: 8,
    opacity: 0.78,
  },
})
