"use client"

import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@/components/ui/questionnaire"
import { toast } from "@/components/ui/toast"

const items = [
  {
    name: "direction",
    required: true,
    choices: [
      { value: "timeline" },
      { value: "approvals" },
      { value: "handoffs" },
    ],
  },
  {
    name: "signals",
    choices: [
      { value: "progress" },
      { value: "decisions" },
      { value: "risks" },
    ],
  },
  {
    name: "timing",
    required: true,
    choices: [{ value: "now" }, { value: "next" }, { value: "later" }],
  },
] as const

export default function QuestionnaireExample() {
  return (
    <Questionnaire
      className="max-w-sm"
      defaultItem="direction"
      items={items}
      shortcuts="letters"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        toast.add({
          title: "Plan saved",
          description: [
            data.get("direction"),
            data.getAll("signals").join(", ") || "no updates",
            data.get("timing"),
          ].join(" · "),
        })
      }}
    >
      <QuestionnaireProgress />

      <QuestionnaireItem name="direction" required>
        <QuestionnaireTitle>What should the agent build?</QuestionnaireTitle>
        <QuestionnaireDescription>
          Choose one, or write your own.
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="timeline">Timeline</QuestionnaireChoice>
          <QuestionnaireChoice value="approvals">Approvals</QuestionnaireChoice>
          <QuestionnaireChoice value="handoffs">Handoffs</QuestionnaireChoice>
          <QuestionnaireInput
            aria-label="Another feature"
            placeholder="Something else…"
          />
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>

      <QuestionnaireItem multiple name="signals">
        <QuestionnaireTitle>What should updates include?</QuestionnaireTitle>
        <QuestionnaireDescription>
          Select all that apply, or skip.
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="progress">Progress</QuestionnaireChoice>
          <QuestionnaireChoice value="decisions">Decisions</QuestionnaireChoice>
          <QuestionnaireChoice value="risks">Risks</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>

      <QuestionnaireItem name="timing" required>
        <QuestionnaireTitle>When should work begin?</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="now">Now</QuestionnaireChoice>
          <QuestionnaireChoice value="next">Next cycle</QuestionnaireChoice>
          <QuestionnaireChoice value="later">Later</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>

      <QuestionnaireActions>
        <QuestionnairePrevious />
        <QuestionnaireSkip />
        <QuestionnaireNext>Next</QuestionnaireNext>
        <QuestionnaireSubmit>Save</QuestionnaireSubmit>
      </QuestionnaireActions>
    </Questionnaire>
  )
}
