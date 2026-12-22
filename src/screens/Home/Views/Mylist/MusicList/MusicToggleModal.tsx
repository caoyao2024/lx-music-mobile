import { useRef, useImperativeHandle, forwardRef, useState, useCallback, memo, useEffect } from 'react'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'
import Dialog, { type DialogType } from '@/components/common/Dialog'
import { FlatList, ScrollView, TouchableOpacity, View, type FlatListProps as _FlatListProps } from 'react-native'
import { scaleSizeH } from '@/utils/pixelRatio'
import { useTheme } from '@/store/theme/hook'
import { Icon } from '@/components/common/Icon'
import { useHorizontalMode, useUnmounted } from '@/utils/hooks'
import { useI18n } from '@/lang'
import Button from '@/components/common/Button'
import { useSourceListI18n } from '@/components/SourceSelector'
import { searchMusic } from '@/utils/musicSdk'
import { toNewMusicInfo } from '@/utils'
import { handleShowMusicSourceDetail, handleToggleSource } from './listAction'
import { BorderRadius, BorderWidths } from '@/theme'
import playerState from '@/store/player/state'
import { LIST_IDS } from '@/config/constant'
import { addTempPlayList } from '@/core/player/tempPlayList'
import { playNext } from '@/core/player/player'

type FlatListProps = _FlatListProps<LX.Music.MusicInfoOnline>
const ITEM_HEIGHT = scaleSizeH(56)


const Tabs = <T extends LX.OnlineSource>({ list, source, onChangeSource }: {
  list: T[]
  source: T | ''
  onChangeSource: (source: T) => void
}) => {
  const list_t = useSourceListI18n(list)
  const theme = useTheme()
  const scrollViewRef = useRef<ScrollView>(null)

  return (
    <ScrollView ref={scrollViewRef} style={styles.tabContainer} keyboardShouldPersistTaps={'always'} horizontal>
      {
        list_t.map(s => (
          <TouchableOpacity
            style={{ ...styles.tabButton, borderBottomColor: source == s.action ? theme['c-primary-background-active'] : 'transparent' }}
            onPress={() => {
              onChangeSource(s.action as T)
            }}
            key={s.action}
          >
            <Text style={styles.tabButtonText} color={source == s.action ? theme['c-primary-font-active'] : theme['c-font']}>{s.label}</Text>
          </TouchableOpacity>
        ))
      }
    </ScrollView>
  )
}

const Empty = ({ loading, error, onReload }: { loading: boolean, error: boolean, onReload: () => void }) => {
  const theme = useTheme()
  const t = useI18n()
  const label = loading
    ? t('list_loading')
    : error
      ? t('list_error')
      : t('no_item')
  return (
    <View style={styles.noitem}>
      {
        error ? (
          <Text onPress={onReload} color={theme['c-font-label']}>{label}</Text>
        ) : (
          <Text color={theme['c-font-label']}>{label}</Text>
        )
      }
    </View>
  )
}

const QUALITY_BADGE_ORDER: ReadonlyArray<{ key: string, label: string, high: boolean }> = [
  { key: 'flac24bit', label: 'Hi-Res', high: true },
  { key: 'flac', label: 'FLAC', high: true },
  { key: 'ape', label: 'APE', high: true },
  { key: 'wav', label: 'WAV', high: true },
  { key: '320k', label: '320k', high: false },
  { key: '192k', label: '192k', high: false },
  { key: '128k', label: '128k', high: false },
]

const getMusicQualityBadge = (info: LX.Music.MusicInfo): { label: string, size?: string | null, high: boolean } | null => {
  if (info.source === 'local') return null
  const qMap = info.meta._qualitys as Record<string, { size?: string | null }> | undefined
  if (qMap && Object.keys(qMap).length) {
    for (const q of QUALITY_BADGE_ORDER) {
      if (qMap[q.key]) {
        return { label: q.label, size: qMap[q.key]?.size, high: q.high }
      }
    }
  }
  const qList = info.meta.qualitys
  if (qList?.length) {
    for (const q of QUALITY_BADGE_ORDER) {
      const found = qList.find(item => item.type === q.key)
      if (found) return { label: q.label, size: found.size, high: q.high }
    }
  }
  return null
}

