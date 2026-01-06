<script setup>
import { ref, computed, nextTick } from "vue";
import { getState, getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
import CommonAvatarImage from "./commonAvatarImage.vue"
import authBadge from "./authBadge.vue"
import {MESSAGE_TYPE} from "../constants/index";
import { messageIdGenerator } from "@/common/utils/encrypt";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;
const searkey = ref(""); // 搜索
const selectList = ref([]); // 选中的好友列表
const friendList = ref([]); // 好友列表
const loading = ref(false);
const inviteMessage = ref(""); // 邀请留言
const inviteConfirmEnabled = ref(""); // 群聊邀请确认是否开启
const isCurrentUserGroupMaster = ref(false); // 当前用户是否为群主
const isCurrentUserDeputyGroupMaster = ref(false); // 当前用户是否为副群主
// 最小改动：请求序号 + 群ID 校验，避免其他群回包污染
let reqSeq = 0;
// 服务端就绪门控：至少有一次当前群的有效回包才允许显示留言框
const inviteReadyFromServer = ref(false);

// 计算属性：确保权限状态的稳定性
const shouldShowMessageInput = computed(() => {
  const showInput = inviteReadyFromServer.value &&
                   inviteConfirmEnabled.value && 
                   props.thirdType === 1 && 
                   props.addFrientType === 0 && 
                   !isCurrentUserGroupMaster.value && 
                   !isCurrentUserDeputyGroupMaster.value;
  return showInput;
});
import { getGroupList } from "@/common/utils/init";
import { updateSessionobj } from "@/common/utils/ipcRendererEvents.js";
import {setOrUpdateGroupUserAll} from "@/common/utils/ipcRender/ipcRenderGroupUser";
import { createMessage } from "@/common/plugins/globalMessage";
// 获取好友列表
const initFriendList = async () => {
  try {
    // 并行加载数据，减少等待时间
    const [fiendListObj, userInfo] = await Promise.all([
      window.api.getFriendListOriginal(),
      getUserInfo()
    ]);
    

    
      // 判断当前用户是否是群主 - 从filteredList中查找当前用户的isGroupMaster字段
  const currentUserInGroup = props.filteredList.find(e => e.userId === userInfo.id);
  

  
  // 设置权限状态，添加类型转换确保是布尔值
  isCurrentUserGroupMaster.value = Boolean(currentUserInGroup?.isGroupMaster === 1);
  isCurrentUserDeputyGroupMaster.value = Boolean(currentUserInGroup?.isDeputyGroupMaster === 1);
  // 标记角色信息已就绪
  // roleReady.value = true; // 移除旧的 roleReady
  

    
    // 获取群聊邀请确认状态 - 异步获取，不阻塞主流程
    if (props.thirdType == 1 && props.addFrientType == 0) {
      // 使用 Promise.resolve().then() 异步获取，不阻塞主流程
      // 重置门控，等待一次当前群有效回包
      inviteReadyFromServer.value = false;
      Promise.resolve().then(async () => {
        try {
          // 记录请求序号与目标群ID
          const targetGroupId = props.nowSession.thirdID;
          const myReq = ++reqSeq;
          const groupData = await useAsyncData("getGroupInfo", {
            userId: userInfo.id,
            groupId: targetGroupId,
          });
          // 回包校验：仅处理最新请求，且群ID一致，且回包群ID匹配
          if (myReq !== reqSeq) return;
          if (targetGroupId !== props.nowSession.thirdID) return;
          const respGroupId = groupData?.content?.groupInfo?.id ?? groupData?.content?.groupInfo?.groupId;
          if (respGroupId !== targetGroupId) return;
          if (groupData?.resultCode == 200) {
            // 从返回数据中获取groupUserReport状态
            const groupUserReport = groupData.content?.groupInfo?.groupUserReport;
            inviteConfirmEnabled.value = groupUserReport === true;
            // 以服务端为准校准角色
            const serverUserList = groupData.content?.groupInfo?.userList || [];
            const meOnServer = serverUserList.find((u) => u.userId === userInfo.id);
            if (meOnServer) {
              isCurrentUserDeputyGroupMaster.value = meOnServer.isDeputyGroupMaster == 1;
            }
            if (groupData.content?.groupInfo?.groupUserId) {
              isCurrentUserGroupMaster.value = groupData.content.groupInfo.groupUserId === userInfo.id;
            }
          }
          // 通过一次有效回包后允许显示
          inviteReadyFromServer.value = true;
        } catch (error) {
          console.error('获取群聊邀请确认状态失败:', error);
          // 失败也抬起门控，但不开启留言框
          inviteConfirmEnabled.value = false;
          inviteReadyFromServer.value = true;
        }
      });
    } else {
      // 非群聊添加成员场景，直接标记就绪，避免阻塞 UI
      // inviteReady.value = true; // 移除旧的 inviteReady
    }

  if (fiendListObj && fiendListObj.length > 0) {
    // 群聊添加成员
    if (props.thirdType == 1 && props.addFrientType == 0) {
      const mutualFriendIds = new Set(
        props.mutualFriend.map((mutualFriendItem) => mutualFriendItem.userId)
      );
      fiendListObj.forEach((ele) => {
        ele.data = ele.data.map((item) => {
          // 如果我是群主，只禁用已在群里的人
          if (isCurrentUserGroupMaster.value) {
            return {
              ...item,
              checkBox: mutualFriendIds.has(item.userId),
              disAble: mutualFriendIds.has(item.userId),
            };
          }
          // 如果我是管理员，禁用所有管理员和已在群里的人
          if (isCurrentUserDeputyGroupMaster.value) {
            return {
              ...item,
              checkBox: mutualFriendIds.has(item.userId),
              disAble: mutualFriendIds.has(item.userId) || item.isDeputyGroupMaster,
            };
          }
          // 普通成员，只禁用已在群里的人
          return {
            ...item,
            checkBox: mutualFriendIds.has(item.userId),
            disAble: mutualFriendIds.has(item.userId),
          };
        });
      });
    } else if (props.addFrientType == 1) { // 踢人逻辑
      // 群主踢人：所有人都可踢（不禁用）
      // 管理员踢人：管理员、群主和自己直接过滤掉
      const userInfo = await getUserInfo();
      // 使用已经设置的权限变量
      let filtereduserID = props.filteredList.filter(
        (e) => e.userId !== userInfo.id
      ); // 过滤掉本人
      if (isCurrentUserDeputyGroupMaster.value) {
        // 管理员不能踢管理员和群主
        filtereduserID = filtereduserID.filter(item => !item.isDeputyGroupMaster && !item.isGroupMaster);
      }
      friendList.value = filtereduserID.map((item) => ({
        data: [item],
      }));
    } else {
      // 私聊创建群聊
      fiendListObj.forEach((ele) => {
        ele.data.forEach((res) => {
          if (res.userId == props.nowSession.thirdID) {
            res.checkBox = true;
            res.disAble = true;
          }
        });
      });
      friendList.value = fiendListObj;
    }
    // 如果是添加或者创建
    if (props.addFrientType == 0) {
      friendList.value = fiendListObj;
    }
  }
  

  
  } catch (error) {
    console.error('❌ 初始化好友列表失败:', error);
  }
};

const props = defineProps({
  addFriendShow: {
    type: Boolean,
    default: false,
  },
  mutualFriend: {
    type: Array,
  },
  thirdType: {
    type: Number,
  },
  nowSession: {
    type: Object,
  },
  addFrientType: {
    type: Number,
  },
  filteredList: {
    type: Array,
  },
});
const emit = defineEmits(["update:modelValue", "getList"]);

// 监听props变化，初始化好友列表
import { watch } from 'vue';
watch(() => [props.thirdType, props.addFrientType, props.nowSession, props.filteredList], () => {
  if (props.thirdType !== undefined && props.addFrientType !== undefined && props.nowSession && props.filteredList) {
    // 重置就绪态与请求序号，避免使用上一次的状态
    // roleReady.value = false; // 移除旧的 roleReady
    // inviteReady.value = false; // 移除旧的 inviteReady
    // groupInfoRequestId++; // 移除旧的 groupInfoRequestId
    initFriendList();
  }
}, { immediate: true });

// 监听对话框显示状态，提前预加载通讯录数据
watch(() => props.addFriendShow, (newVal, oldVal) => {
  if (newVal && !oldVal) {
        // 对话框刚打开时，立即开始加载通讯录数据
    if (props.thirdType !== undefined && props.addFrientType !== undefined && props.nowSession && props.filteredList) {
      // 使用 nextTick 确保在下一个 tick 执行，避免阻塞 UI
      nextTick(() => {
        // 打开时同样重置就绪态，确保显示判断基于新一轮数据
        // roleReady.value = false; // 移除旧的 roleReady
        // inviteReady.value = false; // 移除旧的 inviteReady
        // groupInfoRequestId++; // 移除旧的 groupInfoRequestId
        initFriendList();
      });
    }
  }
});

const cancle = async () => {
  // 清空留言
  inviteMessage.value = "";
  emit("update:addFriendShow", false);
};
// 点击复选框
function checkChange(val, i) {
  if (val.checkBox) {
    selectList.value.push(val);
  } else {
    selectList.value.forEach((ele, index) => {
      if (val.userId && val.userId == ele.userId) {
        selectList.value.splice(index, 1);
      }
    });
  }
}
// 点击删除左侧取消选中并且右边删除
function deleSelectFriend(data, i) {
  // 提取 friendList 的数据
  const friends = friendList.value;
  // 遍历每个 friendList 项
  friends.forEach((ele) => {
    // 查找匹配的用户
    const matchedFriend = ele.data.find(
      (res) => data.checkBox && data.userId === res.userId
    );
    // 如果找到了匹配的用户
    if (matchedFriend) {
      matchedFriend.checkBox = false; // 取消选中
    }
  });
  // 更新 selectList，移除对应的项
  selectList.value = selectList.value.filter((_, index) => index !== i);
}
// 过滤好友列表
const filteredList = computed(() => {
  // 确保 searkey 已定义并且是字符串
  const searchKeyLower = (searkey.value || "").toLowerCase(); // 将搜索关键字转换为小写
  const filterData = (data) => {
    return data
      .map((ele) => {
        // 从 selectList 中获取当前选中状态
        const isSelected = selectList.value.some(
          (selected) => selected.userId === ele.userId
        );
        // 返回新对象确保不修改原始数据
        return {
          ...ele,
          checkBox: ele.checkBox || isSelected // 优先使用初始化状态
        };
      })
      .filter((item) => {
        if (searchKeyLower === "") return true;
        const markName = (item.markName || "").toLowerCase();
        const userMarkName = (item.userMarkName || "").toLowerCase();
        const userNick = (item.userNick || "").toLowerCase();
        const userName = (item.userName || "").toLowerCase();
        return (
          markName.includes(searchKeyLower) ||
          userMarkName.includes(searchKeyLower) ||
          userNick.includes(searchKeyLower) ||
          userName.includes(searchKeyLower)
        );
      });
  };
  return friendList.value
    .map((item) => {
      const filteredData = filterData(item.data); // 过滤每个 item.data 中的元素
      return {
        ...item,
        data: filteredData, // 更新 data 为过滤后的结果
      };
    })
    .filter((item) => item.data.length > 0); // 只保留有匹配数据的项
});
const selectListCopy = ref([]); // 拷贝一份选中列表
// 添加群成员
const submit = async () => {
  let isCreateGroup = false;
  loading.value = true;
  
  // 验证留言长度
  if (inviteConfirmEnabled.value && inviteMessage.value.length > 200) {
    createMessage(getI18nPath('inviteMessageTooLong'))
    loading.value = false;
    return;
  }
  
  const userInfo = await getUserInfo();
  const data = {
    userId: userInfo.id,
    groupId: props.nowSession.thirdID,
    userList: selectList.value.map((item) => item.userId),
    kickedUserIdList: selectList.value.map((item) => item.userId),
  };
  //   判断是删除还是添加
  if (props.addFrientType == 1) {
    // 管理员踢人
    delete data.userList;
    try {
      const respones = await useAsyncData("kickOutGroupUser", data);
      if (respones.resultCode == 200) {
        updateSessionobj(props.nowSession);
        const time = Date.now();
        ipcRenderer.send("kickOutGroupUser",{
          "sendUserId": userInfo.id,
          "messageType": MESSAGE_TYPE.INFORMEXITGROUP,
          "messageBody": {
            "outGroupMessage": {
              "userIDs": selectList.value.map((item) => item.userId).toString(),
              "type": 0,
              "userNicks": selectList.value.map((item) => item.userNick).toString()
            },
            "msgTime": time,
            "clientMessageId": messageIdGenerator()
          },
          "groupId": props.nowSession.thirdID,
          "chartType": 1,
          "msgTime": time,
          "objectType": 1,
          "timestamp": time
        })
      }
      loading.value = false;
    } catch {
      loading.value = false;
    }
  } else {
    // 如果是添加的话 判断当前是群聊还是私聊 如果是群聊直接添加 如果是私聊的话创建群聊
    if (props.thirdType == 1) {
      delete data.kickedUserIdList;
      // 如果群聊邀请确认开启，添加留言参数
      if (inviteConfirmEnabled.value) {
        data.invitationReason = inviteMessage.value;
        // 打印权限和留言框状态;
      } else {
        // 打印权限和留言框状态;
      }
      try {
        const respones = await useAsyncData("addUser", data);
        if (respones.resultCode == 200) {
          if (inviteConfirmEnabled.value && !isCurrentUserGroupMaster.value && !isCurrentUserDeputyGroupMaster.value) {
            // 开启邀请确认且当前用户为普通成员：在聊天区插入一条本地系统消息（仅本地提示等待确认）
            const time = Date.now();
            try {
              ipcRenderer.send("inviteUserIntoGroup", {
                sendUserId: userInfo.id,
                messageType: MESSAGE_TYPE.INTOGROUP,
                messageBody: {
                  msgTime: time
                },
                groupId: props.nowSession.thirdID,
                chartType: 1,
                msgTime: time,
                objectType: 1
              });
            } catch (e) {}
                  } else {
          const time = Date.now();
          ipcRenderer.send("inviteUserIntoGroup",{
            "sendUserId": userInfo.id,
            "messageType": MESSAGE_TYPE.ADDGROUP,
            "messageBody": {
              "msgTime": time,
              "joinGroupMessage": {
                "beInviteUser": selectList.value.map((item) => {
                  return {
                    userId: item.userId,
                    userGroupNick: item.userNick,
                  }
                }),
                "inviteUser": {
                  "userId": userInfo.id,
                  "userGroupNick": userInfo.userNick
                }
              },
              "clientMessageId": messageIdGenerator()
            },
            "groupId": props.nowSession.thirdID,
            "chartType": 1,
            "msgTime": time,
            "objectType": 1
          })
        }
        }
        const groupData = await useAsyncData("getGroupInfo", {
          userId:userInfo.id,
          groupId:props.nowSession.thirdID,
        })
        setOrUpdateGroupUserAll({
            groupInfo: groupData.content.groupInfo,
            thirdID: props.nowSession.thirdID,
        })
        loading.value = false;
        // 移除原先无条件发送 ADDGROUP 的逻辑
        // const time = Date.now();
        // ipcRenderer.send("inviteUserIntoGroup",{ ... })
      } catch(e) {
        console.log(e);
        loading.value = false;
      }
    } else {
      selectListCopy.value = JSON.parse(JSON.stringify(selectList.value)); // 深拷贝 push当前私聊人时禁止选中的数组里赠一加一条当前私聊人
      // selectListCopy.value.unshift(props.nowSession); //当前私聊的人
       await useAsyncData("userUserInfo", {
          userId: props.nowSession.thirdID,
        }).then(res=>{
          selectListCopy.value.unshift(res.content.data)
        })
      const obj = {
        groupUserId: userInfo.id, // 群主id
        groupManage: 1, //1:公开群，0：私密群，2：匿名群，默认1
        groupName:
          userInfo.userNick +
          "、" +
          selectListCopy.value
            .map((item) =>item.userNick || props.nowSession.sessionName)
            .join("、"),
        userIdList: selectListCopy.value.map(
          (item) => item.thirdID || item.userId
        ),
      };
      try {
        const respones = await useAsyncData("create", obj);
        if (respones.resultCode == 200) {
          isCreateGroup = true;
          await sendMsg(respones.content.groupInfo);
          loading.value = false;
          emit('changeNewSession',respones.content.groupInfo)
          
          // 在关闭窗口后显示成功提示
          setTimeout(() => {
            createMessage(getI18nPath('creatChatSuces'));
          }, 100); // 延迟100ms确保窗口已关闭
        }
      } catch (error) {
        console.log(error)
        createMessage(getI18nPath('creatChatFail'))
      }
    }
  }
  if(!isCreateGroup){
    const nowGroup = await window.api.getGroupByGroupId(props.nowSession.thirdID)
    chatStore.setNowGroup(nowGroup);
    emit("getList");
    
    // 在关闭窗口后显示成功提示
    setTimeout(() => {
      if (props.addFrientType == 1) {
        // 踢人成功
        createMessage(getI18nPath('deleteUserSuces'));
      } else if (props.thirdType == 1) {
        // 添加群成员成功
        createMessage(getI18nPath('addUserSuces'));
      }
    }, 100); // 延迟100ms确保窗口已关闭
  }
  cancle();

};

const sendMsg = async (obj) => {
  const thirdID = obj.id;
  const sessionItem = {
    thirdID: thirdID,
    thirdType: 1,
    sessionPic: obj.groupHeadUrl,
    sessionName: obj.groupName,
    sessionContent: "",
    sessionTime: new Date().getTime(),
    unreadNum: 0,
    show: 0,
  };
  chatStore.setNavInd(1);

  await ipcRenderer.invoke("syncInsertOrReplaceSessionToTable", sessionItem); 
  await getGroupList();
  const nowGroup = await window.api.getGroupByGroupId(thirdID)
  chatStore.setNowGroup(nowGroup);
};
// 使用分页加载替代虚拟滚动，避免抖动问题
const virtualScrollContainer = ref(null);
const pageSize = 50; // 每页显示数量
const currentPage = ref(1);
const isLoadingMore = ref(false);
const totalItems = ref(0);

// 计算总项目数
const calculateTotalItems = () => {
  let total = 0;
  filteredList.value.forEach(item => {
    total += item.data.length;
  });
  totalItems.value = total;
};

// 分页加载数据
const paginatedFilteredList = computed(() => {
  const list = filteredList.value;
  const result = [];
  let itemsToShow = pageSize * currentPage.value;
  let count = 0;
  
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    // 计算这个分组应该显示多少项
    const itemsToTake = Math.min(item.data.length, itemsToShow - count);
    
    if (itemsToTake <= 0) break;
    
    const slicedData = item.data.slice(0, itemsToTake);
    result.push({
      ...item,
      data: slicedData
    });
    
    count += slicedData.length;
    if (count >= itemsToShow) break;
  }
  
  return result;
});

