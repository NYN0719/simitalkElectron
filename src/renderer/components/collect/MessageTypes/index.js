export { default as ImageItem } from './ImageItem.vue'
export { default as VideoItem } from './VideoItem.vue'
export { default as FileItem } from './FileItem.vue'
export { default as LinkItem } from './LinkItem.vue'
export { default as ChatItem } from './ChatItem.vue'
export { default as VoiceItem } from './voiceItem.vue'
export { default as OldCompatibleType } from './oldCompatibleType.vue'
export { default as SystemForwardItem } from './SystemForwardItem.vue'
export const DOWNLOAD_STATUS = {
    SILENCE: 'silence',
    PENDING: 'pending',
    DOWNLOADING: 'downloading',
    COMPLETED: 'completed',
    PAUSED: 'paused',
    ERROR: 'error',
}