import mongoose from 'mongoose';
import { MajorDetailInfo } from '../types/compass';
import { University, IUniversity } from '../models/University';
import { Major, IMajor } from '../models/Major';

/**
 * 大学数据服务 - 按学校分组管理专业数据
 */
export class UniversityDataService {
  
  /**
   * 根据大学名称生成唯一ID
   */
  private generateUniversityId(universityName: string): string {
    if (!universityName || universityName.trim() === '') {
      return 'unknown_university';
    }
    
    // 保留中文字符，只替换空格和特殊符号
    return universityName
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^\w\u4e00-\u9fff]/g, '') // 保留字母、数字、下划线和中文字符
      .substring(0, 50) || 'unknown_university';
  }

  /**
   * 从专业数据中提取大学信息
   */
  private extractUniversityInfo(majorData: MajorDetailInfo) {
    const universityId = this.generateUniversityId(majorData.university);
    
    return {
      universityId,
      info: {
        name: majorData.university,
        logo: majorData.universityLogo,
        location: {
          country: this.extractCountryFromLocation(majorData.location),
          city: majorData.location
        },
        ranking: majorData.ranking,
        description: `${majorData.university}的专业信息来源于CompassEdu`
      },
      metadata: {
        lastScrapedAt: new Date(),
        totalMajorsScraped: 0,
        scrapingSource: 'compassedu',
        scrapingVersion: '2.0'
      }
    };
  }

  /**
   * 从位置信息中提取国家
   */
  private extractCountryFromLocation(location?: string): string {
    if (!location) return '未知';
    
    const countryMappings: { [key: string]: string } = {
      '美国': 'United States',
      '英国': 'United Kingdom', 
      '加拿大': 'Canada',
      '澳大利亚': 'Australia',
      '新加坡': 'Singapore',
      '香港': 'Hong Kong',
      '澳门': 'Macau',
      '马来西亚': 'Malaysia',
      '德国': 'Germany',
      '法国': 'France',
      '荷兰': 'Netherlands',
      '瑞士': 'Switzerland',
      '意大利': 'Italy',
      '西班牙': 'Spain',
      '日本': 'Japan',
      '韩国': 'South Korea'
    };

    for (const [chinese, english] of Object.entries(countryMappings)) {
      if (location.includes(chinese)) {
        return english;
      }
    }

    // 如果包含州名，可能是美国
    const usStates = ['加利福尼亚', '纽约', '马萨诸塞', '德克萨斯', '伊利诺伊', '宾夕法尼亚'];
    if (usStates.some(state => location.includes(state))) {
      return 'United States';
    }

    // 如果包含城市名，尝试推断国家
    const cityCountryMap: { [key: string]: string } = {
      '伦敦': 'United Kingdom',
      '剑桥': 'United Kingdom',
      '牛津': 'United Kingdom',
      '波士顿': 'United States',
      '纽约': 'United States',
      '洛杉矶': 'United States',
      '多伦多': 'Canada',
      '温哥华': 'Canada',
      '悉尼': 'Australia',
      '墨尔本': 'Australia',
      '新加坡': 'Singapore'
    };

    for (const [city, country] of Object.entries(cityCountryMap)) {
      if (location.includes(city)) {
        return country;
      }
    }

    return location; // 如果无法识别，返回原始位置信息
  }

  /**
   * 保存单个专业数据到对应的大学集合
   */
  async saveMajorToUniversity(majorData: MajorDetailInfo): Promise<{ university: IUniversity, major: IMajor }> {
    try {
      // 1. 保存专业数据到Major集合
      const major = await Major.findOneAndUpdate(
        { id: majorData.id },
        majorData,
        { 
          upsert: true, 
          new: true
        }
      );

      // 2. 查找或创建大学文档
      const universityInfo = this.extractUniversityInfo(majorData);
      
      let university = await University.findOne({ 
        universityId: universityInfo.universityId 
      });

      if (!university) {
        // 创建新的大学文档
        university = new University(universityInfo);
        await university.save();
        console.log(`创建新大学: ${majorData.university}`);
      } else {
        // 更新现有大学的元数据
        university.metadata.lastScrapedAt = new Date();
        university.metadata.totalMajorsScraped++;
        
        // 更新大学基本信息（如果有新信息）
        if (majorData.universityLogo && !university.info.logo) {
          university.info.logo = majorData.universityLogo;
        }
        if (majorData.ranking) {
          university.info.ranking = { ...university.info.ranking, ...majorData.ranking };
        }
      }

      // 3. 将专业添加到大学的专业列表中
      await university.addMajor((major._id as any).toString());

      // 4. 更新大学统计信息
      await university.updateStats();
      
      console.log(`专业 "${majorData.title}" 已保存到大学 "${majorData.university}"`);
      
      return { university, major };

    } catch (error) {
      console.error('保存专业数据失败:', error);
      throw error;
    }
  }

  /**
   * 批量保存专业数据
   */
  async saveMajorsBatch(majorsData: MajorDetailInfo[]): Promise<{
    successCount: number;
    failedCount: number;
    universities: string[];
    errors: string[];
  }> {
    const result = {
      successCount: 0,
      failedCount: 0,
      universities: new Set<string>(),
      errors: [] as string[]
    };

    console.log(`开始批量保存 ${majorsData.length} 个专业数据...`);

    for (const majorData of majorsData) {
      try {
        const { university } = await this.saveMajorToUniversity(majorData);
        result.successCount++;
        result.universities.add(university.info.name);
        
        // 每保存10个专业输出一次进度
        if (result.successCount % 10 === 0) {
          console.log(`已保存 ${result.successCount}/${majorsData.length} 个专业`);
        }
        
      } catch (error) {
        result.failedCount++;
        const errorMsg = `保存专业 "${majorData.title}" 失败: ${error}`;
        result.errors.push(errorMsg);
        console.error(errorMsg);
      }
    }

    console.log(`批量保存完成: 成功 ${result.successCount}, 失败 ${result.failedCount}, 涉及 ${result.universities.size} 所大学`);

    return {
      ...result,
      universities: Array.from(result.universities)
    };
  }

  /**
   * 获取大学列表及其专业统计
   */
  async getUniversitiesWithStats(options: {
    page?: number;
    limit?: number;
    country?: string;
    minMajors?: number;
    sortBy?: 'name' | 'majorCount' | 'ranking';
    sortOrder?: 'asc' | 'desc';
  } = {}) {
    const {
      page = 1,
      limit = 20,
      country,
      minMajors = 0,
      sortBy = 'majorCount',
      sortOrder = 'desc'
    } = options;

    const skip = (page - 1) * limit;

    // 构建查询条件
    const query: any = {
      'stats.totalMajors': { $gte: minMajors }
    };

    if (country) {
      query['info.location.country'] = new RegExp(country, 'i');
    }

    // 构建排序条件
    const sort: any = {};
    switch (sortBy) {
      case 'name':
        sort['info.name'] = sortOrder === 'desc' ? -1 : 1;
        break;
      case 'majorCount':
        sort['stats.totalMajors'] = sortOrder === 'desc' ? -1 : 1;
        break;
      case 'ranking':
        sort['info.ranking.qs'] = sortOrder === 'desc' ? -1 : 1;
        break;
    }

    const [universities, total] = await Promise.all([
      University.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      University.countDocuments(query)
    ]);

    return {
      universities,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * 获取特定大学的所有专业
   */
  async getUniversityMajors(universityId: string, options: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
  } = {}) {
    const {
      page = 1,
      limit = 20,
      category,
      search
    } = options;

    const skip = (page - 1) * limit;

    // 查找大学
    const university = await University.findOne({ universityId }).lean();
    if (!university) {
      throw new Error('大学不存在');
    }

    // 构建专业查询条件
    const majorQuery: any = {
      _id: { $in: university.majors }
    };

    if (category) {
      majorQuery['projectInfo.category'] = new RegExp(category, 'i');
    }

    if (search) {
      majorQuery.$or = [
        { title: new RegExp(search, 'i') },
        { 'projectInfo.direction': new RegExp(search, 'i') }
      ];
    }

    const [majors, total] = await Promise.all([
      Major.find(majorQuery)
        .sort({ 'metadata.scrapedAt': -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Major.countDocuments(majorQuery)
    ]);

    return {
      university,
      majors,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * 获取数据统计信息
   */
  async getDataStatistics() {
    const [
      totalUniversities,
      totalMajors,
      universitiesByCountry,
      topUniversitiesByMajorCount,
      majorsByCategory
    ] = await Promise.all([
      University.countDocuments(),
      Major.countDocuments(),
      University.aggregate([
        { $group: { _id: '$info.location.country', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),
      University.find({})
        .sort({ 'stats.totalMajors': -1 })
        .limit(10)
        .select('info.name stats.totalMajors info.ranking.qs')
        .lean(),
      Major.aggregate([
        { $group: { _id: '$projectInfo.category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 15 }
      ])
    ]);

    return {
      overview: {
        totalUniversities,
        totalMajors,
        averageMajorsPerUniversity: totalUniversities > 0 ? Math.round(totalMajors / totalUniversities) : 0
      },
      universitiesByCountry,
      topUniversitiesByMajorCount,
      majorsByCategory
    };
  }

  /**
   * 清理所有数据
   */
  async clearAllData(): Promise<{ deletedUniversities: number; deletedMajors: number }> {
    const [deletedUniversities, deletedMajors] = await Promise.all([
      University.deleteMany({}),
      Major.deleteMany({})
    ]);

    return {
      deletedUniversities: deletedUniversities.deletedCount || 0,
      deletedMajors: deletedMajors.deletedCount || 0
    };
  }

  /**
   * 重建大学统计信息
   */
  async rebuildUniversityStats(): Promise<number> {
    const universities = await University.find({});
    let updatedCount = 0;

    for (const university of universities) {
      try {
        await university.updateStats();
        updatedCount++;
      } catch (error) {
        console.error(`更新大学统计失败: ${university.info.name}`, error);
      }
    }

    console.log(`重建统计信息完成，更新了 ${updatedCount} 所大学`);
    return updatedCount;
  }
}

// 导出单例实例
export const universityDataService = new UniversityDataService();