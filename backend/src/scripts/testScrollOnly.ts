#!/usr/bin/env ts-node

/**
 * 快速测试滚动功能 - 只获取专业列表
 */

import puppeteer, { Browser, Page } from 'puppeteer';

class ScrollTester {
  private browser: Browser | null = null;

  async testScrolling(): Promise<void> {
    try {
      console.log('🚀 启动浏览器...');
      this.browser = await puppeteer.launch({
        headless: false,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--user-agent=Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15'
        ],
        defaultViewport: {
          width: 375,
          height: 812,
          isMobile: true,
          hasTouch: true
        }
      });

      const page = await this.browser.newPage();
      
      console.log('📱 访问CompassEdu专业页面...');
      await page.goto('https://m.compassedu.hk/major/0/1', {
        waitUntil: 'networkidle2',
        timeout: 60000
      });

      console.log('⏳ 等待页面加载...');
      await new Promise(resolve => setTimeout(resolve, 3000));

      // 获取初始专业数量
      let initialCount = await this.getMajorCount(page);
      console.log(`📊 初始专业数量: ${initialCount}`);

      // 执行增强滚动
      await this.performEnhancedScrolling(page);

      // 获取最终专业数量
      let finalCount = await this.getMajorCount(page);
      console.log(`📈 最终专业数量: ${finalCount}`);
      console.log(`➕ 新增专业数量: ${finalCount - initialCount}`);

      // 提取所有专业信息
      const majors = await this.extractAllMajors(page);
      console.log(`✅ 成功提取 ${majors.length} 个专业`);

      // 显示前20个专业
      console.log('\n📋 专业列表预览:');
      majors.slice(0, 20).forEach((major, index) => {
        console.log(`${index + 1}. ${major.title} - ${major.university}`);
      });

      // 保存结果
      const fs = require('fs');
      const outputFile = `scroll_test_result_${Date.now()}.json`;
      fs.writeFileSync(outputFile, JSON.stringify({
        timestamp: new Date().toISOString(),
        initialCount,
        finalCount,
        newMajorsFound: finalCount - initialCount,
        majors: majors
      }, null, 2));

      console.log(`\n💾 结果已保存到: ${outputFile}`);

    } catch (error) {
      console.error('❌ 测试失败:', error);
    } finally {
      if (this.browser) {
        await this.browser.close();
      }
    }
  }

  private async getMajorCount(page: Page): Promise<number> {
    return await page.evaluate(() => {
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
  }

  private async performEnhancedScrolling(page: Page): Promise<void> {
    console.log('🔄 开始增强滚动...');
    
    let scrollCount = 0;
    let previousHeight = 0;
    let noChangeCount = 0;
    let previousMajorCount = 0;
    const maxScrolls = 200; // 增加最大滚动次数

    // 先等待页面完全加载
    await page.waitForSelector('a[href*="/majr/"]', { timeout: 10000 });
    await new Promise(resolve => setTimeout(resolve, 3000));

    while (scrollCount < maxScrolls && noChangeCount < 10) {
      // 多种滚动策略
      if (scrollCount % 5 === 0) {
        // 滚动到页面底部
        await page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
        });
      } else if (scrollCount % 5 === 1) {
        // 渐进式滚动
        await page.evaluate(() => {
          window.scrollBy(0, window.innerHeight * 1.5);
        });
      } else if (scrollCount % 5 === 2) {
        // 触发滚动事件
        await page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
          window.dispatchEvent(new Event('scroll', { bubbles: true }));
          window.dispatchEvent(new Event('resize', { bubbles: true }));
        });
      } else if (scrollCount % 5 === 3) {
        // 模拟用户滚动
        await page.evaluate(() => {
          const scrollHeight = Math.max(
            document.body.scrollHeight,
            document.documentElement.scrollHeight
          );
          window.scrollTo(0, scrollHeight);
          // 触发触摸事件
          const touchEvent = new Event('touchstart', { bubbles: true });
          document.body.dispatchEvent(touchEvent);
        });
      } else {
        // 快速滚动到底部并等待
        await page.evaluate(() => {
          const scrollHeight = Math.max(
            document.body.scrollHeight,
            document.documentElement.scrollHeight
          );
          window.scrollTo(0, scrollHeight);
          // 模拟鼠标滚轮事件
          const wheelEvent = new WheelEvent('wheel', {
            deltaY: 100,
            bubbles: true
          });
          document.dispatchEvent(wheelEvent);
        });
      }

      await new Promise(resolve => setTimeout(resolve, 2000));

      // 使用更可靠的高度检测
      const currentHeight = await page.evaluate(() => {
        return Math.max(
          document.body.scrollHeight,
          document.body.offsetHeight,
          document.documentElement.clientHeight,
          document.documentElement.scrollHeight,
          document.documentElement.offsetHeight
        );
      });
      const currentMajorCount = await this.getMajorCount(page);
      
      console.log(`滚动 ${scrollCount + 1}: 高度 ${previousHeight} -> ${currentHeight}, 专业 ${previousMajorCount} -> ${currentMajorCount}`);

      if (currentHeight === previousHeight && currentMajorCount === previousMajorCount) {
        noChangeCount++;
      } else {
        noChangeCount = 0;
      }

      previousHeight = currentHeight;
      previousMajorCount = currentMajorCount;
      scrollCount++;

      // 尝试点击加载更多按钮
      if (scrollCount % 5 === 0) {
        await this.tryClickLoadMore(page);
      }

      // 触发懒加载事件
      await page.evaluate(() => {
        ['scroll', 'resize', 'touchstart'].forEach(eventType => {
          window.dispatchEvent(new Event(eventType, { bubbles: true }));
        });
      });
    }

    console.log(`🏁 滚动完成，总共滚动 ${scrollCount} 次`);
  }

  private async tryClickLoadMore(page: Page): Promise<void> {
    try {
      const loadMoreSelectors = [
        'button:contains("加载更多")',
        'button:contains("更多")',
        '.load-more',
        '[class*="load-more"]',
        'button[class*="more"]'
      ];

      for (const selector of loadMoreSelectors) {
        try {
          const buttonFound = await page.evaluate((sel) => {
            if (sel.includes(':contains(')) {
              const match = sel.match(/^([^:]+):contains\("([^"]+)"\)$/);
              if (match) {
                const [, baseSelector, text] = match;
                const elements = document.querySelectorAll(baseSelector);
                for (let i = 0; i < elements.length; i++) {
                  const el = elements[i];
                  if (el.textContent && el.textContent.includes(text)) {
                    const rect = el.getBoundingClientRect();
                    if (rect.width > 0 && rect.height > 0) {
                      (el as HTMLElement).click();
                      return true;
                    }
                  }
                }
              }
              return false;
            }
            
            const element = document.querySelector(sel);
            if (element) {
              const rect = element.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0) {
                (element as HTMLElement).click();
                return true;
              }
            }
            return false;
          }, selector);

          if (buttonFound) {
            console.log('🔘 点击了加载更多按钮');
            await new Promise(resolve => setTimeout(resolve, 3000));
            break;
          }
        } catch (e) {
          // 继续尝试下一个选择器
        }
      }
    } catch (error) {
      // 忽略错误
    }
  }

  private async extractAllMajors(page: Page): Promise<any[]> {
    return await page.evaluate(() => {
      const majorsData: any[] = [];
      const selectors = [
        'a[href*="/majr/"]',
        'a[href*="major"]',
        'a[href*="/program/"]'
      ];

      let majorElements: NodeListOf<Element> | null = null;
      let maxCount = 0;

      for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        if (elements.length > maxCount) {
          maxCount = elements.length;
          majorElements = elements;
        }
      }

      if (majorElements) {
        majorElements.forEach((element, index) => {
          try {
            const linkElement = element as HTMLAnchorElement;
            const href = linkElement.getAttribute('href');
            if (!href) return;

            const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
            const idMatch = href.match(/\/majr\/(\d+)/);
            const id = idMatch ? idMatch[1] : `major_${index}`;

            const container = linkElement.closest('[class*="item"], [class*="card"], li') || linkElement;
            
            let title = linkElement.textContent?.trim() || '';
            if (!title) {
              const titleEl = container.querySelector('[class*="title"], h1, h2, h3, h4');
              title = titleEl?.textContent?.trim() || `专业 ${index + 1}`;
            }

            let university = '';
            const universitySelectors = [
              '[class*="university"]', '[class*="school"]', '[class*="college"]',
              '.uni-name', '.school-name'
            ];
            
            for (const sel of universitySelectors) {
              const uniEl = container.querySelector(sel);
              if (uniEl?.textContent?.trim()) {
                university = uniEl.textContent.trim();
                break;
              }
            }

            majorsData.push({
              id,
              title,
              university,
              detailUrl
            });
          } catch (error) {
            console.error('提取专业信息时出错:', error);
          }
        });
      }

      return majorsData;
    });
  }
}

// 运行测试
async function runTest() {
  const tester = new ScrollTester();
  await tester.testScrolling();
}

if (require.main === module) {
  runTest().catch(console.error);
}

export { ScrollTester };