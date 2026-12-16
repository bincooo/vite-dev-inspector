/** vdi.canvas —— 画布标记层：悬停/选中框、标签、动作按钮、拖拽指示器。 */
import { createOverlayElements } from '../inspector';
import { state } from '../state';
import {
  markerButton,
  redrawSelection,
  setSelectedElement,
} from '../selection';
import {
  endDrag,
  finishDrag,
  redrawDropIndicator,
  startDrag,
  updateDropTarget,
} from '../events/drag';
import { BUILTIN, builtin } from './shared';

export const canvasPlugin = builtin(
  BUILTIN.canvas,
  [BUILTIN.foundation],
  (ctx) => ({
    init() {
      createOverlayElements();
      ctx.common.registerService('selection', {
        state,
        setSelectedElement,
        redrawSelection,
        markerButton,
      });
      ctx.common.registerService('drag', {
        startDrag,
        endDrag,
        updateDropTarget,
        redrawDropIndicator,
        finishDrag,
      });
      ctx.canvas.register('overlays', {
        get hoverOverlay() {
          return state.hoverOverlay;
        },
        get selectOverlay() {
          return state.selectOverlay;
        },
        get tagTip() {
          return state.tagTip;
        },
        get dropIndicator() {
          return state.dropIndicator;
        },
      });
    },
    exports: () => ({
      createOverlayElements,
      redrawSelection,
      setSelectedElement,
    }),
  }),
);