const ListItem = memo(({ info, onPlay, onOpenDetail }: {
  info: LX.Music.MusicInfoOnline
  onPlay: (info: LX.Music.MusicInfoOnline) => void
  onOpenDetail: (info: LX.Music.MusicInfoOnline) => void
}) => {
  const theme = useTheme()
  const qualityBadge = getMusicQualityBadge(info)

  return (
    <View style={{ ...styles.listItem, height: ITEM_HEIGHT }} onStartShouldSetResponder={() => true}>
      <View style={styles.listItemInfo}>
        <Text color={theme['c-font']} size={14} numberOfLines={1}>{info.name}</Text>
        <View style={styles.listItemAlbum}>
          <Text color={theme['c-font']} size={12} numberOfLines={1}>
            {info.singer}
            {
              info.meta.albumName ? (
                <Text color={theme['c-font-label']} size={12} numberOfLines={1}> ({info.meta.albumName})</Text>
              ) : null
            }
          </Text>
        </View>
      </View>
      <View style={styles.listItemLabel}>
        {qualityBadge ? (
          <View
            style={{
              ...styles.qualityTag,
              borderColor: qualityBadge.high ? theme['c-primary-font'] : theme['c-border-background'],
              backgroundColor: theme['c-button-background'],
            }}
          >
            <Text size={10} color={qualityBadge.high ? theme['c-primary-font'] : theme['c-font-label']}>
              {qualityBadge.label}{qualityBadge.size ? ` ${qualityBadge.size}` : ''}
            </Text>
          </View>
        ) : null}
        <Text style={styles.listItemLabelText} size={12} color={theme['c-300']}>{info.interval}</Text>
      </View>
      <View style={styles.listItemBtns}>
        <Button style={styles.listItemBtn} onPress={() => { onOpenDetail(info) }}>
          <Icon name="share" style={{ color: theme['c-button-font'] }} size={18} />
        </Button>
        <Button style={styles.listItemBtn} onPress={() => { onPlay(info) }}>
          <Icon name="play" style={{ color: theme['c-button-font'] }} size={18} />
        </Button>
      </View>
    </View>
  )
}, (prevProps, nextProps) => {
  return prevProps.info === nextProps.info
})

const List = ({ source, lists, onPlay }: {
  source: LX.OnlineSource | ''
  lists: Partial<Record<LX.OnlineSource, LX.Music.MusicInfoOnline[]>>
  onPlay: (info: LX.Music.MusicInfoOnline) => void
}) => {
  const [list, setList] = useState<LX.Music.MusicInfoOnline[]>([])
  const isFirstRef = useRef(true)
  useEffect(() => {
    if (isFirstRef.current) {
      setList(lists[source as LX.OnlineSource] ?? [])
      isFirstRef.current = false
      return
    }
    requestAnimationFrame(() => {
      setList(lists[source as LX.OnlineSource] ?? [])
    })
  }, [lists, source])

  const openDetail = useCallback((musicInfo: LX.Music.MusicInfoOnline) => {
    void handleShowMusicSourceDetail(musicInfo)
  }, [])

  const renderItem = useCallback(({ item }: { item: LX.Music.MusicInfoOnline, index: number }) => {
    return <ListItem info={item} onPlay={onPlay} onOpenDetail={openDetail} />
  }, [onPlay, openDetail])
  const getkey = useCallback<NonNullable<FlatListProps['keyExtractor']>>(item => item.id, [])
  const getItemLayout = useCallback<NonNullable<FlatListProps['getItemLayout']>>((data, index) => {
    return { length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index }
  }, [])

  return (
    <FlatList
      style={styles.list}
      maxToRenderPerBatch={4}
      windowSize={8}
      removeClippedSubviews={true}
      initialNumToRender={12}
      data={list}
      renderItem={renderItem}
      keyExtractor={getkey}
      getItemLayout={getItemLayout}
    />
  )
}

