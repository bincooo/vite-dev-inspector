import type { MoveDirection, PropEntry } from '@vdi/shared';
import { strategyFor, type BlockReject } from '../editor/strategy';
import { writeTracked } from '../history';
import {
  HttpError,
  readNumber,
  readString,
  type Routes,
  type RouteContext,
} from './request';
import { loadSource, parseSource } from './source';
import { editTarget, type EditTarget } from '../editor/target';

function direction(value: unknown): MoveDirection {
  return value === 'before' || value === 'after' ? value : 'inside';
}

function readProps(value: unknown): PropEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (p): p is PropEntry =>
        typeof p?.key === 'string' && typeof p?.value === 'string',
    )
    .map(({ key, value, jsxExpression }) => ({
      key,
      value,
      ...(jsxExpression === true ? { jsxExpression: true } : {}),
    }));
}

function readImports(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (s): s is string => typeof s === 'string' && s.trim().length > 0,
  );
}

const BLOCK_REJECTS: Record<BlockReject, [number, string]> = {
  'not-found': [404, 'Block not found'],
  'no-style': [400, 'React 文件无 <style> 块'],
  stale: [409, '文件已被修改，请重新打开代码面板后再保存'],
};

function found<T>(result: T | null, message = 'Element not found'): T {
  if (result === null) throw new HttpError(404, message);
  return result;
}

/**
 * 编辑坐标来自 body.line / col；移动目标和 resolve-path 使用编码串里的坐标。
 *
 * 路由层只构造一次 `EditTarget`（源码 + 文件 + 行列），往下透传给策略，
 * 策略与编辑器实现都不再各自摊开成四个位置参数。
 */
function editContext(request: RouteContext) {
  const { body } = request;
  const { source, file, rootIndex, absolutePath } = loadSource(request);
  const target: EditTarget = editTarget(source, file, {
    line: readNumber(body, 'line'),
    col: readNumber(body, 'col'),
  });
  function save(label: string, content: string) {
    // 内容未变化时不写盘也不记快照，避免空撤销记录。
    return {
      success: true,
      changed: writeTracked(absolutePath, content, label),
    };
  }
  return {
    target,
    rootIndex,
    strategy: strategyFor(file),
    save,
  };
}

export const editorRoutes: Routes = {
  '/getProps'(request) {
    const { strategy, target } = editContext(request);
    return found(strategy.getProps(target));
  },
  '/updateProps'(request) {
    const { strategy, target, save } = editContext(request);
    const next = strategy.updateProps(target, readProps(request.body.props));
    return save('update-props', found(next));
  },
  '/deleteElement'(request) {
    const { strategy, target, save } = editContext(request);
    const next = found(
      strategy.deleteElement(target),
      'Cannot delete this element at its current source position',
    );
    return save('delete-element', next);
  },
  '/duplicateElement'(request) {
    const { strategy, target, save } = editContext(request);
    // 源码没变化说明坐标已过期（复制不出内容）：报错而不是写一条空记录。
    const next = found(
      strategy.duplicateElement(target),
      'Cannot duplicate this element at its current source position',
    );
    return save('duplicate-element', next);
  },
  '/insertComponent'(request) {
    const { strategy, target, save } = editContext(request);
    const next = found(
      strategy.insertComponent(target, {
        tag:
          readString(request.body, 'componentTag') ||
          readString(request.body, 'tag'),
        direction: direction(request.body.direction),
        snippet: readString(request.body, 'snippet') || undefined,
        imports: readImports(request.body.imports),
      }),
      'Target element not found',
    );
    // 模板和 import 作为一次写入，一次撤销即可还原两者。
    return save('insert-component', next);
  },
  '/moveElement'(request) {
    const { body } = request;
    if (!body.target) throw new HttpError(400, 'Missing target');
    const { target: from, rootIndex, strategy, save } = editContext(request);
    const target =
      typeof body.target === 'object' &&
      'file' in body.target &&
      typeof body.target.file === 'string'
        ? parseSource(body.target.file)
        : null;
    if (!target)
      throw new HttpError(
        400,
        'Invalid target source format; expected r<N>:<path>:<line>:<col>',
      );
    if (target.rootIndex !== rootIndex || target.file !== from.file)
      throw new HttpError(400, 'Cross-file move not supported in v1');
    const next = strategy.moveElement(
      from,
      { line: target.line, col: target.col },
      direction(body.direction),
    );
    if (next === null)
      throw new HttpError(
        400,
        'Move rejected (invalid target, unsupported JSX position, cross-scope move, or target is source/descendant)',
      );
    return save('move-element', next);
  },
  '/getBlock'(request) {
    const { source, file } = loadSource(request);
    // React（.jsx/.tsx）：整份文件即源码，无 SFC 块；jsx 标志让面板换文案。
    return strategyFor(file).readBlocks({ source, file });
  },
  '/updateBlock'(request) {
    const { body } = request;
    const { target, strategy, save } = editContext(request);
    const result = strategy.writeBlock(target, {
      kind: body.kind === 'style' ? 'style' : 'script',
      content: readString(body, 'content'),
      scoped: !!body.scoped,
      originalContent:
        typeof body.originalContent === 'string'
          ? body.originalContent
          : undefined,
    });
    if (!result.ok) {
      const [status, message] = BLOCK_REJECTS[result.reason];
      throw new HttpError(status, message);
    }
    return save('update-block', result.source);
  },
  '/getChildText'(request) {
    const { strategy, target } = editContext(request);
    return found(strategy.getChildText(target));
  },
  '/updateChildText'(request) {
    const { strategy, target, save } = editContext(request);
    const next = strategy.updateChildText(
      target,
      readString(request.body, 'content'),
    );
    return save('update-child-text', found(next));
  },
};
