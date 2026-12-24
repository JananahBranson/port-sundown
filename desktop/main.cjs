// Port Sundown for Windows: a window around the same static files the website uses, served from a private app:// scheme.
const {app,BrowserWindow,protocol,net,session,Menu,shell}=require('electron');const path=require('path'),{pathToFileURL}=require('url');
const ROOT=path.join(__dirname,'game');
app.commandLine.appendSwitch('force_high_performance_gpu');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.commandLine.appendSwitch('disable-component-update');app.commandLine.appendSwitch('disable-background-networking');
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
if(!app.requestSingleInstanceLock())app.quit();
app.whenReady().then(()=>{
 protocol.handle('app',req=>{const p=path.normalize(path.join(ROOT,decodeURIComponent(new URL(req.url).pathname)));if(p!==ROOT&&!p.startsWith(ROOT+path.sep))return new Response('',{status:403});return net.fetch(pathToFileURL(p).toString());});
 session.defaultSession.setPermissionRequestHandler((w,perm,cb)=>cb(perm==='pointerLock'||perm==='fullscreen'));Menu.setApplicationMenu(null);
 const w=new BrowserWindow({width:1600,height:900,minWidth:960,minHeight:540,backgroundColor:'#0c0d12',title:'Port Sundown',icon:path.join(__dirname,'icon.png'),show:false,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,spellcheck:false}});
 w.webContents.setUserAgent(w.webContents.getUserAgent()+' PortSundownDesktop');w.once('ready-to-show',()=>{w.maximize();w.show();});
 w.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('https://'))shell.openExternal(url);return{action:'deny'};});w.webContents.on('will-navigate',(e,u)=>{if(!u.startsWith('app://'))e.preventDefault();});
 w.webContents.on('before-input-event',(e,i)=>{if(i.type!=='keyDown')return;if(i.key==='F11'||i.key==='Enter'&&i.alt){w.setFullScreen(!w.isFullScreen());e.preventDefault();}if(i.key==='F12'&&i.shift)w.webContents.toggleDevTools();});
 w.loadURL('app://game/index.html');});
app.on('window-all-closed',()=>app.quit());
