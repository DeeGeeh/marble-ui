import { plugin as shadcn } from "@shadcn/lint"
import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { shadcn },
    rules: {
      "shadcn/no-unknown-classes": "error",
      "no-restricted-syntax": [
        "error",
        {
          // Control marks such as the radio's use a *-foreground colour and stay allowed.
          selector: String.raw`JSXOpeningElement[selfClosing=true] Literal[value=/^(?=.*(^|\s)(size-(0\.5|1|1\.5|2|2\.5|3)|h-(1|1\.5|2|2\.5|3) w-(1|1\.5|2|2\.5|3))(\s|$))(?=.*(^|\s)rounded-full(\s|$))(?=.*(^|\s)bg-(?!\S*-foreground))/]`,
          message:
            "No accent dots. Show state with text, an icon or an action instead.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "lucide-react",
              message:
                "Lucide is banned. Use @heroicons/react/24/outline (e.g. XIcon -> XMarkIcon, SearchIcon -> MagnifyingGlassIcon).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["app/**/*.{ts,tsx}", "examples/**/*.{ts,tsx}"],
    rules: {
      "shadcn/no-raw-colors": "error",
      "shadcn/no-arbitrary-values": "error",
      "shadcn/no-restyle": [
        "error",
        {
          allow: ["layout"],
          contracts: [
            { pattern: "^Spinner$", allow: ["layout", "text-*"] },
            { pattern: "^AvatarStatus$", allow: ["layout", "text-*"] },
            { pattern: "^Skeleton$", allow: ["layout", "shape"] },
            {
              pattern: "^MessageScrollerContent$",
              allow: ["layout", "spacing"],
            },
            {
              pattern: "^ContextMenuTrigger$",
              allow: ["layout", "shape", "spacing", "typography", "color"],
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
])

export default eslintConfig
