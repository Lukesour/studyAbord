import { PoolClient } from 'pg';
import { 
  CaseDetailInfo, 
  UniversityRecord, 
  MajorRecord, 
  AdmissionCaseRecord,
  CaseTagRecord,
  ScrapingTaskRecord,
  CaseSearchFilters,
  CaseStatistics
} from '../types/case-scraper';
import { query, transaction, getPostgresClient } from '../database/postgres-connection';
import { logger } from '../utils/logger';

export interface BatchProcessingResult {
  batchNumber: number;
  totalProcessed: number;
  successCount: number;
  failureCount: number;
  errors: string[];
  processingTime: number;
}

export interface BatchProcessingStats {
  totalBatches: number;
  totalCasesProcessed: number;
  totalSuccessful: number;
  totalFailed: number;
  averageProcessingTime: number;
  startTime: Date;
  lastBatchTime?: Date;
}

export class BatchCaseDataService {
  private batchSize: number;
  private stats: BatchProcessingStats;
  private taskId?: number;

  constructor(batchSize: number = 20) {
    this.batchSize = batchSize;
    this.stats = {
      totalBatches: 0,
      totalCasesProcessed: 0,
      totalSuccessful: 0,
      totalFailed: 0,
      averageProcessingTime: 0,
      startTime: new Date()
    };
  }

  /**
   * 初始化批量处理任务
   */
  async initializeBatchTask(config: any): Promise<number> {
    const result = await query(`
      INSERT INTO scraping_tasks (task_type, status, config, total_cases, scraped_cases, failed_cases)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `, ['batch_case_scraping', 'running', JSON.stringify(config), 0, 0, 0]);
    
    this.taskId = result.rows[0].id;
    logger.info(`初始化批量处理任务`, { taskId: this.taskId }, 'BATCH_CASE_SERVICE');
    return this.taskId!;
  }

  /**
   * 批量保存案例数据
   */
  async saveCasesBatch(cases: CaseDetailInfo[]): Promise<BatchProcessingResult> {
    const batchStartTime = Date.now();
    const batchNumber = this.stats.totalBatches + 1;
    
    logger.info(`开始处理第 ${batchNumber} 批案例`, { 
      batchSize: cases.length,
      totalProcessed: this.stats.totalCasesProcessed 
    }, 'BATCH_CASE_SERVICE');

    const result: BatchProcessingResult = {
      batchNumber,
      totalProcessed: cases.length,
      successCount: 0,
      failureCount: 0,
      errors: [],
      processingTime: 0
    };

    try {
      await transaction(async (client: PoolClient) => {
        for (let i = 0; i < cases.length; i++) {
          const caseInfo = cases[i];
          try {
            await this.processSingleCase(client, caseInfo);
            result.successCount++;
            
            // 每处理5个案例输出一次进度
            if ((i + 1) % 5 === 0) {
              logger.info(`批次 ${batchNumber} 进度: ${i + 1}/${cases.length}`, undefined, 'BATCH_CASE_SERVICE');
            }
          } catch (error) {
            result.failureCount++;
            const errorMsg = `案例 ${caseInfo.title} 处理失败: ${error}`;
            result.errors.push(errorMsg);
            logger.error(errorMsg, { error, caseUrl: caseInfo.detailUrl }, 'BATCH_CASE_SERVICE');
          }
        }

        // 更新任务统计
        if (this.taskId) {
          await this.updateTaskProgress(client, result.successCount, result.failureCount);
        }
      });

      result.processingTime = Date.now() - batchStartTime;
      this.updateStats(result);

      logger.info(`第 ${batchNumber} 批处理完成`, {
        成功: result.successCount,
        失败: result.failureCount,
        耗时: `${result.processingTime}ms`,
        累计处理: this.stats.totalCasesProcessed
      }, 'BATCH_CASE_SERVICE');

      return result;
    } catch (error) {
      result.processingTime = Date.now() - batchStartTime;
      logger.error(`第 ${batchNumber} 批处理失败`, { error }, 'BATCH_CASE_SERVICE');
      throw error;
    }
  }

