#!/usr/bin/env node

/**
 * 国际化缺失字段检测工具
 * 检测代码中使用的翻译键是否在语言文件中存在
 * 
 * 使用方法:
 * node scripts/i18n-missing-checker.js
 * node scripts/i18n-missing-checker.js --output report.json
 */

const fs = require('fs');
const path = require('path');
const glob = require('glob');

class I18nMissingChecker {
  constructor(options = {}) {
    this.localesDir = path.join(__dirname, '../src/renderer/i18n/locales');
    this.outputFile = options.output;
    this.verbose = options.verbose || false;
    this.locales = ['zh-CN', 'en-US', 'zh-TW', 'ru'];
    this.usedKeys = new Set(); // 存储代码中使用的键
    this.keyWhitelist = new Set([
      'message.renderer.components.chatItems.chatItemCall.voiceStatus${obj.callState}'
    ]);
  }

  /**
   * 将 ES6 模块转换为 JSON
   */
  convertModuleToJson(modulePath) {
    try {
      const tempModulePath = modulePath.replace('.js', '.temp.js');
      const moduleContent = fs.readFileSync(modulePath, 'utf8');
      
      const commonJsContent = moduleContent
        .replace(/export\s+default\s+/, 'module.exports = ')
        .replace(/;$/, ';');
      
      fs.writeFileSync(tempModulePath, commonJsContent);
      
      delete require.cache[require.resolve(tempModulePath)];
      const moduleObject = require(tempModulePath);
      
      fs.unlinkSync(tempModulePath);
      
      return moduleObject;
    } catch (error) {
      console.error(`Error converting module ${modulePath}:`, error.message);
      return null;
    }
  }

