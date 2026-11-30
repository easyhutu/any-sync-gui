<template>
    <div class="settings-page">
        <div class="settings-shell">
            <!-- 左侧导航 -->
            <aside class="settings-sidebar">
                <div class="brand">
                    <div class="brand-mark">
                        <b-icon icon="arrow-left-right"></b-icon>
                    </div>
                    <div class="brand-text">
                        <span class="brand-name">Lan同步</span>
                        <span class="brand-sub">设置</span>
                    </div>
                </div>

                <nav class="nav">
                    <button v-for="(tab, idx) in tabList"
                            :key="tab.key"
                            type="button"
                            class="nav-item"
                            :class="{ active: activeTab === idx }"
                            @click="selectTab(idx, $event)">
                        <b-icon :icon="tab.icon" class="nav-icon"></b-icon>
                        <span>{{ tab.title }}</span>
                    </button>
                </nav>

                <div class="sidebar-foot">
                    <span class="status-dot"></span>
                    本地服务运行中
                </div>
            </aside>

            <!-- 右侧内容 -->
            <main class="settings-main">
                <header class="page-head">
                    <h1>{{ currentTab.title }}</h1>
                    <p>{{ currentTab.desc }}</p>
                </header>

                <transition name="fade-slide" mode="out-in">
                    <div :key="activeTab" class="page-body">
                        <!-- 文本翻译 -->
                        <template v-if="activeTab === 0">
                            <div class="notice">
                                <b-icon icon="info-circle" class="notice-icon"></b-icon>
                                <span>百度翻译 API 初次申请有免费 500 万字符额度，<a
                                        href="https://fanyi-api.baidu.com" target="_blank" rel="noopener">前往申请</a></span>
                            </div>

                            <div class="panel-card">
                                <div class="row-item">
                                    <div class="row-label">
                                        <span>API Key</span>
                                        <small>百度翻译开放平台的 AppID</small>
                                    </div>
                                    <div class="row-control">
                                        <b-form-input v-model="baiduAppid" class="ctl-input"
                                                      placeholder="请输入 AppID"></b-form-input>
                                    </div>
                                </div>

                                <div class="row-item">
                                    <div class="row-label">
                                        <span>Secret Key</span>
                                        <small>仅保存在本机配置文件中</small>
                                    </div>
                                    <div class="row-control">
                                        <b-input-group class="ctl-input">
                                            <b-form-input v-model="baiduSecret"
                                                          :type="showSecret ? 'text' : 'password'"
                                                          placeholder="请输入密钥"></b-form-input>
                                            <b-input-group-append>
                                                <b-button class="eye-btn" variant="link"
                                                          @click="showSecret = !showSecret">
                                                    <b-icon :icon="showSecret ? 'eye-slash' : 'eye'"></b-icon>
                                                </b-button>
                                            </b-input-group-append>
                                        </b-input-group>
                                    </div>
                                </div>

                                <div class="row-item">
                                    <div class="row-label">
                                        <span>启用自动翻译</span>
                                        <small>同步文本时点击文字显示翻译结果</small>
                                    </div>
                                    <div class="row-control">
                                        <b-form-checkbox v-model="enableBaiduTrans" class="flat-switch m-0"
                                                         switch @change="clickBaiduTrans"></b-form-checkbox>
                                    </div>
                                </div>
                            </div>

                            <div class="actions">
                                <b-button class="btn-accent" @click="saveSetting(modes.baiduCfg)">保存</b-button>
                            </div>
                        </template>

                        <!-- 截屏配置 -->
                        <template v-else-if="activeTab === 1">
                            <div class="panel-card">
                                <div class="row-item">
                                    <div class="row-label">
                                        <span>启用截屏</span>
                                        <small>使用全局快捷键截屏，并分享给选中的设备</small>
                                    </div>
                                    <div class="row-control">
                                        <b-form-checkbox v-model="enableCapture" class="flat-switch m-0"
                                                         switch @change="clickEnableCapture"></b-form-checkbox>
                                    </div>
                                </div>

                                <div class="row-item">
                                    <div class="row-label">
                                        <span>快捷键</span>
                                        <small>修改后需重启应用生效</small>
                                    </div>
                                    <div class="row-control">
                                        <div class="segmented">
                                            <button v-for="opt in captureKeysOptions"
                                                    :key="opt.val"
                                                    type="button"
                                                    :class="{ active: captureKey === opt.val }"
                                                    @click="setCaptureKey(opt.val)">
                                                {{ opt.name }}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div class="hint-line">
                                <b-icon icon="keyboard"></b-icon>
                                当前快捷键：{{ captureKey || dftCaptureKey }}
                            </div>
                        </template>

                        <!-- 复制图片 -->
                        <template v-else-if="activeTab === 2">
                            <div class="notice soft">
                                <b-icon icon="images" class="notice-icon"></b-icon>
                                <span>手机截图的像素通常是屏幕的 2～3 倍，直接粘贴会显得特别大。这里的设置只影响复制到剪贴板，下载原图不受影响。</span>
                            </div>

                            <div class="panel-card">
                                <div class="row-item">
                                    <div class="row-label">
                                        <span>处理方式</span>
                                        <small>选择复制到剪贴板时的图片尺寸规则</small>
                                    </div>
                                    <div class="row-control">
                                        <div class="segmented">
                                            <button type="button" :class="{ active: copyImgMode === 'maxEdge' }"
                                                    @click="setCopyImgMode('maxEdge')">限制最长边</button>
                                            <button type="button" :class="{ active: copyImgMode === 'original' }"
                                                    @click="setCopyImgMode('original')">保持原图</button>
                                        </div>
                                    </div>
                                </div>

                                <div class="row-item" :class="{ disabled: copyImgMode === 'original' }">
                                    <div class="row-label">
                                        <span>最长边</span>
                                        <small>超过该尺寸的图片会等比缩小后复制；选手机长边可让粘贴大小接近手机屏幕</small>
                                    </div>
                                    <div class="row-control">
                                        <b-form-select v-model="copyImgMaxEdge"
                                                       :options="maxEdgeOptions"
                                                       :disabled="copyImgMode === 'original'"
                                                       class="ctl-select ctl-select-wide"
                                                       @change="saveCopyImgCfg"></b-form-select>
                                    </div>
                                </div>
                            </div>

                            <div class="hint-line">
                                <b-icon icon="aspect-ratio"></b-icon>
                                {{ copyImgSample }} · 修改后自动保存
                            </div>
                        </template>

                        <!-- 其他设置 -->
                        <template v-else-if="activeTab === 3">
                            <div class="panel-card">
                                <div class="row-item">
                                    <div class="row-label">
                                        <span>自动打开文件夹</span>
                                        <small>下载完成后自动在文件管理器中定位文件</small>
                                    </div>
                                    <div class="row-control">
                                        <b-form-checkbox v-model="enableAutoOpenFolder" class="flat-switch m-0"
                                                         switch @change="clickEnableAutoOpenFolder"></b-form-checkbox>
                                    </div>
                                </div>

                                <div class="row-item">
                                    <div class="row-label">
                                        <span>最大文本记录数量</span>
                                        <small>每个设备保留的文本同步历史条数</small>
                                    </div>
                                    <div class="row-control">
                                        <b-form-select v-model="textHistoryMaxSize"
                                                       :options="textMaxOptions"
                                                       class="ctl-select"
                                                       @change="saveSetting(modes.sysCfg, { toast: false })"></b-form-select>
                                    </div>
                                </div>

                                <div class="row-item">
                                    <div class="row-label">
                                        <span>监听端口</span>
                                        <small>修改后重启应用生效，范围 1024 - 65535</small>
                                    </div>
                                    <div class="row-control">
                                        <b-form-input v-model="listenPort" type="number" min="1024" max="65535"
                                                      placeholder="8000" class="ctl-port"></b-form-input>
                                        <b-button class="btn-soft" :disabled="portSaving" @click="savePort">
                                            {{ portSaving ? '应用中…' : '应用' }}
                                        </b-button>
                                    </div>
                                </div>

                                <div class="row-item">
                                    <div class="row-label">
                                        <span>清除缓存</span>
                                        <small>删除所有设备的同步记录与已上传文件，操作不可撤销</small>
                                    </div>
                                    <div class="row-control">
                                        <b-button class="btn-danger-soft" @click="clearSyncCache">清除缓存</b-button>
                                    </div>
                                </div>
                            </div>

                            <div class="hint-line">
                                <b-icon icon="check2"></b-icon>
                                开关与下拉选项修改后立即生效，监听端口需重启应用
                            </div>
                        </template>

                        <!-- 系统信息 -->
                        <template v-else>
                            <div class="panel-card">
                                <div class="row-item">
                                    <div class="row-label">
                                        <span>缓存目录</span>
                                        <small>已使用 {{ resourceSize }}</small>
                                    </div>
                                    <div class="row-control path-control">
                                        <span class="mono">{{ sysInfo.resource || '-' }}</span>
                                        <b-button class="btn-soft btn-mini" @click="copyText(sysInfo.resource)">
                                            复制
                                        </b-button>
                                    </div>
                                </div>

                                <div class="row-item">
                                    <div class="row-label"><span>监听端口</span></div>
                                    <div class="row-control">
                                        <span class="value-text">{{ sysInfo.listenPort || listenPort || '-' }}</span>
                                    </div>
                                </div>

                                <div class="row-item">
                                    <div class="row-label"><span>运行环境</span></div>
                                    <div class="row-control">
                                        <span class="tag">{{ sysInfo.env || 'production' }}</span>
                                    </div>
                                </div>

                                <div class="row-item">
                                    <div class="row-label"><span>项目地址</span></div>
                                    <div class="row-control">
                                        <span class="mono">github.com/easyhutu/any-sync-gui</span>
                                    </div>
                                </div>
                            </div>

                            <div class="about-foot">
                                <span class="tag">Vue 2</span>
                                <span class="tag">Electron</span>
                                <span>局域网文本与文件同步工具</span>
                            </div>
                        </template>
                    </div>
                </transition>
            </main>
        </div>
    </div>