// 处理滚动事件 - 实现滚动到底部加载更多
const handleScroll = () => {
  if (!virtualScrollContainer.value || isLoadingMore.value) return;
  
  const { scrollTop, scrollHeight, clientHeight } = virtualScrollContainer.value;
  // 当滚动到距离底部50px时加载更多
  if (scrollHeight - scrollTop - clientHeight < 50) {
    loadMoreItems();
  }
};

// 加载更多项目
const loadMoreItems = async () => {
  if (isLoadingMore.value) return;
  if (pageSize * currentPage.value >= totalItems.value) return;
  
  isLoadingMore.value = true;
  
  // 模拟异步加载，实际上是同步的
  await nextTick();
  currentPage.value++;
  
  isLoadingMore.value = false;
};

// 重置分页状态
const resetPagination = () => {
  currentPage.value = 1;
  if (virtualScrollContainer.value) {
    virtualScrollContainer.value.scrollTop = 0;
  }
};

// 监听搜索关键词变化，重置分页
watch(searkey, () => {
  resetPagination();
});

// 监听filteredList变化，重新计算总项目数
watch(filteredList, () => {
  calculateTotalItems();
}, { deep: true });

// 组件挂载后添加滚动事件监听和计算总项目数
import { onMounted, onBeforeUnmount } from 'vue';
onMounted(() => {
  calculateTotalItems();
  if (virtualScrollContainer.value) {
    virtualScrollContainer.value.addEventListener('scroll', handleScroll);
  }
});

