/** Monaco 仅在首次使用时加载。用本地 blob 启动 worker，再从 CDN 加载脚本。 */
import { loadScriptOnce } from './cdn';

const MONACO_BASE = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/';
const VS_BASE = `${MONACO_BASE}vs`;

/** AMD require 的最小类型（loader.js 注册到 window.require）。 */
interface AmdRequire {
  config(opts: { paths: Record<string, string> }): void;
  (deps: string[], cb: () => void): void;
}

/** Monaco 可释放对象。 */
export interface IDisposable {
  dispose(): void;
}

/** Monaco 编辑器实例（仅声明用到的子集）。 */
export interface MonacoEditor {
  getValue(): string;
  setValue(value: string): void;
  dispose(): void;
  layout(): void;
  focus(): void;
  setSelection?(selection: {
    startLineNumber: number;
    startColumn: number;
    endLineNumber: number;
    endColumn: number;
  }): void;
  revealLineInCenter?(line: number): void;
}

/** Monaco 文本模型（仅声明用到的子集）。 */
export interface MonacoModel {
  dispose(): void;
  getLineCount?(): number;
  getLineMaxColumn?(line: number): number;
  /** 设置模型级选项；tabSize 在 Monaco 中属模型选项而非编辑器选项。 */
  updateOptions(opts: { tabSize: number }): void;
  /** 内容变化监听，返回可释放句柄。 */
  onDidChangeContent(cb: () => void): IDisposable;
}

/** monaco.editor.create 的构造选项（仅声明用到的子集）。 */
export interface MonacoEditorOptions {
  model: MonacoModel;
  automaticLayout: boolean;
  theme: string;
  fontSize: number;
  minimap: { enabled: boolean };
  scrollBeyondLastLine: boolean;
  fontFamily: string;
  lineNumbers?: string;
  lineNumbersMinChars?: number;
}

/** Monaco 命名空间（仅声明用到的子集）。 */
export interface MonacoAPI {
  Uri?: { parse(value: string): unknown };
  languages?: {
    typescript: {
      JsxEmit: { Preserve: number };
      typescriptDefaults: MonacoLanguageDefaults;
      javascriptDefaults: MonacoLanguageDefaults;
    };
  };
  editor: {
    create(container: HTMLElement, options: MonacoEditorOptions): MonacoEditor;
    createModel(value: string, language: string, uri?: unknown): MonacoModel;
  };
}

/** Monaco 的语言服务按语言共享，临时变更必须在最后一个模型关闭时恢复。 */
interface MonacoLanguageDefaults {
  getCompilerOptions(): Record<string, unknown>;
  setCompilerOptions(options: Record<string, unknown>): void;
  getDiagnosticsOptions(): Record<string, unknown>;
  setDiagnosticsOptions(options: Record<string, unknown>): void;
}

interface ReactServiceLease {
  count: number;
  compiler: Record<string, unknown>;
  diagnostics: Record<string, unknown>;
}
const reactServices = new WeakMap<MonacoLanguageDefaults, ReactServiceLease>();
let reactModelId = 0;

/**
 * 模型使用唯一的真实扩展名，TS worker 才会按 JSX/TSX 解析。
 * 编辑器没有项目依赖和类型声明，暂不做语义诊断；仍保留语法诊断。
 * 关闭最后一个 React 模型后恢复语言服务，避免影响 Vue 编辑器。
 */
export function createReactModel(
  monaco: MonacoAPI,
  text: string,
  file: string,
) {
  const javascript = /\.jsx?$/i.test(file);
  const language = javascript ? 'javascript' : 'typescript';
  const services = monaco.languages?.typescript;
  const defaults = javascript
    ? services?.javascriptDefaults
    : services?.typescriptDefaults;
  let released = false;
  if (defaults && services) {
    const lease = reactServices.get(defaults);
    if (lease) lease.count++;
    else {
      const compiler = { ...defaults.getCompilerOptions() };
      const diagnostics = { ...defaults.getDiagnosticsOptions() };
      reactServices.set(defaults, { count: 1, compiler, diagnostics });
      defaults.setCompilerOptions({
        ...compiler,
        jsx: services.JsxEmit.Preserve,
        allowNonTsExtensions: true,
      });
      defaults.setDiagnosticsOptions({
        ...diagnostics,
        noSemanticValidation: true,
        noSyntaxValidation: false,
      });
    }
  }
  const release = () => {
    if (released || !defaults) return;
    released = true;
    const lease = reactServices.get(defaults);
    if (!lease || --lease.count > 0) return;
    reactServices.delete(defaults);
    defaults.setCompilerOptions(lease.compiler);
    defaults.setDiagnosticsOptions(lease.diagnostics);
  };
  try {
    const suffix = javascript ? 'jsx' : /\.tsx$/i.test(file) ? 'tsx' : 'ts';
    const uri = monaco.Uri?.parse(
      `file:///__vdi_models__/${++reactModelId}/source.${suffix}`,
    );
    const model = monaco.editor.createModel(text, language, uri);
    model.updateOptions({ tabSize: 2 });
    return { model, release };
  } catch (error) {
    release();
    throw error;
  }
}

