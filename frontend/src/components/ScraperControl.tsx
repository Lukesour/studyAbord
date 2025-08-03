import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { Badge } from './ui/badge';
import { Loader2, Play, Square, RotateCcw } from 'lucide-react';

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
}

const ScraperControl: React.FC = () => {
  const [progress, setProgress] = useState<ScrapingProgress>({
    totalMajors: 0,
    scrapedMajors: 0,
    status: 'idle',
    errors: []
  });
  
  const [config, setConfig] = useState<ScrapingConfig>({
    headless: false,
    maxRetries: 3,
    delayBetweenRequests: 2000,
    scrollDelay: 1000
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [statistics, setStatistics] = useState<any>(null);

  // 轮询获取进度
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (progress.status !== 'idle' && progress.status !== 'completed' && progress.status !== 'error') {
      interval = setInterval(async () => {
        try {
          const response = await fetch('/api/scraper/progress');
          const data = await response.json();
          if (data.success) {
            setProgress(data.progress);
          }
        } catch (error) {
          console.error('获取进度失败:', error);
        }
      }, 2000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [progress.status]);

  // 获取统计信息
  const fetchStatistics = async () => {
    try {
      const response = await fetch('/api/scraper/statistics');
      const data = await response.json();
      if (data.success) {
        setStatistics(data.statistics);
      }
    } catch (error) {
      console.error('获取统计信息失败:', error);
    }
  };

  useEffect(() => {
    fetchStatistics();
  }, []);

  // 开始爬取
  const startScraping = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/scraper/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      
      const data = await response.json();
      if (data.success) {
        setProgress(prev => ({ ...prev, status: 'initializing' }));
      } else {
        alert(`启动失败: ${data.message}`);
      }
    } catch (error) {
      alert(`启动失败: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 停止爬取
  const stopScraping = async () => {
    try {
      const response = await fetch('/api/scraper/stop', { method: 'POST' });
      const data = await response.json();
      if (data.success) {
        setProgress(prev => ({ ...prev, status: 'idle' }));
      }
    } catch (error) {
      alert(`停止失败: ${error}`);
    }
  };

  // 清空数据
  const clearData = async () => {
    if (!confirm('确定要清空所有爬取的数据吗？此操作不可恢复。')) {
      return;
    }
    
    try {
      const response = await fetch('/api/scraper/majors', { method: 'DELETE' });
      const data = await response.json();
      if (data.success) {
        alert(data.message);
        fetchStatistics();
      }
    } catch (error) {
      alert(`清空失败: ${error}`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'idle': return 'secondary';
      case 'initializing': return 'default';
      case 'scraping_list': return 'default';
      case 'scraping_details': return 'default';
      case 'completed': return 'success';
      case 'error': return 'destructive';
      default: return 'secondary';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'idle': return '空闲';
      case 'initializing': return '初始化中';
      case 'scraping_list': return '获取专业列表';
      case 'scraping_details': return '爬取详细信息';
      case 'completed': return '完成';
      case 'error': return '错误';
      default: return status;
    }
  };

  const progressPercentage = progress.totalMajors > 0 
    ? Math.round((progress.scrapedMajors / progress.totalMajors) * 100)
    : 0;

  const isRunning = ['initializing', 'scraping_list', 'scraping_details'].includes(progress.status);

  return (
    <div className="space-y-6">
      {/* 控制面板 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            CompassEdu 爬虫控制台
            <Badge variant={getStatusColor(progress.status)}>
              {getStatusText(progress.status)}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 配置选项 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">无头模式</label>
              <select 
                value={config.headless.toString()}
                onChange={(e) => setConfig(prev => ({ ...prev, headless: e.target.value === 'true' }))}
                disabled={isRunning}
                className="w-full p-2 border rounded"
              >
                <option value="false">否（可视化）</option>
                <option value="true">是（后台）</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">最大重试次数</label>
              <input
                type="number"
                value={config.maxRetries}
                onChange={(e) => setConfig(prev => ({ ...prev, maxRetries: parseInt(e.target.value) }))}
                disabled={isRunning}
                min="1"
                max="10"
                className="w-full p-2 border rounded"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">请求间隔(ms)</label>
              <input
                type="number"
                value={config.delayBetweenRequests}
                onChange={(e) => setConfig(prev => ({ ...prev, delayBetweenRequests: parseInt(e.target.value) }))}
                disabled={isRunning}
                min="1000"
                max="10000"
                step="500"
                className="w-full p-2 border rounded"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">滚动延迟(ms)</label>
              <input
                type="number"
                value={config.scrollDelay}
                onChange={(e) => setConfig(prev => ({ ...prev, scrollDelay: parseInt(e.target.value) }))}
                disabled={isRunning}
                min="500"
                max="5000"
                step="250"
                className="w-full p-2 border rounded"
              />
            </div>
          </div>

          {/* 控制按钮 */}
          <div className="flex gap-2">
            <Button 
              onClick={startScraping}
              disabled={isRunning || isLoading}
              className="flex items-center gap-2"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              开始爬取
            </Button>
            
            <Button 
              onClick={stopScraping}
              disabled={!isRunning}
              variant="destructive"
              className="flex items-center gap-2"
            >
              <Square className="w-4 h-4" />
              停止爬取
            </Button>
            
            <Button 
              onClick={clearData}
              disabled={isRunning}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              清空数据
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 进度显示 */}
      {isRunning && (
        <Card>
          <CardHeader>
            <CardTitle>爬取进度</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>总体进度</span>
                <span>{progress.scrapedMajors} / {progress.totalMajors} ({progressPercentage}%)</span>
              </div>
              <Progress value={progressPercentage} className="w-full" />
            </div>
            
            {progress.currentMajor && (
              <div className="text-sm text-gray-600">
                当前正在处理: {progress.currentMajor}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 错误信息 */}
      {progress.errors.length > 0 && (
        <Alert variant="destructive">
          <AlertDescription>
            <div className="font-medium mb-2">爬取过程中出现错误:</div>
            <ul className="list-disc list-inside space-y-1">
              {progress.errors.slice(-5).map((error, index) => (
                <li key={index} className="text-sm">{error}</li>
              ))}
            </ul>
            {progress.errors.length > 5 && (
              <div className="text-sm mt-2">... 还有 {progress.errors.length - 5} 个错误</div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* 统计信息 */}
      {statistics && (
        <Card>
          <CardHeader>
            <CardTitle>数据统计</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{statistics.totalMajors}</div>
                <div className="text-sm text-gray-600">总专业数</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{statistics.totalUniversities}</div>
                <div className="text-sm text-gray-600">大学数量</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{statistics.categories?.length || 0}</div>
                <div className="text-sm text-gray-600">专业类别</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{statistics.rankings?.length || 0}</div>
                <div className="text-sm text-gray-600">排名区间</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ScraperControl;