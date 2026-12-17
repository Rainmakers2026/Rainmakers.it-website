import type { Dictionary } from '../types';
import { meta } from './meta';
import { ui } from './ui';
import { hero } from './hero';
import { benefits } from './benefits';
import { founder } from './founder';
import { track } from './track';
import { how } from './how';
import { what } from './what';
import { mantras } from './mantras';
import { rainforest } from './rainforest';
import { proof } from './proof';
import { connect } from './connect';
import { faq } from './faq';
import { final } from './final';
import { footer } from './footer';
import { legal as legalDraft } from './legal';
import { legal as legalPublished } from './legal-published';
import { legalDraftEnabled } from '../../lib/feature-switches';

const en: Dictionary = {
  locale: 'en',
  meta,
  ui,
  hero,
  benefits,
  founder,
  track,
  how,
  what,
  mantras,
  rainforest,
  proof,
  connect,
  faq,
  final,
  footer,
  // draft under legal review (Preview) or the frozen published text (Production): lib/feature-switches.ts
  legal: legalDraftEnabled() ? legalDraft : legalPublished,
};

export default en;
