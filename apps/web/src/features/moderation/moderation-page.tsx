import {
  type ModerationSearch,
  moderationSearchSchema,
  moderationTabs,
} from '@oo27/core/moderation';
import { Badge } from '@oo27/ui/components/badge';
import { useSidebar } from '@oo27/ui/components/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@oo27/ui/components/tabs';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { LeaderboardTab } from './leaderboard-tab.tsx';
import { countsOptions } from './queries.ts';
import { RulesTab } from './rules-tab.tsx';
import { SongsTab } from './songs-tab.tsx';
import { WishesTab } from './wishes-tab.tsx';

const tabLabels = { wishes: 'Wishes', songs: 'Songs', leaderboard: 'Scores', rules: 'Rules' };

export function ModerationPage() {
  const { tab, status, page, game } = moderationSearchSchema.parse(
    useSearch({ from: '/admin/moderation' }),
  );
  const navigate = useNavigate({ from: '/admin/moderation' });
  const { isMobile } = useSidebar();
  const { data: counts } = useQuery(countsOptions());
  const go = (values: Partial<ModerationSearch>) =>
    navigate({ search: { tab, status, game, page: undefined, ...values }, replace: true });

  const review = { search: { status, page }, onChange: go };
  const waiting = { wishes: counts?.wishes.pending, songs: counts?.songs.pending };

  return (
    <Tabs
      value={tab}
      onValueChange={(chosen) => go({ tab: chosen, status: undefined })}
      className="gap-4"
    >
      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <TabsList className="w-full min-w-fit md:w-fit">
          {moderationTabs.map((value) => {
            const count = value === 'wishes' || value === 'songs' ? waiting[value] : 0;
            return (
              <TabsTrigger key={value} value={value} className="px-1 min-[360px]:px-2 md:min-w-28">
                {tabLabels[value]}
                {Boolean(count) && (
                  <Badge className="min-w-5 px-1.5 tabular-nums">
                    {count}
                    <span className="sr-only"> waiting</span>
                  </Badge>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </div>
      <TabsContent value="wishes" className="text-base">
        <WishesTab {...review} counts={counts?.wishes} />
      </TabsContent>
      <TabsContent value="songs" className="text-base">
        <SongsTab {...review} counts={counts?.songs} isMobile={isMobile} />
      </TabsContent>
      <TabsContent value="leaderboard" className="text-base">
        <LeaderboardTab game={game} onChange={(chosen) => go({ game: chosen })} />
      </TabsContent>
      <TabsContent value="rules" className="text-base">
        <RulesTab />
      </TabsContent>
    </Tabs>
  );
}
