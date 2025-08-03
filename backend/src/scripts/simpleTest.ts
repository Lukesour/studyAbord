import puppeteer from 'puppeteer';
import mongoose from 'mongoose';
import { Major } from '../models/Major';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

async function testCompassScraper() {
  console.log('🚀 CompassEdu爬虫测试 - 前三个专业');
  console.log('='.repeat(60));
  
  let browser = null;
  
  try {
    // 连接数据库
    console.log('📊 连接数据库...');
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studyabroad';
    await mongoose.connect(mongoURI);
    console.log('✅ 数据库连接成功\n');

    // 启动浏览器
    console.log('🌐 启动浏览器...');
    browser = await puppeteer.launch({
      headless: false, // 可视化模式便于观察
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-web-security'
      ]
    });
    console.log('✅ 浏览器启动成功\n');

    const page = await browser.newPage();
    
    // 设置用户代理和视口
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1920, height: 1080 });
    page.setDefaultTimeout(30000);

    // 访问CompassEdu主页
    console.log('📱 访问CompassEdu主页...');
    await page.goto('https://m.compassedu.hk/major/0/1', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    console.log('✅ 页面加载成功\n');

    // 等待页面稳定
    await page.waitForTimeout(3000);

    // 检查是否需要处理登录
    console.log('🔐 检查登录状态...');
    const needLogin = await page.evaluate(() => {
      const loginElements = document.querySelectorAll('[class*="login"], [id*="login"], [class*="验证码"]');
      return loginElements.length > 0;
    });

    if (needLogin) {
      console.log('⚠️  检测到登录页面，尝试跳过...');
      // 可以在这里添加跳过登录的逻辑
    } else {
      console.log('✅ 无需登录\n');
    }

    // 等待专业列表加载
    console.log('⏳ 等待专业列表加载...');
    try {
      await page.waitForSelector('a[href*="/majr/"]', { timeout: 15000 });
      console.log('✅ 专业列表加载成功\n');
    } catch (error) {
      console.log('⚠️  未找到专业链接，尝试查找其他元素...');
      
      // 打印页面内容以便调试
      const pageContent = await page.content();
      console.log('页面标题:', await page.title());
      
      // 查找所有链接
      const allLinks = await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll('a'));
        return links.slice(0, 10).map(link => ({
          href: link.href,
          text: link.textContent?.trim().substring(0, 50)
        }));
      });
      
      console.log('页面中的链接示例:', allLinks);
    }

    // 提取前三个专业的基本信息
    console.log('📋 提取专业基本信息...');
    const majors = await page.evaluate(() => {
      // 尝试多种选择器
      const selectors = [
        'a[href*="/majr/"]',
        'a[href*="majr"]',
        'a[href*="major"]',
        '.major-item a',
        '.program-item a'
      ];
      
      let majorElements: Element[] = [];
      
      for (const selector of selectors) {
        majorElements = Array.from(document.querySelectorAll(selector));
        if (majorElements.length > 0) {
          console.log(`找到 ${majorElements.length} 个专业，使用选择器: ${selector}`);
          break;
        }
      }
      
      if (majorElements.length === 0) {
        // 如果没找到专业链接，尝试查找所有包含大学名称的链接
        const allLinks = Array.from(document.querySelectorAll('a'));
        majorElements = allLinks.filter(link => {
          const text = link.textContent || '';
          return text.includes('大学') || text.includes('学院') || text.includes('MIT') || text.includes('Harvard');
        });
      }

      const majorsData: any[] = [];

      for (let i = 0; i < Math.min(3, majorElements.length); i++) {
        const element = majorElements[i] as HTMLAnchorElement;
        try {
          const href = element.href || element.getAttribute('href') || '';
          
          if (!href) continue;

          const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
          const idMatch = href.match(/\/majr\/(\d+)/) || href.match(/\/(\d+)/);
          const id = idMatch ? idMatch[1] : `major_${i}`;

          // 提取文本内容
          const text = element.textContent?.trim() || '';
          const title = text.substring(0, 100) || `专业 ${i + 1}`;

          // 尝试从父元素或兄弟元素中提取更多信息
          const parent = element.parentElement;
          const parentText = parent?.textContent?.trim() || '';
          
          // 简单的大学名称提取
          const universityMatch = parentText.match(/(.*?大学|.*?学院|MIT|Harvard|Stanford|Cambridge|Oxford)/i);
          const university = universityMatch ? universityMatch[1] : '未知大学';

          majorsData.push({
            id,
            title,
            university,
            detailUrl,
            originalText: text
          });
        } catch (error) {
          console.error('提取专业信息时出错:', error);
        }
      }

      return majorsData;
    });

    console.log(`✅ 成功提取 ${majors.length} 个专业的基本信息\n`);

    if (majors.length === 0) {
      console.log('❌ 未能提取到任何专业信息');
      
      // 保存页面截图用于调试
      await page.screenshot({ path: 'debug_screenshot.png', fullPage: true });
      console.log('📸 已保存调试截图: debug_screenshot.png');
      
      return;
    }

    // 显示提取到的专业列表
    console.log('📝 提取到的专业列表:');
    majors.forEach((major: any, index: number) => {
      console.log(`${index + 1}. ${major.title}`);
      console.log(`   🏫 大学: ${major.university}`);
      console.log(`   🔗 链接: ${major.detailUrl}`);
      console.log(`   📝 原始文本: ${major.originalText}\n`);
    });

    // 爬取每个专业的详细信息
    console.log('🔍 开始爬取详细信息...');
    console.log('-'.repeat(50));

    const results: any[] = [];

    for (let i = 0; i < majors.length; i++) {
      const major = majors[i];
      
      try {
        console.log(`\n📖 正在爬取第 ${i + 1}/${majors.length} 个专业: ${major.title}`);
        
        // 导航到详情页
        console.log(`🌐 访问详情页: ${major.detailUrl}`);
        await page.goto(major.detailUrl, { 
          waitUntil: 'networkidle2',
          timeout: 30000 
        });
        
        // 等待页面加载
        await page.waitForTimeout(3000);
        
        // 滚动页面加载更多内容
        console.log('📜 滚动页面加载完整内容...');
        for (let scroll = 0; scroll < 3; scroll++) {
          await page.evaluate(() => {
            window.scrollTo(0, document.body.scrollHeight);
          });
          await page.waitForTimeout(1500);
        }

        // 提取详细信息
        console.log('📊 提取详细信息...');
        const detailInfo = await page.evaluate((basicInfo: any) => {
          const result: any = { ...basicInfo };
          
          // 初始化各个信息对象
          result.projectInfo = {};
          result.applicationRequirements = {};
          result.curriculum = {};
          result.additionalInfo = {};

          // 获取页面所有文本内容进行分析
          const pageText = document.body.textContent || '';
          const pageHTML = document.body.innerHTML || '';
          
          // 提取项目信息
          try {
            // 学费信息 - 多种模式匹配
            const tuitionPatterns = [
              /学费[：:]\s*([^。\n]+)/i,
              /费用[：:]\s*([^。\n]+)/i,
              /(\$[\d,]+[^。\n]*)/,
              /(\d+万[^。\n]*)/,
              /([\d,]+美元[^。\n]*)/,
              /([\d,]+英镑[^。\n]*)/
            ];
            
            for (const pattern of tuitionPatterns) {
              const match = pageText.match(pattern);
              if (match) {
                result.projectInfo.tuition = match[1]?.trim();
                break;
              }
            }

            // 项目时长
            const durationPatterns = [
              /学制[：:]\s*([^。\n]+)/i,
              /时长[：:]\s*([^。\n]+)/i,
              /学期[：:]\s*([^。\n]+)/i,
              /(\d+个月)/,
              /(\d+年)/,
              /(\d+学期)/
            ];
            
            for (const pattern of durationPatterns) {
              const match = pageText.match(pattern);
              if (match) {
                result.projectInfo.duration = match[1]?.trim();
                break;
              }
            }

            // 入学时间
            const admissionPatterns = [
              /入学时间[：:]\s*([^。\n]+)/i,
              /开学时间[：:]\s*([^。\n]+)/i,
              /开学[：:]\s*([^。\n]+)/i
            ];
            
            for (const pattern of admissionPatterns) {
              const match = pageText.match(pattern);
              if (match) {
                result.projectInfo.admissionTime = match[1]?.trim();
                break;
              }
            }

            // GPA要求
            const gpaMatch = pageText.match(/GPA[：:]\s*([\d.]+)/i) ||
                           pageText.match(/绩点[：:]\s*([\d.]+)/i) ||
                           pageText.match(/平均分[：:]\s*([\d.]+)/i);
            if (gpaMatch) {
              result.projectInfo.averageGPA = parseFloat(gpaMatch[1]);
            }

            // 项目类别
            if (pageText.includes('STEM')) {
              result.projectInfo.category = 'STEM';
            }
          } catch (error) {
            console.error('提取项目信息时出错:', error);
          }

          // 提取申请要求
          try {
            // 语言要求
            const languagePatterns = [
              /语言要求[：:]\s*([^。\n]+)/i,
              /(TOEFL[：:]?\s*[^。\n]+)/i,
              /(IELTS[：:]?\s*[^。\n]+)/i,
              /(雅思[：:]?\s*[^。\n]+)/i,
              /(托福[：:]?\s*[^。\n]+)/i
            ];
            
            for (const pattern of languagePatterns) {
              const match = pageText.match(pattern);
              if (match) {
                result.applicationRequirements.languageRequirements = match[1]?.trim();
                break;
              }
            }

            // 申请截止时间
            const deadlinePatterns = [
              /申请截止[：:]\s*([^。\n]+)/i,
              /截止时间[：:]\s*([^。\n]+)/i,
              /申请时间[：:]\s*([^。\n]+)/i
            ];
            
            for (const pattern of deadlinePatterns) {
              const match = pageText.match(pattern);
              if (match) {
                result.applicationRequirements.applicationDeadlines = match[1]?.trim();
                break;
              }
            }
          } catch (error) {
            console.error('提取申请要求时出错:', error);
          }

          // 提取课程信息
          try {
            const curriculumPatterns = [
              /课程设置[：:]\s*([^。]{0,200})/i,
              /核心课程[：:]\s*([^。]{0,200})/i,
              /主要课程[：:]\s*([^。]{0,200})/i
            ];
            
            for (const pattern of curriculumPatterns) {
              const match = pageText.match(pattern);
              if (match) {
                result.curriculum.description = match[1]?.trim();
                break;
              }
            }
          } catch (error) {
            console.error('提取课程信息时出错:', error);
          }

          // 提取项目描述
          try {
            const descPatterns = [
              /项目简介[：:]\s*([^。]{0,300})/i,
              /专业介绍[：:]\s*([^。]{0,300})/i,
              /项目介绍[：:]\s*([^。]{0,300})/i
            ];
            
            for (const pattern of descPatterns) {
              const match = pageText.match(pattern);
              if (match) {
                result.additionalInfo.programDescription = match[1]?.trim();
                break;
              }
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

        results.push(detailInfo);

        // 延迟避免被反爬虫
        console.log('⏳ 等待3秒后继续...');
        await page.waitForTimeout(3000);
        
      } catch (error) {
        console.error(`❌ 爬取专业详情失败: ${major.title}`, error);
      }
    }

    console.log('\n🎉 测试爬取完成！');

    // 保存数据到数据库
    if (results.length > 0) {
      console.log('\n💾 保存数据到数据库...');
      
      let savedCount = 0;
      for (const majorData of results) {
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
      
      console.log(`\n🎯 数据库保存完成: ${savedCount}/${results.length} 个专业`);

      // 显示最终结果
      console.log('\n📋 最终爬取结果:');
      console.log('='.repeat(50));
      
      results.forEach((major: any, index: number) => {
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
    // 关闭浏览器
    if (browser) {
      await browser.close();
      console.log('\n🌐 浏览器已关闭');
    }
    
    // 关闭数据库连接
    await mongoose.disconnect();
    console.log('🔌 数据库连接已关闭');
    console.log('✨ 测试完成！');
    process.exit(0);
  }
}

// 运行测试
testCompassScraper().catch(console.error);