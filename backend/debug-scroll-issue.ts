#!/usr/bin/env ts-node

/**
 * 调试滚动问题的专用脚本
 * 深入分析为什么只能获取20个专业
 */

import puppeteer, { Browser, Page } from 'puppeteer';

async function debugScrollIssue() {
  console.log('🔍 开始调试滚动问题...');
  
  let browser: Browser | null = null;
  
  try {
    // 启动浏览器
    browser = await puppeteer.launch({
      headless: false, // 显示浏览器以便观察
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage'
      ],
      defaultViewport: {
        width: 375,
        height: 812,
        isMobile: true,
        hasTouch: true
      }
    });
    
    const page = await browser.newPage();
    
    // 设置移动端用户代理
    await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1');
    
    // 监控网络请求
    const requests: any[] = [];
    page.on('request', (request) => {
      requests.push({
        url: request.url(),
        method: request.method(),
        resourceType: request.resourceType()
      });
    });
    
    // 监控响应
    const responses: any[] = [];
    page.on('response', (response) => {
      responses.push({
        url: response.url(),
        status: response.status(),
        contentType: response.headers()['content-type']
      });
    });
    
    console.log('📱 访问目标网站...');
    await page.goto('https://m.compassedu.hk/major/0/1', { 
      waitUntil: 'domcontentloaded',
      timeout: 60000 
    });
    
    // 等待页面加载
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log('🔍 分析页面结构...');
    
    // 分析页面结构和专业元素
    const pageAnalysis = await page.evaluate(() => {
      const analysis: any = {
        totalElements: 0,
        possibleSelectors: [],
        pageStructure: {},
        specialElements: []
      };
      
      // 尝试各种可能的选择器
      const selectors = [
        'a[href*="/majr/"]',
        'a[href*="major"]',
        'a[href*="/program/"]',
        '[class*="major"]',
        '[class*="program"]',
        '[class*="course"]',
        '[class*="degree"]',
        '[class*="item"]',
        '[class*="card"]',
        '[class*="list"]'
      ];
      
      selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          analysis.possibleSelectors.push({
            selector,
            count: elements.length,
            sample: elements[0]?.outerHTML?.substring(0, 200) || ''
          });
        }
      });
      
      // 查找可能的分页或加载更多元素
      const paginationSelectors = [
        '[class*="page"]',
        '[class*="load"]',
        '[class*="more"]',
        '[class*="next"]',
        'button',
        '[onclick]'
      ];
      
      paginationSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        Array.from(elements).forEach(el => {
          const text = el.textContent?.trim() || '';
          const classes = el.className || '';
          const onclick = el.getAttribute('onclick') || '';
          
          if (text.includes('更多') || text.includes('加载') || text.includes('下一页') ||
              classes.includes('load') || classes.includes('more') || classes.includes('next') ||
              onclick.includes('load') || onclick.includes('more')) {
            analysis.specialElements.push({
              tag: el.tagName,
              text: text.substring(0, 50),
              classes,
              onclick,
              html: el.outerHTML.substring(0, 200)
            });
          }
        });
      });
      
      // 分析页面结构
      analysis.pageStructure = {
        bodyHeight: document.body.scrollHeight,
        windowHeight: window.innerHeight,
        hasScrollbar: document.body.scrollHeight > window.innerHeight,
        scripts: Array.from(document.scripts).map(s => s.src || 'inline').slice(0, 10)
      };
      
      return analysis;
    });
    
    console.log('📊 页面分析结果:');
    console.log('可能的选择器:', pageAnalysis.possibleSelectors);
    console.log('特殊元素:', pageAnalysis.specialElements);
    console.log('页面结构:', pageAnalysis.pageStructure);
    
    // 执行详细的滚动测试
    console.log('🔄 开始详细滚动测试...');
    
    let scrollCount = 0;
    let lastMajorCount = 0;
    let noChangeCount = 0;
    
    while (scrollCount < 50 && noChangeCount < 10) {
      scrollCount++;
      
      // 获取当前专业数量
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
      
      console.log(`滚动第 ${scrollCount} 次，专业数: ${lastMajorCount} -> ${currentMajorCount}`);
      
      if (currentMajorCount === lastMajorCount) {
        noChangeCount++;
      } else {
        noChangeCount = 0;
        lastMajorCount = currentMajorCount;
      }
      
      // 执行滚动
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
        window.dispatchEvent(new Event('scroll'));
      });
      
      // 等待
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 检查是否有新的网络请求
      const newRequests = requests.filter(r => 
        r.url.includes('major') || r.url.includes('api') || r.url.includes('ajax')
      );
      
      if (newRequests.length > 0) {
        console.log('🌐 发现相关网络请求:', newRequests.slice(-3));
      }
      
      // 尝试点击可能的加载更多按钮
      const buttonClicked = await page.evaluate(() => {
        const buttons = document.querySelectorAll('button, [class*="load"], [class*="more"]');
        for (let i = 0; i < buttons.length; i++) {
          const btn = buttons[i] as HTMLElement;
          const text = btn.textContent || '';
          if (text.includes('更多') || text.includes('加载') || text.includes('下一页')) {
            btn.click();
            return true;
          }
        }
        return false;
      });
      
      if (buttonClicked) {
        console.log('✅ 点击了加载更多按钮');
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
    
    console.log(`\n📈 最终结果: 发现 ${lastMajorCount} 个专业`);
    
    // 分析所有网络请求
    console.log('\n🌐 网络请求分析:');
    const relevantRequests = requests.filter(r => 
      r.url.includes('major') || r.url.includes('api') || r.url.includes('ajax') || r.url.includes('load')
    );
    
    console.log('相关请求:', relevantRequests);
    
    // 获取最终的专业列表
    const finalMajors = await page.evaluate(() => {
      const majors: any[] = [];
      const links = document.querySelectorAll('a[href*="/majr/"]');
      
      links.forEach((link, index) => {
        const href = link.getAttribute('href');
        const text = link.textContent?.trim();
        majors.push({
          index: index + 1,
          href,
          text: text?.substring(0, 100)
        });
      });
      
      return majors;
    });
    
    console.log('\n📚 发现的专业列表:');
    finalMajors.forEach(major => {
      console.log(`${major.index}. ${major.text} (${major.href})`);
    });
    
    // 保持浏览器打开以便手动检查
    console.log('\n⏸️  浏览器将保持打开状态，请手动检查页面...');
    console.log('按 Ctrl+C 退出');
    
    // 等待用户手动检查
    await new Promise(resolve => {
      process.on('SIGINT', () => {
        console.log('\n👋 退出调试...');
        resolve(true);
      });
    });
    
  } catch (error) {
    console.error('❌ 调试过程中出现错误:', error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// 运行调试
if (require.main === module) {
  debugScrollIssue()
    .then(() => {
      console.log('✅ 调试完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ 调试失败:', error);
      process.exit(1);
    });
}

export { debugScrollIssue };