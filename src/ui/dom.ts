/** Creates an element with a class and optional text. Text always goes through textContent. */
export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** A `type="button"` button (never a form's submit) with a class and optional text, as `element`. */
export function newButton(className: string, text?: string): HTMLButtonElement {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

/** Sets text only when it changed, so screen readers and layout aren't disturbed every frame. */
export function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

/**
 * Shows or hides only when it changed: an attribute written every frame, even with the same value,
 * is a DOM mutation each time (style work, and anything watching the page reacts).
 */
export function setHidden(node: HTMLElement, hidden: boolean): void {
  if (node.hidden !== hidden) node.hidden = hidden;
}

/** Sets an attribute only when it changed (see `setHidden`). */
export function setAttr(node: HTMLElement, name: string, value: string): void {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

/** The element with `id`, which the page must have as a `type`: a missing part is a broken page. */
export function getElement<T extends HTMLElement>(id: string, type: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) {
    throw new Error(`Expected #${id} to be a ${type.name}`);
  }
  return found;
}