  /**
   * 处理单个案例
   */
  private async processSingleCase(client: PoolClient, caseInfo: CaseDetailInfo): Promise<void> {
    // 1. 保存或获取大学信息
    const universityId = await this.saveOrGetUniversity(client, {
      name: caseInfo.university,
      nameEn: caseInfo.university,
      logoUrl: caseInfo.universityLogo,
      country: this.extractCountryFromCase(caseInfo),
      qsRanking: this.extractRankingFromCase(caseInfo)
    });

    // 2. 保存或获取专业信息
    const majorId = await this.saveOrGetMajor(client, {
      universityId,
      name: caseInfo.major,
      nameEn: caseInfo.major,
      degreeType: this.extractDegreeType(caseInfo.title),
      category: this.extractMajorCategory(caseInfo.major),
      subcategory: caseInfo.major
    });

    // 3. 检查案例是否已存在
    const existingCase = await client.query(
      'SELECT id FROM admission_cases WHERE case_url = $1',
      [caseInfo.detailUrl]
    );

    if (existingCase.rows.length > 0) {
      logger.debug(`案例已存在，跳过: ${caseInfo.title}`, undefined, 'BATCH_CASE_SERVICE');
      return;
    }

    // 4. 保存案例信息
    const caseId = await this.saveAdmissionCase(client, {
      universityId,
      majorId,
      title: caseInfo.title,
      caseUrl: caseInfo.detailUrl,
      studentName: caseInfo.studentName || '匿名学生',
      admissionUniversity: caseInfo.university,
      admissionMajor: caseInfo.major,
      graduationUniversity: caseInfo.studentInfo?.university,
      undergraduateMajor: caseInfo.studentInfo?.major,
      basicBackground: caseInfo.basicBackground || caseInfo.studentBackground,
      mainExperiences: caseInfo.mainExperiences ? JSON.stringify(caseInfo.mainExperiences) : null,
      studentUniversity: caseInfo.studentInfo?.university,
      studentMajor: caseInfo.studentInfo?.major,
      studentDegree: caseInfo.studentInfo?.degree,
      gpa: caseInfo.studentInfo?.gpa || caseInfo.gpa,
      ieltsScore: caseInfo.testScores?.ielts,
      toeflScore: caseInfo.testScores?.toefl,
      greScore: caseInfo.testScores?.gre,
      gmatScore: caseInfo.testScores?.gmat,
      otherScores: caseInfo.testScores?.otherScores ? JSON.stringify(caseInfo.testScores.otherScores) : null,
      workExperience: caseInfo.experiences?.workExperience,
      internshipExperience: caseInfo.experiences?.internshipExperience,
      researchExperience: caseInfo.experiences?.researchExperience,
      extracurricularActivities: caseInfo.experiences?.extracurricularActivities,
      awardsHonors: caseInfo.experiences?.awardsHonors,
      admissionResult: caseInfo.admissionResult || 'offer',
      admissionYear: caseInfo.admissionYear,
      applicationRound: caseInfo.applicationDetails?.applicationRound,
      personalStatementHighlights: caseInfo.applicationDetails?.personalStatementHighlights,
      recommendationLetters: caseInfo.applicationDetails?.recommendationLetters,
      applicationTimeline: caseInfo.applicationDetails?.applicationTimeline,
      interviewExperience: caseInfo.applicationDetails?.interviewExperience,
      scholarshipInfo: caseInfo.additionalInfo?.scholarshipInfo,
      visaProcess: caseInfo.additionalInfo?.visaProcess,
      preparationAdvice: caseInfo.additionalInfo?.preparationAdvice,
      dataQualityScore: caseInfo.metadata?.dataQualityScore || 0.5
    });

    // 5. 保存案例标签
    await this.saveCaseTags(client, caseId, this.generateCaseTags(caseInfo));
  }

