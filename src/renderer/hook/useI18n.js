import i18n from "@/i18n/index";
const useI18nPath = (currentPath) => {
  const path = currentPath
  const $t = i18n.global.t;
  const getI18nPath = (key) => {
    return $t(path + "." + key);
  };
  return {
    $t,
    getI18nPath,
  };
};
export default useI18nPath;
