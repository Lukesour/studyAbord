#!/usr/bin/env node

const http = require('http');

// 测试前端页面加载
function testFrontendPage(path, description) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200 && data.includes('<!DOCTYPE html>')) {
          console.log(`✅ ${description} - 页面加载成功`);
          console.log(`   - 状态码: ${res.statusCode}`);
          console.log(`   - 内容类型: ${res.headers['content-type']}`);
          resolve(true);
        } else {
          console.log(`❌ ${description} - 页面加载失败`);
          console.log(`   - 状态码: ${res.statusCode}`);
          resolve(false);
        }
      });
    });

    req.on('error', (error) => {
      console.log(`❌ ${description} - 连接错误`);
      console.log(`   - 错误: ${error.message}`);
      resolve(false);
    });

    req.end();
  });
}

// 主测试函数
async function runFrontendTests() {
  console.log('🚀 开始前端页面测试...\n');
  
  const tests = [
    { path: '/', description: '首页' },
    { path: '/crawled-majors', description: '爬取数据页面' },
    { path: '/majors', description: '专业页面' },
    { path: '/universities', description: '大学页面' }
  ];

  const results = [];
  
  for (const test of tests) {
    const result = await testFrontendPage(test.path, test.description);
    results.push(result);
    await new Promise(resolve => setTimeout(resolve, 500)); // 等待500ms
  }
  
  console.log('\n📊 前端测试结果汇总:');
  tests.forEach((test, index) => {
    console.log(`${test.description}: ${results[index] ? '✅ 通过' : '❌ 失败'}`);
  });
  
  const passedTests = results.filter(r => r).length;
  const totalTests = results.length;
  
  if (passedTests === totalTests) {
    console.log(`\n🎉 所有前端页面测试通过！(${passedTests}/${totalTests})`);
    console.log('\n📝 页面访问地址:');
    console.log('- 首页: http://localhost:3000');
    console.log('- 爬取数据页面: http://localhost:3000/crawled-majors');
    console.log('- 专业页面: http://localhost:3000/majors');
    console.log('- 大学页面: http://localhost:3000/universities');
    console.log('\n✨ 前端修复完成，所有页面都可以正常访问！');
  } else {
    console.log(`\n❌ 部分前端页面测试失败 (${passedTests}/${totalTests})`);
    process.exit(1);
  }
}

runFrontendTests().catch(console.error);