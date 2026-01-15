<template>
    <div class="container">
        <div class="bg">
            <img
                :src="`file://${userAvatar}`"
                class="bg-image"
                alt=""
                draggable="false"
            />
        </div>
        <div class="dragArea"></div>
        <div class="content">
            <div class="userInfo">
                <CommonAvatarImage
                    :url="userAvatar"
                    :name="`user-${route.query.thirdID}`"
                    class="avatar-image"
                    alt=""
                    draggable="false"
                    @error="handleImageError"
                />
                <div>{{ friendName }}</div>
                <div v-if="!isAccept && isSelf">{{ getI18nPath('waitingForAnswer') }}</div>
                <div v-if="isAccept">{{ getI18nPath('onCall') }}</div>
                <div v-if="isAccept">{{ formatedTime }}</div>
            </div>
            <div class="controls">
                <div v-if="isSelf || isAccept" class="device-control">
                    <el-popover
                        placement="top-start"
                        :width="220"
                        trigger="hover"
                        popper-class="device-popover"
                        effect="light"
                        :disabled="microphoneDevices.length <= 1"
                    >
                        <template #reference>
                            <div class="control-item" @click="toggleMicrophoneMute">
                                <div :class="['icon']">
                                    <img :src="microphoneIcon">
                                </div>
                                <div :class="['text']">{{ isMicrophoneMuted ? getI18nPath('microphoneOff') : getI18nPath('microphoneOn') }}</div>
                            </div>
                        </template>
                        <div class="device-list">
                            <div class="device-list-header">{{ getI18nPath('selectMicrophoneDevice') }}</div>
                            <div
                                v-for="device in microphoneDevices"
                                :key="device.deviceId"
                                :class="['device-item', { active: currentMicrophoneId === device.deviceId }]"
                                @click="switchMicrophone(device.deviceId)"
                            >
                                {{ formatDeviceLabel(device.label) || `${getI18nPath('mic')} ${device.deviceId.slice(-4)}` }}
                            </div>
                            <div 
                                class="device-item microphone-toggle"
                                @click="toggleMicrophoneMute"
                            >
                                {{ isMicrophoneMuted ? getI18nPath('turnOnMicrophone') : getI18nPath('turnOffMicrophone') }}
                            </div>
                        </div>
                    </el-popover>
                </div>
                <div @click="cancelCall({force: true})">
                    <div class="icon">
                        <img :src="rejectIcon" >
                    </div>
                    <div class="text">{{isAccept || !isSelf ? getI18nPath('hangUp') : getI18nPath('cancel')}}</div>
                </div>
                <div @click="acceptCall" v-if="!isSelf && !isAccept">
                    <div class="icon">
                        <img :src="acceptIcon">
                    </div>
                    <div class="text">{{getI18nPath('answer')}}</div>
                </div>
                <div v-if="isSelf || isAccept" class="device-control">
                    <el-popover
                        placement="top-end"
                        :width="220"
                        trigger="hover"
                        popper-class="device-popover"
                        effect="light"
                        :disabled="speakerDevices.length <= 1"
                    >
                        <template #reference>
                            <div class="control-item" @click="toggleSpeakerMute">
                                <div :class="['icon']">
                                    <img :src="speakerIcon" alt="扬声器">
                                </div>
                                <div :class="['text']">{{ isSpeakerMuted ? getI18nPath('speakerOff') : getI18nPath('speakerOn') }}</div>
                            </div>
                        </template>
                        <div class="device-list">
                            <div class="device-list-header">{{ getI18nPath('selectSpeakerDevice') }}</div>
                            <div
                                v-for="device in speakerDevices"
                                :key="device.deviceId"
                                :class="['device-item', { active: currentSpeakerId === device.deviceId }]"
                                @click="switchSpeaker(device.deviceId)"
                            >
                                {{ formatDeviceLabel(device.label) || `${getI18nPath('speaker')} ${device.deviceId.slice(-4)}` }}
                            </div>
                            <div 
                                class="device-item speaker-toggle"
                                @click="toggleSpeakerMute"
                            >
                                {{ isSpeakerMuted ? getI18nPath('turnOnSpeaker') : getI18nPath('turnOffSpeaker') }}
                            </div>
                        </div>
                    </el-popover>
                </div>
            </div>
        </div>
        <el-dialog
            v-model="dialogVisible"
            :show-close="false"
            :align-center="true"
            width="280"
        >
            <div class="dialog-close">
                <div class="d1">{{getI18nPath('endCall')}}</div>
                <div class="d2">{{getI18nPath('closeWindowToEndCall')}}</div>
                <div class="buttons" slot="footer">
                    <el-button type="primary" @click="cancelCall({force: true})">{{getI18nPath('endCall')}}</el-button>
                    <el-button  type="text" @click="dialogVisible = false">{{getI18nPath('cancel')}}</el-button>
                </div>
            </div>
        </el-dialog>
    </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, getCurrentInstance } from 'vue';
