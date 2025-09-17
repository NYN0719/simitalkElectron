import i18n from "@/i18n/index";

/**
 * vue3-country-intl 国际化配置工具
 * 根据当前语言设置自动配置国家选择器
 */
class CountryIntlConfig {
  /**
   * 获取当前语言
   * @returns {string} 当前语言代码
   */
  getCurrentLanguage() {
    return (
      i18n.global.locale.value || localStorage.getItem("language") || "en_US"
    );
  }

  /**
   * 根据当前语言获取 vue3-country-intl 的配置
   * @returns {object} 配置对象
   */
  getConfig() {
    const currentLang = this.getCurrentLanguage();

    return {
      // 是否使用中文显示
      useChinese: currentLang.startsWith("zh"),
      // 搜索框占位符 - 直接使用翻译文本
      searchPlaceholder: this.getSearchPlaceholder(currentLang),
      // 排序函数
      sort: this.getSortFunction(currentLang),
    };
  }

  /**
   * 根据语言获取搜索占位符文本
   * @param {string} language 语言代码
   * @returns {string} 占位符文本
   */
  getSearchPlaceholder(language) {
    const placeholders = {
      zh_CN: "输入国家/地区名称",
      zh_TW: "輸入國家/地區名稱",
      en_US: "Enter country/region name",
      ru: "Введите название страны/региона",
    };
    return placeholders[language] || placeholders["en_US"];
  }

  /**
   * 根据语言获取国家排序函数
   * @param {string} language 语言代码
   * @returns {function} 排序函数
   */
  getSortFunction(language) {
    return (a, b) => {
      // 根据语言设置不同的优先国家
      let topCountries = [];
      topCountries = ["cn", "hk", "tw", "us", "jp", "kr"];

      const aIndex = topCountries.indexOf(a.iso2);
      const bIndex = topCountries.indexOf(b.iso2);

      // 优先处理指定国家
      if (aIndex !== -1 && bIndex !== -1) {
        return aIndex - bIndex;
      } else if (aIndex !== -1) {
        return -1;
      } else if (bIndex !== -1) {
        return 1;
      } else {
        let safeLanguage;
        if (
          typeof language === 'string' &&
          language.trim() !== ''
        ) {
          // 替换下划线为横杠
          const normalizedLang = language.replace('_', '-');
          if (Intl.DateTimeFormat.supportedLocalesOf(normalizedLang).length > 0) {
            safeLanguage = normalizedLang;
            return a.name.localeCompare(b.name, safeLanguage);
          }
        }
        return a.name.localeCompare(b.name);
      }
    };
  }

  /**
   * 获取国际化文本
   * @param {string} key 文本键
   * @returns {string} 翻译后的文本
   */
  getI18nText(key) {
    return i18n.global.t(key);
  }
}

// 创建实例
const countryIntlConfig = new CountryIntlConfig();

export default countryIntlConfig;
