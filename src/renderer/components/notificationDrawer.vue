<script setup>
import { computed, defineProps, defineEmits ,ref ,watch } from "vue";
import { ElTabs, ElTabPane } from "element-plus";
import { useAsyncData } from "@/api";

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["update:modelValue", "close"]);
const visible = computed(() => props.modelValue);
const activeTab = ref("all");
const tabList = [
  { label: "全部", value: "all" },
  { label: "互动通知", value: "互动通知" },
  { label: "社区通知", value: "社区通知" },
];
const notices = ref([
  {
    title: "重要通知",
    items: [
      {
        type: "官方",
        unread: true,
        desc: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aenean euismod bibendum laoreet. Proin",
        time: "10:30",
      },
      {
        type: "官方",
        unread: true,
        desc: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aenean euismod bibendum laoreet. Proin",
        time: "5小时前",
      },
    ],
  },
  {
    title: "今天",
    items: [
      {
        type: "社区通知",
        unread: false,
        desc: "您向【社区名称】申请的群聊绑定已通过",
        time: "5小时前",
      },
      {
        type: "互动通知",
        unread: false,
        desc: "【用户名】点赞了您的帖子 帖子内容帖子内容帖子内容帖子内容帖…",
        time: "5小时前",
        withImage: true,
      },
      {
        type: "好友申请",
        unread: false,
        desc: "【用户名】点赞了您的帖子 帖子内容帖子内容帖子内容帖子内容帖…",
        time: "5小时前",
        withImage: true,
      },
    ],
  },
  {
    title: "本周",
    items: [
      {
        type: "社区通知",
        unread: false,
        desc: "您向【社区名称】申请的群聊绑定已通过",
        time: "1天前",
      },
      {
        type: "用户头像",
        unread: false,
        desc: "【用户名】点赞了您的帖子 帖子内容帖子内容帖子内容帖子内容帖…",
        time: "1天前",
        withImage: true,
      },
    ],
  },
  {
    title: "更早",
    items: [
      {
        type: "用户头像",
        unread: false,
        desc: "【用户名】点赞了您的帖子 帖子内容帖子内容帖子内容帖子内容帖…",
        time: "2天前",
        withImage: true,
      },
    ],
  },
]);
const filteredNotices = computed(() => {
  if (activeTab.value === "all") return notices.value;
  return notices.value
    .map((section) => {
      const items = section.items.filter(
        (item) => item.type === activeTab.value
      );
      return { ...section, items };
    })
    .filter((section) => section.items.length > 0);
});
const closeDrawer = () => {
  emit("update:modelValue", false);
  emit("close");
};

// 处理背景点击事件
const handleBackdropClick = (event) => {
  // 如果点击的是背景遮罩，则关闭抽屉
  if (event.target.classList.contains("notice-backdrop")) {
    closeDrawer();
  }
};


const getNoticeListByType = async (type="all") => {
  const params = {page:1, size:99999};
  if(type !== 'all'){
    params.type = type;
  }
 const data = await useAsyncData("getSubscribeNoticeList", params);
//  if(data.res)
  console.log("获取通知列表", data);  
};
const readNoticeById = async (id) => {
  const params = {id};
  const data = await useAsyncData("subscribeNoticeRead", params);
  console.log("标记通知为已读", data);  
};
const handleClickNotice = (section) => {
  console.log("点击通知项", section);
};

watch(visible, (newVal) => {
  if (newVal) {
    activeTab.value = "all";
    getNoticeListByType(activeTab.value);
  }
},{
  immediate: true
});

watch(activeTab, (newVal) => {
  getNoticeListByType(newVal);
});

</script>

<template>
  <teleport to="body">
    <transition name="notice-drawer">
      <!-- 背景遮罩层（透明但能响应点击） -->
      <div v-if="visible" class="notice-backdrop" @click="handleBackdropClick">
        <!-- 实际的通知面板 -->
        <div class="notice-panel" @click.stop>
          <header class="notice-header">
            <el-tabs v-model="activeTab" class="tabs" >
              <el-tab-pane
                v-for="tab in tabList"
                :key="tab.value"
                :label="tab.label"
                :name="tab.value"
              />
            </el-tabs>
          </header>
          <div class="notice-body">
            <template v-for="section in filteredNotices" :key="section.title">
              <div class="section-title">{{ section.title }}</div>
              <div
                class="notice-item"
                v-for="(item, idx) in section.items"
                :key="`${section.title}-${idx}`"
                @click="handleClickNotice(section)"
              >
                <div class="icon-col">
                  <span class="dot" v-if="item.unread"></span>
                  <div class="avatar">
                    <span>{{ item.type }}</span>
                  </div>
                </div>
                <div class="content-col">
                  <div class="desc">{{ item.desc }}</div>
                  <div class="meta">
                    <span class="time">{{ item.time }}</span>
                  </div>
                </div>
                <div class="thumb" v-if="item.withImage">
                  <div class="thumb-img"></div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<style scoped lang="less">
.notice-drawer-enter-active,
.notice-drawer-leave-active {
  transition: opacity 0.1s ease, transform 0.1s ease;
}
.notice-drawer-enter-from,
.notice-drawer-leave-to {
  opacity: 0;
  transform: translateX(-10px);
}

// 背景遮罩层
.notice-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1999;
  background: transparent;
  pointer-events: auto;
  -webkit-app-region: no-drag;
}

.notice-panel {
  width: 360px;
  background: #fff;
  box-shadow: 4px 0 12px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  height:calc(100% - 200px);
  overflow: hidden;
  border-right: 1px solid #e5e5e5;
  position: fixed;
  left: 66px;
  top: 100px;
  z-index: 2000;
  -webkit-app-region: no-drag;
  pointer-events: auto;
}
.notice-header {
  padding: 12px 12px 8px;
  border-bottom: 1px solid #f0f0f0;
  .tabs {
    :deep(.el-tabs__header) {
      margin: 0;
    }
    :deep(.el-tabs__nav-wrap::after) {
      display: none;
    }
    :deep(.el-tabs__item) {
      padding: 0 12px;
      height: 36px;
      line-height: 36px;
      font-weight: 600;
      font-size: 14px;
      color: #444;
    }
    :deep(.el-tabs__item.is-active) {
      color: #2f7cf6;
    }
    :deep(.el-tabs__active-bar) {
      height: 2px;
      background: #2f7cf6;
    }
  }
}
.notice-body {
  padding: 14px 18px 16px;
  overflow-y: auto;
  flex: 1;
}
.section-title {
  font-weight: 700;
  color: #666;
  margin: 10px 0 8px;
}
.notice-item {
  display: grid;
  grid-template-columns: 66px 1fr 76px;
  align-items: center;
  gap: 10px;
  padding: 10px 8px;
  border-radius: 10px;
  background: #f8f9fb;
  margin-bottom: 10px;
}
.icon-col {
  display: flex;
  align-items: center;
  gap: 8px;
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #ef3a3a;
  }
  .avatar {
    width: 42px;
    height: 42px;
    border-radius: 50%;
    border: 1px solid #cfd2d8;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: #666;
    background: #fff;
  }
}
.content-col {
  .desc {
    font-size: 13px;
    color: #434343;
    line-height: 1.4;
  }
  .meta {
    margin-top: 8px;
    color: #999;
    font-size: 12px;
  }
}
.thumb {
  display: flex;
  justify-content: flex-end;
  .thumb-img {
    width: 60px;
    height: 60px;
    background: linear-gradient(135deg, #a7d4ff 0%, #5da2f4 100%);
    border-radius: 8px;
  }
}
</style>

