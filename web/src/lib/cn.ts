type ClassValue = string | false | null | undefined | 0;

/** Joins class names, skipping falsy values. Components avoid conflicting utilities instead of merging them. */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
