import { memo } from 'react'

import Section from '../../components/Section'
import IsShowLyric from './IsShowLyric'
import IsLockLyric from './IsLockLyric'
import IsHideInForeground from './IsHideInForeground'
import IsParticleEffect from './IsParticleEffect'
import ParticleStyle from './ParticleStyle'
import ParticleColorMode from './ParticleColorMode'
import ParticleDensity from './ParticleDensity'
import ParticleSpeed from './ParticleSpeed'
import IsShowToggleAnima from './IsShowToggleAnima'
import IsSingleLine from './IsSingleLine'
import FontFamily from './FontFamily'
import TextSize from './TextSize'
import LineSpacing from './LineSpacing'
import ViewWidth from './ViewWidth'
import MaxLineNum from './MaxLineNum'
import TextOpacity from './TextOpacity'
import BgOpacity from './BgOpacity'
import TextPositionX from './TextPositionX'
import TextPositionY from './TextPositionY'
import { useI18n } from '@/lang'
import Theme from './Theme'

export default memo(() => {
  const t = useI18n()

  return (
    <Section title={t('setting_lyric_desktop')}>
      <IsShowLyric />
      <IsLockLyric />
      <IsHideInForeground />
      <IsParticleEffect />
      <ParticleStyle />
      <ParticleColorMode />
      <ParticleDensity />
      <ParticleSpeed />
      <IsShowToggleAnima />
      <IsSingleLine />
      <Theme />
      <FontFamily />
      <TextSize />
      <LineSpacing />
      <ViewWidth />
      <MaxLineNum />
      <TextOpacity />
      <BgOpacity />
      <TextPositionX />
      <TextPositionY />
    </Section>
  )
})
