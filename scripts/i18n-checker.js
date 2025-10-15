#!/usr/bin/env node

/**
 * 国际化文件字段检测工具
 * 用于检测多语言文件中缺失的字段
 * 
 * 使用方法:
 * node scripts/i18n-checker.js
 * node scripts/i18n-checker.js --path src/renderer/i18n/locales
 * node scripts/i18n-checker.js --output report.json
 */

const fs = require('fs');
const path = require('path');

class I18nChecker {
  constructor(options = {}) {
    this.localesPath = options.path || 'src/renderer/i18n/locales';
    this.outputFile = options.output;
    this.verbose = options.verbose || false;
    this.languages = [];
    this.allKeys = new Map(); // language -> Set of keys
    this.missingKeys = new Map(); // language -> Set of missing keys
    this.extraKeys = new Map(); // language -> Set of extra keys
  }

  /**
   * 递归提取对象中的所有键路径
   * @param {Object} obj - 要提取键的对象
   * @param {string} prefix - 键的前缀
   * @returns {Set} 键路径集合
   */
  extractKeys(obj, prefix = '') {
    const keys = new Set();
    
    for (const [key, value] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // 递归处理嵌套对象
        const nestedKeys = this.extractKeys(value, fullKey);
        nestedKeys.forEach(k => keys.add(k));
      } else {
        // 叶子节点
        keys.add(fullKey);
      }
    }
    
    return keys;
  }

  /**
   * 加载并解析语言文件
   * @param {string} filePath - 文件路径
   * @returns {Object} 解析后的对象
   */
  loadLanguageFile(filePath) {
    try {
      // 清除require缓存，确保每次都重新加载
      const resolvedPath = require.resolve(filePath);
      delete require.cache[resolvedPath];
      
      // 使用 require 加载模块
      const module = require(filePath);
      return module.default || module;
    } catch (error) {
      console.error(`❌ 加载文件失败: ${filePath}`);
      console.error(`错误: ${error.message}`);
      return null;
    }
  }

  /**
   * 扫描语言文件目录
   */
  scanLocales() {
    const localesDir = path.resolve(this.localesPath);
    
    if (!fs.existsSync(localesDir)) {
      console.error(`❌ 目录不存在: ${localesDir}`);
      process.exit(1);
    }

    const files = fs.readdirSync(localesDir)
      .filter(file => file.endsWith('.js'))
      .sort();

    console.log(`📁 扫描目录: ${localesDir}`);
    console.log(`📄 发现语言文件: ${files.join(', ')}`);

    for (const file of files) {
      const language = path.basename(file, '.js');
      const filePath = path.join(localesDir, file);
      
      console.log(`\n🔍 处理文件: ${file}`);
      
      const data = this.loadLanguageFile(filePath);
      if (data) {
        this.languages.push(language);
        const keys = this.extractKeys(data);
        this.allKeys.set(language, keys);
        console.log(`✅ 提取到 ${keys.size} 个字段`);
        
        if (this.verbose) {
          console.log(`   字段示例: ${Array.from(keys).slice(0, 5).join(', ')}${keys.size > 5 ? '...' : ''}`);
        }
      }
    }
  }

  /**
   * 比较所有语言文件，找出缺失和多余的字段
   */
  compareLanguages() {
    if (this.languages.length < 2) {
      console.log('⚠️  需要至少2个语言文件才能进行比较');
      return;
    }

    console.log('\n🔍 开始比较语言文件...');

    // 获取所有语言的并集（所有可能的字段）
    const allPossibleKeys = new Set();
    for (const keys of this.allKeys.values()) {
      keys.forEach(key => allPossibleKeys.add(key));
    }

    console.log(`📊 总共发现 ${allPossibleKeys.size} 个唯一字段`);

    // 为每个语言找出缺失的字段
    for (const language of this.languages) {
      const languageKeys = this.allKeys.get(language);
      const missing = new Set();
      const extra = new Set();

      // 找出缺失的字段
      for (const key of allPossibleKeys) {
        if (!languageKeys.has(key)) {
          missing.add(key);
        }
      }

      // 找出多余的字段（该语言有但其他语言没有的）
      for (const key of languageKeys) {
        let existsInOthers = false;
        for (const otherLang of this.languages) {
          if (otherLang !== language && this.allKeys.get(otherLang).has(key)) {
            existsInOthers = true;
            break;
          }
        }
        if (!existsInOthers) {
          extra.add(key);
        }
      }

      this.missingKeys.set(language, missing);
      this.extraKeys.set(language, extra);
    }
  }

  /**
   * 生成检测报告
   */
  generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        totalLanguages: this.languages.length,
        totalFields: Array.from(this.allKeys.values()).reduce((sum, keys) => sum + keys.size, 0),
        uniqueFields: new Set([...this.allKeys.values()].flatMap(keys => [...keys])).size
      },
      languages: this.languages,
      missingKeys: {},
      extraKeys: {},
      statistics: {}
    };

    let hasIssues = false;

    console.log('\n📋 检测报告');
    console.log('='.repeat(50));

    for (const language of this.languages) {
      const missing = this.missingKeys.get(language);
      const extra = this.extraKeys.get(language);
      
      report.missingKeys[language] = Array.from(missing).sort();
      report.extraKeys[language] = Array.from(extra).sort();
      
      const missingCount = missing.size;
      const extraCount = extra.size;
      const totalKeys = this.allKeys.get(language).size;
      
      report.statistics[language] = {
        totalKeys,
        missingKeys: missingCount,
        extraKeys: extraCount,
        completeness: totalKeys > 0 ? ((totalKeys - missingCount) / totalKeys * 100).toFixed(2) : 100
      };

      console.log(`\n🌐 ${language.toUpperCase()}`);
      console.log(`   总字段数: ${totalKeys}`);
      console.log(`   缺失字段: ${missingCount}`);
      console.log(`   多余字段: ${extraCount}`);
      console.log(`   完整度: ${report.statistics[language].completeness}%`);

      if (missingCount > 0) {
        hasIssues = true;
        console.log(`\n   ❌ 缺失字段:`);
        Array.from(missing).sort().forEach(key => {
          console.log(`      - ${key}`);
        });
      }

      if (extraCount > 0) {
        hasIssues = true;
        console.log(`\n   ⚠️  多余字段:`);
        Array.from(extra).sort().forEach(key => {
          console.log(`      - ${key}`);
        });
      }
    }

    // 生成汇总
    console.log('\n📊 汇总统计');
    console.log('-'.repeat(30));
    
    const totalMissing = Array.from(this.missingKeys.values()).reduce((sum, keys) => sum + keys.size, 0);
    const totalExtra = Array.from(this.extraKeys.values()).reduce((sum, keys) => sum + keys.size, 0);
    
    console.log(`总缺失字段数: ${totalMissing}`);
    console.log(`总多余字段数: ${totalExtra}`);
    
    if (totalMissing === 0 && totalExtra === 0) {
      console.log('\n🎉 所有语言文件字段完全匹配！');
    } else {
      console.log('\n⚠️  发现字段不匹配问题，请检查上述详情');
    }

    // 保存报告到文件
    if (this.outputFile) {
      try {
        fs.writeFileSync(this.outputFile, JSON.stringify(report, null, 2), 'utf8');
        console.log(`\n💾 详细报告已保存到: ${this.outputFile}`);
      } catch (error) {
        console.error(`❌ 保存报告失败: ${error.message}`);
      }
    }

    return report;
  }

  /**
   * 运行检测
   */
  run() {
    console.log('🚀 开始国际化字段检测...\n');
    
    this.scanLocales();
    this.compareLanguages();
    const report = this.generateReport();
    
    return report;
  }
}

