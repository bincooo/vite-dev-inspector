import {
  insertJsxComponent,
  duplicateJsxElement,
  deleteJsxElement,
  moveJsxElement,
  ensureJsxImports,
  getJsxChildText,
  updateJsxChildText,
} from '../editor/jsx';
import {
  getElementProps,
  editElementProps,
  insertComponent,
  duplicateElement,
  deleteElement,
  moveElement,
  getSfcBlocks,
  updateSfcBlock,
  getChildText,
  updateChildText,
  ensureImports,
  type MoveDirection,
  type PropEntry,
} from '../editor';
import { writeTracked } from '../history';
import {
  HttpError,
  readNumber,
  readString,
  type Routes,
  type RouteContext,
} from './request';
import { loadSource, parseSource } from './source';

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

function found<T>(result: T | null, message = 'Element not found'): T {
  if (result === null) throw new HttpError(404, message);
  return result;
}

/** 编辑坐标来自 body.line / col；移动目标和 resolve-path 使用编码串里的坐标。 */
function editContext(request: RouteContext) {
  const { body } = request;
  const { source, file, rootIndex, absolutePath } = loadSource(request);
  const position = [
    source,
    file,
    readNumber(body, 'line'),
    readNumber(body, 'col'),
  ] as const;
  function save(label: string, content: string) {
    // 内容未变化时不写盘也不记快照，避免空撤销记录。
    return { success: true, changed: writeTracked(absolutePath, content, label) };
  }
  return { source, file, rootIndex, position, save };
}

export const editorRoutes: Routes = {
  '/getProps'(request) {
    return found(getElementProps(...editContext(request).position));
  },
  '/updateProps'(request) {
    const { position, save } = editContext(request);
    return save(
      'update-props',
      editElementProps(...position, readProps(request.body.props)),
    );
  },
  '/deleteElement'(request) {
    const { file, position, source, save } = editContext(request);
    const next = file.endsWith('.vue')
      ? deleteElement(...position)
      : deleteJsxElement(...position);
    if (next === null || next === source)
      throw new HttpError(
        404,
        'Cannot delete this element at its current source position',
      );
    return save('delete-element', next);
  },
  '/duplicateElement'(request) {
    const { file, position, source, save } = editContext(request);
    const duplicate = file.endsWith('.vue')
      ? duplicateElement
      : duplicateJsxElement;
    const next = found(
      duplicate(...position),
      'Cannot duplicate this element at its current source position',
    );
    // 源码没变化说明坐标已过期（复制不出内容）：报错而不是写一条空记录。
    if (next === source)
      throw new HttpError(
        404,
        'Cannot duplicate this element at its current source position',
      );
    return save('duplicate-element', next);
  },
  '/insertComponent'(request) {
    const { body } = request;
    const { file, position, save } = editContext(request);
    const tag = readString(body, 'componentTag') || readString(body, 'tag');
    const snippet = readString(body, 'snippet') || undefined;
    const dir = direction(body.direction);
    const imports = readImports(body.imports);
    // 非 .vue（React JSX）先走 JSX 插入；失败回落 Vue 路径保持旧行为。
    if (!file.endsWith('.vue')) {
      const jsx = insertJsxComponent(...position, tag, dir, snippet);
      if (jsx !== null)
        return save('insert-component', ensureJsxImports(jsx, imports));
    }
    const next = found(
      insertComponent(...position, tag, dir, snippet),
      'Target element not found',
    );
    // 模板和 import 作为一次写入，一次撤销即可还原两者。
    return save('insert-component', ensureImports(next, file, imports));
  },
  '/moveElement'(request) {
    const { body } = request;
    if (!body.target) throw new HttpError(400, 'Missing target');
    const { file, rootIndex, position, save } = editContext(request);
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
    if (target.rootIndex !== rootIndex || target.file !== file)
      throw new HttpError(400, 'Cross-file move not supported in v1');
    const move = file.endsWith('.vue') ? moveElement : moveJsxElement;
    const next = move(
      ...position,
      target.line,
      target.col,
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
    // React（.jsx/.tsx）：整份文件即源码，无 SFC 块；jsx 标志让抽屉换文案。
    if (!file.endsWith('.vue'))
      return { script: { content: source }, jsx: true };
    return getSfcBlocks(source, file);
  },
  '/updateBlock'(request) {
    const { body } = request;
    const { source, file, save } = editContext(request);
    const kind = body.kind === 'style' ? 'style' : 'script';
    if (!file.endsWith('.vue')) {
      if (kind === 'style') throw new HttpError(400, 'React 文件无 <style> 块');
      // 避免抽屉加载后文件已被其他操作修改时覆盖新内容。
      if (
        typeof body.originalContent === 'string' &&
        body.originalContent !== source
      )
        throw new HttpError(409, '文件已被修改，请重新打开代码抽屉后再保存');
      return save('update-block', readString(body, 'content'));
    }
    const next = updateSfcBlock(
      source,
      file,
      kind,
      readString(body, 'content'),
      { scoped: !!body.scoped },
    );
    if (next === source) throw new HttpError(404, 'Block not found');
    return save('update-block', next);
  },
  '/getChildText'(request) {
    const { file, position } = editContext(request);
    return found(
      file.endsWith('.vue')
        ? getChildText(...position)
        : getJsxChildText(...position),
    );
  },
  '/updateChildText'(request) {
    const { file, position, save } = editContext(request);
    const update = file.endsWith('.vue') ? updateChildText : updateJsxChildText;
    const next = update(...position, readString(request.body, 'content'));
    return save('update-child-text', found(next));
  },
};