</template>

<script>
export default {
    name: 'settingPage',
    data() {
        return {
            activeTab: 0,
            tabList: [
                {
                    key: 'translate',
                    title: '文本翻译',
                    icon: 'translate',
                    desc: '为同步文本提供实时翻译，需要百度翻译开放平台的应用密钥。'
                },
                {
                    key: 'capture',
                    title: '截屏',
                    icon: 'camera',
                    desc: '使用全局快捷键截取屏幕，并可将截图分享给已连接的设备。'
                },
                {
                    key: 'copyImg',
                    title: '复制图片',
                    icon: 'images',
                    desc: '控制复制图片时的尺寸，避免手机高分辨率截图粘贴后过大。'
                },
                {
                    key: 'general',
                    title: '通用',
                    icon: 'sliders',
                    desc: '端口、历史记录与本地缓存等通用选项。'
                },
                {
                    key: 'about',
                    title: '关于',
                    icon: 'info-circle',
                    desc: '运行环境与缓存位置。'
                }
            ],
            modes: {
                clearSync: 'clearSync',
                captureCfg: 'captureCfg',
                baiduCfg: 'baiduCfg',
                sysCfg: 'sysCfg',
                copyImgCfg: 'copyImgCfg'
            },
            settingUrl: `${window.location.origin}/setting`,
            baiduAppid: null,
            baiduSecret: null,
            enableBaiduTrans: false,
            showSecret: false,
            enableCapture: false,
            enableAutoOpenFolder: false,
            captureKey: null,
            sysInfo: {},
            textHistoryMaxSize: 20,
            resourceSize: '0.00K',
            groupId: 1,
            dftCaptureKey: 'Alt + S',
            captureKeysOptions: [
                {
                    val: 'Alt + S',
                    name: '⌥ / Alt + S'
                },
                {
                    val: 'CommandOrControl + Shift + S',
                    name: '⌘ / Ctrl + Shift + S'
                }
            ],
            textMaxOptions: [
                {text: '10', value: 10},
                {text: '20', value: 20},
                {text: '30', value: 30},
                {text: '50', value: 50}
            ],
            copyImgMode: 'maxEdge',
            copyImgMaxEdge: 1600,
            listenPort: null,
            portSaving: false
        }
    },
    computed: {
        currentTab() {
            return this.tabList[this.activeTab] || {}
        },
        maxEdgeOptions() {
            return [
                {
                    label: '手机屏幕尺寸（长边）',
                    options: [
                        {value: 800, text: '800 px · 360×800 安卓常见'},
                        {value: 844, text: '844 px · 390×844 iPhone 12/13/14'},
                        {value: 852, text: '852 px · 393×852 iPhone 14 Pro/15/16'},
                        {value: 896, text: '896 px · 414×896 iPhone XR/11'},
                        {value: 915, text: '915 px · 412×915 Pixel'},
                        {value: 932, text: '932 px · 430×932 iPhone Pro Max'}
                    ]
                },
                {
                    label: '高清尺寸',
                    options: [
                        {value: 1280, text: '1280 px'},
                        {value: 1600, text: '1600 px'},
                        {value: 1920, text: '1920 px'},
                        {value: 2560, text: '2560 px'}
                    ]
                }
            ]
        },
        copyImgSample() {
            if (this.copyImgMode === 'original') {
                return '当前设置：保持原始像素，不缩放'
            }
            let maxEdge = parseInt(this.copyImgMaxEdge) || 1600
            let width = 1179
            let height = 2556
            let longest = Math.max(width, height)
            if (longest <= maxEdge) {
                return `示例：${width} × ${height} 的截图无需缩放`
            }
            let scale = maxEdge / longest
            return `示例：${width} × ${height} 的手机截图 → ${Math.round(width * scale)} × ${Math.round(height * scale)} px`
        }
    },
    mounted() {
        this.getSetting()
    },
    methods: {
        selectTab(idx, event) {
            this.activeTab = idx
            // 窄屏下导航可横向滚动，切换后把当前项滚到可见区域
            let target = event && event.currentTarget
            if (target && target.scrollIntoView) {
                target.scrollIntoView({behavior: 'smooth', block: 'nearest', inline: 'center'})
            }
        },
        getSetting() {
            this.$http.get(this.settingUrl).then((resp) => {
                let data = resp.data || {}
                let baiduCfg = data.baiduCfg
                let captureCfg = data.captureCfg
                let electronCfg = data.electronCfg
                let sysCfg = data.sysCfg
                let copyImgCfg = data.copyImgCfg
                this.sysInfo = data.sysInfo || {}
                this.resourceSize = data.resourceSize || '0.00K'
                if (baiduCfg) {
                    this.baiduAppid = baiduCfg.baiduAppid
                    this.baiduSecret = baiduCfg.baiduSecret
                    this.enableBaiduTrans = baiduCfg.enableBaiduTrans
                }
                if (captureCfg) {
                    this.captureKey = captureCfg.captureKey ? captureCfg.captureKey : this.dftCaptureKey
                    this.enableCapture = captureCfg.enableCapture
                } else {
                    this.captureKey = this.dftCaptureKey
                }
                if (electronCfg) {
                    this.enableAutoOpenFolder = electronCfg.enableAutoOpenFolder
                }
                if (sysCfg) {
                    this.textHistoryMaxSize = sysCfg.textHistoryMaxSize
                    this.listenPort = sysCfg.listenPort || this.sysInfo.listenPort
                }
                if (copyImgCfg) {
                    this.copyImgMode = copyImgCfg.mode === 'original' ? 'original' : 'maxEdge'
                    this.copyImgMaxEdge = parseInt(copyImgCfg.maxEdge) || 1600
                }
            })
        },
        saveSetting(mode, opts) {
            opts = opts || {}
            let cfg = {
                mode: mode,
                groupId: this.groupId,
                baiduCfg: {
                    baiduAppid: this.baiduAppid,
                    baiduSecret: this.baiduSecret,
                    enableBaiduTrans: this.enableBaiduTrans
                },
                captureCfg: {
                    enableCapture: this.enableCapture,
                    captureKey: this.captureKey
                },
                electronCfg: {
                    enableAutoOpenFolder: this.enableAutoOpenFolder
                },
                sysCfg: {
                    textHistoryMaxSize: this.textHistoryMaxSize
                },
                copyImgCfg: {
                    mode: this.copyImgMode,
                    maxEdge: parseInt(this.copyImgMaxEdge) || 1600
                }
            }
            try {
                window.ipc.send('saveSetting', cfg)
            } catch (e) {
                console.log('ipc send error', e)
            }
            this.$http.post(this.settingUrl, cfg).then(() => {
                if (opts.toast === false) {
                    return
                }
                let msg = opts.message || '配置已保存'
                if (mode === this.modes.captureCfg && !opts.message) {
                    msg = '配置已保存，重启应用后生效'
                }
                if (mode === this.modes.clearSync) {
                    msg = '所有设备同步数据已清除'
                }
                this.$bvToast.toast(msg, {
                    title: '提示',
                    variant: 'info',
                    solid: true,
                    autoHideDelay: 2600,
                })
            }).catch(() => {
                this.$bvToast.toast('保存失败，请稍后重试', {
                    title: '错误',
                    variant: 'danger',
                    solid: true,
                    autoHideDelay: 3000,
                })
            })
        },
        clickBaiduTrans() {
            if (this.baiduAppid && this.baiduSecret) {
                this.saveSetting(this.modes.baiduCfg)
            } else {
                this.$bvToast.toast('启用翻译必须填写 API Key、Secret Key', {
                    title: '警告',
                    variant: 'warning',
                    solid: true,
                    autoHideDelay: 3000,
                })
                this.enableBaiduTrans = false
            }
        },
        clickEnableCapture() {
            this.saveSetting(this.modes.captureCfg)
        },
        setCaptureKey(key) {
            if (this.captureKey === key) {
                return
            }
            this.captureKey = key
            this.saveSetting(this.modes.captureCfg)
        },
        clickEnableAutoOpenFolder() {
            this.saveSetting(this.modes.electronCfg, {toast: false})
        },
        setCopyImgMode(mode) {
            if (this.copyImgMode === mode) {
                return
            }
            this.copyImgMode = mode
            this.saveCopyImgCfg()
        },
        saveCopyImgCfg() {
            this.saveSetting(this.modes.copyImgCfg, {toast: false})
        },
        clearSyncCache() {
            if (!window.confirm('确定清除所有设备的同步记录与已上传文件吗？此操作不可撤销。')) {
                return
            }
            this.saveSetting(this.modes.clearSync)
        },
        savePort() {
            let port = parseInt(this.listenPort)
            if (!port || port < 1024 || port > 65535) {
                this.$bvToast.toast('端口范围需在 1024-65535 之间', {
                    title: '警告',
                    variant: 'warning',
                    solid: true,
                    autoHideDelay: 3000,
                })
                return
            }
            if (port === parseInt(this.sysInfo.listenPort)) {
                this.$bvToast.toast('端口未变更', {
                    title: '提示',
                    variant: 'info',
                    solid: true,
                    autoHideDelay: 2000,
                })
                return
            }
            this.portSaving = true
            this.$http.post(this.settingUrl, {mode: 'portCfg', port: port}).then(() => {
                this.portSaving = false
                this.$bvToast.toast(`端口将变更为 ${port}，应用即将重启...`, {
                    title: '提示',
                    variant: 'success',
                    solid: true,
                    autoHideDelay: 3000,
                })
                setTimeout(() => {
                    try {
                        window.ipc.send('relaunchApp')
                    } catch (e) {
                        // 非 Electron 环境，提示用户手动刷新
                        window.location.href = `http://${window.location.hostname}:${port}`
                    }
                }, 1500)
            }).catch(() => {
                this.portSaving = false
                this.$bvToast.toast('端口保存失败，请检查端口是否被占用', {
                    title: '错误',
                    variant: 'danger',
                    solid: true,
                    autoHideDelay: 3000,
                })
            })
        },
        copyText(text) {
            if (!text) {
                return
            }
            let done = () => {
                this.$bvToast.toast('已复制', {
                    title: '提示',
                    variant: 'info',
                    solid: true,
                    autoHideDelay: 1600,
                })
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done).catch(() => this.fallbackCopy(text, done))
            } else {
                this.fallbackCopy(text, done)
            }
        },
        fallbackCopy(text, done) {
            let textarea = document.createElement('textarea')
            textarea.value = text
            textarea.style.position = 'fixed'
            textarea.style.opacity = '0'
            document.body.appendChild(textarea)
            textarea.select()
            try {
                document.execCommand('copy')
                done()
            } catch (e) {
                console.log('copy text err', e)
            }
            document.body.removeChild(textarea)
        }
    }
}
</script>

