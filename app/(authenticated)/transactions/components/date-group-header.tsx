/**
 * Date Group Header Component
 *
 * Sticky header that groups transactions by date.
 * Shows "Today", "Yesterday", or formatted date like "Feb 15".
 */

import { isToday, isYesterday, format } from "date-fns";

type DateGroupHeaderProps = {
  date: Date;
};

export default function DateGroupHeader({ date }: DateGroupHeaderProps) {
  // Format date based on recency
  let label: string;
  if (isToday(date)) {
    label = "Today";
  } else if (isYesterday(date)) {
    label = "Yesterday";
  } else {
    label = format(date, "MMM d");
  }

  return (
    <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm px-4 py-2">
      <h3 className="text-sm font-semibold text-muted-foreground">{label}</h3>
    </div>
  );
}
