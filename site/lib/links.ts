export function productPath({ categorySlug, tag }: { categorySlug: string; tag: string }): string {
  return `/furniture/${categorySlug}/${tag.toLowerCase()}`;
}
