import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness, House, MapPin, Tag } from "lucide-react";
import { isPincodeDeliverable, resolvePincode } from "@/api/geo.api";
import {
  deliveryPinCartCityMessage,
  isDeliveryPinInCartCity,
  pinLookupMessage,
  pinResolveErrorMessage,
} from "@/lib/pin-delivery-message";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { isInsideIndiaBounds } from "@/module/geo/lib/india-map";
import { AddressLocationStep } from "./AddressLocationStep";

const labels = [
  { name: "Home", icon: House },
  { name: "Work", icon: BriefcaseBusiness },
  { name: "Other", icon: Tag },
];

export function AddressFormDialog({ open, onOpenChange, submitting, ...props }) {
  return (
    <Dialog open={open} onOpenChange={submitting ? undefined : onOpenChange}>
      {open && <AddressForm {...props} submitting={submitting} />}
    </Dialog>
  );
}

function AddressForm({
  title = "Add address",
  submitLabel = "Save address",
  initial,
  submitting,
  onSubmit,
  contextCityId = null,
  contextCityName = "",
  contextCityPinHint = false,
}) {
  const [form, setForm] = useState(() => ({
    label: "Home",
    address: "",
    pincode: "",
    landmark: "",
    isDefault: false,
    ...initial,
  }));
  const [choosing, setChoosing] = useState(
    !isInsideIndiaBounds(initial?.latitude, initial?.longitude),
  );
  const [custom, setCustom] = useState(
    initial?.label && !["Home", "Work"].includes(initial.label) ? initial.label : "",
  );
  const [showErrors, setShowErrors] = useState(false);
  const { pincode } = form;
  const complete = pincode.length === 6;
  const lookup = useQuery({
    queryKey: ["address-pin", pincode, contextCityId],
    queryFn: () => resolvePincode(pincode, { cityId: contextCityId }),
    enabled: !choosing && complete,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const mismatch = contextCityId && !isDeliveryPinInCartCity(lookup.data, contextCityId);
  const deliverable = isPincodeDeliverable(lookup.data) && !mismatch && !lookup.isError;
  const addressInvalid = form.address.trim().length < 6 || form.address.length > 500;
  const other = !["Home", "Work"].includes(form.label);
  const label = other ? custom.trim() || "Other" : form.label;

  function handleSave(event) {
    event.preventDefault();
    setShowErrors(true);
    if (submitting || lookup.isFetching || addressInvalid || !complete || !deliverable) return;
    const city = lookup.data.city;
    onSubmit({
      label,
      address: form.address.trim(),
      landmark: form.landmark.trim() || (initial ? null : undefined),
      pincode,
      cityId: city.id,
      cityName: city.name || undefined,
      setDefault: form.isDefault,
      latitude: form.latitude,
      longitude: form.longitude,
      geoSource: "geocode_manual",
    });
  }

  return (
    <DialogContent
      initialFocus={false}
      className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
    >
      <DialogHeader className="shrink-0 px-5 pt-5 pb-4 pr-14">
        <DialogTitle className="text-lg font-semibold">
          {choosing ? "Choose delivery location" : title}
        </DialogTitle>
        <DialogDescription>
          {choosing
            ? "Search or move the map to place the pin at your entrance."
            : "Check the address and add your flat or house number."}
        </DialogDescription>
      </DialogHeader>
      {choosing ? (
        <AddressLocationStep
          initial={form}
          cityName={contextCityName}
          onConfirm={(location) => {
            setForm({ ...form, ...location });
            setShowErrors(false);
            setChoosing(false);
          }}
        />
      ) : (
        <form onSubmit={handleSave} className="flex min-h-0 flex-col">
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 pb-4">
            <Field className="gap-1.5">
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="addr-line">Full address</FieldLabel>
                <Button type="button" size="sm" variant="link" className="px-0"
                  disabled={submitting} onClick={() => setChoosing(true)}>
                  <MapPin /> Change pin
                </Button>
              </div>
              <Textarea
                id="addr-line"
                rows={3}
                maxLength={500}
                placeholder="Flat, building, street and area"
                value={form.address}
                aria-invalid={showErrors && addressInvalid}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
              {showErrors && addressInvalid && (
                <p role="alert" className="text-sm text-destructive">Enter 6 to 500 characters.</p>
              )}
            </Field>
            <Field className="gap-2">
              <FieldLabel htmlFor="addr-pin">PIN code</FieldLabel>
              <Input
                id="addr-pin"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit PIN code"
                value={pincode}
                aria-invalid={complete ? !lookup.isPending && !deliverable : showErrors}
                onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
              />
              <div role="status" className="text-xs text-muted-foreground">
                {!complete ? (
                  showErrors ? <span className="text-destructive">Enter a 6-digit PIN code.</span>
                    : contextCityPinHint && contextCityName && <>Use a PIN in {contextCityName}.</>
                ) : lookup.isFetching ? (
                  <span className="flex items-center gap-2"><Spinner /> Checking delivery…</span>
                ) : lookup.isError ? (
                  <span className="text-destructive">
                    {pinResolveErrorMessage(lookup.error)}{" "}
                    <button type="button" className="underline" onClick={() => lookup.refetch()}>Retry</button>
                  </span>
                ) : (
                  <span className={deliverable ? "text-emerald-700 dark:text-emerald-400" : "text-destructive"}>
                    {mismatch
                      ? deliveryPinCartCityMessage(lookup.data, contextCityName || "your city")
                      : pinLookupMessage(lookup.data)}
                  </span>
                )}
              </div>
            </Field>
            <Field className="gap-2">
              <FieldLabel htmlFor="addr-landmark">Landmark (optional)</FieldLabel>
              <Input id="addr-landmark" maxLength={200} value={form.landmark}
                placeholder="Nearby shop or building"
                onChange={(e) => setForm({ ...form, landmark: e.target.value })} />
            </Field>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Save as</legend>
              <div className="grid grid-cols-3 gap-2">
                {labels.map(({ name, icon: Icon }) => (
                  <Button type="button" key={name} variant="outline" className="px-1 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
                    aria-pressed={name === "Other" ? other : name === form.label}
                    onClick={() => setForm({ ...form, label: name })}>
                    <Icon /> {name}
                  </Button>
                ))}
              </div>
              {other && (
                <Input aria-label="Custom label" maxLength={80} placeholder="Custom label, e.g. Venue"
                  value={custom} onChange={(e) => setCustom(e.target.value)} />
              )}
            </fieldset>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isDefault} className="size-4 accent-primary"
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
              Set as default address
            </label>
          </div>
          <div className="border-t p-4">
            <Button type="submit" size="lg" className="w-full"
              disabled={submitting || (complete && (lookup.isFetching || !deliverable))}>
              {submitting && <Spinner />} {submitLabel}
            </Button>
          </div>
        </form>
      )}
    </DialogContent>
  );
}
