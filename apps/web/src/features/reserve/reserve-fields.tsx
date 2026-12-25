import { formatNaira } from '@oo27/core/money';
import { MOST_ASO_EBI, reserveFormSchema } from '@oo27/core/public-api';
import { Button } from '@oo27/ui/components/button';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { useQueryClient } from '@tanstack/react-query';
import { Swatches } from '../admin/swatches.tsx';
import { useAnswers } from '../join/answers.ts';
import { useGuestForm } from '../site/use-guest-form.tsx';
import { refreshLive } from '../site/use-live.ts';
import type { Order } from './orders.ts';
import type { Package } from './reserve-card.tsx';

const input = 'h-12.5 rounded-[14px] px-4 md:text-base';

type Props = {
  packages: Package[];
  soldOut: string[];
  turnstileKey: string;
  /** The order to change, or null for a new one. */
  order: Order | null;
  onBack: (() => void) | undefined;
  onDone: (order: Order) => void;
};

export function ReserveFields(props: Props) {
  const { packages, soldOut, turnstileKey, order, onBack, onDone } = props;
  const [guest] = useAnswers();
  const queryClient = useQueryClient();
  const { sendForm, inert, prepare, status } = useGuestForm(turnstileKey);

  const canHave = (id: string) => id === order?.form.packageId || !soldOut.includes(id);
  const first = packages.find(({ id }) => canHave(id))?.id ?? '';
  const isShown = packages.some(({ id }) => id === order?.form.packageId);
  const form = useAppForm({
    // Until the guest types, these follow the sign-up above and what sells out.
    defaultValues: order
      ? { ...order.form, packageId: isShown ? order.form.packageId : first }
      : {
          packageId: first,
          qty: 1,
          name: guest?.form.name ?? '',
          phone: guest?.form.phone ?? '',
        },
    validators: { onChange: reserveFormSchema },
    onSubmit: async ({ value }) => {
      const saved = await sendForm('order', { ...value, id: order?.id });
      if (!saved) return refreshLive(queryClient);
      const packageName = packages.find(({ id }) => id === value.packageId)?.name ?? '';
      onDone({ ...saved, form: value, packageName });
    },
  });
  return (
    <div inert={inert}>
      <form.AppForm>
        <form.Form className="grid gap-4.5" onFocus={prepare}>
          <form.AppField name="packageId">
            {(field) => (
              <field.CardsField
                label="Choose a package"
                required
                className="lg:auto-cols-fr lg:grid-cols-3"
                options={packages.map(({ id, name, description, priceKobo, swatches }) => ({
                  value: id,
                  title: name,
                  description,
                  detail: formatNaira(priceKobo),
                  media: (
                    <span className="mb-2 empty:hidden">
                      {swatches.length > 0 && <Swatches colours={swatches} />}
                    </span>
                  ),
                  unavailable: !canHave(id) && 'Sold out',
                }))}
              />
            )}
          </form.AppField>
          <div className="grid items-start gap-4 lg:grid-cols-[1fr_1fr_auto]">
            <form.AppField name="name">
              {(field) => (
                <field.TextField
                  label="Your name"
                  required
                  placeholder="e.g. Tolu Adeyemi"
                  autoComplete="name"
                  className={input}
                />
              )}
            </form.AppField>
            <form.AppField name="phone">
              {(field) => (
                <field.TextField
                  label="WhatsApp number"
                  required
                  type="tel"
                  placeholder="0803 000 0000"
                  autoComplete="tel"
                  className={input}
                />
              )}
            </form.AppField>
            <form.AppField name="qty">
              {(field) => <field.StepperField label="How many?" min={1} max={MOST_ASO_EBI} />}
            </form.AppField>
          </div>
          {status}
          <div className="grid gap-3 border-t pt-4 sm:flex sm:items-center sm:justify-between">
            <form.Subscribe selector={({ values }) => values}>
              {({ packageId, qty }) => {
                const chosen = packages.find(({ id }) => id === packageId);
                return (
                  <p aria-live="polite">
                    <span className="block text-[13px] text-muted-foreground">Total</span>
                    <span className="font-bold text-[26px] text-plum tabular-nums leading-tight tracking-[-0.02em]">
                      {formatNaira((chosen?.priceKobo ?? 0) * qty)}
                    </span>
                  </p>
                );
              }}
            </form.Subscribe>
            <div className="grid gap-2 sm:flex sm:flex-row-reverse">
              <form.SubmitButton
                loadingText="Reserving…"
                className="h-13 rounded-[14px] px-5 font-bold text-base"
              >
                {order ? 'Save my order' : 'Reserve my aso-ebi'}
              </form.SubmitButton>
              {onBack && (
                <Button
                  variant="ghost"
                  className="h-13 rounded-[14px] px-5 text-base"
                  onClick={onBack}
                >
                  Go back
                </Button>
              )}
            </div>
          </div>
        </form.Form>
      </form.AppForm>
    </div>
  );
}