import { useRoute } from "vue-router";
import AgoraRTC from "agora-rtc-sdk-ng"
import { useAsyncData } from '@/api'
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

AgoraRTC.setLogLevel(3);

// 导入图标 - 使用绝对路径从 src/renderer 开始
import mkfIcon from '@/assets/images/voice/mkf.png'
import mkfMuteIcon from '@/assets/images/voice/mkf_mute.png'
import ysqIcon from '@/assets/images/voice/ysq.png'
import ysqMuteIcon from '@/assets/images/voice/ysq_mute.png'
import rejectIcon from '@/assets/images/voice/reject.png'
import acceptIcon from '@/assets/images/voice/accept.png'
import ring from '@/assets/voice.mp3';
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import { createMessage } from "@/common/plugins/globalMessage";



const {ipcRenderer} = window.electron
const route = useRoute();
const thirdID = route.query.thirdID || 0;
const friendName = route.query.friendName || 0;
const userId = route.query.userId || 0;
const channel = route.query.channel || '';
const isSelf = ref(route.query.isSelf === "true");
const userAvatar = ref("");
const isAccept = ref(false);
const time = ref(0);
const dialogVisible = ref(false);
let timeInterval = null;
let callId = route.query.callId || null;
console.log("voice: callId", callId);

// 设备相关状态
const microphoneDevices = ref([]);
const speakerDevices = ref([]);
const currentMicrophoneId = ref('');
const currentSpeakerId = ref('');

// 音频控制状态
const isMicrophoneMuted = ref(false);
const isSpeakerMuted = ref(false);

// 计算属性 - 动态图标路径
const microphoneIcon = computed(() => 
    isMicrophoneMuted.value ? mkfMuteIcon : mkfIcon
);

const speakerIcon = computed(() => 
    isSpeakerMuted.value ? ysqMuteIcon : ysqIcon
);

let options = {
    // Pass your App ID here.
    appId: "849fee055d194a29bb241ef6a9297367",
    // appId: "0cbc092eaeac4d77a28414f9c5e35f66",
    // Set the channel name.
    channel,
    // Pass your temp token here.
    token: "",
    // Set the user ID.
    uid: Number(userId),
};


