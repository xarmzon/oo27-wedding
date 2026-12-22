import { formatDay } from '@oo27/core/time';
import { useQuery } from '@tanstack/react-query';
import { wishesOptions } from './queries.ts';
import { ReviewList, type ReviewProps } from './review-list.tsx';

export function WishesTab(props: ReviewProps) {
  const { data } = useQuery(wishesOptions(props.search));
  return (
    <ReviewList
      {...props}
      kind="wishes"
      items={data}
      nameOf={({ name }) => `the wish from ${name}`}
    >
      {(wish) => (
        <>
          <p className="whitespace-pre-line break-words">{wish.message}</p>
          <p className="break-words text-muted-foreground text-sm">
            <span className="font-medium text-foreground">{wish.name}</span> ·{' '}
            {formatDay(wish.createdAt)}
          </p>
        </>
      )}
    </ReviewList>
  );
}