const SourceDetail = ({ info, onConfirm, toggleSource }: { info: LX.Music.MusicInfo, onConfirm: (info: LX.Music.MusicInfoOnline) => void, toggleSource: LX.Music.MusicInfoOnline | null }) => {
  const theme = useTheme()
  const isHorizontalMode = useHorizontalMode()
  const t = useI18n()

  return isHorizontalMode ? (
    <View style={styles.detailContainer}>
      <View style={styles.detailContainerX}>
      <View style={styles.detailInfo}>
        <View style={styles.detailInfoName}>
          <Text style={styles.detailInfoNameText} color={theme['c-font']} size={13} numberOfLines={2}>
            {info.name}
          </Text>
          <Text style={styles.detailInfoLabelText} size={12} color={theme['c-primary']}>{info.source}</Text>
          <Text style={styles.detailInfoLabelText} size={12} color={theme['c-primary']}>{info.interval}</Text>
        </View>
        <View style={styles.listItemAlbum}>
          <Text color={theme['c-font']} size={12} numberOfLines={1}>
            {info.singer}
            {
              info.meta.albumName ? (
                <Text color={theme['c-font-label']} size={12} numberOfLines={1}> ({info.meta.albumName})</Text>
              ) : null
            }
          </Text>
        </View>
      </View>
      {
        toggleSource ? (
          <>
            <Text>→</Text>
            <View style={styles.detailInfo}>
              <View style={styles.detailInfoName}>
                <Text style={styles.detailInfoNameText} color={theme['c-font']} size={13} numberOfLines={2}>
                  {toggleSource.name}
                </Text>
                <Text style={styles.detailInfoLabelText} size={12} color={theme['c-primary']}>{toggleSource.source}</Text>
                <Text style={styles.detailInfoLabelText} size={12} color={theme['c-primary']}>{toggleSource.interval}</Text>
              </View>
              <View style={styles.listItemAlbum}>
                <Text color={theme['c-font']} size={12} numberOfLines={1}>
                  {toggleSource.singer}
                  {
                    toggleSource.meta.albumName ? (
                      <Text color={theme['c-font-label']} size={12} numberOfLines={1}> ({toggleSource.meta.albumName})</Text>
                    ) : null
                  }
                </Text>
              </View>
            </View>
          </>
        ) : null
      }
      </View>
      <Button
        onPress={() => {
          onConfirm(toggleSource!)
        }}
        style={{ ...styles.button, backgroundColor: theme['c-button-background'] }}
        disabled={!toggleSource}
      >
        <Text color={theme['c-button-font']}>{t('music_toggle__confirm')}</Text>
      </Button>
    </View>
  ) : (
    <View style={styles.detailContainer}>
      <View style={styles.detailContainerY}>
        <View style={styles.detailInfo}>
          <View style={styles.detailInfoName}>
            <Text style={styles.detailInfoNameText} color={theme['c-font']} size={14} numberOfLines={2}>
              {info.name}
            </Text>
            <Text style={styles.detailInfoLabelText} size={12} color={theme['c-primary']}>{info.source}</Text>
            <Text style={styles.detailInfoLabelText} size={12} color={theme['c-primary']}>{info.interval}</Text>
          </View>
          <View style={styles.listItemAlbum}>
            <Text color={theme['c-font']} size={12} numberOfLines={1}>
              {info.singer}
              {
                info.meta.albumName ? (
                  <Text color={theme['c-font-label']} size={12} numberOfLines={1}> ({info.meta.albumName})</Text>
                ) : null
              }
            </Text>
          </View>
        </View>
        {
          toggleSource ? (
            <>
              <Text>↓</Text>
              <View style={styles.detailInfo}>
                <View style={styles.detailInfoName}>
                  <Text style={styles.detailInfoNameText} color={theme['c-font']} size={14} numberOfLines={2}>
                    {toggleSource.name}
                  </Text>
                  <Text style={styles.detailInfoLabelText} size={12} color={theme['c-primary']}>{toggleSource.source}</Text>
                  <Text style={styles.detailInfoLabelText} size={12} color={theme['c-primary']}>{toggleSource.interval}</Text>
                </View>
                <View style={styles.listItemAlbum}>
                  <Text color={theme['c-font']} size={12} numberOfLines={1}>
                    {toggleSource.singer}
                    {
                      toggleSource.meta.albumName ? (
                        <Text color={theme['c-font-label']} size={12} numberOfLines={1}> ({toggleSource.meta.albumName})</Text>
                      ) : null
                    }
                  </Text>
                </View>
              </View>
            </>
          ) : null
        }
      </View>
      <Button
        onPress={() => {
          onConfirm(toggleSource!)
        }}
        style={{ ...styles.button, backgroundColor: theme['c-button-background'] }}
        disabled={!toggleSource || toggleSource.id == info.id}
      >
        <Text color={theme['c-button-font']}>{t('music_toggle__confirm')}</Text>
      </Button>
    </View>
  )
}


