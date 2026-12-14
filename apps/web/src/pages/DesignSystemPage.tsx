import { useState } from 'react';
import { toast } from 'sonner';
import {
  ArrowRightIcon,
  CalendarIcon,
  HomeIcon,
  MapPinIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  SnowflakeIcon,
  ThermometerIcon,
  TriangleAlertIcon,
  TruckIcon,
  UserIcon,
  WarehouseIcon,
  WifiOffIcon,
} from 'lucide-react';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { FloatingTabBar } from '@/components/FloatingTabBar';
import { StatusBadge } from '@/components/StatusBadge';
import { Wordmark } from '@/components/Wordmark';
import { bookingStatusLook, unitStatusLook, type BookingStatus, type UnitStatus } from '@/lib/status';

// A living reference for the design system. Every token and component the
// screens use should appear here. Rules: docs/design/design-system.md.

const ramps = {
  brand: ['#f2f8f1', '#e5f1e3', '#cce3c8', '#aad1a3', '#7fba76', '#3a9a2c', '#2a861c', '#1a6d0a', '#0c5500', '#074100', '#032b00'],
  neutral: ['#f6f7f6', '#edeeed', '#dbdddb', '#c3c7c4', '#a7ada7', '#8b938c', '#6e776f', '#59605a', '#444b45', '#333833', '#202521'],
};
const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

const surfaces = [
  { name: 'field', note: 'Text fields', cls: 'bg-field ring-1 ring-border' },
  { name: 'background', note: 'Page', cls: 'bg-background ring-1 ring-border' },
  { name: 'surface', note: 'Cards, sheets', cls: 'bg-surface' },
  { name: 'surface-high', note: 'Controls on a card', cls: 'bg-surface-high' },
  { name: 'surface-highest', note: 'Controls in a sheet', cls: 'bg-surface-highest' },
];

const statusTones = [
  { name: 'success', soft: 'bg-success-soft text-success-strong', fill: 'bg-success' },
  { name: 'warning', soft: 'bg-warning-soft text-warning-strong', fill: 'bg-warning' },
  { name: 'danger', soft: 'bg-danger-soft text-danger-strong', fill: 'bg-danger' },
  { name: 'info', soft: 'bg-info-soft text-info-strong', fill: 'bg-info' },
];

const typeScale = [
  { cls: 'text-53 font-bold', size: '53 / 60', use: 'Landing hero only' },
  { cls: 'text-42 font-bold', size: '42 / 48', use: 'Landing section titles' },
  { cls: 'text-33 font-bold', size: '33 / 40', use: 'Page title, desktop' },
  { cls: 'text-26 font-semibold', size: '26 / 32', use: 'Page title, mobile' },
  { cls: 'text-20 font-semibold', size: '20 / 28', use: 'Section and card titles, prices' },
  { cls: 'text-16', size: '16 / 24', use: 'Body, inputs, buttons' },
  { cls: 'text-13', size: '13 / 20', use: 'Helper text, metadata, badges' },
];

const spacing = [4, 6, 10, 17, 27, 44, 72, 116];
const radii = [
  { r: 4, cls: 'rounded-4' },
  { r: 6, cls: 'rounded-6' },
  { r: 10, cls: 'rounded-10' },
  { r: 17, cls: 'rounded-17' },
  { r: 27, cls: 'rounded-27' },
];

const bookingStatuses: BookingStatus[] = [
  'PENDING_PAYMENT',
  'AWAITING_OWNER',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
  'EXPIRED',
];
const unitStatuses: UnitStatus[] = ['DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'PAUSED', 'REJECTED'];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-17">
      <h2 id={`${id}-title`} className="text-26 font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Swatch({ hex, label }: { hex: string; label: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-44 rounded-6" style={{ background: hex }} />
      <span className="text-13 font-medium">{label}</span>
      <span className="text-13 text-muted-foreground tabular-nums">{hex}</span>
    </div>
  );
}

