// The tag filter chips on the design grid, in the order they are shown.
export const TAG_FILTERS = ['آيات قرآنية', 'سنن نبوية', 'أحاديث نبوية', 'مقولات عربية'];

// A tag that has no chip cannot be filtered, so the build fails instead of quietly
// hiding the card from every filter but "all".
export function assertKnownTags(tags: string[]): void {
  const unknown = [...new Set(tags)].filter((tag) => !TAG_FILTERS.includes(tag));
  if (unknown.length) {
    throw new Error(
      `Unknown design tag(s): ${unknown.join(', ')}. Add them to TAG_FILTERS in src/lib/tags.ts.`
    );
  }
}
