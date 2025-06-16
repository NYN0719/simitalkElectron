import { useI18n } from "vue-i18n";

const useI18nPath = (currentPath) => {
  const path = currentPath
  // console.log(111111111,path)
  const $t = useI18n().t;
  const getI18nPath = (key) => {
    return $t(path + "." + key);
  };
  return {
    $t,
    getI18nPath,
  };
};
export default useI18nPath;
