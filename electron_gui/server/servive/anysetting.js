const {kvStore, baiduTrans} = require('../utils')
const {clearResources} = require('../config')
const {Devs, formatFileSize} = require("../model");

const MASKED_SECRET = '******'

function getSetting(req, res) {
    kvStore.set('resourceSize', formatFileSize(global.ResourceSize))
    let data = Object.assign({}, kvStore.val)
    if (data.baiduCfg) {
        data.baiduCfg = Object.assign({}, data.baiduCfg, {
            baiduSecret: data.baiduCfg.baiduSecret ? MASKED_SECRET : ''
        })
    }
    res.send(data)
}

function setSetting(req, res) {

    let mode = req.body.mode
    console.log('set setting mode:', mode)
    if (mode === 'baiduCfg') {
        let baiduCfg = req.body.baiduCfg || {}
        let existing = kvStore.get(baiduTrans.baiduCfgKey) || {}
        let secret = baiduCfg.baiduSecret
        if (!secret || secret === MASKED_SECRET) {
            secret = existing.baiduSecret
        }
        kvStore.setAndUpdate(baiduTrans.baiduCfgKey,
            new baiduTrans.baiduCfg(
                baiduCfg.baiduAppid, secret, baiduCfg.enableBaiduTrans).withCfgParam())
        // 只广播非敏感字段
        global.SYNCWS.sendGroupMsg(req.body.groupId, {
            msgEvent: 'anySetting',
            cfg: {
                baiduCfg: {
                    baiduAppid: baiduCfg.baiduAppid,
                    enableBaiduTrans: baiduCfg.enableBaiduTrans
                }
            }
        })
    }
    if (mode === 'captureCfg') {
        let captureCfg = req.body.captureCfg
        kvStore.setAndUpdate('captureCfg', captureCfg)
    }
    if (mode === 'electronCfg') {
        let electronCfg = req.body.electronCfg
        kvStore.setAndUpdate('electronCfg', electronCfg)
    }
    if (mode === 'copyImgCfg') {
        let copyImgCfg = req.body.copyImgCfg || {}
        let maxEdge = parseInt(copyImgCfg.maxEdge)
        if (!maxEdge || maxEdge < 320 || maxEdge > 8192) {
            maxEdge = 1600
        }
        let newCfg = {
            mode: copyImgCfg.mode === 'original' ? 'original' : 'maxEdge',
            maxEdge: maxEdge
        }
        kvStore.setAndUpdate('copyImgCfg', newCfg)
        // 通知已连接页面实时生效，无需重启或刷新
        global.SYNCWS.sendGroupMsg(req.body.groupId, {msgEvent: 'anySetting', cfg: {copyImgCfg: newCfg}})
    }
    if (mode === 'clearSync') {
        // 同时清理磁盘文件与已用大小统计，避免只清内存、磁盘和统计一直增长
        clearResources()
        Devs.clearSync(
            () => {
                global.SYNCWS.sendGroupMsg(req.body.groupId, {msgEvent: 'ping'})
            }
        )
    }
    if (mode === 'sysCfg') {
        let sysCfg = req.body.sysCfg
        kvStore.setAndUpdate('sysCfg', sysCfg)
        if (sysCfg.textHistoryMaxSize) {
            global.TextHistoryMaxSize = parseInt(sysCfg.textHistoryMaxSize)
        }
    }
    if (mode === 'portCfg') {
        let port = parseInt(req.body.port)
        console.log(port)
        if (port >= 1024 && port <= 65535) {
            kvStore.setAndUpdate('sysCfg', {listenPort: port})
            res.send('success')
            return
        } else {
            res.status(400).send('端口范围需在 1024-65535 之间')
            return
        }
    }

    res.send('success')
}

function transInfo(req, res) {
    let text = req.body.text
    baiduTrans.transAutoToZh(text).then((val) => {
        res.send(val)
    })
}

module.exports = {
    getSetting, setSetting, transInfo
}