const formatedTime = computed(() => {
    const hours = Math.floor(time.value / 3600);
    const minutes = Math.floor((time.value % 3600) / 60);
    const seconds = time.value % 60;
    
    if (hours > 0) {
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
});

const path = api.getAvatarPath(`user-${thirdID}`, '');
userAvatar.value = path;

let rtc = {
    localAudioTrack: null,
    client: null,
};

const audio = new Audio();
audio.src = ring;
audio.loop = true;
window.audio = audio;
audio.play();


async function getToken() {
    const res = await useAsyncData("voiceToken", {
        uid: options.uid,
        channelName: channel,
        role: 1,
    })
    if(res && res.resultCode == 200){
        options.token = res.content.token
        if(rtc.client){
            rtc.client.renewToken(options.token);
        }else{
            startCall();
            if(isSelf.value){
                ipcRenderer.send("voice-call-init-callId",{
                    callId: callId,
                });
            }
        }
        
    }else{
        setTimeout(() => {
            cancelCall();    
        }, 1000);
        
    }
    // console.log(res);
}

onMounted(async () => {
    // ipcRenderer.send("voice-call-busy",{
    //     time: time.value,
    //     isAccept: isAccept.value
    // })
    // return;
    await getDeviceList();
    if(isSelf.value){
        await createChatRoom();
        if(!callId) return;
        getToken();
    }

    window.addEventListener('beforeunload', (event) => {
        console.log('渲染进程即将关闭',event);
        // 如果你想阻止关闭，可以取消默认行为
        event.preventDefault();
        dialogVisible.value = true;
    });

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        console.log('麦克风权限已获取', stream)
    } catch (err) {
        console.error('获取麦克风失败', err)
    }

    ipcRenderer.on("execute-logout", () => {
        console.log("voice:execute-logout");
        cancelCall();
    });

    AgoraRTC.on("microphone-changed",async (e)=>{
        console.log("voice:microphone-changed");
        getDeviceList();
        // try {
        //     await rtc.remoteAudioTrack.setPlaybackDevice(currentSpeakerId.value);
        //
        //     const microphoneConfig = currentMicrophoneId.value ?
        //         { microphoneId: currentMicrophoneId.value } :
        //         undefined;
        //     rtc.localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack(microphoneConfig);
        // } catch (error) {
        //     console.warn('设置扬声器或麦克风设备失败:', error);
        // }
    })
});

onUnmounted(() => {
    if (timeInterval) {
        clearInterval(timeInterval);
        timeInterval = null;
    }
    
});

async function createChatRoom(){
    const res = await useAsyncData("createChatRoom", {
        friendUserId: thirdID,
        channelName: channel,
        role: 1,
    })
    if(res){
        console.log("voice: createChatRoom", JSON.stringify(res));
        if(res.resultCode == 200){
            callId = res.content.callId;
            startHeartBeat();
        }else if(res.resultCode == 12001){
            createMessage(getI18nPath('otherBusy'));
            setTimeout(() => {
                ipcRenderer.send("voice-call-busy",{
                    time: time.value,
                    isAccept: isAccept.value
                })
            },1000*3);
            
        }else if(res.resultCode == 12000){
            createMessage(getI18nPath('alreadyOnCall'));
            setTimeout(() => {
                ipcRenderer.send("voice-call-on-call",{
                    time: time.value,
                    isAccept: isAccept.value
                })
            },1000*3);
        }
    }else{
        console.error("voice: creatChatRoom failed", res);
    }
}

// 获取设备列表
async function getDeviceList() {
    try {
        let devices = await AgoraRTC.getDevices();
        devices = devices.filter(device => !device.label.endsWith('(Virtual)'));
    
        // 过滤麦克风设备
        microphoneDevices.value = devices.filter(device => device.kind === 'audioinput' && device.deviceId !== 'default');
        // 过滤扬声器设备
        speakerDevices.value = devices.filter(device => device.kind === 'audiooutput' && device.deviceId !== 'default');
        
        
        // 设置默认设备
        if (microphoneDevices.value.length > 0) {
            const defaultMicrophone = devices.find(device => device.deviceId === 'default' && device.kind === 'audioinput');
            currentMicrophoneId.value = microphoneDevices.value.find(device => defaultMicrophone.label.includes(device.label)).deviceId;
        }
        if (speakerDevices.value.length > 0) {
            const defaultSpeaker = devices.find(device => device.deviceId === 'default' && device.kind === 'audiooutput');
            currentSpeakerId.value = speakerDevices.value.find(device => defaultSpeaker.label.includes(device.label)).deviceId;
        }
        switchSpeaker(currentSpeakerId.value);
        switchMicrophone(currentMicrophoneId.value);
        
        
        console.log('麦克风设备:', microphoneDevices.value);
        console.log('扬声器设备:', speakerDevices.value);
    } catch (error) {
        console.error('获取设备列表失败:', error);
    }
}

