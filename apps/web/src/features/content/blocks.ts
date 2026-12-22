import type { ContentBlock } from '@oo27/core/content';
import {
  CircleHelpIcon,
  GalleryHorizontalIcon,
  HeartIcon,
  LockKeyholeIcon,
  type LucideIcon,
  MapPinnedIcon,
  PaletteIcon,
  ScrollTextIcon,
  UsersRoundIcon,
} from 'lucide-react';

export type Block = { title: string; about: string; icon: LucideIcon };

export const blocks: Record<ContentBlock, Block> = {
  story: { title: 'Our story', about: 'The milestones and the quote', icon: HeartIcon },
  memories: {
    title: 'Memory vault',
    about: 'Six memories that open month by month',
    icon: LockKeyholeIcon,
  },
  moments: {
    title: 'Moments',
    about: 'The photo strip and its captions',
    icon: GalleryHorizontalIcon,
  },
  squad: { title: 'Squad', about: 'The people standing with you', icon: UsersRoundIcon },
  faq: { title: 'Questions', about: 'What guests ask most', icon: CircleHelpIcon },
  travel: { title: 'Travel', about: 'Getting to Akure and staying there', icon: MapPinnedIcon },
  colours: { title: 'Colours of the day', about: 'Who wears what', icon: PaletteIcon },
  notes: { title: 'Love-note jar', about: 'Notes guests pull from the jar', icon: ScrollTextIcon },
};
