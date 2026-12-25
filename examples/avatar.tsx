import {
  CheckIcon,
  ExclamationTriangleIcon,
  MinusIcon,
  MoonIcon,
  XMarkIcon,
} from "@heroicons/react/16/solid"

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
  AvatarStatus,
} from "@/components/ui/avatar"

export default function AvatarExample() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <Avatar size="lg">
        <AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
        <AvatarFallback>CN</AvatarFallback>
        <AvatarStatus
          label="Settings need attention"
          className="text-destructive"
        >
          <ExclamationTriangleIcon className="stroke-none" />
        </AvatarStatus>
      </Avatar>
      <Avatar>
        <AvatarFallback>DG</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>AB</AvatarFallback>
        <AvatarStatus label="Online" className="text-primary-text">
          <CheckIcon />
        </AvatarStatus>
      </Avatar>
      <Avatar>
        <AvatarFallback>CD</AvatarFallback>
        <AvatarStatus label="Away" className="text-muted-foreground">
          <MoonIcon />
        </AvatarStatus>
      </Avatar>
      <Avatar>
        <AvatarFallback>EF</AvatarFallback>
        <AvatarStatus label="Busy" className="text-destructive">
          <MinusIcon className="stroke-1" />
        </AvatarStatus>
      </Avatar>
      <Avatar>
        <AvatarFallback>GH</AvatarFallback>
        <AvatarStatus label="Offline" className="text-muted-foreground">
          <XMarkIcon />
        </AvatarStatus>
      </Avatar>
      <AvatarGroup>
        {["AB", "CD", "EF"].map((initials) => (
          <Avatar key={initials}>
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        ))}
      </AvatarGroup>
    </div>
  )
}
