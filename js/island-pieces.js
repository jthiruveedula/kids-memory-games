// What each game adds to the island once it has been finished. Pure strings, importable in Node.
export function pieceFor(id) {
  return { kind: id, slot: 0, svg: '<path class="f-leaf" d="M0 0L10 -26L20 0Z"/>' };
}
export const built = state => Object.entries(state?.games ?? {}).filter(([, g]) => g?.trips > 0).map(([id]) => id);
