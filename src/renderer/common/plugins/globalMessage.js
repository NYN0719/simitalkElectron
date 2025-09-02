import { createVNode, render } from 'vue';
import GlobalMessage from '../../components/GlobalMessage.vue';
const { ipcRenderer } = window.electron;

let messageInstance = null;

const createMessage = (options) => {
  // Cleanup previous instance first
  if (messageInstance) {
    messageInstance.component.exposed?.hide(); // Add safe navigation
    render(null, messageInstance.container);
    document.body.removeChild(messageInstance.container);
    messageInstance = null;
  }

  // Create new instance
  const container = document.createElement('div');
  const vnode = createVNode(GlobalMessage, {
    onVnodeMounted: () => {
      // Add safety check after mount
      if (vnode.component?.exposed) {
        messageInstance = {
          container,
          component: vnode.component
        };

        if (typeof options === 'string') {
          vnode.component.exposed.show(options);
        } else {
          vnode.component.exposed.show(options.message, options);
        }
      }
    }
  });
  
  render(vnode, container);
  document.body.appendChild(container);
};

const globalMessage = {
  install: (app) => {
    app.config.globalProperties.$globalMsg = createMessage;
  }
};

ipcRenderer.on('global-message', (event, options) => {
  createMessage(options);
});

export { createMessage };
export default globalMessage;