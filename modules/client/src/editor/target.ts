/**
 * 编辑器层的统一入参形状。
 *
 * 所有编辑操作都作用在「某份源码的某一行列」上。Vue SFC 与 React JSX 两条
 * 实现、以及服务端路由，此前各自摊开成 `(source, file, line, col)` 四个位置参数，
 * 调用点稍一分散就难保证顺序一致；收成一个对象后：
 *
 *   - 路由层按请求构造一次，往下透传；
 *   - 两条实现共用同一个签名，`SourceStrategy` 可以直接挂函数引用；
 *   - 需要「落点」的操作（移动）用 `Point`，不再重复传源码与文件名。
 *
 * `file` 只用于判定语法（`.vue` / `.tsx` / `.jsx`）与探测缩进，不要求磁盘上存在。
 */

/** 源码 + 文件名：块级读写只需要这两个。 */
export interface SourceFile {
  source: string;
  /** 目标文件路径；决定语法与缩进探测。 */
  file: string;
}

/** 源码里的一次元素定位。 */
export interface EditTarget extends SourceFile {
  /** 1-based 行号。 */
  line: number;
  /** 1-based 列号。 */
  col: number;
}

/** 同一文件内的行列点（移动操作的落点等）。 */
export type Point = Pick<EditTarget, 'line' | 'col'>;

/** 由「源码 + 文件 + 点」拼出编辑目标，省得每处手写三个字段。 */
export function editTarget(
  source: string,
  file: string,
  point: Point,
): EditTarget {
  return { source, file, line: point.line, col: point.col };
}
