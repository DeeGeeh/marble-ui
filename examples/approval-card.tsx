"use client"

import { ArrowUpIcon, ReceiptRefundIcon } from "@heroicons/react/24/outline"
import { ApprovalCard } from "@/components/ui/approval-card"

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export default function ApprovalCardExample() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <ApprovalCard
        title="Refund Nora Lind"
        description="Order #4821 · Desk lamp"
        icon={<ReceiptRefundIcon />}
        risk="medium"
        details={[
          { label: "Amount", value: "€48.00" },
          { label: "To", value: "Visa ending 4417" },
          { label: "Reason", value: "Broken on arrival" },
        ]}
        allowAlways
        onApprove={() => wait(900)}
      />
      <ApprovalCard
        title="Deploy to production"
        description="storefront · main"
        icon={<ArrowUpIcon />}
        risk="high"
        details={[
          { label: "Commit", value: "Fix checkout total on mobile" },
          { label: "Checks", value: "42 passed" },
        ]}
        actions="tray"
        expiresIn={300}
        onApprove={() => wait(900)}
      />
    </div>
  )
}