  /**
   * 保存或获取大学信息
   */
  private async saveOrGetUniversity(client: PoolClient, university: Partial<UniversityRecord>): Promise<number> {
    // 首先尝试查找现有大学
    const existingResult = await client.query(
      'SELECT id FROM universities WHERE name = $1 AND (country = $2 OR country IS NULL)',
      [university.name, university.country]
    );

    if (existingResult.rows.length > 0) {
      return existingResult.rows[0].id;
    }

    // 如果不存在，创建新大学
    const insertResult = await client.query(`
      INSERT INTO universities (name, name_en, logo_url, country, qs_ranking, times_ranking, us_news_ranking)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (name, country) DO UPDATE SET
        name_en = EXCLUDED.name_en,
        logo_url = EXCLUDED.logo_url,
        qs_ranking = EXCLUDED.qs_ranking,
        times_ranking = EXCLUDED.times_ranking,
        us_news_ranking = EXCLUDED.us_news_ranking,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id
    `, [
      university.name,
      university.nameEn,
      university.logoUrl,
      university.country,
      university.qsRanking,
      university.timesRanking,
      university.usNewsRanking
    ]);

    return insertResult.rows[0].id;
  }

  /**
   * 保存或获取专业信息
   */
  private async saveOrGetMajor(client: PoolClient, major: Partial<MajorRecord>): Promise<number> {
    // 首先尝试查找现有专业
    const existingResult = await client.query(
      'SELECT id FROM majors WHERE university_id = $1 AND name = $2 AND (degree_type = $3 OR degree_type IS NULL)',
      [major.universityId, major.name, major.degreeType]
    );

    if (existingResult.rows.length > 0) {
      return existingResult.rows[0].id;
    }

    // 如果不存在，创建新专业
    const insertResult = await client.query(`
      INSERT INTO majors (university_id, name, name_en, degree_type, category, subcategory)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (university_id, name, degree_type) DO UPDATE SET
        name_en = EXCLUDED.name_en,
        category = EXCLUDED.category,
        subcategory = EXCLUDED.subcategory,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id
    `, [
      major.universityId,
      major.name,
      major.nameEn,
      major.degreeType,
      major.category,
      major.subcategory
    ]);

    return insertResult.rows[0].id;
  }

  /**
   * 保存案例信息
   */
  private async saveAdmissionCase(client: PoolClient, caseData: any): Promise<number> {
    const insertResult = await client.query(`
      INSERT INTO admission_cases (
        university_id, major_id, title, case_url, student_name, admission_university, 
        admission_major, graduation_university, undergraduate_major, basic_background,
        main_experiences, student_university, student_major, student_degree, gpa,
        ielts_score, toefl_score, gre_score, gmat_score, other_scores,
        work_experience, internship_experience, research_experience, 
        extracurricular_activities, awards_honors, admission_result, admission_year,
        application_round, personal_statement_highlights, recommendation_letters,
        application_timeline, interview_experience, scholarship_info, visa_process,
        preparation_advice, data_quality_score
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
        $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36
      ) RETURNING id
    `, [
      caseData.universityId, caseData.majorId, caseData.title, caseData.caseUrl,
      caseData.studentName, caseData.admissionUniversity, caseData.admissionMajor,
      caseData.graduationUniversity, caseData.undergraduateMajor, caseData.basicBackground,
      caseData.mainExperiences, caseData.studentUniversity, caseData.studentMajor,
      caseData.studentDegree, caseData.gpa, caseData.ieltsScore, caseData.toeflScore,
      caseData.greScore, caseData.gmatScore, caseData.otherScores, caseData.workExperience,
      caseData.internshipExperience, caseData.researchExperience, caseData.extracurricularActivities,
      caseData.awardsHonors, caseData.admissionResult, caseData.admissionYear,
      caseData.applicationRound, caseData.personalStatementHighlights, caseData.recommendationLetters,
      caseData.applicationTimeline, caseData.interviewExperience, caseData.scholarshipInfo,
      caseData.visaProcess, caseData.preparationAdvice, caseData.dataQualityScore
    ]);

    return insertResult.rows[0].id;
  }

  /**
   * 保存案例标签
   */
  private async saveCaseTags(client: PoolClient, caseId: number, tags: string[]): Promise<void> {
    for (const tag of tags) {
      await client.query(`
        INSERT INTO case_tags (case_id, tag_name, tag_category)
        VALUES ($1, $2, $3)
        ON CONFLICT (case_id, tag_name) DO NOTHING
      `, [caseId, tag, 'auto_generated']);
    }
  }

