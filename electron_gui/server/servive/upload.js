const multer = require('multer')
const {getDeviceInfo, buildStoredFileName, originalNameFromStored} = require('./../utils')
const {Devs} = require('./../model')
const {resourcesPath, ipcRemoteFunc} = require('./../config')

const storage = multer.diskStorage({
    fieldSize: 1024 * 1024 * 1025,
    destination: function (req, file, cb) {
        cb(null, resourcesPath)
    },
    filename: function (req, file, cb) {
        let devInfo = getDeviceInfo(req)
        let originalName = (typeof req.body.filename === 'string' && req.body.filename) || file.originalname
        // 文件名带上时间戳：同名文件不会互相覆盖；同时过滤路径分隔符，防止写出 resources 目录
        cb(null, buildStoredFileName(devInfo.deviceId, originalName));
    }

})

const uploadHandler = multer({storage})

function uploadFunc(req, res, next) {
    if (!req.file) {
        res.status(400).send('no file uploaded')
        return
    }
    let devInfo = getDeviceInfo(req)
    let fileInfo = req.file
    let fileHash = `dl/${fileInfo.filename}`
    Devs.uploadEvent(devInfo.deviceId, originalNameFromStored(fileInfo.filename), fileHash, fileInfo.size)
    res.send(fileHash)
}

function downloadFileMaster(req, res, next) {
    let url = req.body.url
    ipcRemoteFunc.doFunc(url)
    res.send({status: 'ok'})
}

module.exports = {
    uploadFunc,
    uploadHandler,
    downloadFileMaster
}