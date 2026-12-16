/** 内存双栈按写入顺序跨文件撤销；新写入清空重做栈，重启服务后历史清空。 */
import type {
  HistoryCounts,
  HistoryEntry,
  HistoryResult,
} from '@vite-dev-inspector/shared';
import fs from 'node:fs';
import path from 'node:path';

/** 单条快照：一次写操作之前的文件全文 + 动作摘要。 */
export interface Snapshot {
  /** 文件绝对路径（服务端内部定位用）。 */
  absolutePath: string;
  /** 写盘前的完整文件内容。 */
  content: string;
  /** 动作类型（路由名，如 'update-props'）。 */
  label: string;
  /** 快照时间戳（ms）。 */
  at: number;
}

export type { HistoryEntry, HistoryResult };

/** 每文件保留的快照上限（超出 FIFO 淘汰最旧一条）。 */
const HISTORY_MAX_PER_FILE = 50;

/** getHistory 返回的摘要条数上限。 */
const HISTORY_SUMMARY_LIMIT = 10;

/** 可撤销栈（全局按时间序）。 */
const undoStack: Snapshot[] = [];
/** 可重做栈（任何新写操作即清空）。 */
const redoStack: Snapshot[] = [];

/**
 * 相对 projectRoots 的 posix 路径——不向浏览器泄漏服务端绝对路径。
 * 无匹配根时退回绝对路径（仅本机 dev 场景，可接受）。
 */
function toRelativeFile(absolutePath: string, projectRoots: string[]): string {
  for (const root of projectRoots) {
    const rel = path.relative(root, absolutePath);
    if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) {
      return rel.split(path.sep).join('/');
    }
  }
  return absolutePath;
}

/** 快照转对外摘要（剥掉 content 全文）。 */
function toEntry(s: Snapshot, projectRoots: string[]): HistoryEntry {
  return {
    file: toRelativeFile(s.absolutePath, projectRoots),
    label: s.label,
    at: s.at,
  };
}

/** undoStack 内同一文件快照数超上限时，FIFO 淘汰该文件最旧一条。 */
function evictIfNeeded(absolutePath: string): void {
  const count = undoStack.filter((s) => s.absolutePath === absolutePath).length;
  if (count < HISTORY_MAX_PER_FILE) return;
  const idx = undoStack.findIndex((s) => s.absolutePath === absolutePath);
  if (idx >= 0) undoStack.splice(idx, 1);
}

/**
 * 带历史的写盘：所有写路由统一替换 fs.writeFileSync 的入口。
 *
 * 先读取旧全文，写入成功后再更新历史；失败时不得产生虚假的快照。
 * 读旧文件异常（如首次创建）不阻断写盘，但该次操作不可撤销。
 */
export function writeTracked(
  absolutePath: string,
  nextContent: string,
  label: string,
): boolean {
  let previous: string | undefined;
  try {
    previous = fs.readFileSync(absolutePath, 'utf-8');
  } catch {
    // 首次创建等场景没有旧快照，仍允许写入。
  }
  // 内容没变就不写、不记快照：否则会多出一条「撤销了什么也没变」的空记录
  // （同一操作重复提交、按原值保存属性等都会走到这里）。
  if (previous === nextContent) return false;
  fs.writeFileSync(absolutePath, nextContent, 'utf-8');
  if (previous !== undefined) {
    evictIfNeeded(absolutePath);
    undoStack.push({ absolutePath, content: previous, label, at: Date.now() });
  }
  redoStack.length = 0;
  return true;
}

/** 栈内剩余可撤销 / 可重做条数。 */
function counts(): HistoryCounts {
  return { canUndo: undoStack.length, canRedo: redoStack.length };
}

/**
 * 撤销上一次写操作：先写回快照，成功后才转移历史栈。
 */
export function undo(projectRoots: string[]): HistoryResult {
  return transferSnapshot(undoStack, redoStack, projectRoots, '无可撤销条目');
}

/** 重做最近一次被撤销的操作：与 undo() 完全对称。 */
export function redo(projectRoots: string[]): HistoryResult {
  return transferSnapshot(redoStack, undoStack, projectRoots, '无可重做条目');
}

/** undo/redo 共用：磁盘写回成功后才转移快照，失败时保留历史。 */
function transferSnapshot(
  fromStack: Snapshot[],
  toStack: Snapshot[],
  projectRoots: string[],
  emptyErr: string,
): HistoryResult {
  const snapshot = fromStack[fromStack.length - 1];
  if (!snapshot) {
    return { success: false, error: emptyErr, entry: null, ...counts() };
  }
  const current = fs.readFileSync(snapshot.absolutePath, 'utf-8');
  fs.writeFileSync(snapshot.absolutePath, snapshot.content, 'utf-8');
  fromStack.pop();
  toStack.push({
    absolutePath: snapshot.absolutePath,
    content: current,
    label: snapshot.label,
    at: Date.now(),
  });
  return {
    success: true,
    entry: toEntry(snapshot, projectRoots),
    ...counts(),
  };
}

/** 读取历史栈状态（供 overlay 刷新按钮禁用态）。 */
export function getHistory(projectRoots: string[]): HistoryCounts & {
  entries: HistoryEntry[];
} {
  const entries = undoStack
    .slice(-HISTORY_SUMMARY_LIMIT)
    .reverse()
    .map((s) => toEntry(s, projectRoots));
  return { ...counts(), entries };
}
