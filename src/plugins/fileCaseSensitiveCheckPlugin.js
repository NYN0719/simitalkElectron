import fs from 'fs'
import path from 'path'

// 移除代码中的注释
function removeComments(code) {
  // 移除单行注释 //
  let result = code.replace(/\/\/.*$/gm, '')
  
  // 移除多行注释 /* */
  result = result.replace(/\/\*[\s\S]*?\*\//g, '')
  
  // 移除 HTML 注释 <!-- -->
  result = result.replace(/<!--[\s\S]*?-->/g, '')
  
  return result
}

// 检查导入路径的大小写敏感性
function checkImportCaseSensitivity(importPath, importer) {
  try {
    let resolvedPath
    
    // 处理别名导入 (@/)
    if (importPath.startsWith('@/')) {
      // 将 @/ 替换为 src/renderer/
      const aliasPath = importPath.replace('@/', 'src/renderer/')
      resolvedPath = path.resolve(__dirname, '..', '..', aliasPath)
    } else {
      // 处理相对路径导入
      const baseDir = path.dirname(importer)
      resolvedPath = path.resolve(baseDir, importPath)
    }
    
    // 检查文件是否存在
    if (fs.existsSync(resolvedPath)) {
      checkCaseSensitivity(importPath, resolvedPath, importer)
    }
  } catch (error) {
    console.log(`❌ 检查导入时出错: ${error.message}`)
  }
}

// 检查大小写敏感性的方法
function checkCaseSensitivity(importPath, actualPath, importer) {
  const baseDir = path.dirname(actualPath)
  const requestedFileName = path.basename(importPath)
  const actualFileName = path.basename(actualPath)
  
  // 获取目录中的所有文件
  try {
    const files = fs.readdirSync(baseDir)
    const matchingFile = files.find(file => 
      file.toLowerCase() === requestedFileName.toLowerCase()
    )
    
    // 如果找到匹配的文件但大小写不同
    if (matchingFile && matchingFile !== requestedFileName) {
      const errorMsg = `❌ 文件大小写不匹配！
导入路径: "${importPath}"
实际文件: "${matchingFile}"
在文件: ${importer}
请修正导入路径的大小写。`
      
      console.error(errorMsg)
      throw new Error(errorMsg)
    }
  } catch (error) {
    // 忽略目录读取错误
  }
}

// 自定义大小写检查插件
export default function caseSensitiveCheckPlugin() {
  const checkedFiles = new Set()
  
  return {
    name: 'case-sensitive-check',
    
    // 在构建开始时检查所有文件
    buildStart() {
      console.log('🔍 开始检查文件大小写敏感性问题...')
    },
    
    // 添加更多调试信息
    transform(code, id) {
      // 跳过 node_modules 中的文件
      if (id.includes('node_modules')) {
        return null
      }
      
      // 只对Vue和JS文件进行详细检查
      if (id.endsWith('.vue') || id.endsWith('.js') || id.endsWith('.ts')) {
        // 移除注释，避免检测注释中的导入语句
        const codeWithoutComments = removeComments(code)
        
        // 检查代码中的相对路径导入和别名导入
        const allImports = codeWithoutComments.match(/import\s+.*?\s+from\s+['"]([^'"]+)['"]/g)
        if (allImports) {
          allImports.forEach(importLine => {
            const match = importLine.match(/from\s+['"]([^'"]+)['"]/)
            if (match) {
              const importPath = match[1]
              // 检查相对路径导入或别名导入
              if (importPath.startsWith('./') || importPath.startsWith('../') || importPath.startsWith('@/')) {
                // 直接在这里检查大小写问题
                checkImportCaseSensitivity(importPath, id)
              }
            }
          })
        }
      }
      return null
    },
    
  }
}

