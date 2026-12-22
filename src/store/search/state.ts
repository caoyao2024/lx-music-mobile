export type SearchType = 'music' | 'songlist'

export interface InitState {
  temp_source: LX.OnlineSource
  searchType: SearchType
  searchText: string
  tipListInfo: {
    text: string
    source: LX.OnlineSource
    list: string[]
  }
  historyList: string[]
}

const state: InitState = {
  temp_source: 'kg',
  searchType: 'music',
  searchText: '',
  tipListInfo: {
    text: '',
    source: 'kg',
    list: [],
  },
  historyList: [],
}


export default state