<style scoped>
.settings-page {
    --bg: #f7f9fa;
    --panel: #ffffff;
    --sidebar-bg: #f1f4f6;
    --line: #e8edf1;
    --line-soft: #f1f4f7;
    --text: #26313c;
    --muted: #8b95a4;
    --accent: #2ea88a;
    --accent-dark: #238a70;
    --accent-soft: #e8f6f1;
    --danger: #dd5f65;
    --danger-soft: #fdeeee;
    --radius: 12px;

    box-sizing: border-box;
    min-height: 100vh;
    margin-top: -60px;
    background: var(--bg);
    color: var(--text);
    text-align: left;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    font-size: 13px;
    -webkit-font-smoothing: antialiased;
}

.settings-page *,
.settings-page *::before,
.settings-page *::after {
    box-sizing: border-box;
}

.settings-shell {
    display: flex;
    height: 100vh;
    overflow: hidden;
}

/* ---------- 侧边栏 ---------- */
.settings-sidebar {
    width: 184px;
    flex-shrink: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 18px 12px 14px;
    background: var(--sidebar-bg);
    border-right: 1px solid var(--line);
}

.brand {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 8px 20px;
}

.brand-mark {
    width: 32px;
    height: 32px;
    border-radius: 9px;
    background: var(--accent);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    box-shadow: 0 2px 6px rgba(46, 168, 138, 0.25);
}

