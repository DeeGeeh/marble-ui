import {
  CitedAnswer,
  type CitedSegment,
  type CitedSource,
} from "@/components/ui/cited-answer"

const segments: CitedSegment[] = [
  {
    text: "You can return the lamp until January 14, because it was a holiday order. ",
    cite: ["returns", "order"],
  },
  { text: "Broken items ship back for free, ", cite: ["returns"] },
  { text: "so you only need to print the label." },
  {
    text: "The refund reaches your card within three days of the lamp arriving. ",
    cite: ["refunds"],
    paragraph: true,
  },
  { text: "You'll get an email when it does." },
]

const sources: CitedSource[] = [
  {
    id: "returns",
    site: "Return policy",
    title: "Returns during the holidays",
    date: "Nov 1, 2026",
    url: "https://example.com/returns",
    quote:
      "Orders placed between November 15 and December 31 can be returned until January 14. We cover return shipping when an item arrives broken.",
    highlight: ["until January 14", "We cover return shipping"],
  },
  {
    id: "order",
    site: "Order #4821",
    title: "Desk lamp, delivered",
    date: "Dec 12, 2026",
    quote: "Placed December 9. Delivered December 12. Paid by Visa.",
    highlight: ["Placed December 9"],
  },
  {
    id: "refunds",
    site: "Payments handbook",
    title: "How long refunds take",
    date: "Mar 3, 2026",
    url: "https://example.com/refunds",
    quote:
      "Card refunds are sent the day a return is checked in. Most banks show them within three days. Bank transfers can take up to five.",
    highlight: ["within three days"],
  },
]

export default function CitedAnswerExample() {
  return (
    <CitedAnswer
      className="max-w-lg"
      segments={segments}
      sources={sources}
      pagesRead={12}
    />
  )
}
