const {Devs} = require('./../model')
const {getDeviceInfo, getLocalDeviceIp} = require('./../utils')
const {MasterId} = require('./../config')


function pingDev(req, res) {
    let devInfo = getDeviceInfo(req)
    if (devInfo.setCookie){
        res.cookie(devInfo.name, devInfo.deviceId)
    }
    let groupId = req.query.groupId || 1
    let wsIds = global.SYNCWS && global.SYNCWS.clients[groupId]
        ? Object.keys(global.SYNCWS.clients[groupId])
        : []
    // /ping 只负责发现设备，不代表同步通道在线；排除自身后计算其他设备的在线状态
    let recentIds = Devs.recentIds(10 * 1000).filter((id) => id !== devInfo.deviceId)
    let onlineIds = Array.from(new Set([...wsIds, ...recentIds]))
    let isMaster = req.query.masterId === MasterId
    console.log('devs:', JSON.stringify(Devs))
    let result = Devs.checkDev(devInfo.deviceId, devInfo.show, devInfo.cate, onlineIds, isMaster, groupId, false)
    if (result.dev) {
        result.dev.build = String(req.query.build || '').slice(0, 32)
    }
    res.send(result)

}

function localInfo(req, res) {
    let Info = {
        ip: getLocalDeviceIp(),
        shareUrl: `http://${getLocalDeviceIp()}:${global.SrvListenPort}`
    }
    res.send(Info)
}

module.exports = {
    pingDev,
    localInfo
}

