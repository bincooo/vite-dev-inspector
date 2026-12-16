/** client 与 overlay 之间的编辑数据，对应 JSON 响应及回写参数。 */
export type MoveDirection = 'before' | 'inside' | 'after';

/** 保留原属性名（如 @click.stop、:title）；裸属性的值是空串。 */
export interface PropEntry {
  key: string;
  value: string;
  /** JSX 表达式值不含外层花括号；保存时恢复。 */
  jsxExpression?: boolean;
}

export type SfcBlockKind = 'script' | 'style';

/** content 不含标签；[start, end) 是整份 SFC 中含开闭标签的字符区间。 */
export interface SfcBlock {
  kind: SfcBlockKind;
  content: string;
  start: number;
  end: number;
}

export type SfcBlocks = Partial<Record<SfcBlockKind, SfcBlock>>;

/** 开闭标签间未经处理的子节点源码。自闭合时 start === end，内容为空。 */
export interface ChildTextData {
  content: string;
  start: number;
  end: number;
}

/** 服务端只返回历史摘要，不传输源码快照。 */
export interface HistoryEntry {
  file: string;
  label: string;
  at: number;
}

export interface HistoryCounts {
  canUndo: number;
  canRedo: number;
}

export interface HistoryResult extends HistoryCounts {
  success: boolean;
  error?: string;
  /** 当前回滚的条目；空栈时为 null。 */
  entry: HistoryEntry | null;
}
