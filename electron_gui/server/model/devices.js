const {newDevice} = require('./device')
const {syncTypeEum} = require('./syncInfo')


class Devices {
    constructor() {
        this.dev = null
        this.devs = null
        this.pingSecond = null
    }

    syncEvent(devId, syncContent) {
        if (!syncContent || !syncContent.toDevId) {
            console.log('syncEvent skipped: invalid sync content', syncContent)
            return false
        }
        let fromDev = this.getDev(devId)
        if (!fromDev) {
            console.log(`syncEvent skipped: source device ${devId} not found`)
            return false
        }
        switch (syncContent.syncType) {
            case syncTypeEum.file: {
                let upFile = fromDev.uploadFiles[syncContent.fileHash]
                if (!upFile) {
                    console.log(`syncEvent skipped: file ${syncContent.fileHash} not uploaded by ${devId}`)
                    return false
                }
                syncContent['show'] = upFile.show
                syncContent['fileSize'] = upFile.fileSize
                break
            }
            case syncTypeEum.text: {
                break
            }
            default: {
                console.log(`syncEvent skipped: unsupported sync type ${syncContent.syncType}`)
                return false
            }
        }
        let newDevs = []
        console.log(`fromDev:${fromDev}, content: ${syncContent}`)
        this.devs.forEach((val) => {
            if (syncContent.toDevId === val.devId) {
                val.syncDevice(fromDev, syncContent)
            }
            newDevs.push(val)
        })
        this.devs = newDevs
        return true
    }

    clearSync(call) {
        this.devs = this.devs.filter((val) => {
            return val.online
        })
        this.devs.forEach((val) => {
            val.clearAllSync()
        })
        call()
    }

    getDev(devId) {
        let focusDev = null
        this.devs.forEach((val) => {
            if (val.devId === devId) {
                focusDev = val

            }
        })
        return focusDev
    }

    getMasterDev() {
        let focusDev = null
        this.devs.forEach((val) => {
            if (val.isMaster) {
                focusDev = val
            }
        })
        return focusDev
    }

    /**
     * 最近活跃（WS 心跳或 HTTP 轮询）的设备 ID
     */
    recentIds(withinMs) {
        const now = Date.now()
        return this.devs
            .filter((val) => val.lastActiveTime && now - val.lastActiveTime <= withinMs)
            .map((val) => val.devId)
    }

    uploadEvent(devId, filename, fileHash, fileSize) {
        let newDevs = []
        this.devs.forEach((val) => {
            if (devId === val.devId) {
                val.addFile(filename, fileHash, fileSize)
            }
            newDevs.push(val)

        })
        this.devs = newDevs
    }

    delDev(devId) {
        let newDevs = []
        this.devs.forEach((val) => {
            if (devId !== val.devId) {
                newDevs.push(val)
            }
        })
        this.devs = newDevs
    }

    checkDev(devId, show, cate, onlineDevIds, isMaster, groupId, markSelfOnline) {
        if (markSelfOnline === undefined) {
            markSelfOnline = true
        }
        let isExist = false
        let newDevs = []
        let newDev = null
        this.devs.forEach((val) => {
            if (devId === val.devId) {
                isExist = true
                val.lastTime = Date.now()
                val.groupId = groupId
                if (markSelfOnline) {
                    val.online = true
                    val.lastActiveTime = Date.now()
                }
                newDev = val
            }
            if (Date.now() - val.lastTime - this.pingSecond * 1000 < 0) {
                if (onlineDevIds) {
                    val.online = onlineDevIds.indexOf(val.devId) !== -1;
                }
            } else {
                val.online = false
            }
            newDevs.push(val)
        })
        if (!isExist) {
            newDev = newDevice(devId, show, cate, isMaster)
            newDev.online = markSelfOnline
            if (markSelfOnline) {
                newDev.lastActiveTime = Date.now()
            }
            newDevs.push(newDev)
        }
        this.devs = newDevs

        let callDevs = new Devices()
        let spDevs = []
        callDevs.dev = newDev
        this.devs.forEach((val) => {
            if (val.devId !== newDev.devId) {
                spDevs.push(val)
            }
        })
        callDevs.devs = spDevs
        return callDevs
    }


}

function newDevices(pingSecond) {
    const devices = new Devices()
    devices.pingSecond = pingSecond
    devices.devs = []
    return devices
}


module.exports = {
    Devices,
    newDevices,
}