// 命令行参数解析
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    path: 'src/renderer/i18n/locales',
    output: null,
    verbose: false
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
      case '--path':
      case '-p':
        options.path = args[++i];
        break;
      case '--output':
      case '-o':
        options.output = args[++i];
        break;
      case '--verbose':
      case '-v':
        options.verbose = true;
        break;
      case '--help':
      case '-h':
        console.log(`
国际化字段检测工具

使用方法:
  node scripts/i18n-checker.js [选项]

选项:
  -p, --path <path>     语言文件目录路径 (默认: src/renderer/i18n/locales)
  -o, --output <file>   输出详细报告到JSON文件
  -v, --verbose         显示详细信息
  -h, --help           显示帮助信息

示例:
  node scripts/i18n-checker.js
  node scripts/i18n-checker.js --path src/renderer/i18n/locales
  node scripts/i18n-checker.js --output report.json --verbose
        `);
        process.exit(0);
        break;
      default:
        if (arg.startsWith('-')) {
          console.error(`❌ 未知选项: ${arg}`);
          console.error('使用 --help 查看帮助信息');
          process.exit(1);
        }
        break;
    }
  }

  return options;
}

// 主程序入口
if (require.main === module) {
  const options = parseArgs();
  const checker = new I18nChecker(options);
  
  try {
    checker.run();
  } catch (error) {
    console.error(`❌ 检测过程中发生错误: ${error.message}`);
    if (options.verbose) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

module.exports = I18nChecker;
