import { CompassEduScraper } from '../utils/compassScraper';
import mongoose from 'mongoose';
import { Major } from '../models/Major';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

// 扩展爬虫类以限制爬取数量
class LimitedCompassEduScraper extends CompassEduScraper {
  private maxMajors: number;

  constructor(maxMajors: number = 3, config?: any) {
    super(config);
    this.maxMajors = maxMajors;
  }

  // 重写主要爬取方法，限制爬取数量
  async scrapeAllMajors() {
    const startTime = Date.now();
    const result: any = {
      success: false,
      data: [],
      totalScraped: 0,
      failedUrls: [],
      duration: 0
    };

    try {
      console.log(`🎯 开始测试爬取前 ${this.maxMajors} 个专业的详细信息`);
      console.log('='.repeat(50));
      
      // 初始化浏览器
      await this.initBrowser();
      const page = await this.createPage();

      console.log('📱 访问CompassEdu主页...');
      await page.goto('https://m.compassedu.hk/major/0/1', { waitUntil: 'networkidle2' });

      // 处理可能的登录
      await this.handleLogin(page);

      // 等待专业列表加载
      console.log('⏳ 等待专业列表加载...');
      await page.waitForSelector('a[href*="/majr/"]', { timeout: 15000 });

      // 提取前几个专业的基本信息
      console.log('📋 提取专业基本信息...');
      const majors = await page.evaluate((maxCount) => {
        const majorElements = document.querySelectorAll('a[href*="/majr/"]');
        const majorsData: any[] = [];

        for (let i = 0; i < Math.min(maxCount, majorElements.length); i++) {
          const element = majorElements[i];
          try {
            const href = element.getAttribute('href');
            if (!href) continue;

            const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
            const idMatch = href.match(/\/majr\/(\d+)/);
            const id = idMatch ? idMatch[1] : `major_${i}`;

            // 提取专业标题
            const titleElement = element.querySelector('h1, h2, h3, [class*="title"], .major-title') || 
                                element.querySelector('div, span');
            const title = titleElement?.textContent?.trim() || `专业 ${i + 1}`;

            // 提取大学名称
            const universityElement = element.querySelector('[class*="university"], [class*="school"], .university-name') ||
                                    element.querySelector('div:nth-child(2), span:nth-child(2)');
            const university = universityElement?.textContent?.trim() || '未知大学';

            // 提取排名信息
            const rankingElements = element.querySelectorAll('[class*="rank"], [class*="排名"]');
            const ranking: any = {};
            
            rankingElements.forEach(rankEl => {
              const text = rankEl.textContent?.toLowerCase() || '';
              const numberMatch = text.match(/(\d+)/);
              const number = numberMatch ? parseInt(numberMatch[1]) : undefined;
              
              if (text.includes('qs') && number) ranking.qs = number;
            });

            if (title && detailUrl) {
              majorsData.push({
                id,
                title,
                university,
                detailUrl,
                ranking: Object.keys(ranking).length > 0 ? ranking : undefined
              });
            }
          } catch (error) {
            console.error('提取专业信息时出错:', error);
          }
        }

        return majorsData;
      }, this.maxMajors);

      console.log(`✅ 成功提取 ${majors.length} 个专业的基本信息\n`);

      if (majors.length === 0) {
        throw new Error('未能提取到任何专业信息');
      }

      // 显示提取到的专业列表
      console.log('📝 提取到的专业列表:');
      majors.forEach((major, index) => {
        console.log(`${index + 1}. ${major.title}`);
        console.log(`   🏫 大学: ${major.university}`);
        console.log(`   🔗 链接: ${major.detailUrl}`);
        console.log(`   📊 QS排名: ${major.ranking?.qs || '未知'}\n`);
      });

      // 爬取每个专业的详细信息
      console.log('🔍 开始爬取详细信息...');
      console.log('-'.repeat(50));

      for (let i = 0; i < majors.length; i++) {
        const major = majors[i];
        
        try {
          console.log(`\n📖 正在爬取第 ${i + 1}/${majors.length} 个专业: ${major.title}`);
          
          // 导航到详情页
          console.log(`🌐 访问详情页: ${major.detailUrl}`);
          await page.goto(major.detailUrl, { waitUntil: 'networkidle2' });
          
          // 等待页面加载
          await page.waitForTimeout(2000);
          
          // 滚动页面加载更多内容
          console.log('📜 滚动页面加载完整内容...');
          await this.scrollToLoadMore(page, 3);

          // 提取详细信息
          console.log('📊 提取详细信息...');
          const detailInfo = await page.evaluate((basic) => {
            const result: any = { ...basic };
            
            // 初始化各个信息对象
            result.projectInfo = {};
            result.applicationRequirements = {};
            result.curriculum = {};
            result.additionalInfo = {};

            // 获取页面所有文本内容进行分析
            const pageText = document.body.textContent || '';
            
            // 提取项目信息
            try {
              // 学费信息
              const tuitionMatch = pageText.match(/学费[：:]\s*([^。\n]+)/i) || 
                                 pageText.match(/(\$[\d,]+|\d+万|\d+美元|\d+英镑)/);
              if (tuitionMatch) result.projectInfo.tuition = tuitionMatch[1]?.trim();

              // 项目时长
              const durationMatch = pageText.match(/学制[：:]\s*([^。\n]+)/i) || 
                                  pageText.match(/时长[：:]\s*([^。\n]+)/i) ||
                                  pageText.match(/(\d+个月|\d+年)/);
              if (durationMatch) result.projectInfo.duration = durationMatch[1]?.trim();

              // 入学时间
              const admissionMatch = pageText.match(/入学时间[：:]\s*([^。\n]+)/i) ||
                                   pageText.match(/开学时间[：:]\s*([^。\n]+)/i);
              if (admissionMatch) result.projectInfo.admissionTime = admissionMatch[1]?.trim();

              // GPA要求
              const gpaMatch = pageText.match(/GPA[：:]\s*([\d.]+)/i) ||
                             pageText.match(/绩点[：:]\s*([\d.]+)/i);
              if (gpaMatch) result.projectInfo.averageGPA = parseFloat(gpaMatch[1]);

              // 项目类别
              if (pageText.includes('STEM')) result.projectInfo.category = 'STEM';
            } catch (error) {
              console.error('提取项目信息时出错:', error);
            }

            // 提取申请要求
            try {
              // 语言要求
              const languageMatch = pageText.match(/语言要求[：:]\s*([^。\n]+)/i) ||
                                  pageText.match(/(TOEFL|IELTS|雅思|托福)[：:]?\s*([^。\n]+)/i);
              if (languageMatch) {
                result.applicationRequirements.languageRequirements = languageMatch[0]?.trim();
              }

              // 申请截止时间
              const deadlineMatch = pageText.match(/申请截止[：:]\s*([^。\n]+)/i) ||
                                   pageText.match(/截止时间[：:]\s*([^。\n]+)/i);
              if (deadlineMatch) {
                result.applicationRequirements.applicationDeadlines = deadlineMatch[1]?.trim();
              }
            } catch (error) {
              console.error('提取申请要求时出错:', error);
            }

            // 提取课程信息
            try {
              const curriculumMatch = pageText.match(/课程设置[：:]\s*([^。]{0,200})/i) ||
                                    pageText.match(/核心课程[：:]\s*([^。]{0,200})/i);
              if (curriculumMatch) {
                result.curriculum.description = curriculumMatch[1]?.trim();
              }
            } catch (error) {
              console.error('提取课程信息时出错:', error);
            }

            // 提取项目描述
            try {
              const descMatch = pageText.match(/项目简介[：:]\s*([^。]{0,300})/i) ||
                              pageText.match(/专业介绍[：:]\s*([^。]{0,300})/i);
              if (descMatch) {
                result.additionalInfo.programDescription = descMatch[1]?.trim();
              }
            } catch (error) {
              console.error('提取项目描述时出错:', error);
            }

            // 添加元数据
            result.metadata = {
              scrapedAt: new Date(),
              sourceUrl: window.location.href
            };

            return result;
          }, major);

          // 显示提取到的信息
          console.log('✅ 提取完成！详细信息:');
          console.log(`   💰 学费: ${detailInfo.projectInfo?.tuition || '未找到'}`);
          console.log(`   ⏰ 时长: ${detailInfo.projectInfo?.duration || '未找到'}`);
          console.log(`   📅 入学时间: ${detailInfo.projectInfo?.admissionTime || '未找到'}`);
          console.log(`   📊 GPA要求: ${detailInfo.projectInfo?.averageGPA || '未找到'}`);
          console.log(`   🗣️ 语言要求: ${detailInfo.applicationRequirements?.languageRequirements || '未找到'}`);
          console.log(`   📝 项目描述: ${detailInfo.additionalInfo?.programDescription ? '已提取' : '未找到'}`);

          result.data.push(detailInfo);
          result.totalScraped++;

          // 延迟避免被反爬虫
          console.log('⏳ 等待3秒后继续...');
          await page.waitForTimeout(3000);
          
        } catch (error) {
          console.error(`❌ 爬取专业详情失败: ${major.title}`, error);
          result.failedUrls.push(major.detailUrl);
        }
      }

      result.success = true;
      console.log('\n🎉 测试爬取完成！');

    } catch (error) {
      result.error = error instanceof Error ? error.message : String(error);
      console.error('❌ 爬取过程中出现错误:', error);
    } finally {
      // 关闭浏览器
      if (this.browser) {
        await this.browser.close();
      }
      
      result.duration = Date.now() - startTime;
    }

    return result;
  }

