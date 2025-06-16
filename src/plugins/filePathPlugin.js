// vite-plugin-file-path.js
export default function filePathPlugin() {
    const virtualModuleId = 'virtual:file-path'
    const resolvedVirtualModuleId = '\0' + virtualModuleId
    const perfix = 'message.'
    return {
      name: 'vite-plugin-file-path',
      resolveId(id) {
        if (id === virtualModuleId) {
          return resolvedVirtualModuleId
        }
      },
      load(id) {
        if (id === resolvedVirtualModuleId) {
          return `
            export function getFilePath() {
              return __I18N_PATH__
            }
          `
        }
      },
      transform(code, id) {
        if (id.endsWith('.vue')) {
          const relativePath = id.split('src/')[1] || ''
          const filePath = relativePath.replace('.vue', '')
          // 转换/为.
          const i18nPath = filePath.replace(/\//g, '.')
          return {
            code: `
              const __I18N_PATH__ = '${perfix}${i18nPath}';
              ${code}
            `,
            map: null
          }
        }
      }
    }
  }