// 组件卸载前移除滚动事件监听
onBeforeUnmount(() => {
  if (virtualScrollContainer.value) {
    virtualScrollContainer.value.removeEventListener('scroll', handleScroll);
  }
});
</script>
<template>
  <div class="friendBox createFriend">
    <el-dialog
      :model-value="addFriendShow"
      width="600px"
      center
      style="border-radius: 15px"
      :show-close="false"
      :close-on-click-modal="false"
      @close="cancle"
    >
      <div class="content" :class="{ 'content-disabled': loading }">
        <div class="contentFrientList">
          <el-input v-model="searkey" :placeholder="getI18nPath('search')">
            <template #prefix>
              <el-icon class="search-icon">
                <Search />
              </el-icon>
            </template>
          </el-input>
          <div class="frientListArr" ref="virtualScrollContainer" @scroll="handleScroll">
            <div class="contentList" v-for="(item, index) in paginatedFilteredList" :key="index">
                  <div
                    v-for="(data, i) in item.data"
                    :key="i"
                    class="contentListItem"
                    @click="data.disAble ? null : (data.checkBox = !data.checkBox, checkChange(data, i))"
                  >
                <div class="checkBox">
                  <el-checkbox
                    v-model="data.checkBox"
                    size="default"
                    @change="checkChange(data, i)"
                    :disabled="data.disAble"
                    @click.stop
                  >
                    <div class="header-box">
                      <CommonAvatarImage
                        class="header"
                        :url="data.userHeadUrl"
                        :name="`user-${data.userId}`"
                        style="width: 100%; height: 100%;border-radius: 12px;"
                      />
                    </div>
                    <authBadge 
                      :nickname="data.markName || data.userMarkName || data.userNick"
                      :user-id="data.userId"
                      type="user"
                    />
                  </el-checkbox>
                    </div>
                  </div>
                </div>
          </div>
        </div>
        <div class="selectFriient">
          <div class="selectTitle">{{ getI18nPath('choseFriend') }}</div>
          <div class="frientListArr">
            <div
              v-for="(data, i) in selectList"
              :key="i"
              class="contentListItem"
            >
              <div class="header-box">
                <CommonAvatarImage
                  class="header"
                  :url="data.userHeadUrl"
                  :name="`user-${data.userId}`"
                  style="width: 100%; height: 100%"
                />
              </div>
              <authBadge 
                :nickname="data.markName || data.userMarkName || data.userNick"
                :user-id="data.userId"
                type="user"
              />
              <div class="deleicon" @click="deleSelectFriend(data, i)">
                <el-icon>
                  <CircleClose />
                </el-icon>
              </div>
            </div>
          </div>
          <!-- 群聊邀请确认开启时显示留言输入框 -->
          <div v-if="shouldShowMessageInput" class="messageInput">
            <el-input
              v-model="inviteMessage"
              :placeholder="getI18nPath('inputMessage')"
              style="border-radius: 32px"
            >
            </el-input>
          </div>
          <span slot="footer" class="dialog-footer">
            <el-button @click="cancle" :disabled="loading" class="cancel-btn">{{ getI18nPath('cancel') }}</el-button>
            <el-button
              type="primary"
              @click="submit"
              :disabled="selectList.length == 0 || loading"
              :loading="loading"
              >{{ getI18nPath('confirm') }}</el-button>
          </span>
        </div>
      </div>
    </el-dialog>
  </div>
