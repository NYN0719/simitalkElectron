<script setup>
import { computed, onMounted, ref, onUnmounted } from "vue";
import { Search, ArrowDown } from "@element-plus/icons-vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useAsyncData } from "@/api";
const emit = defineEmits(['refresh'])
const props = defineProps({
  communityId: {
    type: [String, Number],
    default: null,
  },
});

const searchKeyword = ref("");
const selectedFilter = ref("all");

const allMembers = ref([]);
const totalMembers = ref(0);
const currentPage = ref(1);
const pageSize = ref(10);

const pageSizeOptions = [10, 20, 30, 50];

const filterOptions = [
  { label: "全部成员", value: "all" },
  { label: "拉黑", value: "blacklist" },
  { label: "大V", value: "vip" },
  { label: "管理员", value: "admin" },
];

const baseActionOptions = [{ label: "删除", value: "delete" }];

const getActionOptions = (row) => {
  const blacklistAction = row?.isBlack
    ? { label: "移出黑名单", value: "removeBlacklist" }
    : { label: "拉黑", value: "addBlacklist" };
  const bigVAction = row?.label
    ? { label: "移出大V", value: "removeBigV" }
    : { label: "设置大V", value: "setBigV" };
  const adminAction = row?.isDeputyMaster
    ? { label: "取消管理员", value: "cancelAdmin" }
    : { label: "升级为管理员", value: "upgradeAdmin" };
  return [blacklistAction, ...baseActionOptions, bigVAction, adminAction];
};

const paginatedMembers = computed(() => allMembers.value);

const handleFilterChange = (value) => {
  selectedFilter.value = value;
  currentPage.value = 1;
  getMemberList();
};

const handleAction = (action, member) => {
  switch (action) {
    case "addBlacklist":
      handleBlacklistAction(member, true);
      break;
    case "removeBlacklist":
      handleBlacklistAction(member, false);
      break;
    case "delete":
      handleDeleteMember(member);
      break;
    case "setBigV":
      handleBigVAction(member, true);
      break;
    case "removeBigV":
      handleBigVAction(member, false);
      break;
    case "upgradeAdmin":
      handleAdminAction(member, 1);
      break;
    case "cancelAdmin":
      handleAdminAction(member, 0);
      break;
  }
};

const getRoleLabel = (row) => {
  const { isDeputyMaster } = row;
  return isDeputyMaster ? "管理员" : "成员";
};

const handlePageChange = (page) => {
  currentPage.value = page;
  getMemberList();
};

const handlePageSizeChange = (size) => {
  pageSize.value = size;
  currentPage.value = 1;
  getMemberList();
};

const handleAdminAction = async (member, isDeputyMaster) => {
  const targetUserId = member?.userId;
  const isGrant = isDeputyMaster === 1;
  const actionLabel = isGrant ? "升级为管理员" : "取消管理员";
  try {
    await ElMessageBox.confirm(`确定要${actionLabel}吗？`, "提示", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    });

    const { data } = await useAsyncData("updateUserPermission", {
      communityId: props.communityId,
      userId: targetUserId,
      isDeputyMaster,
    });

    if (data.resultCode === "200") {
      ElMessage.success(isGrant ? "已升级为管理员" : "已取消管理员");
      await getMemberList();
    } else {
      throw new Error(data.resultMessage || data.resultMsg || "操作失败");
    }
  } catch (error) {
    if (error === "cancel" || error === "close") {
      return;
    }
    ElMessage.error(error?.message || "操作失败，请稍后重试");
  }
};

const handleDeleteMember = async (member) => {
  const targetUserId = member?.userId;
  if (!targetUserId) {
    ElMessage.error("缺少用户信息，无法执行操作");
    return;
  }

  try {
    window.api.reportWindow({
      isDeleteCommunityUser: true,
      onlyReponseData: true,
      callback: async (res) => {
        const params = {
          communityId: props.communityId,
          reasonId: res.reasonId,
          extendReason: res.extendReason,
          businessId: targetUserId,
        };
        if (res?.fileUrl?.length && Array.isArray(res.fileUrl)) {
          params.fileUrl = res.fileUrl.join(',');
        }
        const { data } = await useAsyncData('deleteCommunityUser', params);
        if (data.resultCode === "200") {
          ElMessage.success("已删除成员");
          await getMemberList();
          emit('refresh')
        }
      },
    });
  } catch (error) {
    if (error === "cancel" || error === "close") {
      return;
    }
    ElMessage.error(error?.message || "操作失败，请稍后重试");
  }
};

