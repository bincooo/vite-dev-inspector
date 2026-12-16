import type { Logger } from './types';

export type LoggerLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

const order: Record<LoggerLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 50,
};

/** 按 bizName 打标签的作用域日志器（对齐 getLogger({ level, bizName })）。 */
export function createLogger(
  bizName = 'vdi',
  level: LoggerLevel = 'warn',
  sink: Pick<Console, 'log' | 'info' | 'warn' | 'error' | 'debug'> = console,
): Logger {
  const tag = `[vdi:${bizName}]`;
  const pass = (l: LoggerLevel) => order[l] >= order[level];
  return {
    log: (...args) => pass('info') && sink.log(tag, ...args),
    info: (...args) => pass('info') && sink.info(tag, ...args),
    warn: (...args) => pass('warn') && sink.warn(tag, ...args),
    error: (...args) => pass('error') && sink.error(tag, ...args),
    debug: (...args) => pass('debug') && sink.debug(tag, ...args),
  };
}
