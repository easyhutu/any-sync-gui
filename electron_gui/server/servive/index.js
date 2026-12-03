const ping = require('./ping')
const syncWSMng = require('./sync')
const upload = require('./upload')
const anySetting = require('./anysetting')
const openApi = require('./openapi')
const poll = require('./poll')

module.exports = {
    ping, syncWSMng, upload, anySetting, openApi, poll
}