const handleBlacklistAction = async (member, isAdd) => {
  const targetUserId = member?.userId;
  if (!targetUserId) {
    ElMessage.error("缺少用户信息，无法执行操作");
    return;
  }

  try {
    const actionLabel = isAdd ? "拉黑" : "移出黑名单";
    const apiName = isAdd ? "addBlackList" : "removeBlackList";

    if (!isAdd) {
      await ElMessageBox.confirm(`确定要${actionLabel}该成员吗？`, "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      });
      const params = {
        communityId: props.communityId,
        blackUserId: targetUserId,
      };
      const { data } = await useAsyncData(apiName, params);
      if (data.resultCode === "200") {
        ElMessage.success(isAdd ? "已拉黑" : "已移出黑名单");
        await getMemberList();
      }
    } else {
      window.api.reportWindow({
        isBlack: true,
        onlyReponseData: true,
        callback: async (res) => {
          const params = {
            communityId: props.communityId,
            reasonId: res.reasonId,
            extendReason: res.extendReason,
            blackUserId: targetUserId,
          };
          if (res?.fileUrl?.length && Array.isArray(res.fileUrl)) {
            params.fileUrl = res.fileUrl.join(',');
          }
          const { data } = await useAsyncData(apiName, params);
          if (data.resultCode === "200") {
            ElMessage.success("已拉黑");
            await getMemberList();
          }
        },
      });
    }
  } catch (error) {
    if (error === "cancel" || error === "close") {
      return;
    }
    ElMessage.error(error?.message || "操作失败，请稍后重试");
  }
};

const handleBigVAction = async (member, isSet) => {
  const targetUserId = member?.userId;
  if (!targetUserId) {
    ElMessage.error("缺少用户信息，无法执行操作");
    return;
  }

  try {
    const actionLabel = isSet ? "设置大V" : "移出大V";
    await ElMessageBox.confirm(`确定要${actionLabel}吗？`, "提示", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    });

    const apiName = isSet ? "addCommunityBigV" : "removeCommunityBigV";
    const params = {
      communityId: props.communityId,
    };
    if (isSet) {
      params.userIdList = [targetUserId];
    } else {
      params.userId = targetUserId;
    }
    const { data } = await useAsyncData(apiName, params);

    if (data.resultCode === "200") {
      ElMessage.success(isSet ? "已设置为大V" : "已移出大V");
      await getMemberList();
    } else {
      throw new Error(data.resultMessage || data.resultMsg || "操作失败");
    }
  } catch (error) {
    if (error === "cancel" || error === "close") {
      return;
    }
    ElMessage.error(error?.message || "操作失败，请稍后重试");
  }
};

const filterTypeMap = {
  all: 4,
  vip: 1,
  admin: 2,
  blacklist: 3,
};

const getMemberList = async () => {
  if (!props.communityId) {
    return;
  }

  const params = {
    id: props.communityId,
    pageNum: currentPage.value,
    pageSize: pageSize.value,
    type: filterTypeMap[selectedFilter.value] || 4,
  };

  const keyword = searchKeyword.value.trim();
  if (keyword) {
    params.content = keyword;
  }

  try {
    const { data } = await useAsyncData("getCommunityUserListAll", params);
    if (data.resultCode === "200") {
      const list = data.content?.list || data.content?.data?.list || [];
      const total = data.content?.total || data.content?.data?.total || 0;
      allMembers.value = Array.isArray(list) ? list : [];
      totalMembers.value = Number(total) || 0;
    }
  } catch (error) {
    console.error("Failed to fetch member list", error);
  }
};
const handlTableHight = () => {
  tableHight.value = window.innerHeight - 250 + "px";
};
const getMemberListSearch = () => {
  currentPage.value = 1;
  getMemberList();
};
const tableHight = ref("300px");
onMounted(() => {
  getMemberList();
  handlTableHight();
  window.addEventListener("resize", handlTableHight);
});
onUnmounted(() => {
  window.removeEventListener("resize", handlTableHight);
});
</script>

