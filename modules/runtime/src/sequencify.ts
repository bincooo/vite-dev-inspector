/**
 * 依赖拓扑排序，逐行对齐 lowcode-engine `designer/src/plugin/sequencify.ts`。
 * 输出：初始化顺序、缺失依赖、循环依赖链。
 */

interface Task {
  name: string;
  dep: readonly string[];
}

interface SequenceState {
  tasks: Record<string, Task>;
  names: readonly string[];
  results: string[];
  missing: string[];
  recursive: string[][];
  nest: string[];
  parentName: string;
}

function walk(state: SequenceState): void {
  const { tasks, names, results, missing, recursive, nest } = state;
  for (const name of names) {
    if (results.includes(name)) continue; // 去重
    const node = tasks[name];
    if (!node) {
      missing.push([state.parentName, name].filter(Boolean).join('.'));
    } else if (nest.includes(name)) {
      nest.push(name);
      recursive.push([...nest]);
      nest.pop();
    } else if (node.dep.length) {
      nest.push(name);
      walk({ ...state, names: node.dep, parentName: name });
      nest.pop();
    }
    results.push(name);
  }
}

export interface SequenceResult {
  sequence: string[];
  missingTasks: string[];
  recursiveDependencies: string[][];
}

export function sequencify(
  tasks: Record<string, Task>,
  names: readonly string[],
): SequenceResult {
  const results: string[] = [];
  const missing: string[] = [];
  const recursive: string[][] = [];
  walk({
    tasks,
    names,
    results,
    missing,
    recursive,
    nest: [],
    parentName: '',
  });
  // 有缺失或循环时结果不完整，直接清空避免按错误顺序初始化。
  if (missing.length || recursive.length) results.length = 0;
  return {
    sequence: results,
    missingTasks: missing,
    recursiveDependencies: recursive,
  };
}
