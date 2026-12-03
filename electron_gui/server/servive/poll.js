const {Devs} = require('./../model')
const {getDeviceInfo, kvStore} = require('./../utils')
const {MasterId} = require('./../config')
const pollEvents = require('./../model/pollEvents')

function getOnlineIds(groupId, deviceId) {
    let ids = new Set(Devs.recentIds(10 * 1000))
    ids.add(deviceId)
    if (global.SYNCWS && global.SYNCWS.clients[groupId]) {
        Object.keys(global.SYNCWS.clients[groupId]).forEach((id) => ids.add(id))
    }
    return Array.from(ids)
}

/**
 * HTTP 轮询：拉设备列表/同步数据、设置快照和待处理事件
 */
function poll(req, res) {
    let devInfo = getDeviceInfo(req)
    if (devInfo.setCookie) {
        res.cookie(devInfo.name, devInfo.deviceId)
    }
    let groupId = req.query.groupId || 1
    let isMaster = req.query.masterId === MasterId
    let devs = Devs.checkDev(
        devInfo.deviceId,
        devInfo.show,
        devInfo.cate,
        getOnlineIds(groupId, devInfo.deviceId),
        isMaster,
        groupId
    )
    if (devs.dev) {
        devs.dev.build = String(req.query.build || '').slice(0, 32)
    }
    let since = parseInt(req.query.since) || 0
    let events = pollEvents.take(devInfo.deviceId, since)
    let copyImgCfg = kvStore.get('copyImgCfg') || {mode: 'maxEdge', maxEdge: 1600}
    let baiduCfg = kvStore.get('baiduCfg')

    res.set('Cache-Control', 'no-store')
    res.send({
        devs: devs,
        events: events,
        settings: {
            enableBaiduTrans: !!(baiduCfg && baiduCfg.enableBaiduTrans),
            copyImgCfg: copyImgCfg
        }
    })
}

/**
 * HTTP 版同步发送，逻辑与 WS 的 sync 消息一致
 */
function sendSync(req, res) {
    let devInfo = getDeviceInfo(req)
    let groupId = req.body.groupId || 1
    let content = req.body.content
    if (!content || !content.toDevId) {
        res.status(400).send('missing toDevId')
        return
    }
    if (!Devs.getDev(devInfo.deviceId)) {
        Devs.checkDev(devInfo.deviceId, devInfo.show, devInfo.cate, null, false, groupId)
    }
    let ok = Devs.syncEvent(devInfo.deviceId, content)
    if (global.SYNCWS) {
        global.SYNCWS.sendMsg(groupId, content.toDevId, {msgEvent: 'ping'})
    }
    res.send({status: ok ? 'ok' : 'skipped'})
}

module.exports = {
    poll,
    sendSync
}
