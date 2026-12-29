const {contextBridge,ipcRenderer} = require('electron')
contextBridge.exposeInMainWorld('pet',{
  watch: callback => ipcRenderer.on('pose',(_,state)=>callback(state)),
  gesture: type => ipcRenderer.send('gesture',type),
})
