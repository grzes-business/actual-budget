import type { CSSProperties } from '@actual-app/components/styles';
import { layout, theme } from '@actual-app/components/theme';

export const sidebarHeadingStyle = {
  fontSize: 10.5,
  letterSpacing: '0.07em',
  textTransform: 'uppercase',
  color: theme.sidebarTextSubdued,
} satisfies CSSProperties;

export const selectedRowStyle = {
  backgroundColor: theme.sidebarItemBackgroundSelected,
  color: theme.sidebarItemText,
  fontWeight: 600,
  boxShadow: `inset 2px 0 0 ${theme.sidebarRedesignItemAccentSelected}`,
} satisfies CSSProperties;

export const sectionLabelStyle = {
  fontSize: 13,
  fontWeight: 600,
} satisfies CSSProperties;

export const groupLabelStyle = {
  fontSize: 12,
  fontWeight: 600,
  color: theme.sidebarTextSubdued,
} satisfies CSSProperties;

export const dropZoneStyle = {
  backgroundColor: theme.sidebarItemBackgroundHover,
  boxShadow: `inset 0 0 0 1px ${theme.sidebarRedesignItemAccentSelected}`,
  borderRadius: layout.radiusSm,
} satisfies CSSProperties;
