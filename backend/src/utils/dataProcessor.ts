import { MajorDetailInfo } from '../types/compass';
import { logger } from './logger';

export class DataProcessor {
  
  /**
   * 清洗和验证专业数据
   */
  static processAndCleanData(rawData: MajorDetailInfo): MajorDetailInfo {
    const cleanedData = { ...rawData };
    
    try {
      // 清洗大学名称
      if (cleanedData.university) {
        cleanedData.university = this.cleanUniversityName(cleanedData.university);
      }
      
      // 清洗学费信息
      if (cleanedData.projectInfo?.tuition) {
        cleanedData.projectInfo.tuition = this.cleanTuitionInfo(cleanedData.projectInfo.tuition);
      }
      
      // 清洗项目时长
      if (cleanedData.projectInfo?.duration) {
        cleanedData.projectInfo.duration = this.cleanDurationInfo(cleanedData.projectInfo.duration);
      }
      
      // 清洗语言要求
      if (cleanedData.applicationRequirements?.languageRequirements) {
        const cleanedLangReqs = this.cleanLanguageRequirements(
          cleanedData.applicationRequirements.languageRequirements
        );
        // 如果返回的是字符串，需要转换为适当的格式
        if (typeof cleanedLangReqs === 'string') {
          // 这里可以根据需要进行进一步处理
          (cleanedData.applicationRequirements as any).languageRequirements = cleanedLangReqs;
        } else {
          cleanedData.applicationRequirements.languageRequirements = cleanedLangReqs;
        }
      }
      
      // 清洗项目描述
      if (cleanedData.additionalInfo?.programDescription) {
        cleanedData.additionalInfo.programDescription = this.cleanTextContent(
          cleanedData.additionalInfo.programDescription
        );
      }
      
      // 清洗课程设置
      if (cleanedData.curriculum?.description) {
        cleanedData.curriculum.description = this.cleanTextContent(
          cleanedData.curriculum.description
        );
      }
      
      // 验证数据完整性
      this.validateData(cleanedData);
      
      logger.debug(`数据清洗完成: ${cleanedData.title}`, undefined, 'PROCESSOR');
      
    } catch (error) {
      logger.warn(`数据清洗时出现错误: ${cleanedData.title}`, { error }, 'PROCESSOR');
    }
    
    return cleanedData;
  }
  
  /**
   * 清洗大学名称
   */
  private static cleanUniversityName(university: string): string {
    let cleaned = university.trim();
    
    // 移除多余的空白字符
    cleaned = cleaned.replace(/\s+/g, ' ');
    
    // 移除HTML标签
    cleaned = cleaned.replace(/<[^>]*>/g, '');
    
    // 提取主要的大学名称
    const patterns = [
      /(.*?大学)/,
      /(.*?学院)/,
      /(.*?University)/i,
      /(.*?College)/i,
      /(.*?Institute)/i
    ];
    
    for (const pattern of patterns) {
      const match = cleaned.match(pattern);
      if (match) {
        cleaned = match[1].trim();
        break;
      }
    }
    
    return cleaned;
  }
  
  /**
   * 清洗学费信息
   */
  private static cleanTuitionInfo(tuition: string): string {
    let cleaned = tuition.trim();
    
    // 移除HTML标签和多余空白
    cleaned = cleaned.replace(/<[^>]*>/g, '');
    cleaned = cleaned.replace(/\s+/g, ' ');
    cleaned = cleaned.replace(/\n+/g, ' ');
    
    // 提取学费数字和货币信息
    const tuitionPatterns = [
      /([￥$£€]?[\d,]+(?:\.\d+)?[万千]?[美元|英镑|欧元|人民币|USD|GBP|EUR|CNY]*[\/年|\/学年|\/总计]*)/gi
    ];
    
    for (const pattern of tuitionPatterns) {
      const matches = cleaned.match(pattern);
      if (matches && matches.length > 0) {
        // 选择最完整的学费信息
        const bestMatch = matches.reduce((best, current) => {
          return current.length > best.length ? current : best;
        });
        cleaned = bestMatch.trim();
        break;
      }
    }
    
    return cleaned;
  }
  
  /**
   * 清洗项目时长信息
   */
  private static cleanDurationInfo(duration: string): string {
    let cleaned = duration.trim();
    
    // 移除HTML标签和多余空白
    cleaned = cleaned.replace(/<[^>]*>/g, '');
    cleaned = cleaned.replace(/\s+/g, ' ');
    
    // 标准化时长格式
    const durationPatterns = [
      /(\d+(?:\.\d+)?\s*[年月个月学期semester|year|month|term])/gi,
      /(\d+(?:\.\d+)?\s*-\s*\d+(?:\.\d+)?\s*[年月个月学期semester|year|month|term])/gi
    ];
    
    for (const pattern of durationPatterns) {
      const match = cleaned.match(pattern);
      if (match) {
        cleaned = match[1].trim();
        break;
      }
    }
    
    return cleaned;
  }
  
