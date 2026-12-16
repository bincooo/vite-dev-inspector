<script setup>
import zhCN from 'antdv-next/locale/zh_CN';
import Header from './components/Header.vue';
import Hero from './components/Hero.vue';
import CardList from './components/CardList.vue';
import Card from './components/Card.vue';
import Footer from './components/Footer.vue';
import AntdTest from './components/AntdTest.vue';
</script>

<template>
  <div id="top" class="app-container">
    <Header fixed theme="light" />
    <main class="content page-width">
      <div class="overview">
        <Hero height="clamp(312px, 25vw, 352px)" />
        <CardList
          :columns="2"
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
      <a-config-provider :locale="zhCN" :theme="{ zeroRuntime: true }">
        <AntdTest />
      </a-config-provider>
    </main>
    <Footer />
  </div>
</template>
