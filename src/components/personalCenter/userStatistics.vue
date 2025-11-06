<script setup>
import { defineProps } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

defineProps({
    dynamicCount: {
        type: Number,
        default: 0
    },
    likeCount: {
        type: Number,
        default: 0
    },
    followCount: {
        type: Number,
        default: 0
    }
})
</script>

<template>
    <div class="statistics">
        <div class="stat-item">
            <div class="stat-number">{{ dynamicCount }}</div>
            <div class="stat-label">{{ t('personalCenter.dynamic') }}</div>
        </div>
        <div class="stat-item">
            <div class="stat-number">{{ likeCount }}</div>
            <div class="stat-label">{{ t('personalCenter.likes') }}</div>
        </div>
        <div class="stat-item">
            <div class="stat-number">{{ followCount }}</div>
            <div class="stat-label">{{ t('personalCenter.fans') }}</div>
        </div>
    </div>
</template>

<style scoped>
.statistics {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    gap: 40px;
    width: 100%;
    margin-top: 20px;
}

.stat-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
}

.stat-number {
    color: #1A1A1A;
    text-align: center;
    font-family: "PingFang SC";
    font-size: 20px;
    font-style: normal;
    font-weight: 600;
}

.stat-label {
    color: #6E6E6E;
    text-align: center;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
}
</style>