  /**
   * 更新任务进度
   */
  private async updateTaskProgress(client: PoolClient, successCount: number, failureCount: number): Promise<void> {
    if (!this.taskId) return;

    await client.query(`
      UPDATE scraping_tasks 
      SET scraped_cases = scraped_cases + $1,
          failed_cases = failed_cases + $2
      WHERE id = $3
    `, [successCount, failureCount, this.taskId]);
  }

  /**
   * 完成批量处理任务
   */
  async finalizeBatchTask(): Promise<void> {
    if (!this.taskId) return;

    await query(`
      UPDATE scraping_tasks 
      SET status = $1,
          end_time = CURRENT_TIMESTAMP,
          total_cases = $2
      WHERE id = $3
    `, ['completed', this.stats.totalCasesProcessed, this.taskId]);

    logger.info(`批量处理任务完成`, {
      taskId: this.taskId,
      totalBatches: this.stats.totalBatches,
      totalProcessed: this.stats.totalCasesProcessed,
      totalSuccessful: this.stats.totalSuccessful,
      totalFailed: this.stats.totalFailed,
      averageProcessingTime: this.stats.averageProcessingTime
    }, 'BATCH_CASE_SERVICE');
  }

  /**
   * 更新统计信息
   */
  private updateStats(result: BatchProcessingResult): void {
    this.stats.totalBatches++;
    this.stats.totalCasesProcessed += result.totalProcessed;
    this.stats.totalSuccessful += result.successCount;
    this.stats.totalFailed += result.failureCount;
    this.stats.lastBatchTime = new Date();
    
    // 计算平均处理时间
    this.stats.averageProcessingTime = 
      (this.stats.averageProcessingTime * (this.stats.totalBatches - 1) + result.processingTime) / 
      this.stats.totalBatches;
  }

  /**
   * 获取处理统计信息
   */
  getStats(): BatchProcessingStats {
    return { ...this.stats };
  }

  // 辅助方法
  private extractCountryFromCase(caseInfo: CaseDetailInfo): string | undefined {
    // 从大学名称或其他信息中提取国家信息
    const universityName = caseInfo.university.toLowerCase();
    if (universityName.includes('香港') || universityName.includes('hong kong')) return '中国香港';
    if (universityName.includes('新加坡') || universityName.includes('singapore')) return '新加坡';
    if (universityName.includes('澳大利亚') || universityName.includes('australia')) return '澳大利亚';
    if (universityName.includes('英国') || universityName.includes('uk') || universityName.includes('london')) return '英国';
    if (universityName.includes('美国') || universityName.includes('usa') || universityName.includes('america')) return '美国';
    return undefined;
  }

  private extractRankingFromCase(caseInfo: CaseDetailInfo): number | undefined {
    // 从案例信息中提取排名信息（如果有的话）
    return undefined;
  }

  private extractDegreeType(title: string): string {
    if (title.includes('硕士') || title.includes('Master')) return '硕士';
    if (title.includes('博士') || title.includes('PhD') || title.includes('Doctor')) return '博士';
    if (title.includes('本科') || title.includes('Bachelor')) return '本科';
    return '硕士'; // 默认为硕士
  }

  private extractMajorCategory(majorName: string): string {
    // 简单的专业分类逻辑
    const name = majorName.toLowerCase();
    if (name.includes('计算机') || name.includes('computer') || name.includes('软件')) return '工科';
    if (name.includes('金融') || name.includes('finance') || name.includes('商业') || name.includes('business')) return '商科';
    if (name.includes('工程') || name.includes('engineering')) return '工科';
    if (name.includes('医学') || name.includes('medicine') || name.includes('医疗')) return '医学';
    if (name.includes('法律') || name.includes('law')) return '法学';
    if (name.includes('教育') || name.includes('education')) return '教育';
    return '其他';
  }

  private generateCaseTags(caseInfo: CaseDetailInfo): string[] {
    const tags: string[] = [];
    
    // 基于大学生成标签
    tags.push(caseInfo.university);
    
    // 基于专业生成标签
    tags.push(caseInfo.major);
    
    // 基于录取结果生成标签
    if (caseInfo.admissionResult) {
      tags.push(caseInfo.admissionResult);
    }
    
    // 基于学生背景生成标签
    if (caseInfo.studentInfo?.university) {
      tags.push(caseInfo.studentInfo.university);
    }
    
    return tags;
  }
}