// 切换麦克风设备
async function switchMicrophone(deviceId) {
    try {
        currentMicrophoneId.value = deviceId;
        
        // 如果当前有音频轨道，需要重新创建
        if (rtc.localAudioTrack) {
            rtc.localAudioTrack.close();
            rtc.localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack({
                microphoneId: deviceId
            });
            
            // 重新发布音频轨道
            if (rtc.client) {
                await rtc.client.publish([rtc.localAudioTrack]);
            }
        }
        
        console.log('切换麦克风设备到:', deviceId);
    } catch (error) {
        console.error('切换麦克风设备失败:', error);
    }
}

// 切换扬声器设备
async function switchSpeaker(deviceId) {
    try {
        currentSpeakerId.value = deviceId;
        
        // 获取当前播放的远程音频轨道并切换输出设备
        const remoteUsers = rtc.client?.remoteUsers || [];
        for (const user of remoteUsers) {
            if (user.audioTrack) {
                await user.audioTrack.setPlaybackDevice(deviceId);
            }
        }
        
        console.log('切换扬声器设备到:', deviceId);
    } catch (error) {
        console.error('切换扬声器设备失败:', error);
    }
}

// 切换麦克风静音状态
async function toggleMicrophoneMute() {
    try {
        if (rtc.localAudioTrack) {
            isMicrophoneMuted.value = !isMicrophoneMuted.value;
            await rtc.localAudioTrack.setMuted(isMicrophoneMuted.value);
            console.log('麦克风静音状态:', isMicrophoneMuted.value ? '已静音' : '已开启');
        }
    } catch (error) {
        console.error('切换麦克风静音状态失败:', error);
    }
}

// 切换扬声器静音状态
async function toggleSpeakerMute() {
    try {
        isSpeakerMuted.value = !isSpeakerMuted.value;
        
        // 获取当前播放的远程音频轨道并设置静音
        const remoteUsers = rtc.client?.remoteUsers || [];
        for (const user of remoteUsers) {
            if (user.audioTrack) {
                user.audioTrack.setVolume(isSpeakerMuted.value ? 0 : 100);
            }
        }
        
        console.log('扬声器静音状态:', isSpeakerMuted.value ? '已静音' : '已开启');
    } catch (error) {
        console.error('切换扬声器静音状态失败:', error);
    }
}

function formatDeviceLabel(label) {
    let res = label;
    // 循环去除括号内容，支持嵌套括号，如：Speaker (Realtek(R) Audio)
    while (/\([^()]*\)/.test(res)) {
        res = res.replace(/\([^()]*\)/g, '');
    }
    return res.trim();
}


async function startCall(){
    console.log("voice: options", options);
    // AgoraRTC.enableLogUpload();
    // AgoraRTC.setLogLevel(3);
    rtc.client = AgoraRTC.createClient({mode: "rtc", codec: "vp8"});

    rtc.client.on("user-published", async (user, mediaType) => {
        console.log("voice: user-published", user, mediaType);
        await rtc.client.subscribe(user, mediaType);
        console.log("voice: subscribe success");
        startCountTime();
        
        isAccept.value = true;
        audio.pause();
        
        if (mediaType === "audio") {
            // Get the RemoteAudioTrack object in the AgoraRTCRemoteUser object.
            const remoteAudioTrack = user.audioTrack;
            // 如果有选定的扬声器设备，设置播放设备
            console.log('voice: 当前扬声器设备ID:', currentSpeakerId.value);
            if (currentSpeakerId.value) {
                try {
                    await remoteAudioTrack.setPlaybackDevice(currentSpeakerId.value);
                    rtc.remoteAudioTrack = remoteAudioTrack;
                } catch (error) {
                    console.warn('设置扬声器设备失败:', error);
                }
            }
            // Play the remote audio track.
            remoteAudioTrack.play();
        }
        // startCountTime();

    })

    rtc.client.on("user-left",(user,reason)=>{
        console.log("voice: user-left",reason);
        // ipcRenderer.send("voice-call-stop",{
        //     time: time.value,
        //     isAccept: isAccept.value
        // })
    })

    rtc.client.on("connection-state-change",(newState, oldState,reason)=>{
        console.log("voice: connection-state-change",newState, oldState,reason);
    })

    rtc.client.on("token-privilege-will-expire",(data)=>{
        console.log("voice: token-privilege-will-expire",data);
        getToken();
    })

    rtc.client.on("user-unpublished", async (user) => {
        // Unsubscribe from the tracks of the remote user.
        await rtc.client.unsubscribe(user);
    });

    await rtc.client.join(options.appId, options.channel, options.token, options.uid);
    
    // 使用指定的麦克风设备创建音频轨道
    const microphoneConfig = currentMicrophoneId.value ? 
        { microphoneId: currentMicrophoneId.value } : 
        undefined;
    
    rtc.localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack(microphoneConfig);
    await rtc.client.publish([rtc.localAudioTrack]);
    console.log("voice: publish success!");
    if(!isSelf.value){
        startHeartBeat();
    }

    //rtc.localAudioTrack.close();
    //await rtc.client.leave();
}

