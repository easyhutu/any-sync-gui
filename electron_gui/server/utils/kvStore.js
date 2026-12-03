const path = require('path')
const fs = require('fs')
require('dotenv').config()

const isElectron = !!process.versions.electron
const RUNTIME_KEYS = new Set(['sysInfo', 'resourceSize'])
const PERSISTED_KEYS = ['sysCfg', 'baiduCfg', 'captureCfg', 'electronCfg', 'copyImgCfg']
const SCHEMA_VERSION = 1

const DEFAULT_CONFIG = {
    sysCfg: {textHistoryMaxSize: 20, listenPort: 8000},
    copyImgCfg: {mode: 'maxEdge', maxEdge: 1600}
}

function readJson(file) {
    try {
        if (!fs.existsSync(file)) {
            return null
        }
        const data = JSON.parse(fs.readFileSync(file, 'utf-8'))
        return data && typeof data === 'object' ? data : null
    } catch (e) {
        console.log('parse json err:', e.message)
        return null
    }
}

function chmodPrivate(file) {
    try {
        if (file && fs.existsSync(file)) {
            fs.chmodSync(file, 0o600)
        }
    } catch (e) {
        // 忽略权限错误
    }
}

/**
 * 纯 Node 环境（单元测试/脚本）的兜底存储。
 * 正常运行在 Electron 主进程时会使用 electron-store。
 */
class JsonFileStore {
    constructor(filePath) {
        this.path = filePath
        this.store = readJson(filePath) || {}
    }

    get(key) {
        return this.store[key]
    }

    set(key, value) {
        this.store[key] = value
        this._save()
    }

    _save() {
        try {
            fs.mkdirSync(path.dirname(this.path), {recursive: true})
            const tmp = `${this.path}.tmp`
            fs.writeFileSync(tmp, JSON.stringify(this.store, null, 2))
            fs.renameSync(tmp, this.path)
            chmodPrivate(this.path)
        } catch (e) {
            console.log('write cfg err:', e.message)
        }
    }
}

function legacyPaths() {
    const paths = []
    // process.defaultApp 为 true 表示当前是 electron . 开发模式，
    // 此时 process.resourcesPath 指向 Electron 自身，不能用它做迁移来源
    if (isElectron && !process.defaultApp && process.resourcesPath) {
        paths.push(path.join(process.resourcesPath, 'any_sync_cfg.json'))
    }
    paths.push(path.join(process.cwd(), 'any_sync_cfg.json'))
    return paths
}

function migrateLegacy(store) {
    if (store.get('schemaVersion') !== undefined) {
        return
    }
    for (const file of legacyPaths()) {
        if (!file || !fs.existsSync(file)) {
            continue
        }
        const data = readJson(file)
        if (!data) {
            continue
        }
        PERSISTED_KEYS.forEach((key) => {
            if (data[key] !== undefined && data[key] !== null) {
                store.set(key, data[key])
            }
        })
        console.log(`migrated config from ${file}`)
        break
    }
    store.set('schemaVersion', SCHEMA_VERSION)
}

function applyDefaults(store) {
    Object.keys(DEFAULT_CONFIG).forEach((key) => {
        const current = store.get(key)
        if (current === undefined) {
            store.set(key, DEFAULT_CONFIG[key])
            return
        }
        if (current && typeof current === 'object' && !Array.isArray(current)) {
            const merged = Object.assign({}, DEFAULT_CONFIG[key], current)
            if (JSON.stringify(merged) !== JSON.stringify(current)) {
                store.set(key, merged)
            }
        }
    })
}

function createElectronStore() {
    const Store = require('electron-store')
    const {app} = require('electron')
    let cwd
    try {
        cwd = app.getPath('userData')
    } catch (e) {
        cwd = path.join(process.cwd(), '.lan-sync')
    }
    const store = new Store({
        name: 'settings',
        cwd,
        schema: {
            schemaVersion: {type: 'number'},
            sysCfg: {type: 'object'},
            baiduCfg: {type: 'object'},
            captureCfg: {type: 'object'},
            electronCfg: {type: 'object'},
            copyImgCfg: {type: 'object'}
        }
    })
    migrateLegacy(store)
    applyDefaults(store)
    chmodPrivate(store.path)
    return store
}

class KvStore {
    constructor(store) {
        this.store = store
        this.runtime = {}
        chmodPrivate(this.store.path)
    }

    get(key) {
        if (RUNTIME_KEYS.has(key)) {
            return this.runtime[key]
        }
        return this.store.get(key)
    }

    set(key, value) {
        if (RUNTIME_KEYS.has(key)) {
            this.runtime[key] = value
            return
        }
        this.store.set(key, value)
        chmodPrivate(this.store.path)
    }

    setAndUpdate(key, value) {
        if (RUNTIME_KEYS.has(key)) {
            this.runtime[key] = Object.assign({}, this.runtime[key], value)
            return
        }
        const current = this.store.get(key)
        if (current && typeof current === 'object' && !Array.isArray(current)
            && value && typeof value === 'object' && !Array.isArray(value)) {
            this.store.set(key, Object.assign({}, current, value))
        } else {
            this.store.set(key, value)
        }
        chmodPrivate(this.store.path)
    }

    // 兼容旧代码：合并持久配置与运行态
    get val() {
        return Object.assign({}, this.store.store, this.runtime)
    }
}

const store = isElectron
    ? createElectronStore()
    : new JsonFileStore(path.join(process.cwd(), 'any_sync_cfg.json'))

const kvStore = new KvStore(store)

function getWithFile(key) {
    return kvStore.get(key)
}

module.exports = {
    kvStore,
    getWithFile
}
