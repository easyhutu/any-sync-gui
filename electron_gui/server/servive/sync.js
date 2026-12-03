const {Devs} = require('./../model')
const {getDeviceInfo} = require('./../utils')
const pollEvents = require('./../model/pollEvents')
const fs = require('fs')
const path = require('path')
const {resourcesPath} = require('./../config')

const MsgType = {
    ping: 'ping',
    pingGroup: 'pingGroup',
    sync: 'sync',
    anySetting: 'anySetting',
    capture: 'capture',
    openUrl: 'openUrl'
}

class SyncWsManager {
    constructor(server) {
        this.clients = {}
        this.server = server
        // 协议级心跳：清理半开连接，避免服务端一直认为设备在线
        this.heartbeatTimer = setInterval(() => this.checkHeartbeat(), 20000)
        if (this.heartbeatTimer.unref) {
            this.heartbeatTimer.unref()
        }
    }

    checkHeartbeat() {
        const now = Date.now()
        Object.values(this.clients).forEach((group) => {
            Object.values(group).forEach((ws) => {
                // 应用层心跳：页面每 60 秒会发一次 ping；超过 90 秒没消息视为孤儿连接
                if (now - (ws.lastMsgTime || 0) > 90 * 1000) {
                    console.log('ws app heartbeat timeout, terminate')
                    try {
                        if (typeof ws.terminate === 'function') {
                            ws.terminate()
                        } else {
                            ws.close()
                        }
                    } catch (e) {
                        // ignore
                    }
                    return
                }
                if (ws.isAlive === false) {
                    console.log('ws heartbeat timeout, terminate')
                    try {
                        if (typeof ws.terminate === 'function') {
                            ws.terminate()
                        } else {
                            ws.close()
                        }
                    } catch (e) {
                        // ignore
                    }
                    return
                }
                ws.isAlive = false
                try {
                    ws.ping()
                } catch (e) {
                    // ignore
                }
            })
        })
    }

    /**
     * 接受client端连接
     */
    listenClientConnect() {
        this.server.ws('/ws/sync/:groupId', (ws, req) => {
            let groupId = req.params.groupId
            let devInfo = getDeviceInfo(req)
            if (!groupId || !devInfo) {
                ws.send('need group id, dev id')
                ws.close()
                return
            }

            console.log(`group[${groupId}] client[${devInfo.deviceId}] connect to server successful!`);
            if (!this.clients[groupId]) {
                this.clients[groupId] = {}
            }
            this.clients[groupId][devInfo.deviceId] = ws;
            ws.lastMsgTime = Date.now();
            ws.isAlive = true;
            ws.on('pong', () => {
                ws.isAlive = true
            });
            ws.on('message', (msg) => {
                console.log("receive client msg :", msg);
                ws.lastMsgTime = Date.now();
                ws.isAlive = true;
                try {
                    this.receiveMsg(groupId, devInfo, msg);
                } catch (e) {
                    // 单条消息处理失败不能影响整个服务进程
                    console.log(`handle msg from[${devInfo.deviceId}] err:`, e)
                }
            });
            // 不监听 error 事件时，ws 的 'error' 会以未捕获异常抛出并终止进程
            ws.on('error', (err) => {
                console.log(`ws[${devInfo.deviceId}] error:`, err && err.message ? err.message : err)
            });
            ws.on("close", () => {
                console.log(`ws[${devInfo.deviceId}] is closed`);
                // 同一设备可能有多个页面连接，只有当前登记的这个连接关闭时才移除
                if (this.clients[groupId] && this.clients[groupId][devInfo.deviceId] === ws) {
                    delete this.clients[groupId][devInfo.deviceId]
                    this.sendGroupMsg(groupId, {msgEvent: MsgType.ping})
                }
            });
        });
    }

    /**
     * 发送command到client端
     * @param groupId
     * @param devId
     * @param msg
     */
    hasClient(groupId, devId) {
        return !!(this.clients[groupId] && this.clients[groupId][devId])
    }

    sendMsg(groupId, devId, msg) {
        console.log(`send[${devId}] msg:${JSON.stringify(msg)}`)
        let group = this.clients[groupId]
        if (!group || !group[devId]) {
            console.log(`send[${devId}] skipped: device not connected`)
            return
        }
        group[devId].send(JSON.stringify(msg))
        console.log('send success')
    }

    sendGroupMsg(groupId, msg) {
        console.log(`send group[${groupId}] msg:${JSON.stringify(msg)}`)
        let group = this.clients[groupId]
        if (!group) {
            return
        }
        Object.values(group).forEach(ws => {
            ws.send(JSON.stringify(msg))
        })
    }


    sendMasterDevMsg(type, msg) {
        let dev = Devs.getMasterDev()
        if (!dev) {
            console.log('send master msg skipped: master device not found')
            return
        }
        if (type === 'capture') {
            let filename = 'any-sync-screen-capture.png'
            fs.writeFile(
                path.join(resourcesPath, filename),
                Buffer.from(msg.replace('data:image/png;base64,', ''), 'base64'),
                (err) => {
                    if (!err) {
                        let fileHash = `dl/${filename}`
                        Devs.uploadEvent(dev.devId, filename, fileHash, msg.length)
                        if (!this.hasClient(dev.groupId, dev.devId)) {
                            pollEvents.push(dev.devId, {type: 'capture', fileHash: fileHash})
                        }
                        this.sendMsg(dev.groupId, dev.devId, {msgEvent: MsgType.capture, fileHash: fileHash})
                    } else {
                        console.log('save capture err', err)
                    }
                })
        }
    }

    /**
     * 接收client的command请求
     * @param groupId
     * @param devInfo
     * @param msg
     */
    receiveMsg(groupId, devInfo, msg) {
        console.log(`receive[${devInfo.deviceId}] msg:${msg}`)
        let msgObj
        try {
            msgObj = JSON.parse(msg)
        } catch (e) {
            console.log(`receive[${devInfo.deviceId}] invalid msg, ignored: ${msg}`)
            return
        }
        if (!msgObj || typeof msgObj !== 'object') {
            return
        }
        let msgEvent = msgObj.msgEvent
        let content = msgObj.content

        switch (msgEvent) {
            case MsgType.ping: {
                let wsIds = Object.keys(this.clients[groupId] || {})
                // 轮询客户端不在 WS 连接表里，需要合并最近轮询过的设备
                let onlineIds = Array.from(new Set([...wsIds, ...Devs.recentIds(10 * 1000)]))
                console.log('online devs:', onlineIds)
                let devs = Devs.checkDev(
                    devInfo.deviceId,
                    devInfo.show,
                    devInfo.cate,
                    onlineIds,
                    null,
                    groupId
                )

                this.sendMsg(groupId, devInfo.deviceId, {msgEvent: MsgType.sync, devs})
                break
            }
            case MsgType.pingGroup: {
                this.sendGroupMsg(groupId, {msgEvent: MsgType.ping})
                break
            }
            case MsgType.sync: {
                //content:{toDevId, syncType, content, fileHash}
                if (!content || !content.toDevId) {
                    console.log(`receive[${devInfo.deviceId}] sync msg missing toDevId, ignored`)
                    return
                }
                Devs.syncEvent(devInfo.deviceId, content)
                this.sendMsg(groupId, content.toDevId, {msgEvent: MsgType.ping})
                break
            }
            default: {
                console.log(`receive[${devInfo.deviceId}] unknown msgEvent: ${msgEvent}`)
            }
        }
    }


}

function newSyncWsManager(server) {
    return new SyncWsManager(server)
}

module.exports = {
    newSyncWsManager
}