function acceptCall(){
    audio.pause();
    isAccept.value =  true;
    getToken();
    ipcRenderer.send("voice-call-accept", {});
    startCountTime();
}

async function cancelCall({force = false} = {}){
    console.trace("voice: cancelCall");
    if (timeInterval) {
        clearInterval(timeInterval);
        timeInterval = null;
    }
    if(rtc.localAudioTrack && (isAccept.value || time.value > 0)){
        rtc.localAudioTrack.close();
        await rtc.client.leave();
        
    }
    
    if(rtc.client && rtc.localAudioTrack){
        rtc.localAudioTrack.close();
        await rtc.client.leave();
    }
    

    // 重置静音状态
    isMicrophoneMuted.value = false;
    isSpeakerMuted.value = false;
    
    ipcRenderer.send("voice-call-stop",{
        time: time.value,
        isAccept: isAccept.value,
        forceSendMsg: force
    })
}

function startCountTime() {
    // 大于0 代表已经开始计时
    if(time.value > 0) {
        return;
    }
    if (timeInterval) {
        clearInterval(timeInterval);
    }
    timeInterval = setInterval(() => {
        time.value++;
    }, 1000);
    ipcRenderer.send("voice-call-status",{
        isOnCall: true,
    })
}

// 处理图片加载错误
function handleImageError(event) {
    console.error('头像加载失败:', event);
    // 可以设置默认头像
    event.target.src = '/path/to/default/avatar.png';
}

async function startHeartBeat(){
    if(!isSelf.value){
        const res = await useAsyncData("joinChatRoom", {
            friendUserId: thirdID,
            callId,
        })
        console.log("voice: joinChatRoom", JSON.stringify(res));
    }
    let errorCount = 0;
    setInterval(async () => {
        
        const res = await useAsyncData("heartBeat", {
            callId,
        })
        console.log("voice: heartBeat", callId,JSON.stringify(res));
        if(res){
            errorCount = 0;
            if(res.resultCode == 200){
                console.log("voice: heartBeat success");
            }else{
                console.log("voice: heartBeat", JSON.stringify(res));
                createMessage(getI18nPath('callError'));
                setTimeout(() => {
                    ipcRenderer.send("voice-call-stop",{
                        time: time.value,
                        isAccept: isAccept.value,
                        state: 7
                    })
                },1000*3);
            }
        }else{
            console.error("voice: heartBeat failed", JSON.stringify(res));
            errorCount+=1;
            if(errorCount>=3){
                ipcRenderer.send("voice-call-stop",{
                    time: time.value,
                    isAccept: isAccept.value,
                    state: 7
                })
            }
        }
    }, 1000*4);
}

</script>

