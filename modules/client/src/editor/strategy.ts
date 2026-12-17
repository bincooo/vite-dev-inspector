/**
 * 源码语言的编辑策略：Vue SFC 与 React JSX 各自实现同一组操作，
 * 路由层只依赖本接口，不再判断扩展名或分支回落。
 *
 * 所有方法约定与实际写入无关：只返回新源码（`null` 表示定位失败），
 * 落盘与历史记录仍由服务端负责。
 */
import type {
  ChildTextData,
  MoveDirection,
  PropEntry,
  SfcBlock,
} from '@vdi/shared';
import { getChildText, updateChildText } from './child-text';
import { getSfcBlocks, updateSfcBlock } from './blocks';
import {
  deleteElement,
  duplicateElement,
  insertComponent,
  moveElement,
} from './elements';
import {
  deleteJsxElement,
  duplicateJsxElement,
  editJsxElementProps,
  ensureJsxImports,
  getJsxChildText,
  getJsxElementProps,
  insertJsxComponent,
  moveJsxElement,
  updateJsxChildText,
} from './jsx';
import { editElementProps, getElementProps, type ElementProps } from './props';
import { ensureImports } from './script';
import type { EditTarget, Point, SourceFile } from './target';

/** 物料插入的输入：片段与 import 一起提交，一次写入只需一次撤销。 */
export interface InsertInput {
  tag: string;
  direction: MoveDirection;
  snippet?: string;
  imports: string[];
}

/** 代码抽屉读取到的源码块；JSX 用 `jsx` 标记让面板换文案。 */
export interface SourceBlocks {
  script?: SfcBlock;
  style?: SfcBlock;
  jsx?: boolean;
}

export interface BlockUpdate {
  kind: 'script' | 'style';
  content: string;
  scoped?: boolean;
  /** 面板打开时的源码，用于发现并发修改。 */
  originalContent?: string;
}

/** 拒绝原因由路由翻译成状态码，编辑器层不依赖 HTTP。 */
export type BlockReject = 'not-found' | 'no-style' | 'stale';

export type BlockWrite =
  | { ok: true; source: string }
  | { ok: false; reason: BlockReject };

export interface SourceStrategy {
  /** 策略标识，便于日志与测试定位。 */
  readonly id: 'vue' | 'jsx';
  /** 是否接管该文件。 */
  handles(filePath: string): boolean;
  getProps(target: EditTarget): ElementProps | null;
  updateProps(target: EditTarget, props: PropEntry[]): string | null;
  deleteElement(target: EditTarget): string | null;
  duplicateElement(target: EditTarget): string | null;
  moveElement(
    target: EditTarget,
    to: Point,
    direction: MoveDirection,
  ): string | null;
  insertComponent(target: EditTarget, input: InsertInput): string | null;
  getChildText(target: EditTarget): ChildTextData | null;
  updateChildText(target: EditTarget, content: string): string | null;
  readBlocks(file: SourceFile): SourceBlocks;
  writeBlock(file: SourceFile, input: BlockUpdate): BlockWrite;
}

/** Vue SFC：模板 + `<script>` / `<style>` 块编辑。 */
const vueStrategy: SourceStrategy = {
  id: 'vue',
  handles: (file) => file.endsWith('.vue'),
  getProps: getElementProps,
  updateProps: editElementProps,
  deleteElement: (target) => {
    const next = deleteElement(target);
    return next === target.source ? null : next;
  },
  duplicateElement: (target) => {
    const next = duplicateElement(target);
    return next === target.source ? null : next;
  },
  moveElement,
  insertComponent: (target, input) => {
    const next = insertComponent(
      target,
      input.tag,
      input.direction,
      input.snippet,
    );
    return next === null
      ? null
      : ensureImports(next, target.file, input.imports);
  },
  getChildText,
  updateChildText,
  readBlocks: getSfcBlocks,
  writeBlock(file, { kind, content, scoped }) {
    const next = updateSfcBlock(file, kind, content, { scoped });
    return next === file.source
      ? { ok: false, reason: 'not-found' }
      : { ok: true, source: next };
  },
};

/** React JSX：整份源码即编辑对象，无 SFC 块；React 也没有 `<style>` 块。 */
const jsxStrategy: SourceStrategy = {
  id: 'jsx',
  handles: (file) => !file.endsWith('.vue'),
  getProps: getJsxElementProps,
  updateProps: editJsxElementProps,
  deleteElement: deleteJsxElement,
  duplicateElement: duplicateJsxElement,
  moveElement: moveJsxElement,
  insertComponent(target, input) {
    const next = insertJsxComponent(
      target,
      input.tag,
      input.direction,
      input.snippet,
    );
    // JSX 定位失败时回落模板插入，与历史行为一致（保留非标准写法可编辑）。
    if (next !== null) return ensureJsxImports(next, input.imports);
    const fallback = insertComponent(
      target,
      input.tag,
      input.direction,
      input.snippet,
    );
    return fallback === null
      ? null
      : ensureImports(fallback, target.file, input.imports);
  },
  getChildText: getJsxChildText,
  updateChildText: updateJsxChildText,
  readBlocks: ({ source }) => ({
    script: { content: source } as SfcBlock,
    jsx: true,
  }),
  writeBlock({ source }, { kind, content, originalContent }) {
    if (kind === 'style') return { ok: false, reason: 'no-style' };
    if (originalContent !== undefined && originalContent !== source)
      return { ok: false, reason: 'stale' };
    return { ok: true, source: content };
  },
};

const strategies: SourceStrategy[] = [vueStrategy, jsxStrategy];

/** 按文件挑选策略；未知扩展名按 JSX 处理（与旧的非 .vue 分支一致）。 */
export function strategyFor(filePath: string): SourceStrategy {
  return strategies.find((s) => s.handles(filePath)) ?? jsxStrategy;
}