  // 重写滚动方法
  private async scrollToLoadMore(page: any, maxScrolls: number = 3): Promise<void> {
    let scrollCount = 0;
    let previousHeight = 0;

    while (scrollCount < maxScrolls) {
      // 滚动到页面底部
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });

      // 等待新内容加载
      await page.waitForTimeout(1500);

      // 检查页面高度是否有变化
      const currentHeight = await page.evaluate(() => document.body.scrollHeight);
      
      if (currentHeight === previousHeight) {
        console.log('   📄 页面内容已完全加载');
        break;
      }

      previousHeight = currentHeight;
      scrollCount++;
      console.log(`   📜 滚动第 ${scrollCount} 次，页面高度: ${currentHeight}`);
    }
  }

  // 重写登录处理方法
  private async handleLogin(page: any): Promise<boolean> {
    try {
      await page.waitForTimeout(2000);
      
      const loginRequired = await page.evaluate(() => {
        const loginElements = document.querySelectorAll('[class*="login"], [id*="login"], [class*="验证码"]');
        return loginElements.length > 0;
      });

      if (loginRequired) {
        console.log('🔐 检测到登录页面，尝试跳过...');
        
        // 尝试直接访问专业页面
        await page.goto('https://m.compassedu.hk/major/0/1', { waitUntil: 'networkidle2' });
        await page.waitForTimeout(2000);
      }

      return true;
    } catch (error) {
      console.error('处理登录时出错:', error);
      return false;
    }
  }

  // 重写浏览器初始化方法
  private async initBrowser(): Promise<void> {
    try {
      const puppeteer = require('puppeteer');
      this.browser = await puppeteer.launch({
        headless: false, // 设为false以便观察
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor'
        ]
      });
      console.log('🌐 浏览器启动成功');
    } catch (error) {
      throw new Error(`浏览器初始化失败: ${error}`);
    }
  }

  // 重写页面创建方法
  private async createPage(): Promise<any> {
    if (!this.browser) {
      throw new Error('浏览器未初始化');
    }

    const page = await this.browser.newPage();
    
    // 设置用户代理
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
    // 设置视口
    await page.setViewport({ width: 1920, height: 1080 });
    
    // 设置超时
    page.setDefaultTimeout(30000);

    return page;
  }

  private browser: any = null;
}

