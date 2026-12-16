import type { ComponentPropsWithoutRef } from 'react';
import './VdiScanCard.css';

/**
 * 该组件用于渲染客户信息卡片（componentScan 扫描样例）
 * @vdiImports import VdiScanCard from './VdiScanCard';
 * @vdiIcon i-ant-design:credit-card-outlined
 * @vdiTag VdiScanCard
 * @vdiLabel 客户信息卡片
 * @vdiGroup 定制物料
 * @vdiParan text('title', '标题', { defaultValue: '标题' })
 * @vdiParan bool('bordered', '边框', 'true')
 * @vdiParan bool('hoverable', '悬浮效果')
 * @vdiParan text('size', '尺寸', { options: ['default', 'small'] })
 * @vdiParan event('onChange', '值变化时触发')
 * @vdiSnippet \
 * <VdiScanCard title="客户信息"> \
 *      <p>客户... xxxxxxxxxxxxxxxxxx</p> \
 * </VdiScanCard>
 */
export default function VdiScanCard({
  title = '标题',
  bordered = false,
  hoverable = false,
  size = 'default',
  className,
  children,
  ...rest
}: ComponentPropsWithoutRef<'div'> & {
  title?: string;
  bordered?: boolean;
  hoverable?: boolean;
  size?: string;
}) {
  return (
    <div
      {...rest}
      className={`vdi-scan-card vdi-scan-card--${size}${bordered ? ' bordered' : ''}${hoverable ? ' hoverable' : ''}${className ? ` ${className}` : ''}`}
    >
      <h3>{title}</h3>
      <div className="vdi-scan-card-body">{children}</div>
    </div>
  );
}
