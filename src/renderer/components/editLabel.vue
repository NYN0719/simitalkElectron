<template>
    <el-popover placement="bottom-end" width="100" trigger="click"  popper-class="edit-label-popover">
        <template #reference>
            <el-icon size="16" style="margin-left: auto; cursor: pointer" @click.stop="initLabels">
                <Edit />
            </el-icon>
        </template>
        <el-input v-model="tagFilterKeyword" :placeholder="getI18nPath('searchTags')" clearable size="small" maxlength="20" show-word-limit @keypress.enter="handleSearchEnter" />
        <div class="tag-list-container">
            <div v-for="tag in filteredLabels" :key="tag.id" class="tag-option" @click="changeFriendTag(tag)">
                <el-icon v-if="selectedLabels && selectedLabels.find(label => label.id === tag.id)" class="check-icon"><Check /></el-icon>
                <span v-else class="check-icon-placeholder"></span>
                <span class="tag-name">{{ tag.labelName }}</span>
            </div>
            <div v-if="filteredLabels.length === 0" class="no-tags">
                {{ tagFilterKeyword ? getI18nPath('noMatchingTags') : getI18nPath('noTags') }}
            </div>
        </div>
    </el-popover>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue';
import { ElInput, ElIcon } from 'element-plus';
import { Edit } from '@element-plus/icons-vue';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { useAsyncData } from "@/api";
import { getUserInfo } from "@/store";
import { createMessage } from "@/common/plugins/globalMessage";

const props = defineProps({
  selectedLabels: {
    type: Array,
    required: true
  },
  friendUserId: {
    type: [String,Number],
    required: true
  }
});

onBeforeUnmount(() => {
  isVisiblePopover.value = false;
});

const emit = defineEmits(["labelChanged"]);

const tagFilterKeyword = ref('');
const labels = ref([]);
const isVisiblePopover = ref(false);

// 过滤后的标签列表
const filteredLabels = computed(() => {
  if (!tagFilterKeyword.value?.trim()) {
    return labels.value;
  }
  
  const searchTerm = tagFilterKeyword.value.toLowerCase().trim();
  return labels.value.filter(tag => 
    tag.labelName?.toLowerCase().includes(searchTerm)
  );
});

const changeFriendTag = async (label) => {
  const isSelected = !!props.selectedLabels.find(l => l.id === label.id);
  let labelIdList = props.selectedLabels.map(l => l.id);
  if(isSelected){
    labelIdList = labelIdList.filter(l => l !== label.id);
  }else{
    labelIdList.push(label.id);
  }

  const userInfo = await getUserInfo();
  const res = await useAsyncData("changeFriendLabel", { 
    userId: userInfo.id, 
    friendUserId: props.friendUserId, 
    labelIdList: labelIdList.length > 0 ? labelIdList : '',
  });
  if(res.resultCode != 200){
    createMessage(getI18nPath("changeFriendTagFailed"));
    return;
  }
  createMessage(getI18nPath("changeFriendTagSuccess"));
  emit("labelChanged");
  // isVisiblePopover.value = false;
};

const handleSearchEnter = async () =>{
    if(filteredLabels.value.length > 0) return;
    const userInfo = await getUserInfo();
    const res = await useAsyncData("changeFriendLabel", { 
        userId: userInfo.id, 
        friendUserId: props.friendUserId, 
        labelIdList: props.selectedLabels.map(l => l.id) || [],
        friendLabelName: tagFilterKeyword.value,
    });
    if(res.resultCode != 200){
        createMessage(getI18nPath("changeFriendTagFailed"));
        return;
    }
    createMessage(getI18nPath("changeFriendTagSuccess"));
    emit("labelChanged");
    isVisiblePopover.value = false;
    initLabels();
}

// 初始化标签数据
const initLabels = async () => {
    tagFilterKeyword.value = '';
    isVisiblePopover.value = true;
    const userInfo = await getUserInfo();
  try {
    // 这里应该从API获取标签列表
    const response = await useAsyncData("getLabelList", { userId: userInfo.id });
    const labelInfo = response?.content?.labelInfo || [];
    
    // 为每个标签添加编辑相关的属性
    labels.value = labelInfo.map(tag => ({
      ...tag,
      editMode: false,
      editName: tag.labelName
    }));
  } catch (error) {
    console.error("获取标签列表失败:", error);
    labels.value = [];
  }
};


</script>

<style scoped lang="less">
.tag-list-container {
  max-height: 300px;
  overflow-y: auto;
  margin-top: 10px;
}

.tag-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px 8px 0px;
  margin: 4px 0;
  cursor: pointer;
  border-radius: 4px;
  font-size: 14px;
  color: #333;
  transition: background-color 0.2s;

  &:hover {
    background-color: #f5f5f5;
  }

  .check-icon {
    color: #397ff9;
    font-size: 16px;
    flex-shrink: 0;
    width: 16px;
    height: 16px;
  }

  .check-icon-placeholder {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  .tag-name {
    flex: 1;
  }
}

.no-tags {
  padding: 20px;
  text-align: center;
  color: #999;
  font-size: 14px;
}
</style>

<style>
.edit-label-popover{
    z-index: 13100!important; 
}
</style>