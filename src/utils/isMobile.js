// src/utils/isMobile.js
export function isMobile() {
  return /Android|webOS|iPhone|iPod|BlackBerry|iPad|Mini|Windows\sce|Palm/i.test(navigator.userAgent)
} 