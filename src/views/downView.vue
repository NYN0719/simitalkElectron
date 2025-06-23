<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
    <div class="box">
        <div class="icon">
            <img src="../assets/images/icon.png" class="icon-img" />
        </div>
        <div class="down">
            <span class="down-text">{{t('downView.downTips')}}</span>
        </div>
        <div class="open">
            <span class="open-text">{{t('downView.openApp')}}</span>
        </div>
    </div>
</template>

<style scoped>
.box { 
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #fff;
}

.icon {
  margin-bottom: 48px;
}

.icon-img {
  width: 120px;
  height: 120px;
  border-radius: 32px;
  background: #f5f5f5;
}

.down {
  width: 90vw;
  max-width: 420px;
  height: 60px;
  background: linear-gradient(90deg, #3D8AF5 0%, #3DB6F5 100%);
  border-radius: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(61,138,245,0.08);
  cursor: pointer;
}

.down-text {
    color: #FFF;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 1.2; /* 132.212% */
}

.open {
  width: 90vw;
  max-width: 420px;
  height: 60px;
  border: 2px solid #3D8AF5;
  border-radius: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  cursor: pointer;
}

.open-text {
    color: #3D8AF5;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 1.2; /* 132.212% */
}
</style>