/** Nominal typing for Opticarm primitives. */

declare const OPTICARM_BRAND: unique symbol;
export type Nominal<T, Tag extends string> = T & { readonly [OPTICARM_BRAND]: Tag };
export function tag<T, Tag extends string>(value: T, _tag: Tag): Nominal<T, Tag> {
  void _tag;
  return value as Nominal<T, Tag>;
}
export function untag<T, Tag extends string>(value: Nominal<T, Tag>): T {
  return value as T;
}
export function sameTag<T, Tag extends string>(
  left: Nominal<T, Tag>,
  right: Nominal<T, Tag>,
): boolean {
  return untag(left) === untag(right);
}