export function DesignSystemPage() {
  const [unitType, setUnitType] = useState('STATIONARY');
  const [have, setHave] = useState('BOTH');
  const [produce, setProduce] = useState<string[]>(['tomatoes']);

  return (
    <div className="min-h-dvh pb-116">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-60 max-w-[960px] items-center justify-between px-17">
          <Wordmark />
          <span className="hidden text-13 text-muted-foreground sm:inline">Design system v1</span>
        </div>
      </header>

      <main className="mx-auto flex max-w-[960px] flex-col gap-72 px-17 py-44">
        <div className="flex flex-col gap-10">
          <h1 className="text-33 font-bold">Design system</h1>
          <p className="max-w-[600px] text-16 text-muted-foreground">
            The tokens and parts every screen is built from. Mobile first at 360px. Light mode only for the MVP.
            The rules behind each choice are in <code className="text-13">docs/design/design-system.md</code>.
          </p>
        </div>

        <Section id="color" title="Color">
          <div className="flex flex-col gap-27">
            {Object.entries(ramps).map(([name, hexes]) => (
              <div key={name} className="flex flex-col gap-10">
                <h3 className="text-20 font-semibold capitalize">{name}</h3>
                <div className="grid grid-cols-4 gap-10 sm:grid-cols-11">
                  {hexes.map((hex, i) => (
                    <Swatch key={hex} hex={hex} label={String(steps[i])} />
                  ))}
                </div>
              </div>
            ))}
            <p className="text-13 text-muted-foreground">
              Brand 500 (#3a9a2c) is the exact brand green: icons and focus rings only. Brand 600 is the button fill
              (white text 4.6:1). Strawberry red (#e2334f) appears only in the logo and on the landing page.
            </p>

            <div className="flex flex-col gap-10">
              <h3 className="text-20 font-semibold">Surfaces</h3>
              <p className="text-13 text-muted-foreground">
                The page is the lightest tone. Each container nested inside steps darker. Cards have no border.
              </p>
              <div className="grid grid-cols-2 gap-10 sm:grid-cols-5">
                {surfaces.map((s) => (
                  <div key={s.name} className="flex flex-col gap-4">
                    <div className={`h-72 rounded-10 ${s.cls}`} />
                    <span className="text-13 font-medium">{s.name}</span>
                    <span className="text-13 text-muted-foreground">{s.note}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-10">
              <h3 className="text-20 font-semibold">Status</h3>
              <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
                {statusTones.map((t) => (
                  <div key={t.name} className="flex flex-col gap-6">
                    <div className={`flex h-44 items-center rounded-10 px-10 text-16 font-medium capitalize ${t.soft}`}>
                      {t.name}
                    </div>
                    <div className={`flex h-44 items-center rounded-10 px-10 text-16 font-medium text-white capitalize ${t.fill}`}>
                      {t.name}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        <Section id="type" title="Type">
          <p className="text-13 text-muted-foreground">Host Grotesk, 16 × 1.272ⁿ. Smallest text is 13px.</p>
          <div className="flex flex-col divide-y divide-border">
            {typeScale.map((t) => (
              <div key={t.size} className="flex flex-col gap-4 py-17 sm:flex-row sm:items-baseline sm:gap-27">
                <span className="w-116 shrink-0 text-13 text-muted-foreground tabular-nums">{t.size}</span>
                <span className={`${t.cls} min-w-0 truncate`}>Cold room in Jos</span>
                <span className="text-13 text-muted-foreground sm:ml-auto">{t.use}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section id="space" title="Spacing and radius">
          <p className="text-13 text-muted-foreground">
            Golden steps, 4 × 1.618ⁿ. Spacing base is 1px, so <code>p-17</code> is 17px.
          </p>
          <div className="flex flex-wrap items-end gap-17">
            {spacing.map((s) => (
              <div key={s} className="flex flex-col items-center gap-6">
                <div className="rounded-4 bg-brand-300" style={{ width: s, height: s }} />
                <span className="text-13 tabular-nums">{s}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-17">
            {radii.map(({ r, cls }) => (
              <div key={r} className="flex flex-col items-center gap-6">
                <div className={`size-72 bg-surface-high ${cls}`} />
                <span className="text-13 tabular-nums">{r}</span>
              </div>
            ))}
            <div className="flex flex-col items-center gap-6">
              <div className="h-72 w-116 rounded-full bg-surface-high" />
              <span className="text-13">full</span>
            </div>
          </div>
        </Section>

        <Section id="buttons" title="Buttons">
          <div className="flex flex-wrap items-center gap-10">
            <Button>Book this room</Button>
            <Button variant="secondary">Change dates</Button>
            <Button variant="outline">Call owner</Button>
            <Button variant="ghost">Skip for now</Button>
            <Button variant="destructive">Cancel booking</Button>
            <Button variant="link">See price details</Button>
          </div>
          <div className="flex flex-wrap items-center gap-10">
            <Button>
              <SearchIcon /> Search
            </Button>
            <Button>
              Continue <ArrowRightIcon />
            </Button>
            <Button disabled>
              <Spinner label="Paying" /> Paying…
            </Button>
            <Button disabled>Book this room</Button>
            <Button size="sm" variant="secondary">
              <PlusIcon /> Add unit
            </Button>
            <Button size="icon" variant="secondary" aria-label="Show on map">
              <MapPinIcon />
            </Button>
          </div>
          <div className="max-w-[360px]">
            <Button size="lg">Pay ₦70,000</Button>
          </div>
          <p className="text-13 text-muted-foreground">
            Height 44 (10 + 24 + 10), small 32. One primary button per screen. Labels start with a verb. On phones the
            main action is full width at the bottom.
          </p>
        </Section>

        <Section id="forms" title="Form fields">
          <div className="grid gap-27 sm:grid-cols-2">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="ds-phone">Phone number</FieldLabel>
                <Input id="ds-phone" type="tel" inputMode="tel" placeholder="0803 123 4567" />
                <FieldDescription>We send booking updates to this number by SMS.</FieldDescription>
              </Field>
              <Field data-invalid="true">
                <FieldLabel htmlFor="ds-qty">How much produce? (kg)</FieldLabel>
                <Input id="ds-qty" inputMode="numeric" defaultValue="9000" aria-invalid="true" />
                <FieldError>This room has 4,500 kg free. Enter 4,500 or less.</FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor="ds-produce">Produce</FieldLabel>
                <NativeSelect id="ds-produce" defaultValue="tomatoes">
                  <NativeSelectOption value="tomatoes">Tomatoes</NativeSelectOption>
                  <NativeSelectOption value="strawberries">Strawberries</NativeSelectOption>
                  <NativeSelectOption value="peppers">Peppers</NativeSelectOption>
                </NativeSelect>
              </Field>
            </FieldGroup>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="ds-from">Start date</FieldLabel>
                <div className="relative">
                  <Input id="ds-from" type="date" defaultValue="2026-12-16" className="pr-44" />
                  <CalendarIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 right-10 size-20 -translate-y-1/2 text-muted-foreground" />
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="ds-notes">Notes for the owner (optional)</FieldLabel>
                <Textarea id="ds-notes" placeholder="For example: I will arrive after 4 pm." />
              </Field>
              <Field>
                <FieldLabel htmlFor="ds-disabled">Business name</FieldLabel>
                <Input id="ds-disabled" disabled defaultValue="Plateau Cold Hub" />
                <FieldDescription>Contact support to change your business name.</FieldDescription>
              </Field>
            </FieldGroup>
          </div>

          <div className="flex flex-col gap-10">
            <h3 className="text-20 font-semibold">Verification code</h3>
            <InputOTP maxLength={6} aria-label="6-digit code">
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
            <p className="text-13 text-muted-foreground">Code is 123456 in mock mode.</p>
          </div>
        </Section>

        <Section id="choices" title="Choices">
          <FieldSet className="max-w-[480px]">
            <FieldLegend>What do you have?</FieldLegend>
            <FieldDescription>You can add the other kind later.</FieldDescription>
            <RadioGroup value={have} onValueChange={setHave}>
              {[
                { v: 'STATIONARY', t: 'Cold rooms', d: 'Farmers rent space by the day.', i: WarehouseIcon },
                { v: 'MOBILE', t: 'Refrigerated vehicles', d: 'Farmers book a trip.', i: TruckIcon },
                { v: 'BOTH', t: 'Both', d: 'Cold rooms and vehicles.', i: SnowflakeIcon },
              ].map(({ v, t, d, i: Icon }) => (
                <FieldLabel key={v} htmlFor={`ds-have-${v}`}>
                  <Field orientation="horizontal">
                    <Icon aria-hidden="true" className="size-27 shrink-0 text-brand-600" />
                    <FieldContent>
                      <FieldTitle>{t}</FieldTitle>
                      <FieldDescription>{d}</FieldDescription>
                    </FieldContent>
                    <RadioGroupItem value={v} id={`ds-have-${v}`} />
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
          </FieldSet>

          <div className="flex flex-col gap-10">
            <h3 className="text-20 font-semibold">Segmented control</h3>
            <ToggleGroup
              type="single"
              variant="segment"
              value={unitType}
              onValueChange={(v) => v && setUnitType(v)}
              className="max-w-[360px]"
              aria-label="Kind of storage"
            >
              <ToggleGroupItem value="STATIONARY">
                <WarehouseIcon aria-hidden="true" /> Cold room
              </ToggleGroupItem>
              <ToggleGroupItem value="MOBILE">
                <TruckIcon aria-hidden="true" /> Vehicle
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-10">
            <h3 className="text-20 font-semibold">Filter chips</h3>
            <ToggleGroup type="multiple" value={produce} onValueChange={setProduce} aria-label="Produce">
              {['tomatoes', 'strawberries', 'peppers', 'potatoes', 'leafy greens'].map((p) => (
                <ToggleGroupItem key={p} value={p} className="capitalize">
                  {p}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <Field orientation="horizontal" className="max-w-[480px]">
            <Checkbox id="ds-terms" defaultChecked />
            <FieldLabel htmlFor="ds-terms" className="font-normal">
              I agree to the storage terms
            </FieldLabel>
          </Field>

          <div className="flex flex-col gap-10">
            <h3 className="text-20 font-semibold">Tabs</h3>
            <Tabs defaultValue="upcoming" className="max-w-[480px]">
              <TabsList variant="line">
                <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                <TabsTrigger value="past">Past</TabsTrigger>
              </TabsList>
              <TabsContent value="upcoming" className="text-muted-foreground">
                Bookings that have not finished yet.
              </TabsContent>
              <TabsContent value="past" className="text-muted-foreground">
                Completed, cancelled and expired bookings.
              </TabsContent>
            </Tabs>
          </div>
        </Section>

        <Section id="status" title="Status">
          <div className="flex flex-col gap-10">
            <h3 className="text-20 font-semibold">Bookings</h3>
            <div className="flex flex-wrap gap-6">
              {bookingStatuses.map((s) => (
                <StatusBadge key={s} look={bookingStatusLook(s)} />
              ))}
              <StatusBadge look={bookingStatusLook('IN_PROGRESS', 'MOBILE')} />
            </div>
          </div>
          <div className="flex flex-col gap-10">
            <h3 className="text-20 font-semibold">Units</h3>
            <div className="flex flex-wrap gap-6">
              {unitStatuses.map((s) => (
                <StatusBadge key={s} look={unitStatusLook(s)} />
              ))}
            </div>
          </div>
          <div className="grid gap-10 sm:grid-cols-2">
            <Alert variant="danger">
              <ThermometerIcon />
              <AlertTitle>Cold Room A is too warm</AlertTitle>
              <AlertDescription>It is 14.2°C. Safe range is 2 to 8°C. Check the door and the cooling unit.</AlertDescription>
            </Alert>
            <Alert variant="warning">
              <WifiOffIcon />
              <AlertTitle>Sensor offline</AlertTitle>
              <AlertDescription>No reading from Reefer Van 2 for 10 minutes. Check its power.</AlertDescription>
            </Alert>
            <Alert variant="info">
              <TriangleAlertIcon />
              <AlertTitle>Space held for 15 minutes</AlertTitle>
              <AlertDescription>Pay before 4:15 pm to keep this booking.</AlertDescription>
            </Alert>
            <Alert>
              <WifiOffIcon />
              <AlertTitle>You are offline</AlertTitle>
              <AlertDescription>We will show new prices when you are back online.</AlertDescription>
              <AlertAction>
                <Button size="sm" variant="secondary">
                  Try again
                </Button>
              </AlertAction>
            </Alert>
          </div>
        </Section>

        <Section id="cards" title="Cards">
          <div className="grid gap-17 sm:grid-cols-2">
            <Card>
              <div className="flex h-116 items-center justify-center bg-surface-high text-muted-foreground">
                <WarehouseIcon aria-hidden="true" className="size-44" />
              </div>
              <CardHeader>
                <CardTitle>Cold Room A</CardTitle>
                <CardDescription>Plateau Cold Hub · Rayfield, Jos · 0.4 km</CardDescription>
              </CardHeader>
              <CardContent className="flex items-end justify-between gap-10">
                <div className="flex flex-col">
                  <span className="text-13 text-muted-foreground">7 days, 500 kg</span>
                  <span className="text-20 font-semibold tabular-nums">₦70,000</span>
                </div>
                <StatusBadge look={{ label: '4,500 kg free', tone: 'success', icon: PackageIcon }} />
              </CardContent>
            </Card>

            <Card aria-busy="true" aria-label="Loading cold rooms">
              <Skeleton className="h-116 rounded-none" />
              <CardHeader>
                <Skeleton className="h-20 w-1/2" />
                <Skeleton className="h-16 w-3/4" />
              </CardHeader>
              <CardContent className="flex justify-between">
                <Skeleton className="h-27 w-116" />
                <Skeleton className="h-24 w-72 rounded-full" />
              </CardContent>
            </Card>
          </div>
          <div className="flex max-w-[480px] flex-col gap-10">
            <div className="flex justify-between text-13">
              <span className="font-medium">Step 2 of 4</span>
              <span className="text-muted-foreground">Business details</span>
            </div>
            <Progress value={50} aria-label="Sign-up progress" />
          </div>
        </Section>

        <Section id="empty" title="Empty state">
          <Card>
            <Empty>
              <EmptyHeader>
                <EmptyMedia>
                  <SnowflakeIcon />
                </EmptyMedia>
                <EmptyTitle>No cold rooms near Bokkos</EmptyTitle>
                <EmptyDescription>Try a wider area or other dates. New rooms join every week.</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button>Search a wider area</Button>
              </EmptyContent>
            </Empty>
          </Card>
        </Section>

        <Section id="overlays" title="Sheets, dialogs and toasts">
          <div className="flex flex-wrap gap-10">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="secondary">Open bottom sheet</Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Price details</SheetTitle>
                  <SheetDescription>Cold Room A · 16–23 Dec</SheetDescription>
                </SheetHeader>
                <SheetBody>
                  <dl className="flex flex-col gap-10 text-16">
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">500 kg × 7 days × ₦20</dt>
                      <dd className="tabular-nums">₦70,000</dd>
                    </div>
                    <div className="flex justify-between border-t border-border pt-10 font-semibold">
                      <dt>Total</dt>
                      <dd className="tabular-nums">₦70,000</dd>
                    </div>
                  </dl>
                </SheetBody>
                <SheetFooter>
                  <Button size="lg">Book and pay</Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>

            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">Open dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Cancel this booking?</DialogTitle>
                  <DialogDescription>
                    You get ₦70,000 back within 3 working days. The space goes back to other farmers.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="destructive">Cancel booking</Button>
                  <DialogClose asChild>
                    <Button variant="secondary">Keep booking</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button variant="ghost" onClick={() => toast.success('Unit saved', { description: 'Cold Room C is now in review.' })}>
              Show toast
            </Button>
          </div>
        </Section>

        <Section id="nav" title="Navigation">
          <p className="text-13 text-muted-foreground">
            Phones use a floating tab bar (shown at the bottom of this page). The owner's main action, New booking for a
            walk-in farmer, sits beside the bar as its own circle. Larger screens use a top bar.
          </p>
        </Section>
      </main>

      <FloatingTabBar
        items={[
          { to: '/design-system', label: 'Home', icon: HomeIcon, end: true },
          { to: '/owner', label: 'Units', icon: WarehouseIcon },
          { to: '/farmer', label: 'Bookings', icon: CalendarIcon },
          { to: '/admin', label: 'Account', icon: UserIcon },
        ]}
        action={{ label: 'New booking', icon: PlusIcon, onClick: () => toast('New booking for a walk-in farmer') }}
      />
    </div>
  );
}
