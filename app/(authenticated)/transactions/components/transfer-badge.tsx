"use client";

import { ArrowLeftRight } from "lucide-react";

type TransferBadgeProps = {
  accountName: string;
  isOutgoing: boolean; // negative amount = transfer TO another account
};

export function TransferBadge({ accountName, isOutgoing }: TransferBadgeProps) {
  const label = isOutgoing
    ? `Transfer to ${accountName}`
    : `Transfer from ${accountName}`;

  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      <ArrowLeftRight className="h-4 w-4" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