<template>
  <div class="member-list">
    <div class="member-list__header">
      <h2 class="member-list__title">全部成员</h2>
    </div>

    <div class="member-list__toolbar">
      <div class="toolbar__left">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索成员昵称"
          clearable
          class="search-input"
          @keyup.enter="getMemberListSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <div class="toolbar__right">
        <el-select
          v-model="selectedFilter"
          @change="handleFilterChange"
          placeholder="请选择"
          class="filter-select"
        >
          <el-option
            v-for="option in filterOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
      </div>
    </div>

    <div class="member-list__table">
      <el-table
        :data="paginatedMembers"
        style="width: 100%"
        :height="tableHight"
      >
        <el-table-column label="头像" width="80" align="center">
          <template #default="{ row }">
            <div class="avatar-cell">
              <common-img
               v-if="row.userHeadUrl"
                :img-url="row.userHeadUrl"
                class="member-avatar"
                
              />
              <el-avatar
                v-else
                :size="40"
                :style="{ backgroundColor: '#f0f2f7' }"
              >
                <span class="avatar-placeholder">{{
                  row.name?.charAt(0) || "U"
                }}</span>
              </el-avatar>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="昵称" prop="userNick" min-width="120" />

        <el-table-column label="ID" prop="id" min-width="150">
          <template #default="{ row }">
            <span class="member-id">{{ row.userId }}</span>
          </template>
        </el-table-column>

        <el-table-column label="角色" width="100" align="center">
          <template #default="{ row }">
            <span class="role-badge" :class="`role-badge--${row.role}`">
              {{ getRoleLabel(row) }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-dropdown @command="(cmd) => handleAction(cmd, row)">
              <span class="action-dropdown">
                管理
                <el-icon class="action-icon"><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-for="action in getActionOptions(row)"
                    :key="action.value"
                    :command="action.value"
                  >
                    {{ action.label }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>
      <div class="member-list__pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="pageSizeOptions"
          :total="totalMembers"
          layout="total, sizes, prev, pager, next"
          background
          @current-change="handlePageChange"
          @size-change="handlePageSizeChange"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.member-list {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.member-list__header {
  margin-bottom: 24px;
}

.member-list__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1b1d29;
}

.member-list__toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.toolbar__left {
  flex: 1;
  min-width: 200px;
}

.search-input {
  max-width: 400px;
}

.toolbar__right {
  flex-shrink: 0;
}

.filter-select {
  width: 200px;
}

.member-list__table {
  margin-top: 16px;
}

.member-list__pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.avatar-cell {
  display: flex;
  justify-content: center;
  align-items: center;
}

.member-avatar {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 50%;
}

.avatar-placeholder {
  font-size: 14px;
  color: #8a8fa3;
  font-weight: 500;
}

.member-id {
  font-family: "Monaco", "Menlo", "Ubuntu Mono", monospace;
  font-size: 13px;
  color: #5a5e7a;
}

.role-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.role-badge--admin {
  background: #e7f5e7;
  color: #52c41a;
}

.role-badge--vip {
  background: #fff7e6;
  color: #faad14;
}

.role-badge--member {
  background: #f0f2f7;
  color: #8a8fa3;
}

.role-badge--blacklist {
  background: #fff1f0;
  color: #ff4d4f;
}

.action-dropdown {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  cursor: pointer;
  font-size: 14px;
  color: #409eff;
  transition: color 0.2s;
}

.action-dropdown:hover {
  color: #66b1ff;
}

.action-icon {
  font-size: 12px;
}

:deep(.el-table) {
  border-radius: 8px;
  overflow: hidden;
}

:deep(.el-table th) {
  background: #f7f8fa;
  color: #1b1d29;
  font-weight: 500;
  border-bottom: 1px solid #e1e4ef;
}

:deep(.el-table td) {
  border-bottom: 1px solid #f0f2f7;
}

:deep(.el-table tr:hover > td) {
  background: #f7f8fa;
}

:deep(.el-dropdown-menu__item.is-active) {
  background: #ecf5ff;
  color: #409eff;
}
</style>