/** editor.main 加载超时兜底（AMD cb 在网络失败时不会 reject）。 */
const LOAD_TIMEOUT_MS = 30000;

/** 缓存的 monaco 加载 Promise；失败后清空以支持下次重试。 */
let monacoPromise: Promise<MonacoAPI> | null = null;
/** require.config 只配一次。 */
let configured = false;
/** 同源 worker blob URL（缓存避免反复 createObjectURL）。 */
let workerBlobUrl: string | null = null;

/** 取（必要时创建）同源 worker blob URL，绕开跨域 Worker。 */
function getWorkerUrl(): string {
  if (!workerBlobUrl) {
    // Blob worker 没有可用的相对路径。语言服务的 vs/language/* 也需从 CDN 根目录解析。
    const blob = new Blob(
      [
        `self.MonacoEnvironment = { baseUrl: '${MONACO_BASE}' };
importScripts('${VS_BASE}/base/worker/workerMain.js');`,
      ],
      {
        type: 'application/javascript',
      },
    );
    workerBlobUrl = URL.createObjectURL(blob);
  }
  return workerBlobUrl;
}

async function doLoadMonaco(): Promise<MonacoAPI> {
  // 1. 注入 AMD loader.js -> window.require / window.define 就绪
  await loadScriptOnce(`${VS_BASE}/loader.js`);
  const amdRequire = (window as unknown as { require: AmdRequire }).require;

  // 2. 一次性配置 vs 路径
  if (!configured) {
    amdRequire.config({ paths: { vs: VS_BASE } });
    configured = true;
  }

  // 3. 跨域 worker 兜底（必须在 require main 之前）
  (
    window as unknown as {
      MonacoEnvironment?: { getWorkerUrl: () => string };
    }
  ).MonacoEnvironment = { getWorkerUrl };

  // 4. 加载 editor.main（AMD cb 仅成功触发；网络失败由超时兜底 reject）
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Monaco editor.main 加载超时（检查网络）')),
      LOAD_TIMEOUT_MS,
    );
    try {
      amdRequire(['vs/editor/editor.main'], () => {
        clearTimeout(timer);
        resolve();
      });
    } catch (e) {
      clearTimeout(timer);
      reject(e);
    }
  });

  // 5. 取全局 API，主题由 createEditor 统一指定
  const monaco = (window as unknown as { monaco?: MonacoAPI }).monaco;
  if (!monaco) throw new Error('Monaco 加载失败：window.monaco 缺失');
  return monaco;
}

/**
 * 幂等加载 Monaco。重复调用复用同一 Promise；失败后清空缓存以支持重试。
 */
export function loadMonaco(): Promise<MonacoAPI> {
  if (monacoPromise) return monacoPromise;
  const p = doLoadMonaco();
  monacoPromise = p;
  // 失败后清空缓存，下次打开面板可重试（网络恢复场景）
  p.catch(() => {
    if (monacoPromise === p) monacoPromise = null;
  });
  return p;
}

/**
 * 把块的 kind 映射到 Monaco 语言 id。
 * script -> typescript（SFC <script setup lang="ts"> 默认；TS 高亮兼容 JS）
 * style  -> css
 * childtext（子节点源码，HTML/Vue 模板片段）-> html
 */
export function monacoLanguageFor(
  kind: 'script' | 'style' | 'childtext',
): string {
  if (kind === 'script') return 'typescript';
  if (kind === 'style') return 'css';
  return 'html';
}

/** 面板、行内输入器及大窗口共用模型和视图默认值。 */
export function createModel(monaco: MonacoAPI, text: string, language: string) {
  const model = monaco.editor.createModel(text, language);
  model.updateOptions({ tabSize: 2 });
  return model;
}

export function createEditor(
  monaco: MonacoAPI,
  container: HTMLElement,
  model: MonacoModel,
  options: Partial<Omit<MonacoEditorOptions, 'model'>> = {},
) {
  return monaco.editor.create(container, {
    model,
    automaticLayout: true,
    theme: 'vs-dark',
    fontSize: 12,
    lineNumbersMinChars: 3,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    ...options,
  });
}