interface ModalType {
  show: (info: SelectInfo) => void
}
const initInfo = {}

const Modal = forwardRef<ModalType, {}>((props, ref) => {
  const infoRef = useRef<SelectInfo>(initInfo as SelectInfo)
  const [sourceInfo, setSourceInfo] = useState<{
    sourceInfo: LX.OnlineSource[]
    lists: Partial<Record<LX.OnlineSource, LX.Music.MusicInfoOnline[]>>
    loading: boolean
    error: boolean
  }>({ sourceInfo: [], lists: {}, loading: false, error: false })
  const [source, setSource] = useState<LX.OnlineSource | ''>('')
  const dialogRef = useRef<DialogType>(null)
  const isUnmountedRef = useUnmounted()
  const [toggleSource, setToggleSource] = useState<LX.Music.MusicInfoOnline | null>(null)

  const handlePlay = useCallback((musicInfo: LX.Music.MusicInfoOnline) => {
    setToggleSource(musicInfo)
    const isPlaying = !!playerState.playMusicInfo.musicInfo
    addTempPlayList([{ listId: LIST_IDS.PLAY_LATER, musicInfo, isTop: true }])
    if (isPlaying) void playNext()
  }, [])

  const loadData = useCallback((selectInfo: SelectInfo = infoRef.current) => {
    setSourceInfo({ sourceInfo: [], lists: {}, loading: true, error: false })
    searchMusic({
      name: selectInfo.musicInfo.name,
      singer: selectInfo.musicInfo.singer,
      source: '',
    }).then((result: Array<{ source: LX.OnlineSource, list: LX.Music.MusicInfoOnline[] }>) => {
      if (isUnmountedRef.current) return
      const tags: LX.OnlineSource[] = []
      const lists: Partial<Record<LX.OnlineSource, LX.Music.MusicInfoOnline[]>> = {}
      for (const s of result) {
        tags.push(s.source)
        lists[s.source] = s.list.map(s => toNewMusicInfo(s) as LX.Music.MusicInfoOnline)
      }
      tags.sort((a, b) => (a === 'kg' ? -1 : b === 'kg' ? 1 : 0))
      setSourceInfo({ sourceInfo: tags, lists, loading: false, error: false })
      if (tags.length) setSource(tags.includes('kg') ? 'kg' : tags[0])
    }).catch(() => {
      if (isUnmountedRef.current) return
      setSourceInfo({ ...sourceInfo, error: true })
    })
  }, [isUnmountedRef, sourceInfo])
  useImperativeHandle(ref, () => ({
    show(info) {
      infoRef.current = info
      setToggleSource(null)
      setSource('')
      loadData(info)
      requestAnimationFrame(() => {
        dialogRef.current?.setVisible(true)
      })
    },
  }))

  const confirmToggleSource = useCallback(async(musicInfo: LX.Music.MusicInfoOnline) => {
    const listId = infoRef.current.listId
    if (!listId || listId === LIST_IDS.TEMP || listId === LIST_IDS.PLAY_LATER || listId === LIST_IDS.DOWNLOAD) {
      if (playerState.playMusicInfo.musicInfo?.id !== musicInfo.id) {
        addTempPlayList([{ listId: LIST_IDS.PLAY_LATER, musicInfo, isTop: true }])
        void playNext(true)
      }
      dialogRef.current?.setVisible(false)
      return
    }
    const isClose = await handleToggleSource(listId, infoRef.current.musicInfo, musicInfo)
    if (isClose) dialogRef.current?.setVisible(false)
  }, [])

  return (
    <Dialog ref={dialogRef}>
      <View style={styles.container}>
        {
          sourceInfo.sourceInfo.length
            ? (<>
                <Tabs
                  list={sourceInfo.sourceInfo}
                  source={source}
                  onChangeSource={setSource}
                />
                <List
                  source={source}
                  lists={sourceInfo.lists}
                  onPlay={handlePlay}
                />
              </>)
            : <Empty loading={sourceInfo.loading} error={sourceInfo.error} onReload={loadData} />
        }
        <SourceDetail info={infoRef.current.musicInfo} onConfirm={confirmToggleSource} toggleSource={toggleSource} />
      </View>
    </Dialog>
  )
})

