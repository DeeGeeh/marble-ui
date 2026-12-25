"use client"

import { DateRangePicker } from "@/components/ui/date-range-picker"

export default function DateRangePickerExample() {
  return (
    <DateRangePicker
      compare
      defaultValue={{
        from: new Date(2026, 10, 26),
        to: new Date(2026, 11, 25),
      }}
    />
  )
}