async function testThreeMajors() {
  console.log('🚀 CompassEdu爬虫测试 - 前三个专业');
  console.log('='.repeat(60));
  
  try {
    // 连接数据库
    console.log('📊 连接数据库...');
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studyabroad';
    await mongoose.connect(mongoURI);
    console.log('✅ 数据库连接成功\n');

    // 创建限制版爬虫实例
    const scraper = new LimitedCompassEduScraper(3, {
      headless: false,
      maxRetries: 2,
      delayBetweenRequests: 3000,
      scrollDelay: 1500
    });

    // 开始爬取
    const result = await scraper.scrapeAllMajors();

    // 显示结果
    console.log('\n📈 测试结果统计:');
    console.log('='.repeat(30));
    console.log(`✅ 成功爬取: ${result.totalScraped} 个专业`);
    console.log(`❌ 失败数量: ${result.failedUrls.length} 个`);
    console.log(`⏱️  总耗时: ${Math.round(result.duration / 1000)} 秒`);
    
    if (result.error) {
      console.log(`🚨 错误信息: ${result.error}`);
    }

    // 保存数据到数据库
    if (result.success && result.data && result.data.length > 0) {
      console.log('\n💾 保存数据到数据库...');
      
      let savedCount = 0;
      for (const majorData of result.data) {
        try {
          await Major.findOneAndUpdate(
            { id: majorData.id },
            majorData,
            { upsert: true, new: true }
          );
          savedCount++;
          console.log(`✅ 已保存: ${majorData.title}`);
        } catch (saveError) {
          console.error(`❌ 保存失败: ${majorData.title}`, saveError);
        }
      }
      
      console.log(`\n🎯 数据库保存完成: ${savedCount}/${result.data.length} 个专业`);

      // 显示详细的爬取结果
      console.log('\n📋 详细爬取结果:');
      console.log('='.repeat(50));
      
      result.data.forEach((major: any, index: number) => {
        console.log(`\n${index + 1}. ${major.title}`);
        console.log(`   🏫 大学: ${major.university}`);
        console.log(`   💰 学费: ${major.projectInfo?.tuition || '未提取到'}`);
        console.log(`   ⏰ 时长: ${major.projectInfo?.duration || '未提取到'}`);
        console.log(`   📅 入学时间: ${major.projectInfo?.admissionTime || '未提取到'}`);
        console.log(`   📊 GPA要求: ${major.projectInfo?.averageGPA || '未提取到'}`);
        console.log(`   🗣️ 语言要求: ${major.applicationRequirements?.languageRequirements || '未提取到'}`);
        console.log(`   📝 项目描述: ${major.additionalInfo?.programDescription ? '已提取' : '未提取到'}`);
        console.log(`   🔗 源链接: ${major.metadata?.sourceUrl}`);
      });

    } else {
      console.log('❌ 没有数据需要保存');
    }

  } catch (error) {
    console.error('🚨 测试过程中出现错误:', error);
  } finally {
    // 关闭数据库连接
    await mongoose.disconnect();
    console.log('\n🔌 数据库连接已关闭');
    console.log('✨ 测试完成！');
    process.exit(0);
  }
}

// 运行测试
testThreeMajors().catch(console.error);