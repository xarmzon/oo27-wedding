import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import { ExternalLinkIcon, LogOutIcon } from 'lucide-react';

export function UserMenu({ email }: { email: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="secondary" aria-label="Your account" className="size-11 rounded-full" />
        }
      >
        {email.charAt(0).toUpperCase()}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{email}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="h-11"
          render={<a href="/" target="_blank" rel="noreferrer" aria-label="View the site" />}
        >
          <ExternalLinkIcon />
          View the site
        </DropdownMenuItem>
        {/* Cloudflare serves this address, so it needs a full page load. */}
        <DropdownMenuItem
          className="h-11"
          render={<a href="/cdn-cgi/access/logout" aria-label="Sign out" />}
        >
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
