import { Page } from 'puppeteer';
import { MajorBasicInfo, MajorDetailInfo } from '../types/compass';
import { logger } from './logger';

export class EnhancedDataExtractor {
  
  /**
   * 增强版数据提取方法
   */
  static async extractMajorDetails(page: Page, basicInfo: MajorBasicInfo): Promise<MajorDetailInfo> {
    const startTime = Date.now();
    
    try {
      logger.info(`开始增强版数据提取: ${basicInfo.title}`, undefined, 'EXTRACTOR');
      
      // 等待页面完全加载
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 保存调试截图
      await page.screenshot({ 
        path: `debug_${basicInfo.id}.png`, 
        fullPage: true 
      });
      
      // 滚动页面确保所有内容加载
      await this.scrollPageCompletely(page);
      
      // 提取详细信息
      const detailInfo = await page.evaluate((basic: any) => {
        const result: any = { ...basic };
        
        // 初始化各个信息对象
        result.projectInfo = {};
        result.applicationRequirements = {};
        result.curriculum = {};
        result.additionalInfo = {};

        // 获取页面所有文本内容
        const pageText = document.body.textContent || '';
        const pageHTML = document.body.innerHTML || '';
        
        console.log('页面文本长度:', pageText.length);
        console.log('页面HTML长度:', pageHTML.length);

        // ===== 提取大学名称 =====
        try {
          // 多种方式提取大学名称
          const universitySelectors = [
            'h1', 'h2', '.university-name', '.school-name', 
            '.institution-name', '[class*="university"]', '[class*="school"]',
            '.header-title', '.page-title', '.main-title'
          ];
          
          for (const selector of universitySelectors) {
            const elements = document.querySelectorAll(selector);
            for (let i = 0; i < elements.length; i++) {
              const element = elements[i];
              const text = element.textContent?.trim() || '';
              if (text.includes('大学') || text.includes('学院') || 
                  text.includes('University') || text.includes('College') ||
                  text.includes('Institute') || text.includes('School')) {
                result.university = text;
                break;
              }
            }
            if (result.university) break;
          }
          
          // 如果还没找到，从标题中提取
          if (!result.university && result.title) {
            const titleMatch = result.title.match(/(.*?大学|.*?学院|.*?University|.*?College|.*?Institute)/i);
            if (titleMatch) {
              result.university = titleMatch[1];
            }
          }
        } catch (error) {
          console.error('提取大学名称时出错:', error);
        }

        // ===== 提取项目信息 =====
        try {
          // 学费信息 - 增强版正则表达式
          const tuitionPatterns = [
            // 中文格式
            /学费[：:\s]*([￥$£€]?[\d,]+(?:\.\d+)?[万千]?[美元|英镑|欧元|人民币|USD|GBP|EUR|CNY]*[\/年|\/学年|\/总计]*)/gi,
            /费用[：:\s]*([￥$£€]?[\d,]+(?:\.\d+)?[万千]?[美元|英镑|欧元|人民币|USD|GBP|EUR|CNY]*[\/年|\/学年|\/总计]*)/gi,
            /总费用[：:\s]*([￥$£€]?[\d,]+(?:\.\d+)?[万千]?[美元|英镑|欧元|人民币|USD|GBP|EUR|CNY]*[\/年|\/学年|\/总计]*)/gi,
            // 英文格式
            /tuition[：:\s]*([￥$£€]?[\d,]+(?:\.\d+)?[万千]?[美元|英镑|欧元|人民币|USD|GBP|EUR|CNY]*[\/year|\/annual|\/total]*)/gi,
            /fee[：:\s]*([￥$£€]?[\d,]+(?:\.\d+)?[万千]?[美元|英镑|欧元|人民币|USD|GBP|EUR|CNY]*[\/year|\/annual|\/total]*)/gi,
            // 纯数字格式
            /([￥$£€][\d,]+(?:\.\d+)?(?:[万千])?(?:[美元|英镑|欧元|人民币|USD|GBP|EUR|CNY])?)/gi
          ];
          
          for (const pattern of tuitionPatterns) {
            const matches = pageText.match(pattern);
            if (matches && matches.length > 0) {
              // 选择最可能的学费信息（通常是数额较大的）
              const tuitionCandidates = matches.map(match => {
                const numberMatch = match.match(/[\d,]+(?:\.\d+)?/);
                return {
                  text: match.trim(),
                  number: numberMatch ? parseFloat(numberMatch[0].replace(/,/g, '')) : 0
                };
              });
              
              // 选择数额最大的作为学费
              const bestCandidate = tuitionCandidates.reduce((max, current) => 
                current.number > max.number ? current : max
              );
              
              if (bestCandidate.number > 1000) { // 过滤掉明显不是学费的小数字
                result.projectInfo.tuition = bestCandidate.text;
                break;
              }
            }
          }

          // 项目时长
          const durationPatterns = [
            /学制[：:\s]*(\d+(?:\.\d+)?[年月个月学期semester])/gi,
            /时长[：:\s]*(\d+(?:\.\d+)?[年月个月学期semester])/gi,
            /学期[：:\s]*(\d+(?:\.\d+)?[年月个月学期semester])/gi,
            /duration[：:\s]*(\d+(?:\.\d+)?[年月个月学期semester|year|month|term])/gi,
            /(\d+(?:\.\d+)?\s*[年月个月学期semester|year|month|term])/gi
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
            /入学时间[：:\s]*([^。\n]{1,50})/gi,
            /开学时间[：:\s]*([^。\n]{1,50})/gi,
            /开学[：:\s]*([^。\n]{1,50})/gi,
            /admission[：:\s]*([^。\n]{1,50})/gi,
            /start[：:\s]*([^。\n]{1,50})/gi
          ];
          
          for (const pattern of admissionPatterns) {
            const match = pageText.match(pattern);
            if (match) {
              result.projectInfo.admissionTime = match[1]?.trim();
              break;
            }
          }

          // GPA要求
          const gpaPatterns = [
            /GPA[：:\s]*([\d.]+)/gi,
            /绩点[：:\s]*([\d.]+)/gi,
            /平均分[：:\s]*([\d.]+)/gi,
            /成绩要求[：:\s]*GPA\s*([\d.]+)/gi
          ];
          
          for (const pattern of gpaPatterns) {
            const match = pageText.match(pattern);
            if (match) {
              const gpaValue = parseFloat(match[1]);
              if (gpaValue >= 0 && gpaValue <= 4.5) { // 合理的GPA范围
                result.projectInfo.averageGPA = gpaValue;
                break;
              }
            }
          }

          // 项目类别
          if (pageText.includes('STEM') || pageText.includes('stem')) {
            result.projectInfo.category = 'STEM';
          }
          
          // 项目规模
          const sizePatterns = [
            /项目规模[：:\s]*(\d+)/gi,
            /班级规模[：:\s]*(\d+)/gi,
            /学生人数[：:\s]*(\d+)/gi,
            /cohort size[：:\s]*(\d+)/gi
          ];
          
          for (const pattern of sizePatterns) {
            const match = pageText.match(pattern);
            if (match) {
              result.projectInfo.programSize = parseInt(match[1]);
              break;
            }
          }

        } catch (error) {
          console.error('提取项目信息时出错:', error);
        }

        // ===== 提取申请要求 =====
        try {
          // 语言要求 - 更智能的提取
          const languageSection = document.querySelector('[class*="language"], [class*="语言"], [class*="requirement"]');
          if (languageSection) {
            const languageText = languageSection.textContent?.trim();
            if (languageText) {
              result.applicationRequirements.languageRequirements = languageText;
            }
          }
          
          // 如果没找到专门的语言要求区域，从全文中提取
          if (!result.applicationRequirements.languageRequirements) {
            const languagePatterns = [
              /(TOEFL[：:\s]*\d+[^。\n]*)/gi,
              /(IELTS[：:\s]*[\d.]+[^。\n]*)/gi,
              /(雅思[：:\s]*[\d.]+[^。\n]*)/gi,
              /(托福[：:\s]*\d+[^。\n]*)/gi,
              /(GRE[：:\s]*\d+[^。\n]*)/gi,
              /(GMAT[：:\s]*\d+[^。\n]*)/gi
            ];
            
            const languageRequirements: string[] = [];
            for (const pattern of languagePatterns) {
              const matches = pageText.match(pattern);
              if (matches) {
                languageRequirements.push(...matches);
              }
            }
            
            if (languageRequirements.length > 0) {
              result.applicationRequirements.languageRequirements = languageRequirements.join('; ');
            }
          }

          // 申请截止时间
          const deadlinePatterns = [
            /申请截止[：:\s]*([^。\n]{1,50})/gi,
            /截止时间[：:\s]*([^。\n]{1,50})/gi,
            /申请时间[：:\s]*([^。\n]{1,50})/gi,
            /deadline[：:\s]*([^。\n]{1,50})/gi,
            /application deadline[：:\s]*([^。\n]{1,50})/gi
          ];
          
          for (const pattern of deadlinePatterns) {
            const match = pageText.match(pattern);
            if (match) {
              result.applicationRequirements.applicationDeadlines = match[1]?.trim();
              break;
            }
          }

          // 学术要求
          const academicPatterns = [
            /学术要求[：:\s]*([^。\n]{1,200})/gi,
            /入学要求[：:\s]*([^。\n]{1,200})/gi,
            /申请要求[：:\s]*([^。\n]{1,200})/gi,
            /academic requirements[：:\s]*([^。\n]{1,200})/gi,
            /admission requirements[：:\s]*([^。\n]{1,200})/gi
          ];
          
          for (const pattern of academicPatterns) {
            const match = pageText.match(pattern);
            if (match) {
              result.applicationRequirements.academicRequirements = match[1]?.trim();
              break;
            }
          }

        } catch (error) {
          console.error('提取申请要求时出错:', error);
        }

        // ===== 提取课程设置 =====
        try {
          const curriculumPatterns = [
            /课程设置[：:\s]*([^。]{1,500})/gi,
            /核心课程[：:\s]*([^。]{1,500})/gi,
            /主要课程[：:\s]*([^。]{1,500})/gi,
            /curriculum[：:\s]*([^。]{1,500})/gi,
            /core courses[：:\s]*([^。]{1,500})/gi,
            /coursework[：:\s]*([^。]{1,500})/gi
          ];
          
          for (const pattern of curriculumPatterns) {
            const match = pageText.match(pattern);
            if (match) {
              result.curriculum.description = match[1]?.trim();
              break;
            }
          }

          // 专业方向
          const specializationPatterns = [
            /专业方向[：:\s]*([^。\n]{1,200})/gi,
            /细分方向[：:\s]*([^。\n]{1,200})/gi,
            /specialization[：:\s]*([^。\n]{1,200})/gi,
            /concentration[：:\s]*([^。\n]{1,200})/gi,
            /track[：:\s]*([^。\n]{1,200})/gi
          ];
          
          for (const pattern of specializationPatterns) {
            const match = pageText.match(pattern);
            if (match) {
              result.curriculum.specializations = [match[1]?.trim()];
              break;
            }
          }

        } catch (error) {
          console.error('提取课程信息时出错:', error);
        }

        // ===== 提取其他信息 =====
        try {
          // 项目描述
          const descPatterns = [
            /项目简介[：:\s]*([^。]{1,800})/gi,
            /专业介绍[：:\s]*([^。]{1,800})/gi,
            /项目介绍[：:\s]*([^。]{1,800})/gi,
            /program overview[：:\s]*([^。]{1,800})/gi,
            /program description[：:\s]*([^。]{1,800})/gi
          ];
          
          for (const pattern of descPatterns) {
            const match = pageText.match(pattern);
            if (match) {
              result.additionalInfo.programDescription = match[1]?.trim();
              break;
            }
          }

          // 就业前景
          const careerPatterns = [
            /就业前景[：:\s]*([^。]{1,500})/gi,
            /职业发展[：:\s]*([^。]{1,500})/gi,
            /就业方向[：:\s]*([^。]{1,500})/gi,
            /career prospects[：:\s]*([^。]{1,500})/gi,
            /career opportunities[：:\s]*([^。]{1,500})/gi,
            /employment[：:\s]*([^。]{1,500})/gi
          ];
          
          for (const pattern of careerPatterns) {
            const match = pageText.match(pattern);
            if (match) {
              result.additionalInfo.careerProspects = match[1]?.trim();
              break;
            }
          }

          // 申请建议
          const tipsPatterns = [
            /申请建议[：:\s]*([^。]{1,500})/gi,
            /申请提示[：:\s]*([^。]{1,500})/gi,
            /申请指导[：:\s]*([^。]{1,500})/gi,
            /application tips[：:\s]*([^。]{1,500})/gi,
            /application advice[：:\s]*([^。]{1,500})/gi
          ];
          
          for (const pattern of tipsPatterns) {
            const match = pageText.match(pattern);
            if (match) {
              result.additionalInfo.applicationTips = match[1]?.trim();
              break;
            }
          }

        } catch (error) {
          console.error('提取其他信息时出错:', error);
        }

        // 添加元数据
        result.metadata = {
          scrapedAt: new Date(),
          sourceUrl: window.location.href,
          extractionMethod: 'enhanced',
          pageTextLength: pageText.length,
          pageHtmlLength: pageHTML.length
        };

        console.log('提取结果:', {
          university: result.university,
          tuition: result.projectInfo.tuition,
          duration: result.projectInfo.duration,
          gpa: result.projectInfo.averageGPA,
          languageReqs: result.applicationRequirements.languageRequirements ? 'found' : 'not found'
        });

        return result;
      }, basicInfo);

      const duration = Date.now() - startTime;
      logger.info(`增强版数据提取完成: ${basicInfo.title}`, { 
        duration: `${duration}ms`,
        university: detailInfo.university,
        tuition: detailInfo.projectInfo?.tuition ? 'extracted' : 'missing',
        duration_info: detailInfo.projectInfo?.duration ? 'extracted' : 'missing'
      }, 'EXTRACTOR');
      
      return detailInfo as MajorDetailInfo;
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error(`增强版数据提取失败: ${basicInfo.title}`, { error, duration: `${duration}ms` }, 'EXTRACTOR');
      throw error;
    }
  }

