import { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Carousel,
  Checkbox,
  DatePicker,
  Input,
  message,
  Modal,
  Radio,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd';
import Glyph from './Glyph';
import OrderDrawer from './OrderDrawer';

const categories = ['全部', '基础', '表单', '展示', '反馈'];
const options = [
  { value: 'vue', label: 'Vue' },
  { value: 'antd', label: 'Ant Design Vue' },
  { value: 'inspector', label: 'Dev Inspector' },
];

export default function AntdTest() {
  const [category, setCategory] = useState('全部');
  const [listView, setListView] = useState(true);
  const [text, setText] = useState('');
  const [pwd, setPwd] = useState('');
  const [selected, setSelected] = useState<string | undefined>();
  const [checked, setChecked] = useState(true);
  const [radio, setRadio] = useState('a');
  const [lastClick, setLastClick] = useState('');
  const [openD, setOpenD] = useState(false);
  const [openM, setOpenM] = useState(false);
  const [messageApi, messageHolder] = message.useMessage();
  const show = (group: string) => category === '全部' || category === group;

  const onClick = (name: string) => setLastClick(name);

  // 保留整对象绑定与事件对象写法，便于在属性面板检查 spread 展开。
  const gridOptions = { htmlType: 'button' as const };
  const gridEvents = { onClick: () => onClick('primary') };

  return (
    <section
      id="components"
      className="antd-test"
      aria-labelledby="examples-title"
    >
      <div className="examples-toolbar">
        <h2 id="examples-title" className="antd-test-title">
          组件示例 <span>Ant Design</span>
        </h2>
        <div className="example-filters" role="group" aria-label="筛选组件">
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="view-controls" role="group" aria-label="切换布局">
          <button
            type="button"
            title="网格视图"
            aria-label="网格视图"
            aria-pressed={!listView}
            onClick={() => setListView(false)}
          >
            <Glyph name="grid" />
          </button>
          <button
            type="button"
            title="列表视图"
            aria-label="列表视图"
            aria-pressed={listView}
            onClick={() => setListView(true)}
          >
            <Glyph name="list" />
          </button>
        </div>
      </div>
      <div className={`examples-grid${listView ? ' list-view' : ''}`}>
        {show('基础') && (
          <section className="example">
            <h3>
              <Glyph name="press" />
              按钮 <span>Button</span>
            </h3>
            <div className="button-groups">
              <Space wrap size={10} className="sample-buttons">
                <Button
                  data-access-code="primary"
                  {...gridOptions}
                  type="primary"
                  {...gridEvents}
                >
                  Primary
                </Button>
                <Button onClick={() => onClick('default')}>Default</Button>
                <Button type="dashed" onClick={() => onClick('dashed')}>
                  Dashed
                </Button>
                <Button type="text" onClick={() => onClick('text')}>
                  Text
                </Button>
                <Button type="link" disabled onClick={() => onClick('link')}>
                  Link
                </Button>
                <Button danger onClick={() => onClick('danger')}>
                  Danger
                </Button>
              </Space>
              <Space wrap size={10} className="sample-actions">
                <Button onClick={() => setOpenM(true)}>
                  <Glyph name="modal" />
                  Open Modal
                </Button>
                <Button onClick={() => setOpenD(true)}>
                  <Glyph name="drawer" />
                  Open Drawer
                </Button>
                <Button onClick={() => messageApi.info('来自 antd 的消息')}>
                  消息提示
                </Button>
              </Space>
            </div>
            <div className="example-foot event-line" aria-live="polite">
              <Glyph name="events" />
              <Typography.Text type="secondary">最后点击事件</Typography.Text>
              <output className={lastClick ? 'has-event' : ''}>
                {lastClick || '暂无'}
              </output>
            </div>
          </section>
        )}

        {show('表单') && (
          <section className="example form-block">
            <h3>
              <Glyph name="form" />
              表单控件 <span>Form</span>
            </h3>
            <div className="example-fields">
              <Input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="请输入文本"
              />
              <Input.Password
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                placeholder="密码输入框"
              />
              <Select
                value={selected}
                onChange={setSelected}
                options={options}
                placeholder="请选择选项"
                style={{ width: '100%' }}
              />
              <DatePicker placeholder="请选择日期" style={{ width: '100%' }} />
            </div>
            <div className="example-foot choices">
              <Switch
                checked={checked}
                onChange={setChecked}
                aria-label="同步勾选"
              />
              <Checkbox
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              >
                同步勾选
              </Checkbox>
              <Radio.Group
                value={radio}
                onChange={(e) => setRadio(e.target.value)}
              >
                <Radio value="a">A</Radio>
                <Radio value="b">B</Radio>
                <Radio value="c">C</Radio>
              </Radio.Group>
            </div>
          </section>
        )}

        {show('基础') && (
          <section className="example">
            <h3>
              <Glyph name="tag" />
              标签 <span>Tag</span>
            </h3>
            <Space wrap size={10} className="sample-tags">
              <Tag color="success">Success</Tag>
              <Tag color="processing">Processing</Tag>
              <Tag color="error">Error</Tag>
              <Tag color="warning">Warning</Tag>
              <Tag color="default">Default</Tag>
            </Space>
          </section>
        )}

        {show('反馈') && (
          <section className="example alerts-block">
            <h3>
              <Glyph name="bell" />
              提示信息 <span>Alert</span>
            </h3>
            <div className="sample-alerts">
              <Alert message="操作成功" type="success" showIcon />
              <Alert message="提示信息" type="info" showIcon />
              <Alert message="请注意" type="warning" showIcon />
              <Alert message="发生错误" type="error" showIcon />
            </div>
          </section>
        )}

        {show('展示') && (
          <Card
            className="example-card"
            title={
              <h3>
                <Glyph name="card" />
                卡片 <span>Card</span>
              </h3>
            }
            extra={
              <a
                href="https://bincooo.github.io/vite-dev-inspector"
                target="_blank"
                rel="noopener noreferrer"
              >
                查看文档
                <Glyph name="external" />
              </a>
            }
          >
            <p>
              开启审查模式后，可以选择这张卡片，试着修改标题、添加属性或插入子组件。
            </p>
            <Space>
              <Button onClick={() => onClick('cancel')}>取消</Button>
              <Button type="primary" onClick={() => onClick('confirm')}>
                确认
              </Button>
            </Space>
          </Card>
        )}
        {show('展示') && (
          <section className="example carousel-block">
            <h3>
              <Glyph name="carousel" />
              轮播图 <span>Carousel</span>
            </h3>
            <Carousel autoplay>
              {[1, 2, 3, 4].map((n) => (
                <div key={n}>
                  <div className={`slide slide-${n}`}>0{n}</div>
                </div>
              ))}
            </Carousel>
          </section>
        )}
      </div>
      <Modal
        open={openM}
        okText="确认"
        cancelText="取消"
        title="对话框示例"
        onOk={() => setOpenM(false)}
        onCancel={() => setOpenM(false)}
      >
        <p>在审查模式下，弹窗内的元素也可以单独选中和编辑。</p>
      </Modal>
      <OrderDrawer open={openD} onClose={() => setOpenD(false)} />
      {messageHolder}
    </section>
  );
}
