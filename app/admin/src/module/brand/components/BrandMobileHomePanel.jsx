import { useEffect, useState } from "react"
import { getApiError } from "@/api/api"
import { getBrandSite, patchBrandSite } from "@/api/brand.api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { ProductMediaPickerDialog } from "@/module/catalog/components/ProductMediaPickerDialog"
import { toGalleryItem } from "@/module/catalog/components/ProductMediaGallery"

export function BrandMobileHomePanel() {
  const [site, setSite] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    getBrandSite()
      .then((data) => {
        if (!cancelled) setSite(data)
      })
      .catch((err) => {
        if (!cancelled) toast.add({ title: getApiError(err), type: "error" })
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function onPick(picked) {
    const row = picked[0] ? toGalleryItem(picked[0]) : null
    if (!row?.uploadId || !site) return
    setSite({
      ...site,
      mobileInstantPromoMascotUploadId: row.uploadId,
      mobileInstantPromoMascotUrl: row.url ?? site.mobileInstantPromoMascotUrl,
    })
    setPickerOpen(false)
  }

  function clearMascot() {
    if (!site) return
    setSite({
      ...site,
      mobileInstantPromoMascotUploadId: null,
      mobileInstantPromoMascotUrl: null,
    })
  }

  async function onSave() {
    if (!site) return
    setSaving(true)
    try {
      const next = await patchBrandSite({
        mobileInstantPromoEnabled: site.mobileInstantPromoEnabled === true,
        mobileInstantPromoHeadline1: site.mobileInstantPromoHeadline1?.trim() || "Need decoration",
        mobileInstantPromoHeadline2: site.mobileInstantPromoHeadline2?.trim() || "in 60 minutes?",
        mobileInstantPromoMascotUploadId: site.mobileInstantPromoMascotUploadId ?? null,
      })
      setSite(next)
      toast.add({ title: "Mobile home promo saved", type: "success" })
    } catch (err) {
      toast.add({ title: getApiError(err), type: "error" })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    )
  }

  const enabled = site?.mobileInstantPromoEnabled === true
  const mascotPreview = site?.mobileInstantPromoMascotUrl

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Mobile home promo</CardTitle>
          <CardDescription>
            When enabled, the mobile website home screen shows the instant promo block (headline, Book instant,
            Schedule later, and location row) instead of the CMS hero banner slider. Desktop is unchanged.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="mobile-instant-promo-enabled">Show instant promo on mobile</Label>
              <p className="text-sm text-muted-foreground">Replaces the hero banner on phones.</p>
            </div>
            <Switch
              id="mobile-instant-promo-enabled"
              checked={enabled}
              onCheckedChange={(checked) => setSite({ ...site, mobileInstantPromoEnabled: checked })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="mobile-promo-headline-1">Headline line 1</Label>
              <Input
                id="mobile-promo-headline-1"
                value={site.mobileInstantPromoHeadline1 ?? ""}
                onChange={(e) => setSite({ ...site, mobileInstantPromoHeadline1: e.target.value })}
                placeholder="Need decoration"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mobile-promo-headline-2">Headline line 2 (accent)</Label>
              <Input
                id="mobile-promo-headline-2"
                value={site.mobileInstantPromoHeadline2 ?? ""}
                onChange={(e) => setSite({ ...site, mobileInstantPromoHeadline2: e.target.value })}
                placeholder="in 60 minutes?"
              />
            </div>
          </div>

          <div className="rounded-lg border border-border p-6">
            <p className="mb-3 text-sm font-medium text-zinc-900">Mascot (optional)</p>
            <p className="mb-3 text-sm text-muted-foreground">Shown in the top-right of the promo card. GIF supported.</p>
            <div className="flex min-h-20 items-center gap-4">
              {mascotPreview ? (
                <div className="flex size-16 items-center justify-center overflow-hidden rounded-xl bg-black">
                  <img src={mascotPreview} alt="" className="size-14 object-contain" />
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">No mascot selected</span>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => setPickerOpen(true)}
              >
                Choose image
              </Button>
              {mascotPreview ? (
                <Button type="button" size="sm" variant="outline" onClick={clearMascot}>
                  Remove
                </Button>
              ) : null}
            </div>
          </div>

          <Button type="button" onClick={onSave} disabled={saving}>
            Save mobile home promo
          </Button>
        </CardContent>
      </Card>
      <ProductMediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        attached={[]}
        max={1}
        kinds={["image"]}
        onAdd={onPick}
      />
    </>
  )
}
