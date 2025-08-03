#!/usr/bin/env ts-node

/**
 * 滚动功能诊断测试
 * 专门测试和改进滚动加载更多专业的功能
 */

import puppeteer, { Browser, Page } from 'puppeteer';

async function testScrollDiagnosis() {
  console.log('🔍 开始滚动功能诊断测试...\n');

  let browser: Browser | null = null;
  let page: Page | null = null;

  try {
    // 启动浏览器
    browser = await puppeteer.launch({
      headless: false, // 设置为false以便观察
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-web-security'
      ],
      defaultViewport: {
        width: 375,
        height: 812,
        isMobile: true,
        hasTouch: true
      }
    });

    page = await browser.newPage();
    
    // 设置移动端用户代理
    await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1');

    // 不拦截任何资源，确保网站正常加载
    console.log('📱 访问专业列表页面...');
    await page.goto('https://m.compassedu.hk/major/0/1', { 
      waitUntil: 'domcontentloaded',
      timeout: 60000 
    });

    // 等待页面加载
    await new Promise(resolve => setTimeout(resolve, 5000));

    // 获取初始专业数量
    const initialCount = await page.evaluate(() => {
      const selectors = [
        'a[href*="/majr/"]',
        'a[href*="major"]',
        'a[href*="/program/"]'
      ];
      
      let maxCount = 0;
      for (const selector of selectors) {
        const count = document.querySelectorAll(selector).length;
        maxCount = Math.max(maxCount, count);
        console.log(`选择器 "${selector}" 找到 ${count} 个专业`);
      }
      return maxCount;
    });

    console.log(`📊 初始专业数量: ${initialCount}`);

    // 分析页面结构
    console.log('\n🔍 分析页面结构...');
    const pageAnalysis = await page.evaluate(() => {
      // 查找可能的容器元素
      const containers = [
        '.major-list',
        '.program-list',
        '.course-list',
        '[class*="list"]',
        '[class*="container"]',
        '[class*="content"]',
        'main',
        '#app',
        '.app'
      ];

      const analysis: any = {
        containers: [],
        scrollableElements: [],
        loadingIndicators: [],
        pagination: []
      };

      // 检查容器
      containers.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          analysis.containers.push({
            selector,
            count: elements.length,
            hasScrollHeight: elements[0].scrollHeight > elements[0].clientHeight
          });
        }
      });

      // 检查可滚动元素
      const allElements = document.querySelectorAll('*');
      allElements.forEach(el => {
        const style = window.getComputedStyle(el);
        if (style.overflowY === 'scroll' || style.overflowY === 'auto') {
          analysis.scrollableElements.push({
            tagName: el.tagName,
            className: el.className,
            id: el.id
          });
        }
      });

      // 检查加载指示器
      const loadingSelectors = [
        '.loading',
        '.spinner',
        '[class*="load"]',
        '[class*="more"]'
      ];
      
      loadingSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          analysis.loadingIndicators.push({
            selector,
            count: elements.length,
            visible: (elements[0] as HTMLElement).offsetParent !== null
          });
        }
      });

      return analysis;
    });

    console.log('页面分析结果:', JSON.stringify(pageAnalysis, null, 2));

    // 实施改进的滚动策略
    console.log('\n🚀 开始改进的滚动测试...');
    
    let scrollAttempts = 0;
    let lastMajorCount = initialCount;
    let noChangeCount = 0;
    const maxScrollAttempts = 20;
    const maxNoChange = 5;

    while (scrollAttempts < maxScrollAttempts && noChangeCount < maxNoChange) {
      scrollAttempts++;
      console.log(`\n📜 滚动尝试 ${scrollAttempts}/${maxScrollAttempts}`);

      // 多种滚动策略
      await page.evaluate((attempt) => {
        const strategies = [
          // 策略1: 缓慢滚动到底部
          () => {
            const scrollHeight = document.body.scrollHeight;
            const currentScroll = window.pageYOffset;
            const targetScroll = Math.min(currentScroll + window.innerHeight, scrollHeight);
            window.scrollTo({ top: targetScroll, behavior: 'smooth' });
          },
          
          // 策略2: 快速滚动到底部
          () => {
            window.scrollTo(0, document.body.scrollHeight);
          },
          
          // 策略3: 渐进式滚动
          () => {
            for (let i = 0; i < 3; i++) {
              setTimeout(() => {
                window.scrollBy(0, window.innerHeight * 0.3);
              }, i * 200);
            }
          },
          
          // 策略4: 模拟真实用户滚动
          () => {
            const scrollEvent = new WheelEvent('wheel', {
              deltaY: 500,
              bubbles: true,
              cancelable: true
            });
            document.dispatchEvent(scrollEvent);
            
            // 然后滚动
            window.scrollBy(0, window.innerHeight);
          }
        ];

        const strategy = strategies[attempt % strategies.length];
        console.log(`使用滚动策略 ${(attempt % strategies.length) + 1}`);
        strategy();

        // 触发各种事件
        const events = ['scroll', 'touchstart', 'touchmove', 'touchend', 'resize'];
        events.forEach(eventType => {
          const event = new Event(eventType, { bubbles: true });
          document.dispatchEvent(event);
          window.dispatchEvent(event);
        });

      }, scrollAttempts);

      // 等待加载
      console.log('⏳ 等待内容加载...');
      await new Promise(resolve => setTimeout(resolve, 4000));

      // 检查是否有新专业加载
      const currentMajorCount = await page.evaluate(() => {
        const selectors = [
          'a[href*="/majr/"]',
          'a[href*="major"]',
          'a[href*="/program/"]'
        ];
        
        let maxCount = 0;
        for (const selector of selectors) {
          const count = document.querySelectorAll(selector).length;
          maxCount = Math.max(maxCount, count);
        }
        return maxCount;
      });

      console.log(`📊 当前专业数量: ${currentMajorCount} (之前: ${lastMajorCount})`);

      if (currentMajorCount > lastMajorCount) {
        console.log(`✅ 发现新专业! 增加了 ${currentMajorCount - lastMajorCount} 个`);
        lastMajorCount = currentMajorCount;
        noChangeCount = 0;
      } else {
        noChangeCount++;
        console.log(`❌ 无新专业 (${noChangeCount}/${maxNoChange})`);
      }

      // 尝试查找并点击"加载更多"按钮
      const loadMoreClicked = await page.evaluate(() => {
        const loadMoreSelectors = [
          'button:contains("加载更多")',
          'button:contains("更多")',
          'a:contains("加载更多")',
          'a:contains("更多")',
          '.load-more',
          '.loadmore',
          '[class*="load-more"]',
          '[class*="more"]'
        ];

        for (const selector of loadMoreSelectors) {
          try {
            if (selector.includes(':contains(')) {
              // 处理包含文本的选择器
              const match = selector.match(/^([^:]+):contains\("([^"]+)"\)$/);
              if (match) {
                const [, baseSelector, text] = match;
                const elements = document.querySelectorAll(baseSelector);
                for (let i = 0; i < elements.length; i++) {
                  const el = elements[i];
                  if (el.textContent && el.textContent.includes(text)) {
                    const rect = el.getBoundingClientRect();
                    if (rect.width > 0 && rect.height > 0) {
                      (el as HTMLElement).click();
                      console.log(`点击了加载更多按钮: ${text}`);
                      return true;
                    }
                  }
                }
              }
            } else {
              // 普通选择器
              const element = document.querySelector(selector);
              if (element) {
                const rect = element.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                  (element as HTMLElement).click();
                  console.log(`点击了加载更多按钮: ${selector}`);
                  return true;
                }
              }
            }
          } catch (error) {
            // 继续尝试下一个选择器
          }
        }
        return false;
      });

      if (loadMoreClicked) {
        console.log('🔄 点击了加载更多按钮，等待加载...');
        await new Promise(resolve => setTimeout(resolve, 3000));
        noChangeCount = 0; // 重置计数器
      }

      // 检查页面是否到底部
      const isAtBottom = await page.evaluate(() => {
        return window.innerHeight + window.pageYOffset >= document.body.scrollHeight - 100;
      });

      if (isAtBottom) {
        console.log('📍 已到达页面底部');
      }
    }

    console.log(`\n🎯 滚动测试完成!`);
    console.log(`📊 最终专业数量: ${lastMajorCount}`);
    console.log(`📈 总共增加: ${lastMajorCount - initialCount} 个专业`);

    // 保持浏览器打开一段时间以便观察
    console.log('\n⏰ 保持浏览器打开30秒以便观察...');
    await new Promise(resolve => setTimeout(resolve, 30000));

  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// 运行诊断测试
testScrollDiagnosis().catch(console.error);