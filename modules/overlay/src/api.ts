import { state } from './state';

/** 写请求的通用响应。读请求的泛型就是响应体本身，不再套一层 data。 */
interface ApiResult {
  success?: boolean;
  error?: string;
}

/** 所有 Inspector 接口使用 JSON POST，统一超时和网络错误处理。 */
export async function post<T = ApiResult>(
  path: string,
  payload: object = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(state.apiPrefix + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) {
      const body: ApiResult | null = await response.json().catch(() => null);
      throw new Error(body?.error || `HTTP ${response.status}`);
    }
    return await response.json();
  } catch (cause) {
    if ((cause as { name?: string })?.name === 'AbortError') {
      throw new Error('请求超时：服务端无响应', { cause });
    }
    if (cause instanceof TypeError) {
      throw new Error('网络错误：无法连接服务端', { cause });
    }
    throw cause;
  } finally {
    window.clearTimeout(timer);
  }
}
