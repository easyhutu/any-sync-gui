const MAX_EVENTS_PER_DEVICE = 50
const EVENT_TTL = 5 * 60 * 1000

let seq = 0
const queues = {}

/**
 * 给轮询客户端排队一个事件（仅在 WS 不可达时使用）
 */
function push(devId, event) {
    if (!devId) {
        return null
    }
    seq += 1
    const item = Object.assign({}, event, {seq: seq, ts: Date.now()})
    if (!queues[devId]) {
        queues[devId] = []
    }
    queues[devId].push(item)
    if (queues[devId].length > MAX_EVENTS_PER_DEVICE) {
        queues[devId].splice(0, queues[devId].length - MAX_EVENTS_PER_DEVICE)
    }
    return item
}

/**
 * 取出某设备 seq 之后、未过期的事件
 */
function take(devId, since) {
    const now = Date.now()
    const list = (queues[devId] || []).filter((item) => now - item.ts <= EVENT_TTL)
    if (list.length) {
        queues[devId] = list
    } else {
        delete queues[devId]
    }
    return list.filter((item) => item.seq > since)
}

module.exports = {
    push,
    take
}
