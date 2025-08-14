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
                    <div class="icon">
                        <img src="@/assets/images/voice/mkf.png" alt="">
                    </div>
                    <div class="text">麦克风已开</div>
                </div>
                <div>
                    <div class="icon">
                        <img src="@/assets/images/voice/reject.png" alt="">
                    </div>
                    <div class="text">取消</div>
                </div>
                <div>
                    <div class="icon">
                        <img src="@/assets/images/voice/ysq.png" alt="">
                    </div>
                    <div class="text">扬声器</div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from "vue-router";
import AgoraRTC from "agora-rtc-sdk-ng"
import { useAsyncData } from '@/api'

const route = useRoute();
const thirdID = route.query.thirdID || 0;
const channel = route.query.channel || '';
const userAvatar = ref("");

const path = api.getAvatarPath(`user-${thirdID}`, '');
userAvatar.value = `file://${path}`;

let rtc = {
    localAudioTrack: null,
    client: null
};

async function getToken() {
    const info = await useAsyncData("shengWangGetToken", {
        uid: thirdID,
        channelName: `test`,
        role: 1,
    })
    console.log(info);
}


let options = {
    // Pass your App ID here.
    appId: "0cbc092eaeac4d77a28414f9c5e35f66",
    // Set the channel name.
    channel,
    // Pass your temp token here.
    token: "007eJxTYDD8znii66LfskJFlkdH/m1fFpy88BtjmOqJadUnSo/1/pigwGCQnJRsYGmUmpiamGySYm6eaGRhYmiSZplsmmpsmmZm1h00J6MhkJFh77oaBkYoBPFZGEpSi0sYGAAAqiIo",
    // Set the user ID.
    uid: thirdID,
};

async function startCall(){
    rtc.client = AgoraRTC.createClient({mode: "rtc", codec: "vp8"});

    rtc.client.on("user-published", async (user, mediaType) => {
        await rtc.client.subscribe(user, mediaType);
        console.log("subscribe success");

        if (mediaType === "audio") {
            // Get the RemoteAudioTrack object in the AgoraRTCRemoteUser object.
            const remoteAudioTrack = user.audioTrack;
            // Play the remote audio track.
            remoteAudioTrack.play();
        }

    })

    rtc.client.on("user-unpublished", async (user) => {
        // Unsubscribe from the tracks of the remote user.
        await rtc.client.unsubscribe(user);
    });

    await rtc.client.join(options.appId, options.channel, options.token, options.uid);
    rtc.localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
    await rtc.client.publish([rtc.localAudioTrack]);
    console.log("publish success!");

    //rtc.localAudioTrack.close();
    //await rtc.client.leave();
}


onMounted(async () => {
    getToken();
    startCall();
});

</script>

<style scoped lang="less">
.container{
    width: 100vw;
    height: 100vh;
    app-region: drag;
    position: relative;
    font-family: "PingFang SC";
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
    app-region: no-drag;
    &>div{
        width: 100px;
        display: flex;
        flex-flow: column;
        align-items: center;
        gap: 15px;
    }
    .icon{
        width: 55px;
        height: 55px;
        background: transparent;
        border-radius: 50%;
        img{
            width: 100%;
            height: 100%;
        }
        &.red{
            background: red;
        }
    }
}
</style>