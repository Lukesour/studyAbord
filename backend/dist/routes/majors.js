"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
// 专业库数据已被清空
const majors = [];
const compasseduMajors = [];
const router = express_1.default.Router();
// Get crawled majors from CompassEdu
router.get('/compassedu', (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', category = '', sortBy = 'name', sortOrder = 'asc' } = req.query;
        let filteredMajors = [...compasseduMajors];
        // 文本搜索
        if (search) {
            const searchTerm = search.toString().toLowerCase();
            filteredMajors = filteredMajors.filter(major => major.name.toLowerCase().includes(searchTerm) ||
                major.nameEn.toLowerCase().includes(searchTerm) ||
                major.description.toLowerCase().includes(searchTerm) ||
                major.universityName?.toLowerCase().includes(searchTerm));
        }
        // 分类筛选
        if (category && category !== 'all') {
            filteredMajors = filteredMajors.filter(major => major.category === category);
        }
        // 排序
        filteredMajors.sort((a, b) => {
            let aValue, bValue;
            switch (sortBy) {
                case 'name':
                    aValue = a.name;
                    bValue = b.name;
                    break;
                case 'university':
                    aValue = a.universityName;
                    bValue = b.universityName;
                    break;
                case 'employmentRate':
                    aValue = a.employmentRate || 0;
                    bValue = b.employmentRate || 0;
                    break;
                case 'tuition':
                    // 提取数字进行比较
                    aValue = parseInt(a.tuition.replace(/[^\d]/g, '')) || 0;
                    bValue = parseInt(b.tuition.replace(/[^\d]/g, '')) || 0;
                    break;
                default:
                    aValue = a.name;
                    bValue = b.name;
            }
            if (typeof aValue === 'string' && typeof bValue === 'string') {
                return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
            }
            else {
                const numA = Number(aValue) || 0;
                const numB = Number(bValue) || 0;
                return sortOrder === 'asc' ? numA - numB : numB - numA;
            }
        });
        // 分页
        const pageNum = parseInt(page.toString());
        const limitNum = parseInt(limit.toString());
        const startIndex = (pageNum - 1) * limitNum;
        const endIndex = startIndex + limitNum;
        const paginatedMajors = filteredMajors.slice(startIndex, endIndex);
        // 统计信息
        const statistics = {
            total: filteredMajors.length,
            categories: {},
            universities: {},
            averageEmploymentRate: 0,
            averageTuition: 0
        };
        filteredMajors.forEach(major => {
            // 分类统计
            statistics.categories[major.category] = (statistics.categories[major.category] || 0) + 1;
            // 大学统计
            statistics.universities[major.universityName] = (statistics.universities[major.universityName] || 0) + 1;
        });
        const result = {
            majors: paginatedMajors,
            pagination: {
                currentPage: pageNum,
                totalPages: Math.ceil(filteredMajors.length / limitNum),
                totalItems: filteredMajors.length,
                itemsPerPage: limitNum,
                hasNextPage: endIndex < filteredMajors.length,
                hasPrevPage: pageNum > 1
            },
            statistics
        };
        res.json(result);
    }
    catch (error) {
        console.error('Error fetching CompassEdu majors:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Get all majors with enhanced filtering
router.get('/', (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', universityId = '', degree = '', category = '', country = '', region = '', minEmploymentRate = '', maxTuition = '', minRanking = '', maxRanking = '', sortBy = 'name', sortOrder = 'asc' } = req.query;
        // 合并原有数据和爬取的数据
        const allMajors = [...majors, ...compasseduMajors];
        let filteredMajors = [...allMajors];
        // 文本搜索
        if (search) {
            const searchTerm = search.toString().toLowerCase();
            filteredMajors = filteredMajors.filter(major => major.name.toLowerCase().includes(searchTerm) ||
                major.nameEn.toLowerCase().includes(searchTerm) ||
                major.description.toLowerCase().includes(searchTerm) ||
                major.universityName?.toLowerCase().includes(searchTerm));
        }
        // 大学筛选
        if (universityId) {
            filteredMajors = filteredMajors.filter(major => major.universityId === universityId);
        }
        // 学位筛选
        if (degree && degree !== 'all') {
            filteredMajors = filteredMajors.filter(major => major.degree === degree);
        }
        // 专业分类筛选
        if (category && category !== 'all') {
            filteredMajors = filteredMajors.filter(major => major.category === category);
        }
        // 国家筛选
        if (country && country !== 'all') {
            filteredMajors = filteredMajors.filter(major => major.country === country);
        }
        // 地区筛选
        if (region && region !== 'all') {
            filteredMajors = filteredMajors.filter(major => major.region === region);
        }
        // 就业率筛选
        if (minEmploymentRate) {
            const minRate = parseInt(minEmploymentRate.toString());
            filteredMajors = filteredMajors.filter(major => major.employmentRate >= minRate);
        }
        // 学费筛选
        if (maxTuition) {
            const maxTuitionNum = parseInt(maxTuition.toString());
            filteredMajors = filteredMajors.filter(major => {
                const tuitionMatch = major.tuition.match(/[\d,]+/);
                if (tuitionMatch) {
                    const tuitionNum = parseInt(tuitionMatch[0].replace(/,/g, ''));
                    return tuitionNum <= maxTuitionNum;
                }
                return true;
            });
        }
        // 排名筛选
        if (minRanking || maxRanking) {
            filteredMajors = filteredMajors.filter(major => {
                const ranking = major.ranking || 999;
                const min = minRanking ? parseInt(minRanking.toString()) : 1;
                const max = maxRanking ? parseInt(maxRanking.toString()) : 999;
                return ranking >= min && ranking <= max;
            });
        }
        // 排序
        filteredMajors.sort((a, b) => {
            let aValue, bValue;
            switch (sortBy) {
                case 'employmentRate':
                    aValue = a.employmentRate;
                    bValue = b.employmentRate;
                    break;
                case 'ranking':
                    aValue = a.ranking || 999;
                    bValue = b.ranking || 999;
                    break;
                case 'tuition':
                    aValue = parseInt(a.tuition.replace(/[^\d]/g, '')) || 0;
                    bValue = parseInt(b.tuition.replace(/[^\d]/g, '')) || 0;
                    break;
                case 'name':
                default:
                    aValue = a.name;
                    bValue = b.name;
                    break;
            }
            if (sortOrder === 'desc') {
                return aValue < bValue ? 1 : -1;
            }
            else {
                return aValue > bValue ? 1 : -1;
            }
        });
        // 分页
        const pageNum = parseInt(page.toString());
        const limitNum = parseInt(limit.toString());
        const startIndex = (pageNum - 1) * limitNum;
        const endIndex = startIndex + limitNum;
        const paginatedMajors = filteredMajors.slice(startIndex, endIndex);
        const totalPages = Math.ceil(filteredMajors.length / limitNum);
        const response = {
            data: paginatedMajors,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total: filteredMajors.length,
                totalPages
            },
            filters: {
                search: search.toString(),
                universityId: universityId.toString(),
                degree: degree.toString(),
                category: category.toString(),
                country: country.toString(),
                region: region.toString()
            }
        };
        res.json({
            success: true,
            ...response,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('Get majors error:', error);
        res.status(500).json({
            success: false,
            message: '获取专业信息失败',
            timestamp: new Date().toISOString()
        });
    }
});
// Get major by ID
router.get('/:id', (req, res) => {
    try {
        const { id } = req.params;
        const major = majors.find(m => m.id === id);
        if (!major) {
            return res.status(404).json({
                success: false,
                message: '专业不存在'
            });
        }
        res.json({
            success: true,
            data: major
        });
    }
    catch (error) {
        console.error('Get major error:', error);
        res.status(500).json({
            success: false,
            message: '获取专业信息失败'
        });
    }
});
// Get major categories
router.get('/meta/categories', (req, res) => {
    try {
        const categories = [...new Set(majors.map(major => major.category))].sort();
        res.json({
            success: true,
            data: categories,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({
            success: false,
            message: '获取专业分类失败',
            timestamp: new Date().toISOString()
        });
    }
});
// Get major statistics
router.get('/meta/statistics', (req, res) => {
    try {
        const totalMajors = majors.length;
        // 分类统计
        const categoryCounts = {};
        majors.forEach(major => {
            categoryCounts[major.category] = (categoryCounts[major.category] || 0) + 1;
        });
        // 国家统计
        const countryCounts = {};
        majors.forEach(major => {
            const country = major.country || '未知';
            countryCounts[country] = (countryCounts[country] || 0) + 1;
        });
        // 学位统计
        const degreeCounts = {};
        majors.forEach(major => {
            degreeCounts[major.degree] = (degreeCounts[major.degree] || 0) + 1;
        });
        // 平均就业率
        const averageEmploymentRate = majors.reduce((sum, major) => sum + major.employmentRate, 0) / majors.length;
        // 热门大学
        const universityMajorCounts = {};
        majors.forEach(major => {
            if (major.universityId) {
                if (!universityMajorCounts[major.universityId]) {
                    universityMajorCounts[major.universityId] = {
                        name: major.universityName || `大学${major.universityId}`,
                        count: 0
                    };
                }
                universityMajorCounts[major.universityId].count++;
            }
        });
        const topUniversities = Object.entries(universityMajorCounts)
            .map(([id, data]) => ({
            universityId: id,
            universityName: data.name,
            majorCount: data.count
        }))
            .sort((a, b) => b.majorCount - a.majorCount)
            .slice(0, 10);
        const statistics = {
            totalMajors,
            categoryCounts,
            countryCounts,
            degreeCounts,
            averageEmploymentRate: Math.round(averageEmploymentRate * 100) / 100,
            topUniversities
        };
        res.json({
            success: true,
            data: statistics,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('Get statistics error:', error);
        res.status(500).json({
            success: false,
            message: '获取统计信息失败',
            timestamp: new Date().toISOString()
        });
    }
});
// Compare majors
router.post('/compare', (req, res) => {
    try {
        const { majorIds } = req.body;
        if (!majorIds || !Array.isArray(majorIds) || majorIds.length < 2) {
            return res.status(400).json({
                success: false,
                message: '请提供至少2个专业ID进行比较',
                timestamp: new Date().toISOString()
            });
        }
        const majorsToCompare = majors.filter(major => majorIds.includes(major.id));
        if (majorsToCompare.length !== majorIds.length) {
            return res.status(404).json({
                success: false,
                message: '部分专业不存在',
                timestamp: new Date().toISOString()
            });
        }
        // 比较字段
        const comparisonFields = [
            'category', 'degree', 'duration', 'tuition', 'employmentRate',
            'averageSalary', 'applicationDeadline', 'language'
        ];
        // 找出相似点
        const similarities = [];
        comparisonFields.forEach(field => {
            const values = majorsToCompare.map(major => major[field]);
            const uniqueValues = [...new Set(values)];
            if (uniqueValues.length === 1) {
                similarities.push(`${field}: ${uniqueValues[0]}`);
            }
        });
        // 找出差异点
        const differences = {};
        comparisonFields.forEach(field => {
            const values = majorsToCompare.map(major => ({
                majorId: major.id,
                majorName: major.name,
                value: major[field]
            }));
            const uniqueValues = [...new Set(values.map(v => v.value))];
            if (uniqueValues.length > 1) {
                differences[field] = values;
            }
        });
        res.json({
            success: true,
            data: {
                majors: majorsToCompare,
                comparisonFields,
                similarities,
                differences
            },
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('Compare majors error:', error);
        res.status(500).json({
            success: false,
            message: '专业比较失败',
            timestamp: new Date().toISOString()
        });
    }
});
// Get major recommendations
router.post('/recommend', (req, res) => {
    try {
        const { preferences } = req.body;
        if (!preferences) {
            return res.status(400).json({
                success: false,
                message: '请提供用户偏好信息',
                timestamp: new Date().toISOString()
            });
        }
        let scoredMajors = majors.map(major => {
            let score = 0;
            const reasons = [];
            const matchingCriteria = [];
            // 专业分类匹配
            if (preferences.interestedCategories && preferences.interestedCategories.includes(major.category)) {
                score += 30;
                reasons.push(`专业分类匹配: ${major.category}`);
                matchingCriteria.push('专业分类');
            }
            // 国家偏好匹配
            if (preferences.preferredCountries && preferences.preferredCountries.includes(major.country)) {
                score += 20;
                reasons.push(`国家偏好匹配: ${major.country}`);
                matchingCriteria.push('国家偏好');
            }
            // 学位级别匹配
            if (preferences.degreeLevel && preferences.degreeLevel.includes(major.degree)) {
                score += 25;
                reasons.push(`学位级别匹配: ${major.degree}`);
                matchingCriteria.push('学位级别');
            }
            // 预算匹配
            if (preferences.budgetRange) {
                const tuitionMatch = major.tuition.match(/[\d,]+/);
                if (tuitionMatch) {
                    const tuitionNum = parseInt(tuitionMatch[0].replace(/,/g, ''));
                    if (tuitionNum >= preferences.budgetRange.min && tuitionNum <= preferences.budgetRange.max) {
                        score += 15;
                        reasons.push(`预算范围匹配: ${major.tuition}`);
                        matchingCriteria.push('预算范围');
                    }
                }
            }
            // 就业率加分
            if (major.employmentRate >= 90) {
                score += 10;
                reasons.push(`高就业率: ${major.employmentRate}%`);
            }
            return {
                major: major,
                score,
                reasons,
                matchingCriteria
            };
        });
        // 按分数排序并取前10个
        scoredMajors = scoredMajors
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);
        res.json({
            success: true,
            data: scoredMajors,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('Get recommendations error:', error);
        res.status(500).json({
            success: false,
            message: '获取推荐失败',
            timestamp: new Date().toISOString()
        });
    }
});
// Search majors with advanced filters
router.get('/search', (req, res) => {
    try {
        const { q, filters } = req.query;
        if (!q) {
            return res.status(400).json({
                success: false,
                message: '请提供搜索关键词',
                timestamp: new Date().toISOString()
            });
        }
        const searchTerm = q.toString().toLowerCase();
        let results = majors.filter(major => major.name.toLowerCase().includes(searchTerm) ||
            major.nameEn.toLowerCase().includes(searchTerm) ||
            major.description.toLowerCase().includes(searchTerm) ||
            major.category.toLowerCase().includes(searchTerm) ||
            major.universityName?.toLowerCase().includes(searchTerm));
        // 应用额外过滤器
        if (filters) {
            try {
                const filterObj = JSON.parse(filters.toString());
                if (filterObj.category) {
                    results = results.filter(major => major.category === filterObj.category);
                }
                if (filterObj.degree) {
                    results = results.filter(major => major.degree === filterObj.degree);
                }
                if (filterObj.minEmploymentRate) {
                    results = results.filter(major => major.employmentRate >= filterObj.minEmploymentRate);
                }
            }
            catch (e) {
                console.warn('Invalid filters format:', e);
            }
        }
        // 按相关性排序（简单的关键词匹配计分）
        results = results.map(major => {
            let relevanceScore = 0;
            if (major.name.toLowerCase().includes(searchTerm))
                relevanceScore += 10;
            if (major.nameEn.toLowerCase().includes(searchTerm))
                relevanceScore += 8;
            if (major.description.toLowerCase().includes(searchTerm))
                relevanceScore += 5;
            if (major.category.toLowerCase().includes(searchTerm))
                relevanceScore += 3;
            return { ...major, relevanceScore };
        }).sort((a, b) => b.relevanceScore - a.relevanceScore);
        res.json({
            success: true,
            data: results.slice(0, 20), // 限制返回前20个结果
            query: searchTerm,
            total: results.length,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('Search majors error:', error);
        res.status(500).json({
            success: false,
            message: '搜索失败',
            timestamp: new Date().toISOString()
        });
    }
});
exports.default = router;
//# sourceMappingURL=majors.js.map