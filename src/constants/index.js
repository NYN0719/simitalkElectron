// 1	SimiTalk 海外官网	用户通过 PC 端海外官网访问（不展示顶部下载按钮）跳转至下载页面
// 2	SimiTalk 国际版 PC 客户端	用户通过国际版 SimiTalk 桌面客户端访问
// 3	SimiTalk 国际版移动 App（H5 集成）	用户通过国际版移动 App 内嵌 H5 页面访问
// 4	无链移动 App（H5 集成）	用户通过无链 App 内嵌 H5 页面访问 
// （不展示下载按钮点击对应的操作判断是否拉起还是下载）
// 5	无链官网	用户通过无链 PC 官网访问（展示对应的下载按钮 点击下载按钮跳准至下载页面）
// 6    SimiTalk 国际版 PC 客户端	用户通过国际版 SimiTalk 桌面客户端访问  游客模式

const SOURCE = {
    'FOREIGN_WEBSITE': '1', //海外管我
    'INTERNATIONAL_SIMITALK_ELECTRON': '2', // PC登录
    'INTERNATIONAL_SIMITALK_APP': '3', //app 内嵌访问
    'CHAINLESS_APP': '4', //无链app 内嵌访问
    'CHAINLESS_WEBSITE': '5', //无链官网
    'INTERNATIONAL_SIMITALK_ELECTRON_GUEST': '6' //PC游客模式
}

export {
    SOURCE
}



//chainless来源
        //外部 进详情页，进入详情页后再次互动拉起落地页
//官网来源
        //外部 进详情页，进入详情页后再次互动拉起落地页
//PC游客模式
        //外部 进详情页  ，进入详情页后互动拉起登录弹窗


 //PC登录模式
        //和移动端保持一致