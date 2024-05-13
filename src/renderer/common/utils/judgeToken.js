function judgeRefreshToken(token) {
  // 判断访问token是否过期
  if (token) {
      const tokenArr = token.split('.');
      if (tokenArr.length >= 2 && tokenArr[1]) {
          try {
              const exp = atob(tokenArr[1]);
              if (exp) {
                  const expObj = JSON.parse(exp);
                  const timestamp = new Date().getTime();
                  if (expObj.exp * 1000 > timestamp) {
                      // 刷新token未过期
                      return false;
                  } else {
                      // 刷新token已过期
                      return true;
                  }
              } else {
                  // token数据异常
                  console.error("Token解码后为空");
                  return true;
              }
          } catch (error) {
              // 解析异常
              console.error("解析Token时发生错误:", error);
              return true;
          }
      } else {
          // token格式不正确
          console.error("Token格式错误");
          return true;
      }
  } else {
      // token不存在
      return true;
  }
}
export default judgeRefreshToken
