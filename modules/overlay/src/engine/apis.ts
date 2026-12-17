/**
 * 宿主注入到每个 PluginContext 的领域 API（其余能力走 ctx.common 服务）。
 *
 * 只暴露「快照 + 动作」，不再把可变的内部 state 对象塞给第三方插件：
 * 插件读状态用 `ctx.inspector()` 快照，改状态必须走动作方法。
 */
import type { EventCallback, InspectEvent, SelectEvent } from '@vdi/shared';
import type { Inspector, LegacyEvents } from '@vdi/runtime';
import { state } from '../state';
import { formatShortcut, hide, hover, toggle } from '../inspector';
import { onInspect, onSelect } from '../extensibility';

/** 审查器快照（老版 ctx.inspector() 契约）。 */
export interface InspectorSnapshot {
  inspecting: boolean;
  selectedTag: string | null;
}

/** 注入给插件的审查器 API。 */
export interface OverlayInspectorApi extends Inspector {
  (): InspectorSnapshot;
  toggle(force?: boolean): void;
  hover(element: HTMLElement): void;
  hide(): void;
  formatShortcut(): string;
}

export function createOverlayApis(): Record<string, unknown> {
  const inspector = Object.assign(
    () => ({
      inspecting: state.inspecting,
      selectedTag: state.panelData.tag || null,
    }),
    { toggle, hover, hide, formatShortcut },
  ) satisfies OverlayInspectorApi;

  const events: LegacyEvents = {
    onInspect: (cb) => onInspect(cb as EventCallback<InspectEvent>),
    onSelect: (cb) => onSelect(cb as EventCallback<SelectEvent>),
  };

  return { inspector, events };
}
