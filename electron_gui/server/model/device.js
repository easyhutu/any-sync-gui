const {SyncInfo, syncTypeEum, SyncDetail} = require('./syncInfo')

function formatFileSize(size) {
    if (size < 1024 * 1024) {
        return `${(size / 1024).toFixed(2)}K`
    }
    return `${(size / 1024 / 1024).toFixed(2)}M`
}

class Device {
    constructor(devId, show, cate, isMaster) {
        this.isMaster = isMaster
        this.devId = devId
        this.groupId = null
        this.show = show
        this.cate = cate
        this.online = false
        this.syncFile = []
        this.syncText = []
        this.uploadFiles = {}
        this.lastTime = null
        // 最近一次真正建立同步通道（WS 心跳或 HTTP 轮询）的时间
        this.lastActiveTime = null
        // 前端构建号，便于排查手机端是否加载了最新页面
        this.build = ''
    }

    addFile(filename, fileHash, fileSize) {
        global.ResourceSize += fileSize
        this.uploadFiles[fileHash] = new SyncDetail(filename, fileHash, null, formatFileSize(fileSize))
    }

    clearAllSync() {
        this.syncText = []
        this.syncFile = []
        // 文件已被清理，上传记录一并失效，避免引用已删除的文件
        this.uploadFiles = {}
    }

    syncDevice(dev, syncContent) {
        let me = []
        switch (syncContent.syncType) {
            case syncTypeEum.file: {
                me = this.syncFile
                break
            }
            case syncTypeEum.text: {
                me = this.syncText
                break
            }
            default: {
                console.log('warn sync type not support', syncContent)
            }
        }
        let newSync = [], isExist = false
        me.forEach((val) => {
            if (val.fromDevId === dev.devId) {
                val.syncDetail(syncContent.syncType, syncContent.show, syncContent.fileHash, syncContent.content, syncContent.fileSize)
                isExist = true
            }
            newSync.push(val)
        })
        if (!isExist) {
            let si = new SyncInfo(dev.show, dev.devId, syncContent.syncType)
            si.syncDetail(syncContent.syncType, syncContent.show, syncContent.fileHash, syncContent.content, syncContent.fileSize)
            newSync.push(si)
        }
        switch (syncContent.syncType) {
            case syncTypeEum.file: {
                this.syncFile = newSync
                break
            }
            case syncTypeEum.text: {
                this.syncText = newSync
                break
            }

        }
    }
}

function newDevice(devId, show, cate, isMaster) {
    const device = new Device(devId, show, cate, isMaster)
    device.syncFile = []
    device.syncText = []
    device.uploadFiles = {}
    device.lastTime = Date.now()

    return device
}


module.exports = {
    newDevice, formatFileSize
}