.brand-name {
    display: block;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.2px;
    color: var(--text);
}

.brand-sub {
    display: block;
    margin-top: 1px;
    font-size: 11px;
    color: var(--muted);
}

.nav {
    display: flex;
    flex-direction: column;
    flex-wrap: nowrap;
    gap: 2px;
}

.nav-item {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    height: 36px;
    padding: 0 10px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: #5c6674;
    font-size: 13px;
    text-align: left;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.nav-item:hover {
    background: rgba(38, 49, 60, 0.05);
    color: var(--text);
}

.nav-item.active {
    background: #fff;
    color: var(--accent-dark);
    font-weight: 600;
    box-shadow: 0 1px 3px rgba(28, 40, 54, 0.08);
}

.nav-item:focus {
    outline: none;
}

.nav-item:focus-visible,
.segmented button:focus-visible {
    outline: 2px solid rgba(46, 168, 138, 0.35);
    outline-offset: 1px;
}

.nav-icon {
    width: 16px;
    font-size: 14px;
    text-align: center;
    opacity: 0.9;
}

.sidebar-foot {
    margin-top: auto;
    padding: 12px 10px 2px;
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 11px;
    color: var(--muted);
}

.status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #3ecf9a;
    box-shadow: 0 0 0 3px rgba(62, 207, 154, 0.15);
}

