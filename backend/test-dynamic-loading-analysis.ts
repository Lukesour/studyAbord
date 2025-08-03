#!/usr/bin/env ts-node

/**
 * 深度分析CompassEdu网站的动态加载机制
 * 研究如何正确触发更多专业的加载
 */

import puppeteer, { Browser, Page } from 'puppeteer';

async function analyzeDynamicLoading() {
  console.log('🔬 深度分析CompassEdu动态加载机制...\n');

  let browser: Browser | null = null;
  let page: Page | null = null;

  try {
    browser = await puppeteer.launch({
      headless: false,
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

    // 监听网络请求
    const networkRequests: any[] = [];
    page.on('request', (request) => {
      if (request.url().includes('major') || request.url().includes('api') || request.url().includes('ajax')) {
        networkRequests.push({
          url: request.url(),
          method: request.method(),
          headers: request.headers(),
          postData: request.postData()
        });
        console.log(`🌐 网络请求: ${request.method()} ${request.url()}`);
      }
    });

    page.on('response', (response) => {
      if (response.url().includes('major') || response.url().includes('api') || response.url().includes('ajax')) {
        console.log(`📡 网络响应: ${response.status()} ${response.url()}`);
      }
    });

    console.log('📱 访问专业列表页面...');
    await page.goto('https://m.compassedu.hk/major/0/1', { 
      waitUntil: 'networkidle2',
      timeout: 60000 
    });

    // 等待页面完全加载
    await new Promise(resolve => setTimeout(resolve, 5000));

    // 分析页面的JavaScript和AJAX调用
    console.log('\n🔍 分析页面JavaScript...');
    const jsAnalysis = await page.evaluate(() => {
      const analysis: any = {
        globalVariables: [],
        ajaxMethods: [],
        scrollListeners: [],
        loadMoreFunctions: [],
        apiEndpoints: []
      };

      // 检查全局变量
      const globalVars = ['$', 'jQuery', 'axios', 'fetch', 'XMLHttpRequest'];
      globalVars.forEach(varName => {
        if ((window as any)[varName]) {
          analysis.globalVariables.push(varName);
        }
      });

      // 检查是否有jQuery
      if ((window as any).$ || (window as any).jQuery) {
        analysis.ajaxMethods.push('jQuery');
      }

      // 检查fetch API
      if (typeof window.fetch === 'function') {
        analysis.ajaxMethods.push('fetch');
      }

      // 检查XMLHttpRequest
      if (typeof (window as any).XMLHttpRequest === 'function') {
        analysis.ajaxMethods.push('XMLHttpRequest');
      }

      // 尝试找到可能的API端点
      const scripts = document.querySelectorAll('script');
      scripts.forEach(script => {
        if (script.textContent) {
          const text = script.textContent;
          // 查找API端点
          const apiMatches = text.match(/['"](\/api\/[^'"]+|\/ajax\/[^'"]+|https?:\/\/[^'"]*api[^'"]*)['"]/g);
          if (apiMatches) {
            apiMatches.forEach(match => {
              const url = match.replace(/['"]/g, '');
              if (!analysis.apiEndpoints.includes(url)) {
                analysis.apiEndpoints.push(url);
              }
            });
          }

          // 查找可能的加载更多函数
          const loadMoreMatches = text.match(/(loadMore|load_more|getMore|get_more|nextPage|next_page|loadNext|load_next)/gi);
          if (loadMoreMatches) {
            loadMoreMatches.forEach(match => {
              if (!analysis.loadMoreFunctions.includes(match)) {
                analysis.loadMoreFunctions.push(match);
              }
            });
          }
        }
      });

      return analysis;
    });

    console.log('JavaScript分析结果:', JSON.stringify(jsAnalysis, null, 2));

    // 尝试手动触发可能的加载函数
    console.log('\n🎯 尝试触发可能的加载函数...');
    const triggerResults = await page.evaluate(() => {
      const results: any[] = [];
      
      // 尝试常见的加载更多函数名
      const possibleFunctions = [
        'loadMore',
        'load_more',
        'getMore',
        'get_more',
        'nextPage',
        'next_page',
        'loadNext',
        'load_next',
        'loadMoreMajors',
        'getMajors',
        'fetchMore',
        'appendMore'
      ];

      possibleFunctions.forEach(funcName => {
        try {
          if ((window as any)[funcName] && typeof (window as any)[funcName] === 'function') {
            results.push({ function: funcName, exists: true, called: false });
            try {
              (window as any)[funcName]();
              results[results.length - 1].called = true;
            } catch (callError) {
              results[results.length - 1].error = String(callError);
            }
          }
        } catch (error) {
          // 函数不存在
        }
      });

      return results;
    });

    console.log('函数触发结果:', JSON.stringify(triggerResults, null, 2));

    // 分析DOM变化监听器
    console.log('\n👀 设置DOM变化监听器...');
    await page.evaluate(() => {
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                const element = node as Element;
                if (element.querySelector && element.querySelector('a[href*="/majr/"]')) {
                  console.log('🆕 检测到新的专业元素被添加到DOM');
                }
              }
            });
          }
        });
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      // 保存observer到window对象以便后续使用
      (window as any).majorObserver = observer;
    });

    // 尝试更真实的用户交互
    console.log('\n👆 模拟真实用户交互...');
    
    // 获取当前专业数量
    let currentCount = await page.evaluate(() => {
      return document.querySelectorAll('a[href*="/majr/"]').length;
    });
    console.log(`📊 当前专业数量: ${currentCount}`);

    // 模拟真实的滚动行为
    for (let i = 0; i < 10; i++) {
      console.log(`\n🖱️  模拟用户滚动 ${i + 1}/10`);
      
      // 模拟真实的触摸滚动
      await page.evaluate(() => {
        // 触发touchstart事件
        const touchStart = new TouchEvent('touchstart', {
          bubbles: true,
          cancelable: true,
          touches: [{
            clientX: window.innerWidth / 2,
            clientY: window.innerHeight / 2,
            pageX: window.innerWidth / 2,
            pageY: window.innerHeight / 2
          } as any]
        });
        document.dispatchEvent(touchStart);

        // 滚动
        window.scrollBy(0, window.innerHeight * 0.8);

        // 触发touchend事件
        const touchEnd = new TouchEvent('touchend', {
          bubbles: true,
          cancelable: true
        });
        document.dispatchEvent(touchEnd);

        // 触发scroll事件
        window.dispatchEvent(new Event('scroll', { bubbles: true }));
      });

      // 等待可能的异步加载
      await new Promise(resolve => setTimeout(resolve, 3000));

      // 检查是否有新专业
      const newCount = await page.evaluate(() => {
        return document.querySelectorAll('a[href*="/majr/"]').length;
      });

      if (newCount > currentCount) {
        console.log(`✅ 发现新专业! ${currentCount} -> ${newCount}`);
        currentCount = newCount;
      } else {
        console.log(`❌ 无新专业 (${newCount})`);
      }

      // 检查是否到达底部
      const isAtBottom = await page.evaluate(() => {
        return window.innerHeight + window.pageYOffset >= document.body.scrollHeight - 50;
      });

      if (isAtBottom) {
        console.log('📍 到达页面底部');
        break;
      }
    }

    // 分析网络请求
    console.log('\n📊 网络请求分析:');
    console.log(`总共捕获 ${networkRequests.length} 个相关请求`);
    networkRequests.forEach((req, index) => {
      console.log(`${index + 1}. ${req.method} ${req.url}`);
    });

    // 保持浏览器打开以便手动测试
    console.log('\n⏰ 保持浏览器打开60秒，请手动测试滚动功能...');
    console.log('💡 请在浏览器中手动向下滚动，观察是否能加载更多专业');
    await new Promise(resolve => setTimeout(resolve, 60000));

  } catch (error) {
    console.error('❌ 分析过程中出现错误:', error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// 运行分析
analyzeDynamicLoading().catch(console.error);