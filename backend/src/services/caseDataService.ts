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

export class CaseDataService {
  
  /**
   * 保存爬取的案例数据到数据库
   */
  async saveCasesData(cases: CaseDetailInfo[], taskId?: number): Promise<void> {
    logger.info(`开始保存 ${cases.length} 个案例到数据库`, undefined, 'CASE_DATA_SERVICE');
    
    await transaction(async (client: PoolClient) => {
      for (const caseInfo of cases) {
        try {
          // 1. 保存或获取大学信息
          const universityId = await this.saveOrGetUniversity(client, {
            name: caseInfo.university,
            nameEn: caseInfo.university, // 如果有英文名可以从其他地方获取
            logoUrl: caseInfo.universityLogo,
            country: this.extractCountryFromCase(caseInfo),
            qsRanking: this.extractRankingFromCase(caseInfo)
          });

          // 2. 保存或获取专业信息
          const majorId = await this.saveOrGetMajor(client, {
            universityId,
            name: caseInfo.major,
            nameEn: caseInfo.major, // 如果有英文名可以从其他地方获取
            degreeType: this.extractDegreeType(caseInfo.title),
            category: this.extractMajorCategory(caseInfo.major),
            subcategory: caseInfo.major
          });

          // 3. 保存案例信息
          const caseId = await this.saveAdmissionCase(client, {
            universityId,
            majorId,
            title: caseInfo.title,
            caseUrl: caseInfo.detailUrl,
            studentUniversity: caseInfo.studentInfo?.university,
            studentMajor: caseInfo.studentInfo?.major,
            studentDegree: caseInfo.studentInfo?.degree,
            gpa: caseInfo.studentInfo?.gpa || caseInfo.gpa,
            ieltsScore: caseInfo.testScores?.ielts,
            toeflScore: caseInfo.testScores?.toefl,
            greScore: caseInfo.testScores?.gre,
            gmatScore: caseInfo.testScores?.gmat,
            otherScores: caseInfo.testScores?.otherScores,
            workExperience: caseInfo.experiences?.workExperience,
            internshipExperience: caseInfo.experiences?.internshipExperience,
            researchExperience: caseInfo.experiences?.researchExperience,
            extracurricularActivities: caseInfo.experiences?.extracurricularActivities,
            awardsHonors: caseInfo.experiences?.awardsHonors,
            admissionResult: caseInfo.admissionResult,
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

          // 4. 保存案例标签
          await this.saveCaseTags(client, caseId, this.generateCaseTags(caseInfo));

          logger.info(`成功保存案例: ${caseInfo.title}`, { caseId }, 'CASE_DATA_SERVICE');
        } catch (error) {
          logger.error(`保存案例失败: ${caseInfo.title}`, { error }, 'CASE_DATA_SERVICE');
          throw error;
        }
      }

      // 更新爬虫任务状态
      if (taskId) {
        await this.updateScrapingTask(client, taskId, {
          scrapedCases: cases.length,
          status: 'completed'
        });
      }
    });

    logger.info(`成功保存 ${cases.length} 个案例到数据库`, undefined, 'CASE_DATA_SERVICE');
  }

  /**
   * 保存或获取大学信息
   */
  private async saveOrGetUniversity(client: PoolClient, university: UniversityRecord): Promise<number> {
    // 首先尝试查找现有大学
    const existingResult = await client.query(
      'SELECT id FROM universities WHERE name = $1 AND country = $2',
      [university.name, university.country]
    );

    if (existingResult.rows.length > 0) {
      return existingResult.rows[0].id;
    }

    // 如果不存在，插入新大学
    const insertResult = await client.query(`
      INSERT INTO universities (name, name_en, logo_url, country, region, qs_ranking, times_ranking, us_news_ranking, website)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `, [
      university.name,
      university.nameEn,
      university.logoUrl,
      university.country,
      university.region,
      university.qsRanking,
      university.timesRanking,
      university.usNewsRanking,
      university.website
    ]);

    return insertResult.rows[0].id;
  }

  /**
   * 保存或获取专业信息
   */
  private async saveOrGetMajor(client: PoolClient, major: MajorRecord): Promise<number> {
    // 首先尝试查找现有专业
    const existingResult = await client.query(
      'SELECT id FROM majors WHERE university_id = $1 AND name = $2 AND degree_type = $3',
      [major.universityId, major.name, major.degreeType]
    );

    if (existingResult.rows.length > 0) {
      return existingResult.rows[0].id;
    }

    // 如果不存在，插入新专业
    const insertResult = await client.query(`
      INSERT INTO majors (university_id, name, name_en, degree_type, category, subcategory)
      VALUES ($1, $2, $3, $4, $5, $6)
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
  private async saveAdmissionCase(client: PoolClient, caseRecord: AdmissionCaseRecord): Promise<number> {
    const insertResult = await client.query(`
      INSERT INTO admission_cases (
        university_id, major_id, title, case_url, student_university, student_major, student_degree,
        gpa, ielts_score, toefl_score, gre_score, gmat_score, other_scores,
        work_experience, internship_experience, research_experience, extracurricular_activities, awards_honors,
        admission_result, admission_year, application_round,
        personal_statement_highlights, recommendation_letters, application_timeline, interview_experience,
        scholarship_info, visa_process, preparation_advice, data_quality_score
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29
      )
      ON CONFLICT (case_url) DO UPDATE SET
        title = EXCLUDED.title,
        student_university = EXCLUDED.student_university,
        student_major = EXCLUDED.student_major,
        student_degree = EXCLUDED.student_degree,
        gpa = EXCLUDED.gpa,
        ielts_score = EXCLUDED.ielts_score,
        toefl_score = EXCLUDED.toefl_score,
        gre_score = EXCLUDED.gre_score,
        gmat_score = EXCLUDED.gmat_score,
        other_scores = EXCLUDED.other_scores,
        work_experience = EXCLUDED.work_experience,
        internship_experience = EXCLUDED.internship_experience,
        research_experience = EXCLUDED.research_experience,
        extracurricular_activities = EXCLUDED.extracurricular_activities,
        awards_honors = EXCLUDED.awards_honors,
        admission_result = EXCLUDED.admission_result,
        admission_year = EXCLUDED.admission_year,
        application_round = EXCLUDED.application_round,
        personal_statement_highlights = EXCLUDED.personal_statement_highlights,
        recommendation_letters = EXCLUDED.recommendation_letters,
        application_timeline = EXCLUDED.application_timeline,
        interview_experience = EXCLUDED.interview_experience,
        scholarship_info = EXCLUDED.scholarship_info,
        visa_process = EXCLUDED.visa_process,
        preparation_advice = EXCLUDED.preparation_advice,
        data_quality_score = EXCLUDED.data_quality_score,
        last_updated = CURRENT_TIMESTAMP
      RETURNING id
    `, [
      caseRecord.universityId,
      caseRecord.majorId,
      caseRecord.title,
      caseRecord.caseUrl,
      caseRecord.studentUniversity,
      caseRecord.studentMajor,
      caseRecord.studentDegree,
      caseRecord.gpa,
      caseRecord.ieltsScore,
      caseRecord.toeflScore,
      caseRecord.greScore,
      caseRecord.gmatScore,
      caseRecord.otherScores ? JSON.stringify(caseRecord.otherScores) : null,
      caseRecord.workExperience,
      caseRecord.internshipExperience,
      caseRecord.researchExperience,
      caseRecord.extracurricularActivities,
      caseRecord.awardsHonors,
      caseRecord.admissionResult,
      caseRecord.admissionYear,
      caseRecord.applicationRound,
      caseRecord.personalStatementHighlights,
      caseRecord.recommendationLetters,
      caseRecord.applicationTimeline,
      caseRecord.interviewExperience,
      caseRecord.scholarshipInfo,
      caseRecord.visaProcess,
      caseRecord.preparationAdvice,
      caseRecord.dataQualityScore
    ]);

    return insertResult.rows[0].id;
  }

  /**
   * 保存案例标签
   */
  private async saveCaseTags(client: PoolClient, caseId: number, tags: CaseTagRecord[]): Promise<void> {
    // 先删除现有标签
    await client.query('DELETE FROM case_tags WHERE case_id = $1', [caseId]);

    // 插入新标签
    for (const tag of tags) {
      await client.query(`
        INSERT INTO case_tags (case_id, tag_name, tag_category)
        VALUES ($1, $2, $3)
        ON CONFLICT (case_id, tag_name) DO NOTHING
      `, [caseId, tag.tagName, tag.tagCategory]);
    }
  }

  /**
   * 创建爬虫任务记录
   */
  async createScrapingTask(config: any): Promise<number> {
    const result = await query(`
      INSERT INTO scraping_tasks (task_type, status, config)
      VALUES ($1, $2, $3)
      RETURNING id
    `, ['case_scraping', 'running', JSON.stringify(config)]);

    return result.rows[0].id;
  }

  /**
   * 更新爬虫任务状态
   */
  async updateScrapingTask(client: PoolClient, taskId: number, updates: Partial<ScrapingTaskRecord>): Promise<void> {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (updates.status) {
      fields.push(`status = $${paramIndex++}`);
      values.push(updates.status);
    }

    if (updates.endTime) {
      fields.push(`end_time = $${paramIndex++}`);
      values.push(updates.endTime);
    }

    if (updates.totalCases !== undefined) {
      fields.push(`total_cases = $${paramIndex++}`);
      values.push(updates.totalCases);
    }

    if (updates.scrapedCases !== undefined) {
      fields.push(`scraped_cases = $${paramIndex++}`);
      values.push(updates.scrapedCases);
    }

    if (updates.failedCases !== undefined) {
      fields.push(`failed_cases = $${paramIndex++}`);
      values.push(updates.failedCases);
    }

    if (updates.errorMessage) {
      fields.push(`error_message = $${paramIndex++}`);
      values.push(updates.errorMessage);
    }

    if (fields.length > 0) {
      values.push(taskId);
      await client.query(`
        UPDATE scraping_tasks 
        SET ${fields.join(', ')}
        WHERE id = $${paramIndex}
      `, values);
    }
  }

  /**
   * 搜索案例
   */
  async searchCases(filters: CaseSearchFilters, page: number = 1, pageSize: number = 20): Promise<any> {
    const offset = (page - 1) * pageSize;
    
    let whereConditions = [];
    let params = [];
    let paramIndex = 1;

    // 构建WHERE条件
    if (filters.keywords) {
      whereConditions.push(`(ac.title ILIKE $${paramIndex} OR u.name ILIKE $${paramIndex} OR m.name ILIKE $${paramIndex})`);
      params.push(`%${filters.keywords}%`);
      paramIndex++;
    }

    if (filters.universities && filters.universities.length > 0) {
      whereConditions.push(`ac.university_id = ANY($${paramIndex})`);
      params.push(filters.universities);
      paramIndex++;
    }

    if (filters.majors && filters.majors.length > 0) {
      whereConditions.push(`ac.major_id = ANY($${paramIndex})`);
      params.push(filters.majors);
      paramIndex++;
    }

    if (filters.countries && filters.countries.length > 0) {
      whereConditions.push(`u.country = ANY($${paramIndex})`);
      params.push(filters.countries);
      paramIndex++;
    }

    if (filters.admissionResult) {
      whereConditions.push(`ac.admission_result = $${paramIndex}`);
      params.push(filters.admissionResult);
      paramIndex++;
    }

    if (filters.gpaMin !== undefined) {
      whereConditions.push(`ac.gpa >= $${paramIndex}`);
      params.push(filters.gpaMin);
      paramIndex++;
    }

    if (filters.gpaMax !== undefined) {
      whereConditions.push(`ac.gpa <= $${paramIndex}`);
      params.push(filters.gpaMax);
      paramIndex++;
    }

    if (filters.admissionYear) {
      whereConditions.push(`ac.admission_year = $${paramIndex}`);
      params.push(filters.admissionYear);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // 查询案例
    const casesQuery = `
      SELECT 
        ac.id, ac.title, ac.case_url,
        u.name as university_name, u.logo_url as university_logo, u.country,
        m.name as major_name, m.degree_type,
        ac.student_university, ac.student_major, ac.student_degree,
        ac.gpa, ac.ielts_score, ac.toefl_score, ac.gre_score, ac.gmat_score,
        ac.admission_result, ac.admission_year, ac.scraped_at,
        ARRAY_AGG(DISTINCT ct.tag_name) as tags
      FROM admission_cases ac
      JOIN universities u ON ac.university_id = u.id
      JOIN majors m ON ac.major_id = m.id
      LEFT JOIN case_tags ct ON ac.id = ct.case_id
      ${whereClause}
      GROUP BY ac.id, u.id, m.id
      ORDER BY ac.scraped_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(pageSize, offset);
    const casesResult = await query(casesQuery, params);

    // 查询总数
    const countQuery = `
      SELECT COUNT(DISTINCT ac.id) as total
      FROM admission_cases ac
      JOIN universities u ON ac.university_id = u.id
      JOIN majors m ON ac.major_id = m.id
      ${whereClause}
    `;

    const countResult = await query(countQuery, params.slice(0, -2)); // 移除LIMIT和OFFSET参数
    const total = parseInt(countResult.rows[0].total);

    return {
      cases: casesResult.rows,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / pageSize),
        totalItems: total,
        itemsPerPage: pageSize,
        hasNextPage: page * pageSize < total,
        hasPrevPage: page > 1
      }
    };
  }

  /**
   * 获取案例统计信息
   */
  async getCaseStatistics(): Promise<CaseStatistics> {
    // 总案例数
    const totalResult = await query('SELECT COUNT(*) as total FROM admission_cases');
    const totalCases = parseInt(totalResult.rows[0].total);

    // 录取率
    const offerResult = await query(`
      SELECT 
        COUNT(*) FILTER (WHERE admission_result = 'offer') as offers,
        COUNT(*) as total
      FROM admission_cases
    `);
    const offerRate = totalCases > 0 ? (parseInt(offerResult.rows[0].offers) / totalCases) * 100 : 0;

    // 平均GPA
    const gpaResult = await query('SELECT AVG(gpa) as avg_gpa FROM admission_cases WHERE gpa IS NOT NULL');
    const averageGpa = parseFloat(gpaResult.rows[0].avg_gpa) || 0;

    // 热门大学
    const topUniversitiesResult = await query(`
      SELECT u.name, COUNT(*) as count
      FROM admission_cases ac
      JOIN universities u ON ac.university_id = u.id
      GROUP BY u.name
      ORDER BY count DESC
      LIMIT 10
    `);

    // 热门专业
    const topMajorsResult = await query(`
      SELECT m.name, COUNT(*) as count
      FROM admission_cases ac
      JOIN majors m ON ac.major_id = m.id
      GROUP BY m.name
      ORDER BY count DESC
      LIMIT 10
    `);

    // 录取趋势
    const trendsResult = await query(`
      SELECT 
        admission_year,
        COUNT(*) FILTER (WHERE admission_result = 'offer') as offer_count,
        COUNT(*) as total_count
      FROM admission_cases
      WHERE admission_year IS NOT NULL
      GROUP BY admission_year
      ORDER BY admission_year DESC
      LIMIT 5
    `);

    return {
      totalCases,
      offerRate,
      averageGpa,
      topUniversities: topUniversitiesResult.rows.map(row => ({
        name: row.name,
        count: parseInt(row.count)
      })),
      topMajors: topMajorsResult.rows.map(row => ({
        name: row.name,
        count: parseInt(row.count)
      })),
      testScoreDistribution: {
        ielts: {},
        toefl: {},
        gre: {},
        gmat: {}
      }, // 这里可以进一步实现详细的分数分布统计
      admissionTrends: trendsResult.rows.map(row => ({
        year: row.admission_year,
        offerCount: parseInt(row.offer_count),
        totalCount: parseInt(row.total_count)
      }))
    };
  }

  /**
   * 从案例信息中提取国家
   */
  private extractCountryFromCase(caseInfo: CaseDetailInfo): string | undefined {
    // 根据大学名称推断国家
    const universityName = caseInfo.university.toLowerCase();
    
    if (universityName.includes('香港') || universityName.includes('hong kong')) {
      return '中国香港';
    } else if (universityName.includes('新加坡') || universityName.includes('singapore')) {
      return '新加坡';
    } else if (universityName.includes('英国') || universityName.includes('london') || universityName.includes('cambridge') || universityName.includes('oxford')) {
      return '英国';
    } else if (universityName.includes('美国') || universityName.includes('mit') || universityName.includes('harvard') || universityName.includes('stanford')) {
      return '美国';
    } else if (universityName.includes('澳大利亚') || universityName.includes('australia') || universityName.includes('melbourne') || universityName.includes('sydney')) {
      return '澳大利亚';
    }
    
    return undefined;
  }

  /**
   * 从案例信息中提取排名
   */
  private extractRankingFromCase(caseInfo: CaseDetailInfo): number | undefined {
    // 这里可以根据大学名称查找对应的排名
    // 为简化，返回undefined，实际应用中可以维护一个大学排名映射表
    return undefined;
  }

  /**
   * 从标题中提取学位类型
   */
  private extractDegreeType(title: string): string {
    if (title.includes('博士') || title.includes('PhD') || title.includes('博士')) {
      return 'phd';
    } else if (title.includes('硕士') || title.includes('研究生') || title.includes('Master')) {
      return 'master';
    } else if (title.includes('本科') || title.includes('Bachelor')) {
      return 'bachelor';
    }
    return 'master'; // 默认为硕士
  }

  /**
   * 从专业名称中提取专业类别
   */
  private extractMajorCategory(majorName: string): string {
    const major = majorName.toLowerCase();
    
    if (major.includes('金融') || major.includes('finance') || major.includes('会计') || major.includes('商业') || major.includes('管理')) {
      return '商科';
    } else if (major.includes('计算机') || major.includes('computer') || major.includes('软件') || major.includes('工程')) {
      return '工科';
    } else if (major.includes('数学') || major.includes('物理') || major.includes('化学') || major.includes('生物')) {
      return '理科';
    } else if (major.includes('法律') || major.includes('社会') || major.includes('心理') || major.includes('教育')) {
      return '社科';
    }
    
    return '其他';
  }

  /**
   * 生成案例标签
   */
  private generateCaseTags(caseInfo: CaseDetailInfo): CaseTagRecord[] {
    const tags: CaseTagRecord[] = [];

    // 录取结果标签
    tags.push({
      tagName: caseInfo.admissionResult,
      tagCategory: 'result'
    });

    // GPA标签
    if (caseInfo.gpa || caseInfo.studentInfo?.gpa) {
      const gpa = caseInfo.gpa || caseInfo.studentInfo?.gpa || 0;
      if (gpa >= 3.8) {
        tags.push({ tagName: '高GPA', tagCategory: 'score' });
      } else if (gpa >= 3.5) {
        tags.push({ tagName: '中等GPA', tagCategory: 'score' });
      } else if (gpa > 0) {
        tags.push({ tagName: '低GPA', tagCategory: 'score' });
      }
    }

    // 语言成绩标签
    if (caseInfo.testScores?.ielts) {
      if (caseInfo.testScores.ielts >= 7.5) {
        tags.push({ tagName: '高雅思', tagCategory: 'score' });
      } else if (caseInfo.testScores.ielts >= 6.5) {
        tags.push({ tagName: '中等雅思', tagCategory: 'score' });
      }
    }

    if (caseInfo.testScores?.toefl) {
      if (caseInfo.testScores.toefl >= 100) {
        tags.push({ tagName: '高托福', tagCategory: 'score' });
      } else if (caseInfo.testScores.toefl >= 90) {
        tags.push({ tagName: '中等托福', tagCategory: 'score' });
      }
    }

    // 背景标签
    if (caseInfo.experiences?.workExperience) {
      tags.push({ tagName: '有工作经验', tagCategory: 'background' });
    }

    if (caseInfo.experiences?.researchExperience) {
      tags.push({ tagName: '有科研经历', tagCategory: 'background' });
    }

    if (caseInfo.experiences?.internshipExperience) {
      tags.push({ tagName: '有实习经历', tagCategory: 'background' });
    }

    return tags;
  }
}