/* ---------- 主内容 ---------- */
.settings-main {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 30px 34px 34px;
    overflow-y: auto;
}

.page-head {
    margin-bottom: 20px;
}

.page-head h1 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.2px;
    color: var(--text);
}

.page-head p {
    margin: 6px 0 0;
    font-size: 12px;
    line-height: 1.6;
    color: var(--muted);
}

.page-body {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

/* ---------- 卡片与行 ---------- */
.panel-card {
    padding: 2px 18px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
}

.row-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    min-height: 56px;
    padding: 12px 0;
    border-bottom: 1px solid var(--line-soft);
    transition: opacity 0.15s ease;
}

.row-item:last-child {
    border-bottom: 0;
}

.row-item.disabled {
    opacity: 0.5;
}

.row-label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.row-label > span {
    font-size: 13px;
    font-weight: 500;
    color: var(--text);
}

.row-label small {
    font-size: 11.5px;
    line-height: 1.5;
    color: var(--muted);
}

.row-control {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 8px;
}

/* ---------- 提示 ---------- */
.notice {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 9px;
    background: var(--accent-soft);
    color: #337a67;
    font-size: 12px;
    line-height: 1.65;
}

.notice.soft {
    background: #eef4f7;
    color: #5d7182;
}

.notice a {
    color: var(--accent-dark);
    text-decoration: none;
    border-bottom: 1px dashed rgba(35, 138, 112, 0.4);
}

