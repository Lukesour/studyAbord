"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cases_1 = require("../data/cases");
const router = express_1.default.Router();
// Get all cases
router.get('/', (req, res) => {
    try {
        const { page = 1, limit = 12, universityId = '', majorId = '', result = '', year = '', degree = '', country = '', background = '', difficulty = '', search = '' } = req.query;
        let filteredCases = cases_1.cases;
        // Filter by university
        if (universityId) {
            filteredCases = filteredCases.filter(c => c.universityId === universityId);
        }
        // Filter by major
        if (majorId) {
            filteredCases = filteredCases.filter(c => c.majorId === majorId);
        }
        // Filter by result
        if (result && result !== 'all') {
            filteredCases = filteredCases.filter(c => c.result === result);
        }
        // Filter by year
        if (year && year !== 'all') {
            filteredCases = filteredCases.filter(c => c.year.toString() === year);
        }
        // Filter by degree
        if (degree && degree !== 'all') {
            filteredCases = filteredCases.filter(c => c.degree === degree);
        }
        // Filter by country
        if (country && country !== 'all') {
            filteredCases = filteredCases.filter(c => c.country === country);
        }
        // Filter by background
        if (background && background !== 'all') {
            filteredCases = filteredCases.filter(c => c.studentBackground === background);
        }
        // Filter by difficulty
        if (difficulty && difficulty !== 'all') {
            filteredCases = filteredCases.filter(c => c.difficulty === difficulty);
        }
        // Search filter
        if (search) {
            const searchLower = search.toString().toLowerCase();
            filteredCases = filteredCases.filter(c => c.studentName.toLowerCase().includes(searchLower) ||
                c.university.toLowerCase().includes(searchLower) ||
                c.major.toLowerCase().includes(searchLower) ||
                c.tags.some(tag => tag.toLowerCase().includes(searchLower)));
        }
        const pageNum = parseInt(page.toString());
        const limitNum = parseInt(limit.toString());
        const startIndex = (pageNum - 1) * limitNum;
        const endIndex = startIndex + limitNum;
        const paginatedCases = filteredCases.slice(startIndex, endIndex);
        const totalPages = Math.ceil(filteredCases.length / limitNum);
        res.json({
            success: true,
            data: paginatedCases,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total: filteredCases.length,
                totalPages
            }
        });
    }
    catch (error) {
        console.error('Get cases error:', error);
        res.status(500).json({
            success: false,
            message: '获取案例信息失败'
        });
    }
});
// Get case statistics
router.get('/meta/stats', (req, res) => {
    try {
        res.json({
            success: true,
            data: cases_1.caseStats
        });
    }
    catch (error) {
        console.error('Get case stats error:', error);
        res.status(500).json({
            success: false,
            message: '获取案例统计失败'
        });
    }
});
// Get filter options
router.get('/meta/filters', (req, res) => {
    try {
        res.json({
            success: true,
            data: cases_1.caseFilters
        });
    }
    catch (error) {
        console.error('Get case filters error:', error);
        res.status(500).json({
            success: false,
            message: '获取筛选选项失败'
        });
    }
});
// Get similar cases (must be before /:id route)
router.get('/:id/similar', (req, res) => {
    try {
        const { id } = req.params;
        const caseItem = cases_1.cases.find(c => c.id === id);
        if (!caseItem) {
            return res.status(404).json({
                success: false,
                message: '案例不存在'
            });
        }
        const similarCases = cases_1.cases.filter(c => caseItem.similarCases.includes(c.id));
        res.json({
            success: true,
            data: similarCases
        });
    }
    catch (error) {
        console.error('Get similar cases error:', error);
        res.status(500).json({
            success: false,
            message: '获取相似案例失败'
        });
    }
});
// Get case by ID
router.get('/:id', (req, res) => {
    try {
        const { id } = req.params;
        const caseItem = cases_1.cases.find(c => c.id === id);
        if (!caseItem) {
            return res.status(404).json({
                success: false,
                message: '案例不存在'
            });
        }
        res.json({
            success: true,
            data: caseItem
        });
    }
    catch (error) {
        console.error('Get case by ID error:', error);
        res.status(500).json({
            success: false,
            message: '获取案例详情失败'
        });
    }
});
exports.default = router;
//# sourceMappingURL=cases.js.map