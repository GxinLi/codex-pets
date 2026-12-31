const {contextBridge,ipcRenderer} = require('electron')
contextBridge.exposeInMainWorld('pet',{
  watch: callback => ipcRenderer.on('pose',(_,state)=>callback(state)),
  impact: callback => ipcRenderer.on('impact',()=>callback()),
  gesture: type => ipcRenderer.send('gesture',type),
})
