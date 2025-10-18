<template>
    <el-popover placement="bottom-end" width="100" trigger="click"  popper-class="edit-label-popover">
        <template #reference>
            <el-icon size="16" v-show="!inputMarkName" style="margin-left: auto; cursor: pointer" @click.stop="initLabels">
                <Edit />
            </el-icon>
        </template>
        <el-input v-model="tagFilterKeyword" :placeholder="getI18nPath('searchTags')" clearable size="small" maxlength="20" show-word-limit @keypress.enter="handleSearchEnter" />
        <div class="tag-list-container">
            <div v-for="tag in filteredLabels" :key="tag.id" class="tag-option" @click="changeFriendTag(tag)">
                <el-icon v-if="selectedLabels && selectedLabels.find(label => label.id === tag.id)"><Check /></el-icon> {{ tag.labelName }}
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
    type: String,
    required: true
  }
});

onBeforeUnmount(() => {
  console.log("onBeforeUnmount", isVisiblePopover.value);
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
.tag-option{
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 5px 0;
    cursor: pointer;
}

</style>

<style>
.edit-label-popover{
    z-index: 3100!important; 
}
</style>