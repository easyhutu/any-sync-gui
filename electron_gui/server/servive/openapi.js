const {Devs} = require("../model");
const pollEvents = require("../model/pollEvents");
const {toBase64} = require("request/lib/helpers");

function batchDevices(req, res) {
    res.send(Devs.devs)
}

function openUrl(req, res) {
    let groupId = req.body.groupId
    let devId = req.body.devId
    let url = req.body.url
    let autoOpen =  req.body.autoOpen === 'True'
    console.log(groupId, devId, url)
    if (global.SYNCWS.hasClient(groupId, devId)) {
        global.SYNCWS.sendMsg(groupId, devId, {msgEvent: 'openUrl', url: url, autoOpen: autoOpen})
    } else {
        pollEvents.push(devId, {type: 'openUrl', url: url, autoOpen: autoOpen})
    }
    res.send('success')
}

module.exports = {
    batchDevices, openUrl
}