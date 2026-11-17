import {
  Bars3BottomLeftIcon,
  Bars3BottomRightIcon,
  Bars3Icon,
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
} from "@heroicons/react/24/outline"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export default function ToggleGroupExample() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <ToggleGroup variant="outline" multiple>
        <ToggleGroupItem value="bold" aria-label="Bold">
          <BoldIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Italic">
          <ItalicIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="underline" aria-label="Underline">
          <UnderlineIcon />
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup spacing={0} defaultValue={["left"]}>
        <ToggleGroupItem value="left" aria-label="Align left">
          <Bars3BottomLeftIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Align center">
          <Bars3Icon />
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Align right">
          <Bars3BottomRightIcon />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}