.notice a:hover {
    border-bottom-style: solid;
}

.notice-icon {
    margin-top: 2px;
    flex-shrink: 0;
}

.hint-line {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 4px;
    font-size: 11.5px;
    color: var(--muted);
}

/* ---------- 分段控件 ---------- */
.segmented {
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    background: #eef1f4;
    border-radius: 9px;
}

.segmented button {
    padding: 5px 12px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #63707f;
    font-size: 12.5px;
    white-space: nowrap;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.segmented button:hover {
    color: var(--text);
}

.segmented button.active {
    background: #fff;
    color: var(--accent-dark);
    font-weight: 600;
    box-shadow: 0 1px 3px rgba(28, 40, 54, 0.1);
}

/* ---------- 操作区 ---------- */
.actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}

.about-foot {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 4px;
    font-size: 11.5px;
    color: var(--muted);
}

.tag {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 6px;
    background: #eef3f5;
    color: #5c6a78;
    font-size: 11.5px;
    font-weight: 500;
}

.value-text {
    font-size: 12.5px;
    color: #4a5563;
}

.mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
    font-size: 12px;
    color: #5c6674;
    word-break: break-all;
    text-align: right;
}

.path-control {
    max-width: 62%;
}

/* ---------- Bootstrap 控件覆写 ---------- */
.settings-page ::v-deep .form-control {
    height: 34px;
    padding: 0 10px;
    font-size: 12.5px;
    color: var(--text);
    background: #fff;
    border: 1px solid #e2e8ee;
    border-radius: 8px;
    box-shadow: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.settings-page ::v-deep .form-control:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px rgba(46, 168, 138, 0.12);
}

