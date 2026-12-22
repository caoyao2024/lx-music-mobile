import { useImperativeHandle, forwardRef, useMemo, useRef } from 'react'
import { View, TouchableOpacity } from 'react-native'

import Modal, { type ModalType } from './Modal'
import { IonIcon } from '@/components/common/Icon'
import { useKeyboard } from '@/utils/hooks'
import { createStyle } from '@/utils/tools'
import { useTheme } from '@/store/theme/hook'
import Text from './Text'

const styles = createStyle({
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    maxWidth: '88%',
    minWidth: '54%',
    maxHeight: '82%',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 10,
  },
  header: {
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 12,
    height: 50,
    borderBottomWidth: 1,
  },
  title: {
    flex: 1,
    fontWeight: '700',
    paddingRight: 12,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
})

export interface DialogProps {
  onHide?: () => void
  keyHide?: boolean
  bgHide?: boolean
  closeBtn?: boolean
  title?: string
  children: React.ReactNode | React.ReactNode[]
  height?: number | `${number}%`
}

export interface DialogType {
  setVisible: (visible: boolean) => void
}

export default forwardRef<DialogType, DialogProps>(({
  onHide,
  keyHide = true,
  bgHide = true,
  closeBtn = true,
  title = '',
  children,
  height,
}: DialogProps, ref) => {
  const theme = useTheme()
  const { keyboardShown, keyboardHeight } = useKeyboard()
  const modalRef = useRef<ModalType>(null)

  useImperativeHandle(ref, () => ({
    setVisible(visible: boolean) {
      modalRef.current?.setVisible(visible)
    },
  }))

  const closeBtnBg = theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)'
  const dialogBg = theme.isDark ? '#1A1E26' : '#FFFFFF'
  const borderCol = theme.isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(15, 23, 42, 0.08)'
  const dividerCol = theme.isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.06)'

  const closeBtnComponent = useMemo(() => {
    return closeBtn
      ? (
          <TouchableOpacity
            style={[styles.closeBtn, { backgroundColor: closeBtnBg }]}
            activeOpacity={0.7}
            onPress={() => modalRef.current?.setVisible(false)}
          >
            <IonIcon name="close" color={theme['c-font']} size={18} />
          </TouchableOpacity>
        )
      : null
  }, [closeBtn, closeBtnBg, theme])

  return (
    <Modal onHide={onHide} keyHide={keyHide} bgHide={bgHide} bgColor="rgba(0,0,0,0.48)" ref={modalRef}>
      <View style={[styles.centeredView, { paddingBottom: keyboardShown ? keyboardHeight : 0 }]}>
        <View
          style={[
            styles.modalView,
            {
              height,
              backgroundColor: dialogBg,
              borderColor: borderCol,
            },
          ]}
          onStartShouldSetResponder={() => true}
        >
          {(title || closeBtn) ? (
            <View style={[styles.header, { borderBottomColor: dividerCol }]}>
              <Text style={styles.title} size={16} color={theme['c-font']} numberOfLines={1}>{title}</Text>
              {closeBtnComponent}
            </View>
          ) : null}
          {children}
        </View>
      </View>
    </Modal>
  )
})
