"use client"

import * as React from "react"
import {
  SiAirbnb,
  SiGooglecalendar,
  SiNotion,
  SiWikipedia,
} from "@icons-pack/react-simple-icons"
import { useInterval } from "usehooks-ts"
import { AIAnswer } from "@/components/ui/ai-answer"
import type { CitedSource } from "@/components/ui/cited-answer"

const sources: CitedSource[] = [
  {
    id: "plan",
    site: "Notion",
    title: "Offsite plan: shortlist and budget",
    icon: <SiNotion />,
    quote: "Budget is €3,000 for the house. Walkable, quiet, sleeps twelve.",
  },
  {
    id: "dates",
    site: "Calendar",
    title: "Team availability in May",
    icon: <SiGooglecalendar />,
    quote: "May 14 to 16 is open for everyone. Jonas joins on day two.",
  },
  {
    id: "alfama",
    site: "Wikipedia",
    title: "Alfama, the oldest district of Lisbon",
    url: "https://en.wikipedia.org/wiki/Alfama",
    icon: <SiWikipedia />,
    quote:
      "Alfama spreads down the slope between São Jorge Castle and the Tagus.",
  },
  {
    id: "houses",
    site: "Airbnb",
    title: "Two linked houses, sleeps 12",
    icon: <SiAirbnb />,
    quote: "€960 a night. Two houses joined by a courtyard.",
  },
  {
    id: "hotel",
    site: "Hotel quote",
    title: "Twelve rooms for three nights",
    quote: "€3,600 in total, breakfast included.",
  },
  {
    id: "flights",
    site: "Flights",
    title: "Berlin and Munich to Lisbon, May 14",
    quote: "Direct from Berlin, lands 10:05. Direct from Munich, lands 10:25.",
  },
]

const answer = `**Alfama** is the best fit for twelve people: walkable, quiet in the mornings and inside your budget [1,3].

- **Dates:** May 14 to 16 works for everyone, and Jonas joins on day two [2].
- **Stay:** two linked houses come to €2,880 for three nights, 20% less than the hotel [4,5].
- **Flights:** direct flights from Berlin and Munich land before 10:30, so day one can start after lunch [6].

Book the houses this week, since only one weekend in May is still free [4].`

const chunks = answer.match(/\s*\S+/g) ?? []
const READING = 40

export default function AIAnswerExample() {
  const [step, setStep] = React.useState(0)
  const [stopped, setStopped] = React.useState(false)
  const written = Math.max(0, step - READING)
  const done = written >= chunks.length

  useInterval(() => setStep(step + 1), done || stopped ? null : 45)

  return (
    <div className="min-h-160 w-full max-w-xl">
      <AIAnswer
        question="Where should we hold the team offsite in Lisbon?"
        sources={sources}
        answer={chunks.slice(0, written).join("")}
        status={
          stopped
            ? "stopped"
            : done
              ? "done"
              : written > 0
                ? "writing"
                : "reading"
        }
        followUps={["Compare the houses with the hotel", "Plan the three days"]}
        onStop={() => setStopped(true)}
        onRegenerate={() => {
          setStopped(false)
          setStep(0)
        }}
        onFeedback={() => {}}
      />
    </div>
  )
}