</template>
<style scoped lang="less">
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
.friendBox {
  border-radius: 12px;
}

.markNameClass {
  color: #000;
  padding-bottom: 2px;
}

.mt-10 {
  margin-bottom: 20px;
}

.content {
  display: flex;
  height: 500px;
}

.content-disabled {
  pointer-events: none;
  opacity: 0.6;
}

.contentFrientList {
  width: 45%;
  flex-grow: 0;
  flex-shrink: 0;
  padding-right: 24px;
  display: flex;
  flex-direction: column;
  padding: 30px 15px 30px 15px;
}

.contentFrientMsg {
  padding: 0 54px;
  border-left: #ffffff 1px solid;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.el-button {
  width: 95%;
}

.contentList {
  img {
    width: 30px;
    height: 30px;
    border-radius: 20px;
  }
}

.contentCheckbox {
  width: 32px;
  height: 32px;
}

.header-box {
  width: 36px;
  height: 36px;
  margin-right: 4px;
}

.header {
  border-radius: 12px;
  margin-bottom: 12px;
}

.contentListItem {
  display: flex;
  align-items: center;
  max-width: 100%;
  overflow: hidden;
  padding: 8px 12px;
  border-radius: 8px;
  transition: background-color 0.2s ease;
  cursor: pointer;

  &:hover {
    background-color: #eaeaea;
  }

  span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: inline-block;
    max-width: 165px;
    flex: 1;
    margin-left: 10px;
    color: #000;
  }

  // authBadge 组件样式
  :deep(.auth-container) {
    max-width: 165px;
    margin-left: 5px;
    display: inline-flex !important;
    width: auto !important;
    
    .nickname {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

.checkBox {
  margin-right: 10px;
  display: flex;
  padding: 2px 0;
  width: 100%;
}

.frientListArr {
  flex: 1;
  overflow-x: hidden;
  overflow-y: auto;
}

.selectFriient {
  flex: 1;
  width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  padding: 30px 20px 20px 20px;
  border-radius: 0px 12px 12px 0;

  .selectTitle {
    padding-bottom: 20px;
    color: #000;
  }

  .frientListArr {
    height: 150px;
    overflow-x: hidden;
    overflow-y: auto;
  }
  
  .header {
    border-radius: 12px;
  }

  .deleicon {
    margin-left: auto;
    cursor: pointer;
    color: #909399;
    padding: 4px;
    border-radius: 50%;
    transition: background-color 0.1s;
    
    &:hover {
      background-color: rgba(0, 0, 0, 0.1);
      color: #F56C6C;
    }
  }

  .messageInput {
    padding: 10px 0;
    margin-top: 10px;
  }
}

:deep(.el-checkbox__label) {
  display: flex !important;
  align-items: center !important;
  width: 100% !important;
}

:deep(.el-checkbox__inner) {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important; /* 设置为圆形 */
  border: 1px solid #666;
}

/* 禁用状态的复选框样式 */
:deep(.el-checkbox.is-disabled .el-checkbox__inner) {
  background-color: #409EFF !important; /* 纯蓝色背景 */
  border-color: #409EFF !important;
  color: #fff !important;
  opacity: 0.6 !important; /* 降低透明度，显示禁用状态 */
}

:deep(.el-checkbox.is-disabled .el-checkbox__inner::after) {
  border-color: #fff !important; /* 勾选标记为白色 */
}

/* 禁用状态的标签文字样式 */
:deep(.el-checkbox.is-disabled .el-checkbox__label) {
  color: #999 !important; /* 禁用状态的文字颜色变灰 */
  cursor: not-allowed !important; /* 鼠标悬停显示禁用光标 */
}
</style>

<style>
.createFriend .el-dialog {
  background-color: #f7f7f7;
  padding: 0;
}

.contentFrientList .el-input {
  background-color: #eaeaea;
  margin-bottom: 12px;
}

.header-box .el-image {
  border-radius: 20px;
  object-fit: cover;
}

.createFriend .el-loading-mask {
  background-color: #f7f7f7 !important;
  border-radius: 12px 12px 0 0;
}

.createFriend .el-dialog__header {
  padding: 0 !important;
  margin: 0 !important;
}

.createFriend {
  --el-dialog-bg-color: #f7f7f7 !important;
}

.createFriend :deep(.el-dialog) {
  background: #c8c8c8 !important;
  padding: 0;
}

.createFriend :deep(.el-dialog__header) {
  padding: 0 !important;
  margin: 0 !important;
}

:deep(.el-input__wrapper) {
  border-radius: 15px !important;
}

/* 强制设置 dialog header 的 padding */
.createFriend .el-dialog .el-dialog__header {
  padding: 0 !important;
  margin: 0 !important;
}

/* 搜索图标样式 */
.search-icon {
  color: #909399;
  font-size: 16px;
}
</style>