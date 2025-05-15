export default {
    "1.0.6": function (db) {
        // 清除群组用户表数据
        db.run(`DELETE FROM groupUserTable`, function (err) {
            if (err) {
                console.log("清除表 groupUserTable 数据异常",err);
            } else {
                console.log("成功清除 groupUserTable 数据")
            }
        })
    }
}