<style scoped lang="less">
.container{
    width: 100vw;
    height: 100vh;
    position: relative;
    font-family: "PingFang SC";
}
.bg{
    img{
        width: 100vw;
        height: 100vh;
        object-fit: fill;
    }
}
.dragArea{
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    app-region: drag;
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
    align-items: center;
    img{
        width: 80px;
        height: 80px;
        border-radius: 4px;
    }
}
.controls{
    display: flex;
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    color: #FFF;
    font-weight: 400;
    font-size: 14px;
    text-align: center;
    -webkit-app-region: no-drag;
    &>div{
        width: 110px;
        height: 100px;
        display: flex;
        flex-flow: column;
        align-items: center;
        justify-content: center;
        gap: 15px;
        cursor: pointer;
        padding: 10px;
        box-sizing: border-box;
        
        &.device-control {
            position: relative;
            
            .control-item {
                width: 100%;
                height: 100%;
                display: flex;
                flex-flow: column;
                align-items: center;
                justify-content: center;
                gap: 15px;
                cursor: pointer;
                padding: 10px;
                box-sizing: border-box;
            }
        }
    }
    .icon{
        width: 55px;
        height: 55px;
        background: transparent;
        border-radius: 50%;
        transition: all 0.2s ease;
        
        img{
            width: 100%;
            height: 100%;
            transition: all 0.2s ease;
        }
    }
    
    // 为所有按钮添加悬停效果
    &>div:hover {
        .icon {
            transform: scale(1.1);
            box-shadow: 0 4px 12px rgba(255, 255, 255, 0.2);
        }
    }
}

.dialog-close{
    text-align: center; 
    app-region: no-drag;
    .d1{
        font-size: 16px;
        font-weight: 600;
        margin-bottom: 8px;
    }
    
    .d2{
        font-size: 14px;
        color: #999; 
        margin: 20px 0;
    }
    
    .buttons{
        display: flex;
        justify-content: center;
        // align-items: center;
        // gap: 15px;
        margin-top: 20px;
        
        .el-button {
            min-width: 120px;
            height: 44px;
            padding: 12px 24px;
            font-size: 14px;
            font-weight: 500;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.2s ease;
            border: 1px solid transparent;
            display: flex;
            align-items: center;
            justify-content: center;
            user-select: none;
            box-sizing: border-box;
            position: relative;
            
            &:hover {
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            }
            
            &:active {
                transform: translateY(0);
                box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            }
            
            &.el-button--primary {
                background-color: #409EFF;
                border-color: #409EFF;
                color: #fff;
                
                &:hover {
                    background-color: #66b1ff;
                    border-color: #66b1ff;
                }
                
                &:active {
                    background-color: #3a8ee6;
                    border-color: #3a8ee6;
                }
            }
            
            &:not(.el-button--primary) {
                background-color: #fff;
                border-color: #dcdfe6;
                color: #606266;
                
                &:hover {
                    background-color: #f5f7fa;
                    border-color: #c0c4cc;
                    color: #409EFF;
                }
                
                &:active {
                    background-color: #ecf5ff;
                    border-color: #b3d8ff;
                }
            }
        }
    }
}
</style>

<style lang="less">
// 全局设备弹窗样式
.device-popover {
    app-region: no-drag;
    background: rgba(0, 0, 0, 0.95) !important;
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.08) !important;
    border-radius: 12px !important;
    padding: 0 !important;
    
    .el-popper__arrow::before {
        border: 1px solid rgba(255, 255, 255, 0.08) !important;
    }
    
    .device-list {
        color: #1a1a1a;
        .device-list-header {
            padding: 16px 20px 12px;
            font-size: 14px;
            
            border-bottom: 1px solid rgba(255, 255, 255, 0.06);
            margin-bottom: 0;
            font-weight: 600;
            border-radius: 12px 12px 0 0;
        }
        
        .device-item {
            padding: 8px 14px;
            cursor: pointer;
            font-size: 14px;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            text-align: left;
            margin: 0;
            position: relative;
            border-left: 3px solid transparent;
            
            &:hover {
                background: #054ea8d0;
                color: rgba(255, 255, 255, 0.95);
                
            }
            
            &.active {
                background: #054ea8d0;
                color: #FFF;
                border-left-color: #409EFF;
                font-weight: 500;
                
                &::after {
                    content: '';
                    position: absolute;
                    right: 20px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #64B5F6;
                    font-weight: bold;
                    font-size: 16px;
                    text-shadow: 0 0 4px rgba(100, 181, 246, 0.3);
                }
            
            }
            
            &:last-child {
                border-radius: 0 0 12px 12px;
            }
            
            &:first-child:not(.device-list-header + *) {
                border-radius: 12px 12px 0 0;
            }
        }
    }
}
</style>