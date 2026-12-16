import { execFile } from 'node:child_process';
import { EDITOR_PROTOCOLS } from '@vite-dev-inspector/shared';
import {
  HttpError,
  readString,
  readNumber,
  type RouteContext,
} from './request';
import { loadSource } from './source';

type Command = { file: string; args: string[] };
type EditorCommand = (fp: string, line: number, col: number) => Command;

/** 参数单独传给操作系统，不将路径拼接进 shell 命令。 */
const EDITOR_CLI = new Map<string, EditorCommand>([
  [
    'vscode',
    (fp, line, col) => ({ file: 'code', args: ['-g', `${fp}:${line}:${col}`] }),
  ],
  [
    'webstorm',
    (fp, line) => ({ file: 'webstorm', args: ['--line', String(line), fp] }),
  ],
  [
    'idea',
    (fp, line) => ({ file: 'idea', args: ['--line', String(line), fp] }),
  ],
  [
    'atom',
    (fp, line, col) => ({ file: 'atom', args: [`${fp}:${line}:${col}`] }),
  ],
  [
    'sublime',
    (fp, line, col) => ({ file: 'subl', args: [`${fp}:${line}:${col}`] }),
  ],
]);

function protocolCommand(
  editor: string,
  fp: string,
  line: number,
  col: number,
): Command {
  const knownProtocol = Object.prototype.hasOwnProperty.call(
    EDITOR_PROTOCOLS,
    editor,
  )
    ? EDITOR_PROTOCOLS[editor]
    : EDITOR_PROTOCOLS.vscode;
  const proto = editor === 'idea' ? 'idea://open?file=' : knownProtocol;
  // URL 必须编码路径中的 #、?、空格等字符，避免被当作协议参数。
  const urlPath = encodeURIComponent(fp.replace(/\\/g, '/'))
    .replace(/%2F/gi, '/')
    .replace(/%3A/gi, ':');
  const url = `${proto}${urlPath}:${line}:${col}`;
  if (process.platform === 'win32')
    return { file: 'rundll32.exe', args: ['url.dll,FileProtocolHandler', url] };
  if (process.platform === 'darwin') return { file: 'open', args: [url] };
  return { file: 'xdg-open', args: [url] };
}

function run({ file, args }: Command): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(file, args, (error) => (error ? reject(error) : resolve()));
  });
}

export async function openInEditor(
  request: RouteContext,
): Promise<{ success: boolean }> {
  const { absolutePath } = loadSource(request);
  const { body } = request;
  const line = readNumber(body, 'line', 1) || 1;
  const col = readNumber(body, 'col', 1) || 1;
  const editor = readString(body, 'editor', 'vscode');
  const cli = EDITOR_CLI.get(editor);
  const protocol = () => protocolCommand(editor, absolutePath, line, col);
  try {
    try {
      await run(cli ? cli(absolutePath, line, col) : protocol());
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      // Windows 的 .cmd 不能安全地通过 execFile 执行；使用注册的 URL 协议回退。
      if (
        process.platform !== 'win32' ||
        !cli ||
        !['ENOENT', 'EINVAL', 'UNKNOWN', 'ENOEXEC'].includes(code ?? '')
      )
        throw error;
      await run(protocol());
    }
    return { success: true };
  } catch (error) {
    throw new HttpError(
      500,
      error instanceof Error ? error.message : 'Unknown error',
    );
  }
}
