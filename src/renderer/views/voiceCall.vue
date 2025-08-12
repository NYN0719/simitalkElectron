<template>
    <div class="container">
        <div class="bg">
            <img
                :src="userAvatar"
                class="bg-image"
                alt=""
                draggable="false"
            />
        </div>
        <div class="content">
            <div class="userInfo">
                <img
                    :src="userAvatar"
                    class="avatar-image"
                    alt=""
                    draggable="false"
                    @error="handleImageError"
                />
                <div>用户昵称</div>
                <div>等待接受邀请</div>
            </div>
            <div class="controls">
                <div>
                    <div class="icon"></div>
                    <div class="text">麦克风已开</div>
                </div>
                <div>
                    <div class="icon red"></div>
                    <div class="text">取消</div>
                </div>
                <div>
                    <div class="icon"></div>
                    <div class="text">扬声器</div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from "vue-router";
import {createAgoraRtcEngine} from "agora-electron-sdk";

const route = useRoute();
const thirdID = route.query.thirdID || 0;
const userAvatar = ref("");

const path = api.getAvatarPath(`user-${thirdID}`, '');
userAvatar.value = `file://${path}`;


let rtcEngine;
let localVideoContainer;
let remoteVideoContainer;
// 填入你的 App ID
const APPID = "<-- Insert App Id -->";
// 填入你的临时 Token
let token = "<-- Insert Token -->";
// 填入生成 Token 时使用的频道名
const channel = "<-- Insert Channel Name -->";
// 用户 ID，并确保其在频道内的唯一性
let uid = 123;

const EventHandles = {
    // 监听本地用户加入频道事件
    onJoinChannelSuccess: ({ channelId, localUid }, elapsed) => {
        console.log('成功加入频道：' + channelId);
    },

    // 监听远端用户加入频道事件
    onUserJoined: ({ channelId, localUid }, remoteUid, elapsed) => {
        console.log('远端用户 ' + remoteUid + ' 已加入');
    },
    
        // 监听用户离开频道事件
    onUserOffline: ( { channelId, localUid }, remoteUid, reason ) => {
        console.log('远端用户 ' + remoteUid + ' 已离开频道');
    },
};

onMounted(() => {
    const os = require("os");
    const path = require("path");

    localVideoContainer = document.getElementById("join-channel-local-video");
    remoteVideoContainer = document.getElementById("join-channel-remote-video");
    const sdkLogPath = path.resolve(os.homedir(), "./test.log");

    // 创建 RtcEngine 实例
    rtcEngine = createAgoraRtcEngine();

    // 初始化 RtcEngine 实例
    rtcEngine.initialize({
        appId: APPID,
        logConfig: { filePath: sdkLogPath }
    });

    // 注册事件回调
    rtcEngine.registerEventHandler(EventHandles);

    // 使用临时 Token 加入频道
    rtcEngine.joinChannel(token, channel, uid, {
        // 设置频道场景为直播场景
        channelProfile: ChannelProfileType.ChannelProfileLiveBroadcasting,
        // 设置用户角色为主播；如果要将用户角色设置为观众，保持默认值即可
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        // 发布麦克风采集的音频
        publishMicrophoneTrack: true,
        // 自动订阅所有音频流
        autoSubscribeAudio: true,
    });

});

</script>

<style scoped lang="less">
.container{
    width: 100vw;
    height: 100vh;
    app-region: drag;
    position: relative;
}
.bg{
    img{
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
}
.content{
    background: rgba(0,0,0,0.4);
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    backdrop-filter: blur(40px);
}
.userInfo{
    flex: 1;
    position: absolute;
    top:100px;
    left:50%;
    transform: translateX(-50%);
    color: #FFF;
    font-size: 14px;
    text-align: center;
    gap:10px;
    display: flex;
    flex-flow: column;
    img{
        width: 100px;
        height: 100px;
    }
}
.controls{
    display: flex;
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    color: #FFF;
    font-size: 12px;
    text-align: center;
    app-region: no-drag;
    &>div{
        width: 100px;
        display: flex;
        flex-flow: column;
        align-items: center;
        gap: 5px;
    }
    .icon{
        width: 40px;
        height: 40px;
        background: #FFF;
        border-radius: 50%;
        &.red{
            background: red;
        }
    }
}
</style>