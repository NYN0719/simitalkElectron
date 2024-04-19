// 监听拖动事件
mainWindow.webContents.on('did-finish-load', () => {
	mainWindow.webContents.executeJavaScript(`
    const draggableRegion = document.querySelector('.draggable-region');

    let offsetX = 0;
    let offsetY = 0;

    draggableRegion.addEventListener('mousedown', (e) => {
      offsetX = e.clientX;
      offsetY = e.clientY;
    });

    draggableRegion.addEventListener('mouseup', () => {
      offsetX = 0;
      offsetY = 0;
    });

    draggableRegion.addEventListener('mousemove', (e) => {
      if (offsetX !== 0 && offsetY !== 0) {
        const bounds = require('electron').remote.getCurrentWindow().getBounds();
        require('electron').remote.getCurrentWindow().setPosition(bounds.x + e.clientX - offsetX, bounds.y + e.clientY - offsetY);
      }
    });
  `)
})

{
	/* <div class="draggable-region" style="-webkit-app-region: drag;">
  <!-- 这里是你的自定义标题栏 -->
</div> */
}
