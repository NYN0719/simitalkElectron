<script setup>
const props = defineProps({
  src: { type: String, default: '' },
  name: { type: String, default: '' },
  size: { type: String, default: '' }
})
</script>

<template>
    <div class="share-file">
        <div class="share-left">

            <div class="file-name">{{ props.name  }}</div>
            <div class="file-size">{{ props.size  }}</div>

        </div>
        <div class="share-right">
            <div class="file-icon">
                <img src="@/assets/images/file-icon.png" class="file-icon" />
            </div>
            <div class="file-time">
                <span>2021-05-05</span>
            </div>
        </div>
    </div>
</template>

<style scoped>
.share-file {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    width: 90%;
    margin: 0 auto;
    padding: 15px;
    background-color: #fff;
    border-radius: 12px;
    margin-top: 25px;
}

.share-left {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: flex-start;
}

.file-name {
    color: #1A1A1A;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "SF Pro";
    font-size: 17px;
    font-style: normal;
    font-weight: 400;
  line-height: 18.75px;
  /* 110.294% */
}

.file-size {
    color: #838993;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "SF Pro";
    font-size: 13px;
    font-style: normal;
    font-weight: 400;
  line-height: 18.75px;
  /* 144.231% */
}

.share-right {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    width: 22%;
}

.file-icon {
    width: 40px;
    height: 52px;
    margin-bottom: 15px;
}

.file-time {
    color: #838993;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "SF Pro";
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
  line-height: 18.75px;
  width: 200%;
  /* 156.25% */
}
</style>