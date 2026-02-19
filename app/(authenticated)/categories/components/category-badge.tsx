/**
 * CategoryBadge Component
 *
 * Reusable colored chip displaying a category's emoji icon and name.
 * Uses inline style for dynamic hex color with opacity variants.
 */

type CategoryBadgeProps = {
  category: {
    name: string;
    color: string | null;
    icon: string | null;
  };
  size?: "sm" | "default";
};

export function CategoryBadge({ category, size = "default" }: CategoryBadgeProps) {
  const { name, color, icon } = category;

  const style = color
    ? {
        backgroundColor: `${color}20`, // 12% opacity background
        color: color,
        borderColor: `${color}40`, // 25% opacity border
      }
    : undefined;

  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-full border font-medium",
        !color && "bg-muted text-muted-foreground border-border",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
    >
      {icon && <span>{icon}</span>}
      <span>{name}</span>
    </span>
  );
}
