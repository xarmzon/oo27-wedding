import { Field, FieldLabel } from '@oo27/ui/components/field';
import { Input } from '@oo27/ui/components/input';
import { useEffect, useEffectEvent, useId } from 'react';

type Props = {
  text: string;
  onText: (text: string) => void;
  searched: string;
  onSearch: (q?: string) => void;
  placeholder?: string;
};

export function SearchBox({
  text,
  onText,
  searched,
  onSearch,
  placeholder = 'Name or phone',
}: Props) {
  const id = useId();
  const search = useEffectEvent(() => {
    if (text.trim() !== searched) onSearch(text.trim() || undefined);
  });
  useEffect(() => {
    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <Field className="min-w-0 flex-1 basis-40 md:max-w-64">
      <FieldLabel htmlFor={id}>Search</FieldLabel>
      <Input
        id={id}
        type="search"
        placeholder={placeholder}
        value={text}
        onChange={(event) => onText(event.target.value)}
      />
    </Field>
  );
}
