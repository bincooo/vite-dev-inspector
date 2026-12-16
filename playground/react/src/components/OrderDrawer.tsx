import { useState } from 'react';
import {
  Button,
  DatePicker,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Row,
  Col,
  Select,
  Space,
  Table,
} from 'antd';
import type { TableColumnsType } from 'antd';

interface OrderItem {
  key: number;
  name: string;
  price: number;
  qty: number;
}

const orderStatusOptions = [
  { value: 'pending', label: '待处理' },
  { value: 'confirmed', label: '已确认' },
  { value: 'shipped', label: '已发货' },
  { value: 'done', label: '已完成' },
  { value: 'cancelled', label: '已取消' },
];

export default function OrderDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [items, setItems] = useState<OrderItem[]>([
    { key: 1, name: '示例商品', price: 0, qty: 1 },
  ]);

  const updateItem = (key: number, field: 'price' | 'qty', value: number) =>
    setItems((list) =>
      list.map((it) => (it.key === key ? { ...it, [field]: value } : it)),
    );

  const columns: TableColumnsType<OrderItem> = [
    { title: '商品名称', dataIndex: 'name', key: 'name' },
    {
      title: '单价',
      key: 'price',
      width: 120,
      render: (_, record) => (
        <InputNumber
          min={0}
          precision={2}
          value={record.price}
          onChange={(v) => updateItem(record.key, 'price', v ?? 0)}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: '数量',
      key: 'qty',
      width: 92,
      render: (_, record) => (
        <InputNumber
          min={0}
          precision={0}
          value={record.qty}
          onChange={(v) => updateItem(record.key, 'qty', v ?? 0)}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: '金额',
      key: 'amount',
      width: 90,
      render: (_, record) => (record.price * record.qty).toFixed(2),
    },
    {
      title: '操作',
      key: 'action',
      width: 62,
      render: (_, record) => (
        <Button
          danger
          type="link"
          size="small"
          onClick={() =>
            setItems((list) => list.filter((it) => it.key !== record.key))
          }
        >
          删除
        </Button>
      ),
    },
  ];

  return (
    <Drawer
      open={open}
      title="销售订单"
      width={600}
      // antdv-next 的 resizable 为 fork 特性，antd React Drawer 无此 API。
      onClose={onClose}
      footer={
        <div className="order-drawer-footer">
          <Space>
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" onClick={onClose}>
              保存订单
            </Button>
          </Space>
        </div>
      }
    >
      <Form layout="vertical">
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item label="订单编号">
              <Input placeholder="请输入订单编号" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item label="客户名称">
              <Input placeholder="请输入客户名称" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item label="下单日期">
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item label="订单状态">
              <Select
                defaultValue="pending"
                options={orderStatusOptions}
                placeholder="请选择状态"
              />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item label="备注">
              <Input.TextArea rows={4} placeholder="请输入备注" />
            </Form.Item>
          </Col>
        </Row>

        <Divider style={{ margin: '12px 0' }} plain>
          订单明细
        </Divider>

        <Table
          scroll={{ x: 540 }}
          columns={columns}
          dataSource={items}
          pagination={false}
          size="small"
          rowKey="key"
        />

        <Button
          type="dashed"
          block
          style={{ marginTop: 16 }}
          onClick={() =>
            setItems((list) => [
              ...list,
              { key: Date.now(), name: '', price: 0, qty: 1 },
            ])
          }
        >
          + 添加明细行
        </Button>
      </Form>
    </Drawer>
  );
}