  /**
   * 清洗语言要求信息
   */
  private static cleanLanguageRequirements(languageReqs: any): string {
    if (typeof languageReqs === 'string') {
      let cleaned = languageReqs.trim();
      
      // 移除HTML标签
      cleaned = cleaned.replace(/<[^>]*>/g, '');
      cleaned = cleaned.replace(/\s+/g, ' ');
      cleaned = cleaned.replace(/\n+/g, '; ');
      
      // 提取关键的语言要求信息
      const langPatterns = [
        /(TOEFL[：:\s]*\d+[^。;]*)/gi,
        /(IELTS[：:\s]*[\d.]+[^。;]*)/gi,
        /(雅思[：:\s]*[\d.]+[^。;]*)/gi,
        /(托福[：:\s]*\d+[^。;]*)/gi,
        /(GRE[：:\s]*\d+[^。;]*)/gi,
        /(GMAT[：:\s]*\d+[^。;]*)/gi
      ];
      
      const extractedReqs: string[] = [];
      for (const pattern of langPatterns) {
        const matches = cleaned.match(pattern);
        if (matches) {
          extractedReqs.push(...matches);
        }
      }
      
      if (extractedReqs.length > 0) {
        cleaned = extractedReqs.join('; ');
      }
      
      return cleaned;
    }
    
    return String(languageReqs);
  }
  
  /**
   * 清洗文本内容
   */
  private static cleanTextContent(text: string): string {
    let cleaned = text.trim();
    
    // 移除HTML标签
    cleaned = cleaned.replace(/<[^>]*>/g, '');
    
    // 标准化空白字符
    cleaned = cleaned.replace(/\s+/g, ' ');
    cleaned = cleaned.replace(/\n+/g, ' ');
    
    // 移除特殊字符
    cleaned = cleaned.replace(/[^\w\s\u4e00-\u9fff.,;:!?()[\]{}""''—–-]/g, '');
    
    // 限制长度
    if (cleaned.length > 500) {
      cleaned = cleaned.substring(0, 500) + '...';
    }
    
    return cleaned;
  }
  
  /**
   * 验证数据完整性
   */
  private static validateData(data: MajorDetailInfo): void {
    const validationResults = {
      hasTitle: !!data.title,
      hasUniversity: !!data.university,
      hasTuition: !!data.projectInfo?.tuition,
      hasDuration: !!data.projectInfo?.duration,
      hasLanguageReqs: !!data.applicationRequirements?.languageRequirements,
      hasDescription: !!data.additionalInfo?.programDescription
    };
    
    const completeness = Object.values(validationResults).filter(Boolean).length / Object.keys(validationResults).length;
    
    if (completeness < 0.5) {
      logger.warn(`数据完整性较低: ${data.title}`, { 
        completeness: `${Math.round(completeness * 100)}%`,
        validationResults 
      }, 'PROCESSOR');
    } else {
      logger.debug(`数据验证通过: ${data.title}`, { 
        completeness: `${Math.round(completeness * 100)}%` 
      }, 'PROCESSOR');
    }
  }
  
  /**
   * 批量处理数据
   */
  static processBatchData(rawDataList: MajorDetailInfo[]): MajorDetailInfo[] {
    logger.info(`开始批量处理 ${rawDataList.length} 个专业数据`, undefined, 'PROCESSOR');
    
    const processedData = rawDataList.map(data => this.processAndCleanData(data));
    
    // 统计处理结果
    const stats = {
      total: processedData.length,
      withCleanedUniversity: processedData.filter(d => d.university && d.university.length < 50).length,
      withCleanedTuition: processedData.filter(d => d.projectInfo?.tuition && d.projectInfo.tuition.length < 100).length,
      withCleanedDuration: processedData.filter(d => d.projectInfo?.duration && d.projectInfo.duration.length < 50).length,
      withCleanedLanguage: processedData.filter(d => d.applicationRequirements?.languageRequirements && d.applicationRequirements.languageRequirements.length < 200).length
    };
    
    logger.info('批量数据处理完成', stats, 'PROCESSOR');
    
    return processedData;
  }
  
  /**
   * 生成数据质量报告
   */
  static generateQualityReport(dataList: MajorDetailInfo[]): any {
    const report = {
      totalMajors: dataList.length,
      fieldCompleteness: {
        title: dataList.filter(d => d.title).length,
        university: dataList.filter(d => d.university).length,
        tuition: dataList.filter(d => d.projectInfo?.tuition).length,
        duration: dataList.filter(d => d.projectInfo?.duration).length,
        admissionTime: dataList.filter(d => d.projectInfo?.admissionTime).length,
        gpa: dataList.filter(d => d.projectInfo?.averageGPA).length,
        languageReqs: dataList.filter(d => d.applicationRequirements?.languageRequirements).length,
        programDesc: dataList.filter(d => d.additionalInfo?.programDescription).length,
        curriculum: dataList.filter(d => d.curriculum?.description).length
      },
      dataQuality: {
        averageTextLength: 0,
        duplicates: 0,
        incompleteRecords: 0
      },
      recommendations: [] as string[]
    };
    
    // 计算完整性百分比
    Object.keys(report.fieldCompleteness).forEach(field => {
      const count = (report.fieldCompleteness as any)[field];
      (report.fieldCompleteness as any)[field] = {
        count,
        percentage: Math.round((count / dataList.length) * 100)
      };
    });
    
    // 生成改进建议
    if ((report.fieldCompleteness.tuition as any).percentage < 80) {
      report.recommendations.push('学费信息提取需要改进CSS选择器');
    }
    if ((report.fieldCompleteness.duration as any).percentage < 60) {
      report.recommendations.push('项目时长信息需要更精确的文本解析');
    }
    if ((report.fieldCompleteness.programDesc as any).percentage < 40) {
      report.recommendations.push('项目描述提取需要优化页面滚动和等待策略');
    }
    
    return report;
  }
}