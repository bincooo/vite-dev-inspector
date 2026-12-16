/** 宿主注入到每个 PluginContext 的领域 API（其余能力走 ctx.common 服务）。 */
import type {
  EventCallback,
  InspectEvent,
  SelectEvent,
} from '@vite-dev-inspector/shared';
import type { Inspector, LegacyEvents } from '@vite-dev-inspector/runtime';
import { state } from '../state';
import { formatShortcut, hide, hover, toggle } from '../inspector';
import { onInspect, onSelect } from '../extensibility';

export function createOverlayApis(): Record<string, unknown> {
  const inspector: Inspector = Object.assign(
    () => ({
      inspecting: state.inspecting,
      selectedTag: state.panelData.tag || null,
    }),
    { toggle, hover, hide, formatShortcut, state },
  );

  const events: LegacyEvents = {
    onInspect: (cb) => onInspect(cb as EventCallback<InspectEvent>),
    onSelect: (cb) => onSelect(cb as EventCallback<SelectEvent>),
  };

  return { inspector, events };
}
