#!/bin/bash

# CompassEdu增强型案例爬虫启动脚本
# 可以从任何目录运行此脚本

echo "🚀 CompassEdu增强型案例爬虫"
echo "================================"

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"

# 检查backend目录是否存在
if [ ! -d "$BACKEND_DIR" ]; then
    echo "❌ 错误: 找不到backend目录"
    echo "请确保此脚本在项目根目录中"
    exit 1
fi

# 进入backend目录
cd "$BACKEND_DIR"

echo "📁 当前目录: $(pwd)"
echo ""

# 解析命令行参数
case "${1:-help}" in
    "verify")
        echo "🔍 验证数据库设置..."
        npm run verify:database
        ;;
    "test")
        echo "🧪 运行功能测试..."
        npm run test:compass-enhanced
        ;;
    "demo")
        echo "🎯 运行演示模式（显示浏览器，50个案例）..."
        npm run scraper:compass-enhanced:test
        ;;
    "run")
        echo "🏃 运行爬虫（无头模式，1000个案例）..."
        npm run scraper:compass-enhanced:headless
        ;;
    "show")
        echo "👀 运行爬虫（显示浏览器）..."
        npm run scraper:compass-enhanced:show
        ;;
    "data")
        echo "📊 显示爬取数据统计..."
        npm run show:data
        ;;
    "fix-titles")
        echo "🔧 修复数据库中的错误title..."
        npm run fix:titles
        ;;
    "custom")
        echo "⚙️  运行自定义配置..."
        shift
        npm run scraper:compass-enhanced -- "$@"
        ;;
    "help"|*)
        echo "使用方法:"
        echo "  $0 verify    - 验证数据库设置"
        echo "  $0 test      - 运行功能测试"
        echo "  $0 demo      - 演示模式（显示浏览器，50个案例）"
        echo "  $0 run       - 正式运行（无头模式，1000个案例）"
        echo "  $0 show      - 显示浏览器运行"
        echo "  $0 data      - 显示数据统计"
        echo "  $0 fix-titles - 修复错误的title数据"
        echo "  $0 custom    - 自定义参数运行"
        echo ""
        echo "自定义参数示例:"
        echo "  $0 custom --headless --max-cases=200 --scroll-delay=3000"
        echo ""
        echo "推荐使用流程:"
        echo "  1. $0 verify  # 验证环境"
        echo "  2. $0 test    # 运行测试"
        echo "  3. $0 demo    # 演示运行"
        echo "  4. $0 run     # 正式运行"
        echo "  5. $0 data    # 查看结果"
        ;;
esac