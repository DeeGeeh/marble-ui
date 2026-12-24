import { InlineDiff } from "@/components/ui/inline-diff"

const original =
  "You can return any item that you have purchased from us within 30 days. To start a return, please navigate to your order page and print the label. We will make every effort to refund you as soon as we possibly can."

const suggested =
  "You can return any item within 30 days. To start a return, open your order page and print the label. We refund you within three days."

export default function InlineDiffExample() {
  return (
    <InlineDiff
      className="max-w-xl"
      label="Suggested by AI · Make it shorter"
      original={original}
      suggested={suggested}
    />
  )
}
