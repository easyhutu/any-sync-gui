const path = require('path')
const fs = require('fs')
require('dotenv').config()
const {kvStore} = require('./utils')

const isDebug = process.env.NODE_ENV === 'debug'

const MasterId = `master-${Date.now()}`

const DEFAULT_PORT = 8000
let cfgPort = kvStore.get('sysCfg') && kvStore.get('sysCfg').listenPort
global.SrvListenPort = cfgPort ? parseInt(cfgPort) : DEFAULT_PORT
if (!cfgPort){
    kvStore.setAndUpdate('sysCfg', {listenPort: global.SrvListenPort})
}
global.ResourceSize = 0
if (kvStore.get('sysCfg') && kvStore.get('sysCfg').textHistoryMaxSize) {
    global.TextHistoryMaxSize = kvStore.get('sysCfg').textHistoryMaxSize
} else {
    kvStore.setAndUpdate('sysCfg', {
        textHistoryMaxSize: 20
    })
    global.TextHistoryMaxSize = 20
}


const resourcesPath = isDebug ? 'resources' : path.join(process.resourcesPath, 'resources')

const distPath = isDebug ? 'dist' : path.join(process.resourcesPath, 'dist')

console.log(`resource path ${resourcesPath}, dist path: ${distPath}`)
kvStore.set('sysInfo', {
    resource: resourcesPath,
    dist: distPath,
    listenPort: global.SrvListenPort,
    env: process.env.NODE_ENV
})

try {
    if (!fs.existsSync(resourcesPath)) {
        fs.mkdirSync(resourcesPath);
    } else {
        fs.readdirSync(resourcesPath).map(fileName => {
            fs.unlink(path.join(resourcesPath, fileName), err => {
                if (err) {
                    console.log('del file err', err)
                }
            })
        });
    }
} catch (err) {
    console.error('resources path err:', err);
}

class IpcWithRemote {
    constructor() {
        this.ipcRender = null
    }

    registerFunc(func) {
        this.ipcRender = func
    }

    doFunc(arg) {
        this.ipcRender(arg)
    }
}

const ipcRemoteFunc = new IpcWithRemote()

/**
 * 清空 resources 目录并重置已用大小统计
 */
function clearResources() {
    global.ResourceSize = 0
    try {
        if (!fs.existsSync(resourcesPath)) {
            return
        }
        fs.readdirSync(resourcesPath).forEach((fileName) => {
            fs.unlink(path.join(resourcesPath, fileName), (err) => {
                if (err) {
                    console.log('del file err', err)
                }
            })
        })
    } catch (err) {
        console.error('clear resources err:', err)
    }
}

module.exports = {
    resourcesPath, distPath, MasterId, ipcRemoteFunc, clearResources
}