  /**
   * 完整滚动页面以确保所有内容加载
   */
  private static async scrollPageCompletely(page: Page): Promise<void> {
    try {
      let previousHeight = 0;
      let scrollAttempts = 0;
      const maxScrollAttempts = 10;

      while (scrollAttempts < maxScrollAttempts) {
        // 滚动到页面底部
        await page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
        });

        // 等待内容加载
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 检查页面高度变化
        const currentHeight = await page.evaluate(() => document.body.scrollHeight);
        
        if (currentHeight === previousHeight) {
          // 高度没有变化，尝试滚动到不同位置触发懒加载
          await page.evaluate(() => {
            window.scrollTo(0, document.body.scrollHeight * 0.5);
          });
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          await page.evaluate(() => {
            window.scrollTo(0, document.body.scrollHeight * 0.8);
          });
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          await page.evaluate(() => {
            window.scrollTo(0, document.body.scrollHeight);
          });
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          break;
        }

        previousHeight = currentHeight;
        scrollAttempts++;
        logger.debug(`页面滚动第 ${scrollAttempts} 次，高度: ${currentHeight}`, undefined, 'EXTRACTOR');
      }

      // 最后滚动回顶部，确保所有内容都可见
      await page.evaluate(() => {
        window.scrollTo(0, 0);
      });
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error) {
      logger.warn('页面滚动时出现错误', { error }, 'EXTRACTOR');
    }
  }
}

