import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { 
  Play, 
  Square, 
  RefreshCw, 
  Database, 
  University, 
  BookOpen,
  TrendingUp,
  Globe,
  Search,
  Settings
} from 'lucide-react';

interface ScrapingProgress {
  totalMajors: number;
  scrapedMajors: number;
  currentMajor?: string;
  status: 'idle' | 'initializing' | 'scraping_list' | 'scraping_details' | 'completed' | 'error';
  errors: string[];
}

interface ScrapingConfig {
  headless: boolean;
  maxRetries: number;
  delayBetweenRequests: number;
  scrollDelay: number;
  maxScrollAttempts: number;
  scrollWaitTime: number;
  detailPageWaitTime: number;
  maxMajorsToScrape: number;
  saveByUniversity: boolean;
}

interface Statistics {
  totalUniversities: number;
  totalMajors: number;
  topUniversitiesByMajorCount: Array<{
    info: { name: string };
    stats: { totalMajors: number };
  }>;
  universitiesByCountry: Array<{
    _id: string;
    count: number;
  }>;
  recentlyUpdated: Array<{
    info: { name: string };
    metadata: { lastScrapedAt: string };
    stats: { totalMajors: number };
  }>;
}

const EnhancedScraper: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<ScrapingProgress>({
    totalMajors: 0,
    scrapedMajors: 0,
    status: 'idle',
    errors: []
  });
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [config, setConfig] = useState<ScrapingConfig>({
    headless: false,
    maxRetries: 3,
    delayBetweenRequests: 2000,
    scrollDelay: 1000,
    maxScrollAttempts: 50,
    scrollWaitTime: 2000,
    detailPageWaitTime: 3000,
    maxMajorsToScrape: 1000,
    saveByUniversity: true
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<any>(null);

  // 获取爬取进度
  const fetchProgress = async () => {
    try {
      const response = await fetch('/api/enhanced-scraper/scraping/progress');
      const data = await response.json();
      if (data.success) {
        setProgress(data.progress);
        setIsRunning(data.progress.status !== 'idle' && data.progress.status !== 'completed' && data.progress.status !== 'error');
      }
    } catch (error) {
      console.error('获取进度失败:', error);
    }
  };

  // 获取统计信息
  const fetchStatistics = async () => {
    try {
      const response = await fetch('/api/enhanced-scraper/statistics');
      const data = await response.json();
      if (data.success) {
        setStatistics(data.statistics);
      }
    } catch (error) {
      console.error('获取统计信息失败:', error);
    }
  };

  // 开始爬取
  const startScraping = async () => {
    try {
      const response = await fetch('/api/enhanced-scraper/scraping/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      });
      
      const data = await response.json();
      if (data.success) {
        setIsRunning(true);
        // 开始轮询进度
        const interval = setInterval(() => {
          fetchProgress();
        }, 2000);
        
        // 当爬取完成时停止轮询
        const checkCompletion = setInterval(() => {
          if (progress.status === 'completed' || progress.status === 'error') {
            clearInterval(interval);
            clearInterval(checkCompletion);
            setIsRunning(false);
            fetchStatistics(); // 刷新统计信息
          }
        }, 1000);
      } else {
        alert('启动爬虫失败: ' + data.message);
      }
    } catch (error) {
      console.error('启动爬虫失败:', error);
      alert('启动爬虫失败');
    }
  };

  // 停止爬取
  const stopScraping = async () => {
    try {
      const response = await fetch('/api/enhanced-scraper/scraping/stop', {
        method: 'POST'
      });
      
      const data = await response.json();
      if (data.success) {
        setIsRunning(false);
        fetchProgress();
      } else {
        alert('停止爬虫失败: ' + data.message);
      }
    } catch (error) {
      console.error('停止爬虫失败:', error);
      alert('停止爬虫失败');
    }
  };

  // 搜索大学和专业
  const searchUniversitiesAndMajors = async () => {
    if (!searchTerm.trim()) return;
    
    try {
      const response = await fetch(`/api/enhanced-scraper/search?q=${encodeURIComponent(searchTerm)}&limit=20&includeStats=true`);
      const data = await response.json();
      if (data.success) {
        setSearchResults(data.data);
      }
    } catch (error) {
      console.error('搜索失败:', error);
    }
  };

  // 清空所有数据
  const clearAllData = async () => {
    if (!confirm('确定要清空所有大学和专业数据吗？此操作不可恢复！')) {
      return;
    }
    
    try {
      const response = await fetch('/api/enhanced-scraper/data/clear', {
        method: 'DELETE'
      });
      
      const data = await response.json();
      if (data.success) {
        alert(data.message);
        fetchStatistics();
      } else {
        alert('清空数据失败: ' + data.message);
      }
    } catch (error) {
      console.error('清空数据失败:', error);
      alert('清空数据失败');
    }
  };

  useEffect(() => {
    fetchProgress();
    fetchStatistics();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'idle': return 'bg-gray-500';
      case 'initializing': return 'bg-blue-500';
      case 'scraping_list': return 'bg-yellow-500';
      case 'scraping_details': return 'bg-orange-500';
      case 'completed': return 'bg-green-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'idle': return '空闲';
      case 'initializing': return '初始化中';
      case 'scraping_list': return '获取专业列表';
      case 'scraping_details': return '爬取专业详情';
      case 'completed': return '完成';
      case 'error': return '错误';
      default: return '未知';
    }
  };

  const progressPercentage = progress.totalMajors > 0 ? (progress.scrapedMajors / progress.totalMajors) * 100 : 0;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">增强版CompassEdu爬虫系统</h1>
        <Badge className={getStatusColor(progress.status)}>
          {getStatusText(progress.status)}
        </Badge>
      </div>

      <Tabs defaultValue="control" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="control">爬虫控制</TabsTrigger>
          <TabsTrigger value="statistics">数据统计</TabsTrigger>
          <TabsTrigger value="search">搜索功能</TabsTrigger>
          <TabsTrigger value="settings">配置设置</TabsTrigger>
        </TabsList>

        {/* 爬虫控制面板 */}
        <TabsContent value="control" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5" />
                爬虫控制面板
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* 控制按钮 */}
              <div className="flex gap-2">
                <Button 
                  onClick={startScraping} 
                  disabled={isRunning}
                  className="flex items-center gap-2"
                >
                  <Play className="h-4 w-4" />
                  开始爬取
                </Button>
                <Button 
                  onClick={stopScraping} 
                  disabled={!isRunning}
                  variant="destructive"
                  className="flex items-center gap-2"
                >
                  <Square className="h-4 w-4" />
                  停止爬取
                </Button>
                <Button 
                  onClick={fetchProgress}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  刷新状态
                </Button>
              </div>

              {/* 进度显示 */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>爬取进度</span>
                  <span>{progress.scrapedMajors} / {progress.totalMajors}</span>
                </div>
                <Progress value={progressPercentage} className="w-full" />
                <div className="text-sm text-gray-600">
                  {progressPercentage.toFixed(1)}% 完成
                </div>
              </div>

              {/* 当前状态 */}
              {progress.currentMajor && (
                <Alert>
                  <AlertDescription>
                    当前正在处理: {progress.currentMajor}
                  </AlertDescription>
                </Alert>
              )}

              {/* 错误信息 */}
              {progress.errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertDescription>
                    <div>发现 {progress.errors.length} 个错误:</div>
                    <ul className="list-disc list-inside mt-2">
                      {progress.errors.slice(0, 3).map((error, index) => (
                        <li key={index} className="text-sm">{error}</li>
                      ))}
                    </ul>
                    {progress.errors.length > 3 && (
                      <div className="text-sm mt-1">... 还有 {progress.errors.length - 3} 个错误</div>
                    )}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 数据统计面板 */}
        <TabsContent value="statistics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">总大学数</p>
                    <p className="text-2xl font-bold">{statistics?.totalUniversities || 0}</p>
                  </div>
                  <University className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">总专业数</p>
                    <p className="text-2xl font-bold">{statistics?.totalMajors || 0}</p>
                  </div>
                  <BookOpen className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">平均专业数</p>
                    <p className="text-2xl font-bold">
                      {statistics ? Math.round(statistics.totalMajors / Math.max(statistics.totalUniversities, 1)) : 0}
                    </p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">覆盖国家</p>
                    <p className="text-2xl font-bold">{statistics?.universitiesByCountry?.length || 0}</p>
                  </div>
                  <Globe className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 热门大学 */}
          {statistics?.topUniversitiesByMajorCount && (
            <Card>
              <CardHeader>
                <CardTitle>热门大学 (按专业数量)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {statistics.topUniversitiesByMajorCount.slice(0, 10).map((uni, index) => (
                    <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span className="font-medium">{index + 1}. {uni.info.name}</span>
                      <Badge variant="secondary">{uni.stats.totalMajors} 个专业</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 按国家分布 */}
          {statistics?.universitiesByCountry && (
            <Card>
              <CardHeader>
                <CardTitle>大学分布 (按国家)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {statistics.universitiesByCountry.slice(0, 12).map((country, index) => (
                    <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span>{country._id || '未知'}</span>
                      <Badge variant="outline">{country.count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex gap-2">
            <Button onClick={fetchStatistics} variant="outline">
              刷新统计
            </Button>
            <Button onClick={clearAllData} variant="destructive">
              清空所有数据
            </Button>
          </div>
        </TabsContent>

        {/* 搜索功能面板 */}
        <TabsContent value="search" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                搜索大学和专业
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="输入搜索关键词..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && searchUniversitiesAndMajors()}
                />
                <Button onClick={searchUniversitiesAndMajors}>
                  搜索
                </Button>
              </div>

              {searchResults && (
                <div className="space-y-4">
                  {/* 大学搜索结果 */}
                  {searchResults.universities.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">找到 {searchResults.universities.length} 所大学:</h3>
                      <div className="space-y-2">
                        {searchResults.universities.map((uni: any, index: number) => (
                          <div key={index} className="p-3 border rounded-lg">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-medium">{uni.info.name}</h4>
                                <p className="text-sm text-gray-600">
                                  {uni.info.location?.country} {uni.info.location?.city}
                                </p>
                              </div>
                              <Badge>{uni.stats.totalMajors} 个专业</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 专业搜索结果 */}
                  {searchResults.majors.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">找到 {searchResults.majors.length} 个专业:</h3>
                      <div className="space-y-2">
                        {searchResults.majors.map((major: any, index: number) => (
                          <div key={index} className="p-3 border rounded-lg">
                            <h4 className="font-medium">{major.title}</h4>
                            <p className="text-sm text-gray-600">{major.university}</p>
                            {major.projectInfo?.category && (
                              <Badge variant="outline" className="mt-1">
                                {major.projectInfo.category}
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.universities.length === 0 && searchResults.majors.length === 0 && (
                    <Alert>
                      <AlertDescription>
                        没有找到匹配的结果，请尝试其他关键词。
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 配置设置面板 */}
        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                爬虫配置设置
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxMajors">最大爬取专业数量</Label>
                  <Input
                    id="maxMajors"
                    type="number"
                    value={config.maxMajorsToScrape}
                    onChange={(e) => setConfig({...config, maxMajorsToScrape: parseInt(e.target.value) || 1000})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="delayBetweenRequests">请求间延迟 (毫秒)</Label>
                  <Input
                    id="delayBetweenRequests"
                    type="number"
                    value={config.delayBetweenRequests}
                    onChange={(e) => setConfig({...config, delayBetweenRequests: parseInt(e.target.value) || 2000})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxScrollAttempts">最大滚动次数</Label>
                  <Input
                    id="maxScrollAttempts"
                    type="number"
                    value={config.maxScrollAttempts}
                    onChange={(e) => setConfig({...config, maxScrollAttempts: parseInt(e.target.value) || 50})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxRetries">最大重试次数</Label>
                  <Input
                    id="maxRetries"
                    type="number"
                    value={config.maxRetries}
                    onChange={(e) => setConfig({...config, maxRetries: parseInt(e.target.value) || 3})}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="headless"
                    checked={config.headless}
                    onCheckedChange={(checked) => setConfig({...config, headless: checked})}
                  />
                  <Label htmlFor="headless">无头模式 (不显示浏览器窗口)</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="saveByUniversity"
                    checked={config.saveByUniversity}
                    onCheckedChange={(checked) => setConfig({...config, saveByUniversity: checked})}
                  />
                  <Label htmlFor="saveByUniversity">按大学分组保存数据</Label>
                </div>
              </div>

              <Alert>
                <AlertDescription>
                  <strong>配置说明:</strong>
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>增加延迟时间可以降低被反爬虫的风险</li>
                    <li>无头模式运行更快但无法观察爬取过程</li>
                    <li>按大学分组保存可以更好地组织数据</li>
                    <li>测试时建议设置较小的专业数量限制</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EnhancedScraper;