.settings-page ::v-deep .form-control::placeholder {
    color: #b3bcc7;
}

.settings-page ::v-deep .custom-select {
    height: 34px;
    padding-top: 0;
    padding-bottom: 0;
    font-size: 12.5px;
    border: 1px solid #e2e8ee;
    border-radius: 8px;
    box-shadow: none;
}

.settings-page ::v-deep .custom-select:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px rgba(46, 168, 138, 0.12);
}

.ctl-input {
    width: 230px;
}

.ctl-select {
    width: 120px;
}

.ctl-select-wide {
    width: 270px;
}

.ctl-port {
    width: 110px;
}

.settings-page ::v-deep .input-group > .form-control {
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
}

.settings-page ::v-deep .input-group-append .btn {
    height: 34px;
    padding: 0 10px;
    color: var(--muted);
    background: #fff;
    border: 1px solid #e2e8ee;
    border-left: 0;
    border-radius: 0 8px 8px 0;
    box-shadow: none;
}

.settings-page ::v-deep .input-group-append .btn:hover {
    color: var(--accent-dark);
    background: #f8fafb;
}

.settings-page ::v-deep .custom-control-label::before {
    background-color: #e3e8ed;
    border-color: #e3e8ed;
}

.settings-page ::v-deep .custom-control-input:checked ~ .custom-control-label::before {
    background-color: var(--accent);
    border-color: var(--accent);
}

