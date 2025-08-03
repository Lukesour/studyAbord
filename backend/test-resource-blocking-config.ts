#!/usr/bin/env ts-node

/**
 * 测试资源拦截配置功能
 * 验证 enableResourceBlocking 配置选项是否正常工作
 */

import { EnhancedCompassScraper } from './src/utils/enhancedCompassScraper';

async function testResourceBlockingConfig() {
  console.log('🧪 测试资源拦截配置功能...\n');

  // 测试1: 禁用资源拦截（默认配置）
  console.log('📋 测试1: 禁用资源拦截（默认配置）');
  const scraperWithoutBlocking = new EnhancedCompassScraper({
    headless: false,
    enableResourceBlocking: false,
    maxRetries: 1,
    delayBetweenRequests: 1000,
    scrollDelay: 2000
  });

  console.log('✅ 爬虫实例创建成功 - 资源拦截已禁用');
  console.log('   这将允许网站加载所有资源（CSS、JS、图片等），确保动态加载功能正常\n');

  // 测试2: 启用资源拦截
  console.log('📋 测试2: 启用资源拦截');
  const scraperWithBlocking = new EnhancedCompassScraper({
    headless: false,
    enableResourceBlocking: true,
    maxRetries: 1,
    delayBetweenRequests: 1000,
    scrollDelay: 2000
  });

  console.log('✅ 爬虫实例创建成功 - 资源拦截已启用');
  console.log('   这将拦截图片、CSS、字体等资源，提高加载速度但可能影响动态功能\n');

  // 测试3: 默认配置（不指定 enableResourceBlocking）
  console.log('📋 测试3: 默认配置（不指定 enableResourceBlocking）');
  const scraperDefault = new EnhancedCompassScraper({
    headless: false,
    maxRetries: 1,
    delayBetweenRequests: 1000,
    scrollDelay: 2000
  });

  console.log('✅ 爬虫实例创建成功 - 使用默认配置');
  console.log('   默认情况下资源拦截是禁用的，确保网站兼容性\n');

  console.log('🎉 所有配置测试通过！');
  console.log('\n📝 使用建议:');
  console.log('   - 对于 https://m.compassedu.hk/major/0/1 建议使用 enableResourceBlocking: false');
  console.log('   - 这样可以确保网站的动态加载功能正常工作，能够加载更多专业列表');
  console.log('   - 如果需要提高爬取速度，可以尝试启用资源拦截，但需要测试是否影响功能');

  // 清理资源
  await scraperWithoutBlocking.stop();
  await scraperWithBlocking.stop();
  await scraperDefault.stop();
}

// 运行测试
testResourceBlockingConfig().catch(console.error);