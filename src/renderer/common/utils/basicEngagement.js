import AgoraRTC from "agora-rtc-sdk-ng";

//定义 App ID 和 Token
let rtc = null;

// 延迟初始化引擎
function initRtcEngine() {
  if (!rtc) {
    rtc = {
      localAudioTrack: null,
      localVideoTrack: null,
      client: null,
    };
    rtc.client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    // 设置日志级别为ERROR，减少不必要的日志输出
    AgoraRTC.setLogLevel(3);
  }
  return rtc;
}

//加入频道并发布音视频轨道
async function initAgora(data) {
  rtc = initRtcEngine();
  let options = {
    appId: "b0305ae82c354906a13ba3f4c71873e8",
    ...data
  };
  // Join an RTC channel.
  await rtc.client.join(options.appId, options.channel, options.token, options.uid);
  // Create a local audio track from the audio sampled by a microphone.
  rtc.localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
  // Create a local video track from the video captured by a camera.
  rtc.localVideoTrack = await AgoraRTC.createCameraVideoTrack();
  // Publish the local audio and video tracks to the RTC channel.
  await rtc.client.publish([rtc.localAudioTrack, rtc.localVideoTrack]);
  // Dynamically create a container in the form of a DIV element for playing the local video track.
  const localPlayerContainer = document.createElement("div");
  // Specify the ID of the DIV container. You can use the UID of the local user.
  localPlayerContainer.id = options.uid;
  localPlayerContainer.textContent = "Local user " + options.uid;
  localPlayerContainer.style.width = "640px";
  localPlayerContainer.style.height = "480px";
  document.body.append(localPlayerContainer);
  // Play the local video track.
  rtc.localVideoTrack.play(localPlayerContainer);
  console.log("publish success!");

  // 订阅远端用户事件
  subscribeToRemoteUsers();
};

//订阅并播放远端音视频轨道
function subscribeToRemoteUsers() {
  rtc.client.on("user-published", async (user, mediaType) => {
    await rtc.client.subscribe(user, mediaType);
    console.log("subscribe success");

    if (mediaType === "video") {
      const remoteVideoTrack = user.videoTrack;
      const remotePlayerContainer = document.createElement("div");
      remotePlayerContainer.id = user.uid.toString();
      remotePlayerContainer.textContent = "Remote user " + user.uid.toString();
      remotePlayerContainer.style.width = "640px";
      remotePlayerContainer.style.height = "480px";
      document.body.append(remotePlayerContainer);
      remoteVideoTrack.play(remotePlayerContainer);
    }

    if (mediaType === "audio") {
      const remoteAudioTrack = user.audioTrack;
      remoteAudioTrack.play();
    }
  });

  rtc.client.on("user-unpublished", user => {
    const remotePlayerContainer = document.getElementById(user.uid);
    remotePlayerContainer?.remove();
  });
}

//离开频道
async function leaveChannel() {
  if (!rtc) return;
  // Destroy the local audio and video tracks.
  rtc.localAudioTrack?.close();
  rtc.localVideoTrack?.close();
  rtc.client.remoteUsers.forEach(user => {
    const playerContainer = document.getElementById(user.uid);
    playerContainer?.remove();
  });
  await rtc.client.leave();
  rtc = null;
};

export { initAgora, leaveChannel }