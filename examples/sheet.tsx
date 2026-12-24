import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"

const toggles = [
  { id: "digest", label: "Weekly digest", on: true },
  { id: "mentions", label: "Mentions", on: true },
  { id: "launches", label: "Product updates", on: false },
]

export default function SheetExample() {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" />}>
        Open sheet
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Settings</SheetTitle>
          <SheetDescription>Adjust your preferences.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="sheet-name">Name</FieldLabel>
              <Input id="sheet-name" defaultValue="Ada Lovelace" />
            </Field>
            <Field>
              <FieldLabel htmlFor="sheet-email">Email</FieldLabel>
              <Input
                id="sheet-email"
                type="email"
                defaultValue="ada@example.com"
              />
            </Field>
            <Separator />
            {toggles.map((toggle) => (
              <Field key={toggle.id} orientation="horizontal">
                <FieldLabel htmlFor={`sheet-${toggle.id}`}>
                  {toggle.label}
                </FieldLabel>
                <Switch id={`sheet-${toggle.id}`} defaultChecked={toggle.on} />
              </Field>
            ))}
          </FieldGroup>
        </SheetBody>
        <SheetFooter>
          <SheetClose render={<Button variant="outline" />}>Cancel</SheetClose>
          <SheetClose render={<Button />}>Save</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
