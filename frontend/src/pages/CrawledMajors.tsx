import React, { useState, useEffect, useCallback } from 'react';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Pagination from '@mui/material/Pagination';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SchoolIcon from '@mui/icons-material/School';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import WorkIcon from '@mui/icons-material/Work';
import ScheduleIcon from '@mui/icons-material/Schedule';

interface CrawledMajor {
  id: string;
  name: string;
  nameEn: string;
  universityName: string;
  category: string;
  subcategory: string;
  region: string;
  duration: string;
  tuition: string;
  employmentRate: number;
  averageSalary: string;
  applicationDeadline: string;
  description: string;
  projectInfo: {
    duration: string;
    tuitionFee: string;
    startDate: string;
    applicationDeadline: string;
    projectCategory: string;
    projectSize: string;
    programTracks: string;
  };
  applicationRequirements: {
    gpaRequirement: string;
    academicBackground: string;
    languageRequirements: Record<string, any>;
    applicationDeadlines: Array<{date: string; round: string}>;
  };
  statistics: {
    averageGPA: string;
    internationalRatio: string;
    genderRatio: string;
    employmentRate: string;
    averageSalary: string;
    projectSize: string;
  };
  detailUrl: string;
  crawlTime: string;
}

interface PaginationResult {
  majors: CrawledMajor[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  statistics: {
    total: number;
    categories: Record<string, number>;
    universities: Record<string, number>;
  };
}

const CrawledMajors: React.FC = () => {
  const [majors, setMajors] = useState<CrawledMajor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);
  const [statistics, setStatistics] = useState<any>(null);

