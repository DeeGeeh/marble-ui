"use client"

import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control"

export default function SegmentedControlExample() {
  return (
    <SegmentedControl
      render={<RadioGroupPrimitive aria-label="Range" defaultValue="week" />}
    >
      {["Day", "Week", "Month"].map((label) => (
        <SegmentedControlItem
          key={label}
          render={<RadioPrimitive.Root value={label.toLowerCase()} />}
        >
          {label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}