  /**
   * 移除代码中的注释内容
   */
  removeComments(content) {
    let result = content;
    
    // 1. 先移除单行注释 // (但保留 http:// 和 https://)
    result = result.replace(/([^:])\/\/.*$/gm, '$1');
    
    // 2. 移除多行注释 /* */ (使用更精确的匹配，避免匹配 <style> 标签中的注释)
    // 只在 <script> 标签内移除注释
    const scriptTagRegex = /<script[^>]*>([\s\S]*?)<\/script>/gi;
    result = result.replace(scriptTagRegex, (match, scriptContent) => {
      // 在 script 标签内容中移除多行注释
      const cleanedScript = scriptContent.replace(/\/\*[\s\S]*?\*\//g, '');
      return match.replace(scriptContent, cleanedScript);
    });
    
    return result;
  }

  /**
   * 解析 Vue 文件中的翻译键使用
   */
  parseVueFileForKeys(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // 移除注释内容，避免检测注释中的 getI18nPath
      const contentWithoutComments = this.removeComments(content);
      
      // 查找 useI18nPath 的调用，检查参数
      // 支持: useI18nPath(__I18N_PATH__) 或 useI18nPath('param') 或 useI18nPath("param")
      const useI18nPathMatch = contentWithoutComments.match(/useI18nPath\((['"`]?)([^'"`\)]+)\1\)/);
      const useI18nPathParam = useI18nPathMatch ? useI18nPathMatch[2] : null;
      
      // 检查参数是否是 __I18N_PATH__
      const isDynamicPath = useI18nPathParam === '__I18N_PATH__';
      
      // 查找 getI18nPath 的使用（在移除注释后的内容中）
      const getI18nPathMatches = contentWithoutComments.matchAll(/getI18nPath\(['"`]([^'"`]+)['"`]\)/g);
      
      let keysFound = 0;
      for (const match of getI18nPathMatches) {
        const key = match[1];
        
        if (isDynamicPath) {
          // 如果 useI18nPath 的参数是 __I18N_PATH__，使用动态路径
          const relativePath = filePath.split('src/')[1] || '';
          const filePathWithoutExt = relativePath.replace('.vue', '');
          const i18nPath = `message.${filePathWithoutExt.replace(/\//g, '.')}`;
          const fullKey = `${i18nPath}.${key}`;
          if (!this.keyWhitelist.has(fullKey)) {
            this.usedKeys.add(fullKey);
          }
        } else {
          // 如果 useI18nPath 的参数不是 __I18N_PATH__，使用传入的参数
          const fullKey = useI18nPathParam ? `${useI18nPathParam}.${key}` : key;
          if (!this.keyWhitelist.has(fullKey)) {
            this.usedKeys.add(fullKey);
          }
        }
        keysFound++;
      }
      
      return keysFound;
    } catch (error) {
      console.error(`Error parsing Vue file ${filePath}:`, error.message);
      return 0;
    }
  }

  /**
   * 扫描所有 Vue 文件，提取翻译键
   */
  scanVueFilesForKeys() {
    console.log('🔍 扫描 Vue 文件中的翻译键...');
    
    const vueFiles = glob.sync('src/renderer/**/*.vue', { cwd: __dirname + '/..' });
    let totalKeys = 0;
    let dynamicPathFiles = 0;
    let staticPathFiles = 0;
    
    vueFiles.forEach(filePath => {
      const fullPath = path.join(__dirname, '..', filePath);
      const content = fs.readFileSync(fullPath, 'utf8');
      
      // 移除注释内容，避免检测注释中的 useI18nPath
      const contentWithoutComments = this.removeComments(content);
      
      // 查找 useI18nPath 的调用，检查参数
      // 支持: useI18nPath(__I18N_PATH__) 或 useI18nPath('param') 或 useI18nPath("param")
      const useI18nPathMatch = contentWithoutComments.match(/useI18nPath\((['"`]?)([^'"`\)]+)\1\)/);
      const useI18nPathParam = useI18nPathMatch ? useI18nPathMatch[2] : null;
      const isDynamicPath = useI18nPathParam === '__I18N_PATH__';
      
      const keysFound = this.parseVueFileForKeys(fullPath);
      if (keysFound > 0) {
        const mode = isDynamicPath ? '动态路径' : '静态参数';
        const paramInfo = useI18nPathParam ? ` (${useI18nPathParam})` : '';
        console.log(`  📄 ${filePath}: ${keysFound} 个键 (${mode})${paramInfo}`);
        totalKeys += keysFound;
        
        if (isDynamicPath) {
          dynamicPathFiles++;
        } else {
          staticPathFiles++;
        }
      }
    });
    
    console.log(`✅ 总共发现 ${totalKeys} 个翻译键`);
    console.log(`📊 统计: ${dynamicPathFiles} 个文件使用动态路径, ${staticPathFiles} 个文件使用静态参数`);
    return totalKeys;
  }

  /**
   * 检查键是否在语言数据中存在
   */
  keyExistsInLanguageData(languageData, fullKey) {
    const keyParts = fullKey.split('.');
    let current = languageData;
    
    for (const part of keyParts) {
      if (current && typeof current === 'object' && part in current) {
        current = current[part];
      } else {
        return false;
      }
    }
    
    return true;
  }

  /**
   * 检查缺失的键
   */
  checkMissingKeys() {
    const missingKeys = [];
    
    this.locales.forEach(locale => {
      const modulePath = path.join(this.localesDir, `${locale}.js`);
      
      if (fs.existsSync(modulePath)) {
        const languageData = this.convertModuleToJson(modulePath);
        
        if (languageData) {
          this.usedKeys.forEach(fullKey => {
            if (!this.keyExistsInLanguageData(languageData, fullKey)) {
              missingKeys.push(`${fullKey} (${locale})`);
            }
          });
        }
      }
    });
    
    return missingKeys;
  }

  /**
   * 生成检测报告
   */
  generateReport() {
    try {
      // 先扫描翻译键
      this.scanVueFilesForKeys();
      
      // 检查缺失的键
      const missingKeys = this.checkMissingKeys();
      
      const report = {
        timestamp: new Date().toISOString(),
        summary: {
          totalUsedKeys: this.usedKeys.size,
          totalMissingKeys: missingKeys.length,
          locales: this.locales.length
        },
        missingKeys: {},
        statistics: {}
      };

      if (missingKeys.length > 0) {
        console.log('\n❌ 发现缺失的翻译键:');
        console.log('='.repeat(50));
        
        // 按语言分组显示
        const keysByLanguage = {};
        missingKeys.forEach(key => {
          const match = key.match(/^(.+) \((.+)\)$/);
          if (match) {
            const [, keyName, language] = match;
            if (!keysByLanguage[language]) {
              keysByLanguage[language] = [];
            }
            keysByLanguage[language].push(keyName);
          }
        });
        
        Object.entries(keysByLanguage).forEach(([language, keys]) => {
          console.log(`\n🌍 ${language}:`);
          keys.forEach((key, index) => {
            console.log(`  ${index + 1}. ${key}`);
          });
          report.missingKeys[language] = keys;
        });
        
        console.log(`\n📊 统计信息:`);
        console.log(`  总缺失键数: ${missingKeys.length}`);
        console.log(`  涉及语言: ${Object.keys(keysByLanguage).length} 种`);
        
        // 计算统计信息
        Object.entries(keysByLanguage).forEach(([language, keys]) => {
          report.statistics[language] = {
            missingKeys: keys.length,
            completeness: ((this.usedKeys.size - keys.length) / this.usedKeys.size * 100).toFixed(2)
          };
        });
        
        report.summary.status = 'error';
        report.summary.message = '发现缺失的翻译键';
      } else {
        console.log('\n✅ 没有发现缺失的翻译键');
        report.summary.status = 'success';
        report.summary.message = '所有翻译键都存在';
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
      
    } catch (error) {
      console.error('❌ Error checking missing keys:', error.message);
      throw error;
    }
  }

  /**
   * 运行检测
   */
  run() {
    console.log('🚀 开始国际化缺失字段检测...\n');
    return this.generateReport();
  }
}

// 命令行参数解析
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    output: null,
    verbose: false
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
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
国际化缺失字段检测工具

使用方法:
  node scripts/i18n-missing-checker.js [选项]

选项:
  -o, --output <file>   输出详细报告到JSON文件
  -v, --verbose         显示详细信息
  -h, --help           显示帮助信息

示例:
  node scripts/i18n-missing-checker.js
  node scripts/i18n-missing-checker.js --output missing-report.json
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
  const checker = new I18nMissingChecker(options);
  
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

module.exports = I18nMissingChecker;