  const fetchMajors = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '12',
        search: searchTerm,
        category: selectedCategory,
        sortBy,
        sortOrder
      });

      const response = await fetch(`http://localhost:5001/api/majors/compassedu?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch majors');
      }

      const data: PaginationResult = await response.json();
      setMajors(data.majors);
      setPagination(data.pagination);
      setStatistics(data.statistics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, selectedCategory, sortBy, sortOrder]);

  useEffect(() => {
    fetchMajors();
  }, [fetchMajors]);

  const handleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
    setPage(1);
  };

  const handleCategoryChange = (event: any) => {
    setSelectedCategory(event.target.value);
    setPage(1);
  };

  const handleSortChange = (event: any) => {
    setSortBy(event.target.value);
    setPage(1);
  };

  const handlePageChange = (event: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
  };

  const formatEmploymentRate = (rate: number) => {
    return rate > 0 ? `${rate}%` : '待查询';
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* 页面标题 */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom>
          指南者留学专业数据
        </Typography>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          实时爬取的最新专业信息
        </Typography>
        {statistics && (
          <Box sx={{ mt: 2 }}>
            <Chip 
              label={`总计 ${statistics.total} 个专业`} 
              color="primary" 
              sx={{ mr: 1 }} 
            />
            <Chip 
              label={`${Object.keys(statistics.universities).length} 所大学`} 
              color="secondary" 
              sx={{ mr: 1 }} 
            />
            <Chip 
              label={`${Object.keys(statistics.categories).length} 个分类`} 
              color="info" 
            />
          </Box>
        )}
      </Box>

      {/* 搜索和筛选 */}
      <Box sx={{ mb: 4 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              label="搜索专业"
              value={searchTerm}
              onChange={handleSearch}
              placeholder="输入专业名称、大学名称..."
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>专业分类</InputLabel>
              <Select
                value={selectedCategory}
                onChange={handleCategoryChange}
                label="专业分类"
              >
                <MenuItem value="all">全部分类</MenuItem>
                <MenuItem value="商科">商科</MenuItem>
                <MenuItem value="工科">工科</MenuItem>
                <MenuItem value="理科">理科</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel>排序方式</InputLabel>
              <Select
                value={sortBy}
                onChange={handleSortChange}
                label="排序方式"
              >
                <MenuItem value="name">专业名称</MenuItem>
                <MenuItem value="university">大学名称</MenuItem>
                <MenuItem value="employmentRate">就业率</MenuItem>
                <MenuItem value="tuition">学费</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={2}>
            <FormControl fullWidth>
              <InputLabel>排序顺序</InputLabel>
              <Select
                value={sortOrder}
                onChange={(e: any) => setSortOrder(e.target.value)}
                label="排序顺序"
              >
                <MenuItem value="asc">升序</MenuItem>
                <MenuItem value="desc">降序</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Box>

      {/* 专业列表 */}
      <Grid container spacing={3}>
        {majors.map((major) => (
          <Grid item xs={12} md={6} lg={4} key={major.id}>
            <Card 
              sx={{ 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                '&:hover': {
                  boxShadow: 6,
                  transform: 'translateY(-2px)',
                  transition: 'all 0.3s ease-in-out'
                }
              }}
            >
              <CardContent sx={{ flexGrow: 1 }}>
                {/* 专业名称 */}
                <Typography variant="h6" component="h2" gutterBottom>
                  {major.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {major.nameEn}
                </Typography>

                {/* 基本信息 */}
                <Box sx={{ mt: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <SchoolIcon sx={{ mr: 1, fontSize: 'small' }} />
                    <Typography variant="body2">
                      {major.universityName}
                    </Typography>
                  </Box>
                  
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <LocationOnIcon sx={{ mr: 1, fontSize: 'small' }} />
                    <Typography variant="body2">
                      {major.region}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <ScheduleIcon sx={{ mr: 1, fontSize: 'small' }} />
                    <Typography variant="body2">
                      {major.duration}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <AttachMoneyIcon sx={{ mr: 1, fontSize: 'small' }} />
                    <Typography variant="body2">
                      {major.tuition}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <WorkIcon sx={{ mr: 1, fontSize: 'small' }} />
                    <Typography variant="body2">
                      就业率: {formatEmploymentRate(major.employmentRate)}
                    </Typography>
                  </Box>
                </Box>

                {/* 分类标签 */}
                <Box sx={{ mt: 2 }}>
                  <Chip 
                    label={major.category} 
                    size="small" 
                    color="primary" 
                    sx={{ mr: 1 }} 
                  />
                  {major.subcategory && (
                    <Chip 
                      label={major.subcategory} 
                      size="small" 
                      variant="outlined" 
                    />
                  )}
                </Box>

                {/* 详细信息折叠面板 */}
                <Accordion sx={{ mt: 2 }}>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography variant="body2">详细信息</Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Box>
                      {/* 项目信息 */}
                      <Typography variant="subtitle2" gutterBottom>
                        项目信息
                      </Typography>
                      <Typography variant="body2" paragraph>
                        项目类别: {major.projectInfo.projectCategory || '待查询'}
                      </Typography>
                      <Typography variant="body2" paragraph>
                        项目规模: {major.projectInfo.projectSize || '待查询'}
                      </Typography>
                      <Typography variant="body2" paragraph>
                        入学时间: {major.projectInfo.startDate}
                      </Typography>
                      <Typography variant="body2" paragraph>
                        申请截止: {major.applicationDeadline}
                      </Typography>

                      {/* 统计数据 */}
                      <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>
                        统计数据
                      </Typography>
                      {major.statistics.averageGPA && (
                        <Typography variant="body2" paragraph>
                          平均GPA: {major.statistics.averageGPA}
                        </Typography>
                      )}
                      {major.statistics.internationalRatio && (
                        <Typography variant="body2" paragraph>
                          国际学生比例: {major.statistics.internationalRatio}
                        </Typography>
                      )}
                      {major.statistics.genderRatio && (
                        <Typography variant="body2" paragraph>
                          男女比例: {major.statistics.genderRatio}
                        </Typography>
                      )}
                      {major.statistics.averageSalary && (
                        <Typography variant="body2" paragraph>
                          平均起薪: {major.statistics.averageSalary}
                        </Typography>
                      )}

                      {/* 语言要求 */}
                      {major.applicationRequirements.languageRequirements && 
                       Object.keys(major.applicationRequirements.languageRequirements).length > 0 && (
                        <>
                          <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>
                            语言要求
                          </Typography>
                          <TableContainer component={Paper}>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>考试类型</TableCell>
                                  <TableCell>是否接受</TableCell>
                                  <TableCell>总分要求</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {Object.entries(major.applicationRequirements.languageRequirements).map(([test, req]: [string, any]) => (
                                  <TableRow key={test}>
                                    <TableCell>{test}</TableCell>
                                    <TableCell>{req.accepted}</TableCell>
                                    <TableCell>{req.totalScore}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </>
                      )}
                    </Box>
                  </AccordionDetails>
                </Accordion>
              </CardContent>

              <CardActions>
                <Button 
                  size="small" 
                  href={major.detailUrl} 
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  查看原始页面
                </Button>
                <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                  爬取时间: {new Date(major.crawlTime).toLocaleDateString()}
                </Typography>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* 分页 */}
      {pagination && pagination.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination
            count={pagination.totalPages}
            page={pagination.currentPage}
            onChange={handlePageChange}
            color="primary"
            size="large"
          />
        </Box>
      )}

      {/* 数据来源说明 */}
      <Box sx={{ mt: 4, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
        <Typography variant="body2" color="text.secondary">
          数据来源：指南者留学官网 (compassedu.hk)
        </Typography>
        <Typography variant="body2" color="text.secondary">
          数据更新：实时爬取，包含最新的专业信息、申请要求、统计数据等
        </Typography>
      </Box>
    </Container>
  );
};

export default CrawledMajors;