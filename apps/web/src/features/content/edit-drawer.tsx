import { Drawer, DrawerContent } from '@oo27/ui/components/drawer';
import { useSidebar } from '@oo27/ui/components/sidebar';
import type { ReactNode } from 'react';

type Props = { open: boolean; close: () => void; children: ReactNode };

export function EditDrawer({ open, close, children }: Props) {
  const { isMobile } = useSidebar();
  return (
    <Drawer
      open={open}
      onOpenChange={(isOpen) => !isOpen && close()}
      swipeDirection={isMobile ? 'down' : 'right'}
    >
      <DrawerContent>{open && children}</DrawerContent>
    </Drawer>
  );
}
