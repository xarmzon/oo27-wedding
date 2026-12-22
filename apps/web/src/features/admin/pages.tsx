import { Button } from '@oo27/ui/components/button';

export function Pages(props: { page: number; last: number; go: (page: number) => void }) {
  if (props.last <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-4">
      <Button variant="outline" disabled={props.page <= 1} onClick={() => props.go(props.page - 1)}>
        Previous
      </Button>
      <p>
        Page {props.page} of {props.last}
      </p>
      <Button
        variant="outline"
        disabled={props.page >= props.last}
        onClick={() => props.go(props.page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
