import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import Header from './components/Header';
import Hero from './components/Hero';
import CardList from './components/CardList';
import Card from './components/Card';
import Footer from './components/Footer';
import AntdTest from './components/AntdTest';

export default function App() {
  return (
    <div id="top" className="app-container">
      <Header fixed theme="light" />
      <main className="content page-width">
        <div className="overview">
          <Hero height="clamp(312px, 25vw, 352px)" />
          <CardList
            columns={2}
            gap="var(--gutter)"
            aria-label="审查模式操作指南"
          >
            <Card
              title="单击选中"
              desc="定位元素与组件"
              icon="select"
              shadow="hover"
            />
            <Card
              title="双击编辑"
              desc="修改组件属性与事件"
              icon="edit"
              shadow="hover"
            />
            <Card
              title="右键操作"
              desc="插入组件、编辑代码或跳转至编辑器"
              icon="menu"
              shadow="hover"
            />
          </CardList>
        </div>
        {/* 与 pc 一致：只设 locale，主色保持 antd 默认蓝。 */}
        <ConfigProvider locale={zhCN}>
          <AntdTest />
        </ConfigProvider>
      </main>
      <Footer />
    </div>
  );
}
