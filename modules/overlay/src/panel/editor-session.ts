/**
 * 编辑器会话互斥登记处。
 *
 * 代码面板与子节点面板都可能改写同一份源码，同一时刻只允许一个会话存在；
 * 用轻量登记表解耦两者，避免 panel/code-panel ↔ panel/child-panel 循环依赖。
 */
const closers = new Map<string, () => void>();

export function registerEditorSession(name: string, close: () => void): void {
  closers.set(name, close);
}

export function closeOtherEditorSessions(keep: string): void {
  for (const [name, close] of closers) if (name !== keep) close();
}