.settings-page ::v-deep .custom-control-input:focus ~ .custom-control-label::before {
    box-shadow: 0 0 0 3px rgba(46, 168, 138, 0.16);
}

.settings-page ::v-deep .custom-switch .custom-control-label::after {
    background-color: #fff;
}

.settings-page ::v-deep .btn {
    padding: 6px 14px;
    font-size: 12.5px;
    border-radius: 8px;
    box-shadow: none !important;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.settings-page ::v-deep .btn-accent {
    color: #fff;
    background: var(--accent);
    border: 1px solid var(--accent);
}

.settings-page ::v-deep .btn-accent:hover,
.settings-page ::v-deep .btn-accent:focus {
    color: #fff;
    background: var(--accent-dark);
    border-color: var(--accent-dark);
}

.settings-page ::v-deep .btn-soft {
    color: #4a5563;
    background: #fff;
    border: 1px solid var(--line);
}

.settings-page ::v-deep .btn-soft:hover {
    color: var(--text);
    background: #f6f9fa;
    border-color: #dce3e9;
}

.settings-page ::v-deep .btn-danger-soft {
    color: var(--danger);
    background: var(--danger-soft);
    border: 1px solid transparent;
}

.settings-page ::v-deep .btn-danger-soft:hover {
    color: #c94a4f;
    background: #fbdcdd;
}

.settings-page ::v-deep .btn-mini {
    padding: 4px 10px;
    font-size: 12px;
}

/* ---------- 过渡 ---------- */
.fade-slide-enter-active,
.fade-slide-leave-active {
    transition: opacity 0.18s ease, transform 0.18s ease;
}

.fade-slide-enter {
    opacity: 0;
    transform: translateY(4px);
}

.fade-slide-leave-to {
    opacity: 0;
    transform: translateY(-2px);
}

/* ---------- 窄屏 / 手机浏览器 ---------- */
@media (max-width: 640px) {
    .settings-shell {
        flex-direction: column;
        height: auto;
        min-height: 100vh;
        overflow: visible;
    }

    .settings-sidebar {
        position: sticky;
        top: 0;
        z-index: 10;
        width: 100%;
        height: auto;
        flex-wrap: nowrap;
        flex-direction: row;
        align-items: center;
        gap: 6px;
        padding: 10px 12px;
        border-right: 0;
        border-bottom: 1px solid var(--line);
        overflow-x: auto;
        scrollbar-width: none;
    }

    .settings-sidebar::-webkit-scrollbar {
        display: none;
    }

    .brand {
        padding: 0 6px 0 2px;
    }

    .brand-text,
    .sidebar-foot {
        display: none;
    }

    .nav {
        flex-direction: row;
        flex-shrink: 0;
        gap: 4px;
    }

    .nav-item {
        width: auto;
        height: 32px;
        padding: 0 10px;
        white-space: nowrap;
    }

    .settings-main {
        height: auto;
        overflow: visible;
        padding: 20px 16px 28px;
    }

    .row-item {
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        padding: 14px 0;
    }

    .row-control {
        width: 100%;
        flex-wrap: wrap;
    }

    .ctl-input,
    .ctl-select-wide,
    .path-control {
        width: 100%;
        max-width: 100%;
    }

    .mono {
        text-align: left;
    }
}
</style>
