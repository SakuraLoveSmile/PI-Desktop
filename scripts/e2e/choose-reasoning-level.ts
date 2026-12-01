/** Exercise React's native range input from a renderer fixture. The separate
 * pointer suite clicks and drags the real Chromium control at each mark. */
export function chooseReasoningLevel(surface: ParentNode, level: string) {
  const input = surface.querySelector<HTMLInputElement>(".composer-thinking-range");
  const marks = Array.from(surface.querySelectorAll<HTMLElement>(".composer-thinking-dot"));
  const index = marks.findIndex((mark) => mark.dataset.level === level);
  if (!input || index < 0) throw new Error(`Unavailable reasoning level: ${level}`);
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  setter.call(input, String(index));
  input.dispatchEvent(new Event("input", { bubbles: true }));
}