export interface SelectInfo {
  musicInfo: LX.Music.MusicInfo
  listId: string
}
export interface MusicToggleModalType {
  show: (listInfo: SelectInfo) => void
}

export default forwardRef<MusicToggleModalType, {}>((props, ref) => {
  const musicAddModalRef = useRef<ModalType>(null)
  const [visible, setVisible] = useState(false)

  useImperativeHandle(ref, () => ({
    show(musicInfo) {
      if (visible) musicAddModalRef.current?.show(musicInfo)
      else {
        setVisible(true)
        requestAnimationFrame(() => {
          musicAddModalRef.current?.show(musicInfo)
        })
      }
    },
  }))

  return (
    visible
      ? <Modal ref={musicAddModalRef} />
      : null
  )
})


const styles = createStyle({
  container: {
    flexGrow: 1,
    flexShrink: 1,
    width: 600,
    maxWidth: '100%',
  },
  tabContainer: {
    flexGrow: 0,
    flexShrink: 0,
    // paddingLeft: 5,
    // paddingRight: 5,
    paddingVertical: 6,
  },
  tabButton: {
    // height: 38,
    // lineHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 6,
    // width: 80,
    // backgroundColor: 'rgba(0,0,0,0.1)',
    borderBottomWidth: BorderWidths.normal3,
  },
  tabButtonText: {
    // height: 38,
    // lineHeight: 38,
    textAlign: 'center',
    paddingHorizontal: 2,
    paddingVertical: 5,
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
  },
  listItem: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'center',
  },
  // sn: {
  //   width: 38,
  //   // fontSize: 12,
  //   textAlign: 'center',
  //   // backgroundColor: 'rgba(0,0,0,0.2)',
  //   paddingLeft: 3,
  //   paddingRight: 3,
  // },
  listItemInfo: {
    flexGrow: 1,
    flexShrink: 1,
    // backgroundColor: 'rgba(0,0,0,0.2)',
    paddingLeft: 15,
    paddingRight: 5,
  },
  listItemAlbum: {
    flexDirection: 'row',
    marginTop: 3,
  },
  listItemLabel: {
    flex: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  qualityTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 0.7,
    marginBottom: 2,
    marginRight: 4,
  },
  listItemLabelText: {
    paddingHorizontal: 5,
  },
  listItemBtns: {
    flex: 0,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 8,
  },
  listItemBtn: {
    padding: 8,
  },

  detailContainer: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  detailContainerY: {
    flexDirection: 'column',
    flexGrow: 1,
    flexShrink: 1,
    gap: 5,
  },
  detailContainerX: {
    flexDirection: 'row',
    flexGrow: 1,
    flexShrink: 1,
    gap: 5,
    alignItems: 'center',
  },
  detailInfo: {
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'column',
    // width: '50%',
    justifyContent: 'center',
  },
  detailInfoName: {
    gap: 5,
    flexDirection: 'row',
    flexGrow: 0,
    flexShrink: 1,
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  detailInfoNameText: {
    // backgroundColor: 'rgba(0,0,0,0.2)',
    flexShrink: 1,
    flexGrow: 0,
  },
  detailInfoLabelText: {
    // backgroundColor: 'rgba(0,0,0,0.2)',
  },
  noitem: {
    flexGrow: 1,
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    borderRadius: BorderRadius.normal,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
})


