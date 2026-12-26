import type { LinkProps } from '@tanstack/react-router';
import {
  ActivityIcon,
  BookHeartIcon,
  CalculatorIcon,
  Gamepad2Icon,
  LayoutDashboardIcon,
  type LucideIcon,
  MessageCircleHeartIcon,
  RocketIcon,
  SettingsIcon,
  ShirtIcon,
  SquareKanbanIcon,
  UsersIcon,
  WalletIcon,
} from 'lucide-react';

export type NavItem = { to: NonNullable<LinkProps['to']>; label: string; icon: LucideIcon };

const dashboard: NavItem = { to: '/admin', label: 'Dashboard', icon: LayoutDashboardIcon };
const guests: NavItem = { to: '/admin/guests', label: 'Guests', icon: UsersIcon };
const asoEbi: NavItem = { to: '/admin/aso-ebi', label: 'Aso-ebi', icon: ShirtIcon };
const moderation: NavItem = {
  to: '/admin/moderation',
  label: 'Moderation',
  icon: MessageCircleHeartIcon,
};

export const navGroups: { label: string; items: NavItem[] }[] = [
  { label: 'Day to day', items: [dashboard, guests, asoEbi, moderation] },
  {
    label: 'Planning',
    items: [
      { to: '/admin/money', label: 'Money', icon: WalletIcon },
      { to: '/admin/calculations', label: 'Calculations', icon: CalculatorIcon },
      { to: '/admin/board', label: 'Board', icon: SquareKanbanIcon },
    ],
  },
  {
    label: 'The site',
    items: [
      { to: '/admin/content', label: 'Content', icon: BookHeartIcon },
      { to: '/admin/games', label: 'Games', icon: Gamepad2Icon },
      { to: '/admin/settings', label: 'Settings', icon: SettingsIcon },
      { to: '/admin/publish', label: 'Publish', icon: RocketIcon },
      { to: '/admin/activity', label: 'Activity', icon: ActivityIcon },
    ],
  },
];

/** The phone tab bar. Its last tab, More, opens the full menu. */
export const tabItems = [dashboard, guests, asoEbi, moderation];

/** The section a path belongs to. The dashboard's path starts every other one, so it is last. */
export function findNavItem(pathname: string): NavItem {
  const path = pathname.replace(/\/+$/, '');
  const match = navGroups
    .flatMap((group) => group.items)
    .find((item) => item !== dashboard && (path === item.to || path.startsWith(`${item.to}/`)));
  return match ?? dashboard;
}
