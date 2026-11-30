const crypto = require('crypto')
const os = require('os')
const path = require('path')
const {kvStore, getWithFile} = require('./kvStore')
const baiduTrans = require('./baiduTrans')

const DEVICE_ID_RE = /^[a-f0-9]{32}$/i
const STORED_TS_RE = /^(\d{13})_([\s\S]+)$/

function md5(content) {
    return crypto.createHash('md5').update(content).digest('hex')
}

function normalizeDeviceId(value) {
    if (typeof value !== 'string' || !DEVICE_ID_RE.test(value)) {
        return null
    }
    return value.toLowerCase()
}

function getDeviceInfo(req) {
    let ua = req.get('User-Agent') || ''
    let cate = 'pc'
    let phoneKey = ['iphone', 'android', 'ipad', 'pad']
    phoneKey.forEach(function (k) {
        if (ua.toLowerCase().indexOf(k) !== -1) {
            cate = 'phone'
        }
    })

    let devInfo = {
        deviceId: normalizeDeviceId(req.cookies.deviceId),
        show: ua.split(") ")[0] + ")",
        setCookie: false,
        name: 'deviceId',
        cate: cate
    }

    if (!devInfo.deviceId) {
        let rawCookie = req.cookies.deviceId
        devInfo.setCookie = true
        // 没有合法 cookie 时由 UA 派生稳定的设备 ID；非法 cookie 也参与派生，避免不同设备互相顶号
        devInfo.deviceId = md5(typeof rawCookie === 'string' && rawCookie ? `${ua}|${rawCookie}` : ua)
    }
    return devInfo

}

/**
 * 去掉文件名中的路径分隔符与非法字符，防止写到 resources 目录之外
 */
function safeOriginalName(name) {
    let base = path.basename(String(name === undefined || name === null ? '' : name))
    base = base
        .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
        .replace(/^\.+/, '')
        .replace(/[. ]+$/, '')
        .trim()
    return base || 'unnamed'
}

/**
 * 落盘文件名：{deviceId}_{13位时间戳}_{原始文件名}
 * 时间戳既保证同名文件不会互相覆盖，也方便还原原文件名
 */
function buildStoredFileName(deviceId, originalName) {
    let prefix = DEVICE_ID_RE.test(deviceId || '') ? deviceId.toLowerCase() : 'device'
    return `${prefix}_${Date.now()}_${safeOriginalName(originalName)}`
}

/**
 * 从落盘文件名还原原始文件名（兼容旧格式 {deviceId}_{原始文件名}）
 */
function originalNameFromStored(storedName) {
    let base = path.basename(String(storedName === undefined || storedName === null ? '' : storedName))
    if (base.length > 33 && DEVICE_ID_RE.test(base.slice(0, 32)) && base.charAt(32) === '_') {
        let rest = base.slice(33)
        let matched = rest.match(STORED_TS_RE)
        return matched ? matched[2] : rest
    }
    return base
}

const VIRTUAL_IFACE_RE = /^(awdl|llw|utun|bridge|docker|veth|vmnet|vboxnet|tap|tun|lo|zt|wg|ham|gif)/i
const PHYSICAL_IFACE_RE = /^(en|eth|wlan|wl|wlp|eno|ens|enp)/i

function getLocalDeviceIp() {
    let ipInfo = os.networkInterfaces()
    let candidates = []

    Object.keys(ipInfo).forEach((netKey) => {
        (ipInfo[netKey] || []).forEach((value) => {
            if (value.family !== 'IPv4' || value.internal || value.address === '127.0.0.1') {
                return
            }
            // 跳过 169.254.x.x 链路本地地址
            if (value.address.indexOf('169.254.') === 0) {
                return
            }
            let score = 0
            if (VIRTUAL_IFACE_RE.test(netKey)) {
                score -= 100
            }
            if (PHYSICAL_IFACE_RE.test(netKey)) {
                score += 10
            }
            // 常见家用/办公网段优先，公网或非典型网段靠后
            if (value.address.indexOf('192.168.') === 0) {
                score += 3
            } else if (value.address.indexOf('10.') === 0) {
                score += 2
            } else if (/^172\.(1[6-9]|2\d|3[01])\./.test(value.address)) {
                score += 1
            }
            candidates.push({name: netKey, ip: value.address, score})
        })
    })

    if (candidates.length === 0) {
        return ''
    }
    candidates.sort((a, b) => (b.score - a.score) || a.name.localeCompare(b.name))
    return candidates[0].ip
}


module.exports = {
    getDeviceInfo,
    getLocalDeviceIp,
    safeOriginalName,
    buildStoredFileName,
    originalNameFromStored,
    kvStore,
    baiduTrans,
    getWithFile
}
