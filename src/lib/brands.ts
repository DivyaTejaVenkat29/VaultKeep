import directory from "@/data/brands.json";
export const brands: Record<
  string,
  { url: string; phone: string; email: string }
> = directory;
export function brandSupport(brand: string) {
  return Object.entries(brands).find(
    ([key]) => key.toLowerCase() === brand.toLowerCase(),
  )?.[1];
}
