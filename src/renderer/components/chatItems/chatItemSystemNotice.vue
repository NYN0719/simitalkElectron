<template>
    <div class="chat-item-system-notice">
        <div>图片</div>
        <div>标题</div>
        <div>内容</div>
        <div class="button">知道了</div>
    </div>
</template>
<script setup>

</script>
<style scoped lang="less">
.chat-item-system-notice{
    padding: 10px;
    background-color: #f0f0f0;
    border-radius: 10px;
    border: 1px solid #e0e0e0;
    width: 500px;
    margin: 10px auto;
    div{
        margin-bottom: 10px;

        &:nth-child(1){
            height: 150px;
        }
    }
}
.button{
    background-color: #007bff;
    color: #fff;
    padding: 10px;
    border-radius: 10px;
    cursor: pointer;
    text-align: center;
}
</style>