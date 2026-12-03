<template>
    <div class="home-page">
        <div class="home-shell">
            <header class="app-header">
                <div class="brand">
                    <div class="brand-mark">
                        <b-icon icon="arrow-left-right"></b-icon>
                    </div>
                    <div class="brand-text">
                        <span class="brand-name">Lan同步</span>
                        <span class="brand-sub">局域网文本与文件同步</span>
                    </div>
                </div>

                <div class="share-quick">
                    <b-icon icon="link45deg" class="share-icon"></b-icon>
                    <span class="share-url user-select-all">{{ shareUrl || '正在获取本机地址…' }}</span>
                    <button type="button" class="icon-btn" title="复制分享地址" @click="copyShareUrl">
                        <b-icon icon="clipboard"></b-icon>
                    </button>
                </div>

                <div class="conn-pill"
                     :class="{ online: connectionOnline }"
                     :title="pollingActive ? 'WebSocket 不可用，已自动降级为 HTTP 轮询' : ''">
                    <span class="conn-dot"></span>
                    {{ connectionText }}
                </div>
            </header>

            <div v-if="!connectionOnline" class="debug-line">
                <b-icon icon="info-circle"></b-icon>
                连接诊断：WS {{ wsStateText }} ·
                {{ pollingActive ? (pollingOk ? '轮询正常' : '轮询异常') : '未启用轮询' }}
                · 构建 {{ buildHash }}
            </div>

            <div class="home-grid">
                <!-- 左栏：扫码与设备 -->
                <aside class="side-col">
                    <section v-show="!isMobile" class="panel qr-panel">
                        <div class="panel-head">
                            <div class="panel-title">
                                <b-icon icon="upc-scan"></b-icon>
                                扫码连接
                            </div>
                        </div>
                        <div class="qr-box">
                            <QrCodeComponent id="qrCode" :text="shareUrl" name="qrCode"></QrCodeComponent>
                        </div>
                        <p class="panel-hint">手机扫码，或在浏览器打开顶部地址，即可与此设备互传文本和文件。</p>
                    </section>

                    <section class="panel devices-panel">
                        <div class="panel-head">
                            <div class="panel-title">
                                <b-icon icon="display"></b-icon>
                                在线设备
                            </div>
                            <span class="count-pill">{{ onlineCount }}</span>
                        </div>

                        <div v-if="sortedDevs.length" class="device-list">
                            <button v-for="de in sortedDevs"
                                    :key="de.devId"
                                    type="button"
                                    class="device-item"
                                    :class="{ selected: choiceDev === de.devId, offline: !de.online }"
                                    :disabled="!de.online"
                                    :title="de.show"
                                    @click="clickChoiceDev(de)">
                                <span class="device-avatar">
                                    <b-icon :icon="genDevIcon(de.cate)"></b-icon>
                                </span>
                                <span class="device-meta">
                                    <span class="device-name-row">
                                        <span class="device-name">{{ shortDeviceName(de.show) }}</span>
                                        <span v-if="de.isMaster" class="master-tag">主设备</span>
                                    </span>
                                    <span class="device-sub" :title="de.show">{{ deviceSubtitle(de.show, de.cate) }}</span>
                                </span>
                                <span class="device-state">
                                    <b-icon v-if="choiceDev === de.devId" icon="check2"></b-icon>
                                    <span v-else class="state-dot"></span>
                                </span>
                            </button>
                        </div>
                        <div v-else class="empty-state">
                            <b-icon icon="inbox" font-scale="1.6"></b-icon>
                            <p>暂无其他在线设备</p>
                            <small>用手机扫描左侧二维码连接</small>
                        </div>

                        <div v-if="dev.isMaster" class="panel-foot">
                            <b-button class="btn-text-danger" @click="clearSyncCache">
                                <b-icon icon="trash"></b-icon>
                                清理同步缓存
                            </b-button>
                        </div>
                    </section>
                </aside>

                <!-- 右栏：同步内容 -->
                <main class="main-col">
                    <section class="panel self-panel">
                        <div class="self-info">
                            <span class="self-avatar">
                                <b-icon :icon="genDevIcon(dev.cate)"></b-icon>
                            </span>
                            <div class="self-meta">
                                <div class="self-name">{{ dev.show ? shortDeviceName(dev.show) : '当前设备' }}</div>
                                <div class="self-sub">{{ selfSubtitle }}</div>
                            </div>
                        </div>
                        <span v-if="dev.isMaster" class="master-chip">主设备</span>
                        <span v-else class="online-chip">在线</span>
                    </section>

                    <!-- 同步文件 -->
                    <section class="panel">
                        <div class="panel-head">
                            <div class="panel-title">
                                <b-icon icon="folder2-open"></b-icon>
                                同步文件
                            </div>
                            <span v-if="choiceDev" class="target-chip">
                                <b-icon icon="arrow-right"></b-icon>
                                <span class="target-name">{{ shortDeviceName(choiceDevShow) }}</span>
                            </span>
                            <span v-else class="target-chip muted">未选择设备</span>
                        </div>

                        <div v-if="!choiceDev" class="empty-state select-hint">
                            <b-icon icon="cursor" font-scale="1.6"></b-icon>
                            <p>先选择一个设备，再上传文件</p>
                        </div>
                        <uploader v-show="choiceDev" ref="uploader" :options="uploadOptions"
                                  @file-added="onFileAdded" @file-success="onFileUploadSuccess"
                                  class="sync-uploader">
                            <uploader-unsupport></uploader-unsupport>
                            <uploader-drop class="dropzone">
                                <div class="drop-icon">
                                    <b-icon icon="cloud-arrow-up"></b-icon>
                                </div>
                                <p class="drop-title">拖拽文件到这里，或</p>
                                <div class="drop-actions">
                                    <uploader-btn class="upload-chip">
                                        <b-icon icon="file-earmark"></b-icon>
                                        文件
                                    </uploader-btn>
                                    <uploader-btn class="upload-chip" :attrs="uploadAttrs">
                                        <b-icon icon="card-image"></b-icon>
                                        图片
                                    </uploader-btn>
                                    <uploader-btn class="upload-chip" :directory="true">
                                        <b-icon icon="folder"></b-icon>
                                        文件夹
                                    </uploader-btn>
                                    <b-button class="btn-text-danger" @click="clearUploadList">
                                        <b-icon icon="trash"></b-icon>
                                        清空列表
                                    </b-button>
                                </div>
                            </uploader-drop>
                            <uploader-list></uploader-list>
                        </uploader>
                        <p class="panel-hint">
                            <b-icon icon="folder-check"></b-icon>
                            上传完成后自动发送给选中的设备；文件保存在本机缓存目录
                        </p>
                    </section>

                    <!-- 收到的文件 -->
                    <section v-if="dev.syncFile && dev.syncFile.length" class="panel">
                        <div class="panel-head">
                            <div class="panel-title">
                                <b-icon icon="folder-check"></b-icon>
                                收到的文件
                            </div>
                            <span class="count-pill">{{ dev.syncFile.length }}</span>
                        </div>

                        <article v-for="(syncCard, idx) in dev.syncFile" :key="idx" class="file-group">
                            <header class="file-group-head">
                                <span class="msg-avatar">
                                    <b-icon icon="messenger"></b-icon>
                                </span>
                                <span class="msg-meta">
                                    <span class="msg-from" :title="syncCard.fromShow">
                                        {{ shortDeviceName(syncCard.fromShow) }}
                                    </span>
                                    <span class="msg-device-tag" :title="syncCard.fromShow">
                                        {{ deviceSubtitle(syncCard.fromShow) }}
                                    </span>
                                </span>
                                <span class="msg-time">{{ formatTime(syncCard.syncTime) }}</span>
                            </header>

                            <div class="file-list">
                                <div v-for="(syncDetail, didx) in syncCard.syncDetails" :key="didx" class="file-item">
                                    <span class="file-icon">
                                        <b-icon :icon="getFileIcon(syncDetail.fileExt)"></b-icon>
                                    </span>
                                    <div class="file-meta">
                                        <a v-if="dev.isMaster" class="file-name" href="javascript:void(0)"
                                           :title="syncDetail.show"
                                           @click="clickDownloadEvent(genUrl('/' + syncDetail.fileHash))">
                                            {{ syncDetail.show }}
                                        </a>
                                        <a v-else class="file-name" download :title="syncDetail.show"
                                           :href="genUrl('/' + syncDetail.fileHash)">
                                            {{ syncDetail.show }}
                                        </a>
                                        <span class="file-sub">{{ syncDetail.fileSize }}</span>
                                    </div>
                                    <div class="file-actions">
                                        <b-button class="btn-soft btn-mini"
                                                  @click="clickPreview(syncDetail.fileHash, syncDetail.fileExt, syncDetail.show)">
                                            查看
                                        </b-button>
                                        <b-button v-if="dev.isMaster" class="btn-soft btn-mini"
                                                  @click="clickDownloadEvent(genUrl('/' + syncDetail.fileHash))">
                                            下载
                                        </b-button>
                                        <a v-else class="btn btn-soft btn-mini"
                                           :href="genUrl('/' + syncDetail.fileHash)" download>下载</a>
                                    </div>
                                </div>
                            </div>
                        </article>
                    </section>
                    <!-- 同步文本 -->
                    <section class="panel">
                        <div class="panel-head">
                            <div class="panel-title">
                                <b-icon icon="chat-dots"></b-icon>
                                同步文本
                            </div>
                            <span v-if="choiceDev" class="target-chip">
                                <b-icon icon="arrow-right"></b-icon>
                                <span class="target-name">{{ shortDeviceName(choiceDevShow) }}</span>
                                <button type="button" class="chip-clear" title="取消选择" @click="clearChoiceDev">
                                    <b-icon icon="x-lg"></b-icon>
                                </button>
                            </span>
                            <span v-else class="target-chip muted">未选择设备</span>
                        </div>

                        <div class="composer" :class="{ disabled: !choiceDev }">
                            <b-form-textarea v-model="syncText"
                                             class="flat-textarea"
                                             :disabled="!choiceDev"
                                             :placeholder="choiceDev ? '输入要同步的文本，停止输入后自动发送…' : '请先选择一个设备'"
                                             rows="3"
                                             max-rows="6"></b-form-textarea>
                        </div>
                        <p class="panel-hint">
                            <b-icon icon="lightning-charge"></b-icon>
                            停止输入 0.5 秒后自动同步；再次点击已选设备可取消选择
                        </p>
                    </section>

                    <!-- 收到的文本 -->
                    <section v-if="dev.syncText && dev.syncText.length" class="panel">
                        <div class="panel-head">
                            <div class="panel-title">
                                <b-icon icon="inbox"></b-icon>
                                收到的文本
                            </div>
                            <span class="count-pill">{{ dev.syncText.length }}</span>
                        </div>

                        <div class="message-list">
                            <article v-for="(syncCard, idx) in dev.syncText" :key="idx" class="message-card">
                                <header class="message-head">
                                    <span class="msg-avatar">
                                        <b-icon icon="messenger"></b-icon>
                                    </span>
                                    <span class="msg-meta">
                                        <span class="msg-from" :title="syncCard.fromShow">
                                            {{ shortDeviceName(syncCard.fromShow) }}
                                        </span>
                                        <span class="msg-device-tag" :title="syncCard.fromShow">
                                            {{ deviceSubtitle(syncCard.fromShow) }}
                                        </span>
                                    </span>
                                    <span class="msg-time">{{ formatTime(syncCard.syncTime) }}</span>
                                    <span class="msg-actions">
                                        <button type="button" class="msg-action" title="历史记录"
                                                @click="showHistoryTextModalEvent(syncCard)">
                                            <b-icon icon="clock-history"></b-icon>
                                        </button>
                                        <button type="button" class="msg-action" title="复制"
                                                :id="'C' + idx"
                                                :data-clipboard-text="syncCard.syncDetails[syncCard.syncDetails.length - 1].content"
                                                @click="copyText('C' + idx)">
                                            <b-icon icon="clipboard"></b-icon>
                                        </button>
                                    </span>
                                </header>

                                <div class="message-body">
                                    <div v-if="!enableTranslate" class="user-select-all">
                                        {{ syncCard.syncDetails[syncCard.syncDetails.length - 1].content }}
                                    </div>
                                    <a v-else
                                       class="message-translate user-select-all"
                                       :id="'popover' + idx"
                                       href="javascript:void(0)"
                                       @click="clickTranslate">
                                        {{ syncCard.syncDetails[syncCard.syncDetails.length - 1].content }}
                                    </a>
                                    <b-popover v-if="enableTranslate" :target="'popover' + idx" placement="top"
                                               triggers="focus">
                                        <template #title>
                                            <b-icon icon="translate"></b-icon>
                                            <span class="popover-title">
                                                {{ transInfo.from }}
                                                <b-icon icon="arrow-right"></b-icon>
                                                {{ transInfo.to }}
                                            </span>
                                        </template>
                                        {{ transInfo.trans_result ? transInfo.trans_result[0].dst : '翻译中…' }}
                                    </b-popover>
                                </div>
                            </article>
                        </div>
                    </section>

                </main>
            </div>
        </div>

        <!-- 文本同步历史 -->
        <b-modal v-model="showHistoryTextModal" size="lg" centered hide-header hide-footer
                 modal-class="app-modal">
            <div class="modal-head">
                <div class="modal-head-main">
                    <span class="modal-icon"><b-icon icon="clock-history"></b-icon></span>
                    <div class="modal-head-text">
                        <div class="modal-title">文本同步历史</div>
                        <div class="modal-sub">
                            {{ shortDeviceName(historySyncCard.fromShow) }} · 共 {{ historyCount }} 条
                        </div>
                    </div>
                </div>
                <button type="button" class="modal-close" @click="showHistoryTextModal = false">
                    <b-icon icon="x-lg"></b-icon>
                </button>
            </div>

            <div class="history-list">
                <div v-for="(syncDetail, idx) in reverseSyncDetails(historySyncCard.syncDetails)" :key="idx"
                     class="history-item">
                    <span class="history-time">{{ formatTime(syncDetail.timestamp) }}</span>
                    <div class="history-content">{{ syncDetail.content }}</div>
                </div>
                <div v-if="!historyCount" class="empty-state">
                    <b-icon icon="inbox" font-scale="1.6"></b-icon>
                    <p>暂无历史记录</p>
                </div>
            </div>
        </b-modal>

        <!-- 文件预览 -->
        <b-modal v-model="showPreviewModal" size="lg" centered hide-header hide-footer modal-class="app-modal">
            <div class="modal-head">
                <div class="modal-head-main">
                    <span class="modal-icon">
                        <b-icon :icon="getFileIcon(previewDetail.ext)"></b-icon>
                    </span>
                    <div class="modal-head-text">
                        <div class="modal-title">{{ previewDetail.name || '文件预览' }}</div>
                        <div class="modal-sub">{{ previewDetail.ext || '未知类型' }}</div>
                    </div>
                </div>
                <button type="button" class="modal-close" @click="showPreviewModal = false">
                    <b-icon icon="x-lg"></b-icon>
                </button>
            </div>

            <div class="preview-stage">
                <b-img v-if="showPreviewCd() === 'img'" id="preImg" class="preview-media"
                       :src="previewDetail.url" :alt="previewDetail.name"></b-img>
                <video v-else-if="showPreviewCd() === 'video'" class="preview-media"
                       controls autoplay :src="previewDetail.url"></video>
                <div v-else class="preview-other">
                    <b-icon icon="file-earmark" font-scale="3"></b-icon>
                    <p>该文件类型不支持在线预览</p>
                    <a v-if="!dev.isMaster" class="btn btn-accent" :href="previewDetail.url" download>
                        <b-icon icon="download"></b-icon>
                        下载文件
                    </a>
                    <b-button v-else class="btn-accent" @click="clickDownloadEvent(previewDetail.url)">
                        <b-icon icon="download"></b-icon>
                        下载文件
                    </b-button>
                </div>
            </div>

            <div class="modal-actions">
                <span class="modal-meta">
                    <b-icon icon="display"></b-icon>
                    {{ dev.isMaster ? '保存到本机' : '通过浏览器下载' }}
                </span>
                <div class="modal-actions-right">
                    <b-button v-if="dev.isMaster && showPreviewCd() === 'img'" class="btn-soft" @click="copyImg">
                        <b-icon icon="clipboard"></b-icon>
                        复制图片
                    </b-button>
                    <b-button v-if="dev.isMaster && showPreviewCd() !== 'other'" class="btn-accent"
                              @click="clickDownloadEvent(previewDetail.url)">
                        <b-icon icon="download"></b-icon>
                        下载
                    </b-button>
                    <a v-if="!dev.isMaster" class="btn btn-accent" :href="previewDetail.url" download>
                        <b-icon icon="download"></b-icon>
                        下载
                    </a>
                </div>
            </div>
        </b-modal>

        <!-- 屏幕截图 -->
        <b-modal v-model="showCaptureModal" size="lg" centered hide-header hide-footer modal-class="app-modal">
            <div class="modal-head">
                <div class="modal-head-main">
                    <span class="modal-icon"><b-icon icon="camera"></b-icon></span>
                    <div class="modal-head-text">
                        <div class="modal-title">屏幕截图</div>
                        <div class="modal-sub">截图已保存，可分享给已选设备</div>
                    </div>
                </div>
                <button type="button" class="modal-close" @click="showCaptureModal = false">
                    <b-icon icon="x-lg"></b-icon>
                </button>
            </div>

            <div class="preview-stage capture-stage">
                <b-img class="preview-media" :src="captureTag" alt="屏幕截图"></b-img>
            </div>

            <div class="modal-actions">
                <span v-if="choiceDev" class="modal-meta">
                    <b-icon icon="arrow-right"></b-icon>
                    目标：{{ shortDeviceName(choiceDevShow) }}
                </span>
                <span v-else class="modal-meta">请先返回首页选择一个设备</span>
                <b-button class="btn-accent" :disabled="!choiceDev" @click="shareEventCapture">
                    <b-icon icon="arrow-up-right"></b-icon>
                    分享截图
                </b-button>
            </div>
        </b-modal>

        <!-- 直链调用 -->
        <b-modal v-model="openUrlModal" size="lg" centered hide-header hide-footer modal-class="app-modal">
            <div class="modal-head">
                <div class="modal-head-main">
                    <span class="modal-icon"><b-icon icon="link45deg"></b-icon></span>
                    <div class="modal-head-text">
                        <div class="modal-title">直链调用</div>
                        <div class="modal-sub">在目标设备上打开指定链接</div>
                    </div>
                </div>
                <button type="button" class="modal-close" @click="openUrlModal = false">
                    <b-icon icon="x-lg"></b-icon>
                </button>
            </div>

            <div class="url-box">
                <b-form-textarea v-model="openUrlParams" class="flat-textarea" rows="4" max-rows="10"
                                 placeholder="https://"></b-form-textarea>
            </div>

            <div class="modal-actions">
                <span class="modal-meta">
                    <b-icon icon="info-circle"></b-icon>
                    接收方会弹出链接确认框
                </span>
                <div class="modal-actions-right">
                    <b-button id="COpenUrl" class="btn-soft" :data-clipboard-text="openUrlParams"
                              @click="copyText('COpenUrl')">
                        <b-icon icon="clipboard"></b-icon>
                        复制文本
                    </b-button>
                    <b-button class="btn-accent" @click="openUrlEvent">
                        <b-icon icon="arrow-up-right"></b-icon>
                        打开链接
                    </b-button>
                </div>
            </div>
        </b-modal>
    </div>
</template>

<script>
import QrCodeComponent from './qrCode.vue'
import ClipboardJS from "clipboard";

export default {
    name: 'HomeComponent',
    components: {
        QrCodeComponent
    },
    data() {
        return {
            settingUrl: `${window.location.origin}/setting`,
            listenPort: window.location.port || 80,
            shareUrl: '',
            dev: {},
            devs: [],
            choiceDev: null,
            choiceDevShow: null,
            syncText: '',
            syncTextTimer: null,
            uploadOptions: {
                target: `${window.location.origin}/upload`,
                testChunks: false,
                chunkSize: 1024 * 1024 * 1025
            },
            uploadAttrs: {
                accept: 'image/*'
            },
            ws: null,
            wsReadyState: 3,
            wsGroupId: 1,
            wsFailCount: 0,
            pollingActive: false,
            pollingOk: false,
            pollingTimer: null,
            pollingInFlight: false,
            lastEventSeq: 0,
            buildHash: 'unknown',
            wsMsgType: {
                ping: 'ping',
                pingGroup: 'pingGroup',
                sync: 'sync',
                anySetting: 'anySetting',
                capture: 'capture',
                openUrl: 'openUrl'

            },
            showPreviewModal: false,
            previewDetail: {url: null, ext: '', name: ''},
            transInfo: {},
            enableTranslate: false,
            copyImgCfg: {mode: 'maxEdge', maxEdge: 1600},
            showCaptureModal: false,
            showHistoryTextModal: false,
            historySyncCard: {},
            capturePath: null,
            captureTag: '',
            openUrlModal: false,
            openUrlParams: '',
            isMobile: navigator.userAgent.match(/(phone|pad|pod|iPhone|iPod|ios|iPad|Android|Mobile|BlackBerry|IEMobile|MQQBrowser|JUC|Fennec|wOSBrowser|BrowserNG|WebOS|Symbian|Windows Phone)/i),
            isIos: navigator.userAgent.match(/(iPhone|iPod|ios|iPadwOSBrowser)/i),
        }
    },
    computed: {
        sortedDevs() {
            return [...(this.devs || [])].sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0))
        },
        onlineCount() {
            return (this.devs || []).filter((de) => de.online).length
        },
        historyCount() {
            return this.historySyncCard && this.historySyncCard.syncDetails
                ? this.historySyncCard.syncDetails.length
                : 0
        },
        selfSubtitle() {
            let role = this.dev && this.dev.isMaster ? '文件可保存到本机' : '已加入同步'
            if (!this.dev || !this.dev.show) {
                return role
            }
            return `${this.deviceSubtitle(this.dev.show, this.dev.cate)} · ${role}`
        },
        wsOpen() {
            // readyState 不是响应式的，必须用 data 里的镜像字段驱动 UI
            return this.wsReadyState === WebSocket.OPEN
        },
        connectionOnline() {
            return this.wsOpen || (this.pollingActive && this.pollingOk)
        },
        connectionText() {
            if (this.wsOpen) {
                return '已连接'
            }
            if (this.pollingActive) {
                return this.pollingOk ? '轮询同步' : '轮询中断'
            }
            return '连接中断'
        },
        wsStateText() {
            switch (this.wsReadyState) {
                case WebSocket.CONNECTING:
                    return 'CONNECTING'
                case WebSocket.OPEN:
                    return 'OPEN'
                case WebSocket.CLOSING:
                    return 'CLOSING'
                case WebSocket.CLOSED:
                    return 'CLOSED'
                default:
                    return 'UNKNOWN'
            }
        }
    },
    mounted() {
        this.buildHash = this.getBuildHash()
        this.getLocalInfo()


        this.pingDevice()
        if (this.isIos && !this.ws && !this.pollingActive) {
            setTimeout(() => {
                if (!this.pollingActive) {
                    this.initWsEvent()
                }
            }, 300)
        }

        // 发起一次心跳，30S发起一次重试连接
        setInterval(() => {
            if (this.wsOpen) {
                this.ws.send(JSON.stringify({msgEvent: this.wsMsgType.ping}))
            }
        }, 1000 * 60)
        setInterval(() => {
            // 轮询模式已经由 pollNow 维持连接，不再反复重试 WS
            if (this.pollingActive) {
                return
            }
            if (!this.ws) {
                this.pingDevice()
                return
            }
            // 残留的 CLOSED/CLOSING 连接不会触发 onclose 时，主动清理并重连
            if (this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
                this.ws = null
                this.wsReadyState = WebSocket.CLOSED
                this.pingDevice()
            }
        }, 1000 * 3)
    },
    beforeDestroy() {
        if (this.syncTextTimer) {
            clearTimeout(this.syncTextTimer)
            this.syncTextTimer = null
        }
        this.stopPolling()
    },
    watch: {
        syncText() {
            // 防抖：停止输入 500ms 后再同步，避免每次按键都推送全文、把历史记录刷满中间态
            if (this.syncTextTimer) {
                clearTimeout(this.syncTextTimer)
                this.syncTextTimer = null
            }
            if (!this.syncText || !this.choiceDev) {
                return
            }
            this.syncTextTimer = setTimeout(() => {
                this.syncTextTimer = null
                if (!this.syncText || !this.choiceDev) {
                    return
                }
                this.sendSyncContent({
                    syncType: 'text',
                    content: this.syncText,
                    toDevId: this.choiceDev
                })
            }, 500)
        },
    },
    methods: {
        shortDeviceName(ua) {
            if (!ua) {
                return '未知设备'
            }
            let text = String(ua)
            let os = ''
            if (/iPhone/i.test(text)) {
                os = 'iPhone'
            } else if (/iPad/i.test(text)) {
                os = 'iPad'
            } else if (/Android/i.test(text)) {
                os = 'Android'
            } else if (/Macintosh|Mac OS X/i.test(text)) {
                os = 'Mac'
            } else if (/Windows/i.test(text)) {
                os = 'Windows'
            } else if (/Linux/i.test(text)) {
                os = 'Linux'
            }

            let browser = ''
            if (/Edg\//i.test(text)) {
                browser = 'Edge'
            } else if (/OPR\//i.test(text)) {
                browser = 'Opera'
            } else if (/Firefox\//i.test(text)) {
                browser = 'Firefox'
            } else if (/Chrome\//i.test(text)) {
                browser = 'Chrome'
            } else if (/Safari\//i.test(text)) {
                browser = 'Safari'
            }

            if (os && browser) {
                return `${os} · ${browser}`
            }
            if (os) {
                return os
            }
            return text.length > 36 ? `${text.slice(0, 36)}…` : text
        },
        deviceSubtitle(ua, cate) {
            let text = String(ua || '')
            if (/Android/i.test(text)) {
                let versionMatched = text.match(/Android\s+(\d+(?:\.\d+)*)/i)
                let version = versionMatched ? versionMatched[1] : ''
                let isHarmony = /HarmonyOS/i.test(text)
                let model = ''
                let paren = text.match(/\(([^)]*)\)/)
                if (paren) {
                    let parts = paren[1].split(';').map((part) => part.trim()).filter(Boolean)
                    let androidIdx = parts.findIndex((part) => /^Android\b/i.test(part))
                    let start = androidIdx >= 0 ? androidIdx + 1 : 0
                    for (let i = start; i < parts.length; i++) {
                        let candidate = parts[i].replace(/\s+Build\/.*$/i, '').trim()
                        if (!candidate) {
                            continue
                        }
                        // 跳过 WebView/精简 UA 标记、语言、系统名与 HMS 信息
                        if (/^(wv|u|k)$/i.test(candidate)) {
                            continue
                        }
                        if (/^[a-z]{2}(?:[-_][A-Za-z]{2,4})?$/i.test(candidate)) {
                            continue
                        }
                        if (/^(HarmonyOS|HMSCore\b|Build\/)/i.test(candidate)) {
                            continue
                        }
                        model = candidate
                        break
                    }
                }
                if (model && isHarmony) {
                    return `${model} · HarmonyOS`
                }
                if (model && version) {
                    return `${model} · Android ${version}`
                }
                if (model) {
                    return model
                }
                if (isHarmony) {
                    return 'HarmonyOS'
                }
                if (version) {
                    return `Android ${version}`
                }
                return 'Android'
            }

            if (/iPhone|iPad|iPod/i.test(text)) {
                let matched = text.match(/OS\s+(\d+(?:[_.]\d+)*)/i)
                let version = matched ? matched[1].replace(/_/g, '.') : ''
                let name = /iPad/i.test(text) ? 'iPadOS' : 'iOS'
                return version ? `${name} ${version}` : name
            }

            if (/CrOS/i.test(text)) {
                return 'ChromeOS'
            }
            if (/Macintosh|Mac OS X/i.test(text)) {
                return 'macOS'
            }
            if (/Windows/i.test(text)) {
                let matched = text.match(/Windows NT\s+([\d.]+)/i)
                if (matched) {
                    let versionMap = {'10.0': 'Windows 10/11', '6.3': 'Windows 8.1', '6.2': 'Windows 8', '6.1': 'Windows 7'}
                    return versionMap[matched[1]] || `Windows NT ${matched[1]}`
                }
                return 'Windows'
            }
            if (/Linux/i.test(text)) {
                return 'Linux'
            }
            return cate === 'phone' ? '手机' : '电脑'
        },
        copyShareUrl() {
            if (!this.shareUrl) {
                return
            }
            let done = () => {
                this.$bvToast.toast('分享地址已复制', {
                    title: '提示',
                    variant: 'info',
                    solid: true,
                    autoHideDelay: 1600,
                })
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(this.shareUrl).then(done).catch(() => this.fallbackCopyText(this.shareUrl, done))
            } else {
                this.fallbackCopyText(this.shareUrl, done)
            }
        },
        fallbackCopyText(text, done) {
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
        },
        clearChoiceDev() {
            this.choiceDev = null
            this.choiceDevShow = null
        },
        reverseSyncDetails(syncDetails) {
            if (syncDetails) {
                return [...syncDetails].reverse()
            }
            return syncDetails
        },
        showHistoryTextModalEvent(syncCard) {
            console.log(syncCard)
            this.historySyncCard = syncCard
            this.showHistoryTextModal = true
        },
        copyText(domId) {
            let clipboard = new ClipboardJS('#' + domId)
            clipboard.on('success', () => {
                this.$bvToast.toast('复制成功', {
                    title: '提示',
                    variant: 'info',
                    solid: true,
                    autoHideDelay: 2000,
                })
                clipboard.destroy();
            });
            clipboard.on('error', e => {
                console.log(e)
                alert('该浏览器不支持自动复制!');
                clipboard.destroy();
            });
        },
        // 复制图片：按设置等比缩放后写入剪贴板（剪贴板稳定支持的是 image/png）
        copyImg() {
            let imgEle = document.getElementById('preImg')
            if (!imgEle || !imgEle.src) {
                return
            }
            let xxhr = new XMLHttpRequest()
            xxhr.open('GET', imgEle.src)
            xxhr.responseType = 'blob'
            xxhr.onload = () => {
                if (xxhr.readyState !== 4 || xxhr.status !== 200) {
                    return
                }
                this.copyImageBlob(xxhr.response).then(() => {
                    this.$bvToast.toast('复制成功', {
                        title: '提示',
                        variant: 'info',
                        solid: true,
                        autoHideDelay: 2000,
                    })
                }).catch(err => {
                    console.log('copy img err', err)
                    alert(err && err.message ? err.message : err)
                })
            }
            xxhr.onerror = () => alert('图片读取失败')
            xxhr.send()
        },
        getCopyImgSize(width, height) {
            let cfg = this.copyImgCfg || {}
            let maxEdge = parseInt(cfg.maxEdge) || 1600
            if (cfg.mode === 'original' || maxEdge <= 0) {
                return {width: width, height: height}
            }
            let longest = Math.max(width, height)
            if (longest <= maxEdge) {
                return {width: width, height: height}
            }
            let scale = maxEdge / longest
            return {
                width: Math.max(1, Math.round(width * scale)),
                height: Math.max(1, Math.round(height * scale))
            }
        },
        copyImageBlob(blob) {
            if (typeof ClipboardItem === 'undefined' || !navigator.clipboard || !navigator.clipboard.write) {
                return Promise.reject(new Error('当前环境不支持复制图片'))
            }
            let cfg = this.copyImgCfg || {}
            // 保持原图且本身是 png：直接复制，无需解码和重编码
            if (cfg.mode === 'original' && blob.type === 'image/png') {
                return navigator.clipboard.write([new ClipboardItem({'image/png': blob})])
            }
            if (typeof createImageBitmap !== 'function') {
                return Promise.reject(new Error('当前环境不支持复制图片'))
            }
            return createImageBitmap(blob).then((bitmap) => {
                let size = this.getCopyImgSize(bitmap.width, bitmap.height)
                let needResize = size.width !== bitmap.width || size.height !== bitmap.height

                // 无需缩放且本身是 png 时直接复制原图，避免重编码
                if (!needResize && blob.type === 'image/png') {
                    if (bitmap.close) {
                        bitmap.close()
                    }
                    return navigator.clipboard.write([new ClipboardItem({'image/png': blob})])
                }

                let canvas = document.createElement('canvas')
                canvas.width = size.width
                canvas.height = size.height
                let context = canvas.getContext('2d')
                context.imageSmoothingEnabled = true
                context.imageSmoothingQuality = 'high'
                context.drawImage(bitmap, 0, 0, size.width, size.height)
                if (bitmap.close) {
                    bitmap.close()
                }
                return new Promise((resolve, reject) => {
                    canvas.toBlob((pngBlob) => {
                        if (pngBlob) {
                            resolve(pngBlob)
                        } else {
                            reject(new Error('图片编码失败'))
                        }
                    }, 'image/png')
                }).then((pngBlob) => {
                    return navigator.clipboard.write([new ClipboardItem({'image/png': pngBlob})])
                })
            })
        },
        clickDownloadEvent(url) {
            this.$http.post(this.genUrl('/download/master'), {
                url: url
            }).then((resp) => {
                console.log(resp)
            })
        },
        clearSyncCache() {
            this.$http.post(this.settingUrl, {
                mode: 'clearSync',
                groupId: this.wsGroupId,
            }).then((resp) => {
                console.log(resp)
                this.$bvToast.toast('所有设备同步数据已清除', {
                    title: '提示',
                    variant: 'info',
                    solid: true,
                    autoHideDelay: 3000,
                })
            })
        },
        openUrlEvent() {
            window.open(this.openUrlParams, '_blank', 'noopener,noreferrer')
        },
        shareEventCapture() {
            if (!this.choiceDev) {
                return
            }
            this.showCaptureModal = false
            this.sendSyncContent({
                syncType: 'file',
                fileHash: this.capturePath,
                toDevId: this.choiceDev
            })
        },
        clickTranslate() {
            let info = window.getSelection().toString()
            if (!this.enableTranslate || !info) {
                return
            }
            this.transInfo = {}
            this.$http.post(this.genUrl('/translate'), {text: info}).then((resp) => {
                console.log(resp.data)
                this.transInfo = resp.data.result ? resp.data.result : {}
            })
        },
        showPreviewCd() {
            if (['.jpg', '.png', '.jpeg', '.webp'].indexOf(this.previewDetail.ext.toLowerCase()) !== -1) {
                return 'img'
            }
            if (['.mp4', '.avi', '.mov', '.mkv', '.webm'].indexOf(this.previewDetail.ext.toLowerCase()) !== -1) {
                return 'video'
            }
            return 'other';

        },
        clickPreview(fileHash, fileExt, fileName) {
            this.showPreviewModal = true
            this.previewDetail.ext = fileExt
            this.previewDetail.url = this.genUrl('/' + fileHash)
            this.previewDetail.name = fileName
        },
        clearUploadList() {
            const uploaderInstance = this.$refs.uploader
            if (uploaderInstance && uploaderInstance.uploader) {
                const fileList = [...uploaderInstance.uploader.fileList]
                fileList.forEach(file => {
                    file.cancel()
                    uploaderInstance.uploader.removeFile(file)
                })
            }
        },
        onFileAdded(file) {
            // 固化添加文件时选中的目标设备，避免上传过程中切换目标导致发错设备
            if (file) {
                file.targetDevId = this.choiceDev
            }
        },
        onFileUploadSuccess(rootFile, file, response) {
            console.log('upload success', response)
            let toDevId = (file && file.targetDevId) || this.choiceDev
            if (!toDevId) {
                console.log('skip file sync: no target device', toDevId)
                return
            }
            this.sendSyncContent({
                syncType: 'file',
                fileHash: response,
                toDevId: toDevId
            })
        },
        formatTime(timestamp) {
            if (!timestamp) {
                return ''
            }
            let date = new Date(timestamp)
            let pad = (n) => String(n).padStart(2, '0')
            let time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
            let now = new Date()
            let sameDay = date.getFullYear() === now.getFullYear()
                && date.getMonth() === now.getMonth()
                && date.getDate() === now.getDate()
            return sameDay ? time : `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`
        },
        clickChoiceDev: function (dev) {
            if (this.choiceDev === dev.devId) {
                this.choiceDev = null
                this.choiceDevShow = null
            } else {
                this.choiceDev = dev.devId
                this.choiceDevShow = dev.show
            }
        },
        genDevIcon(cate) {
            switch (cate) {
                case 'phone':
                    return 'phone'
                case 'pc':
                    return 'laptop'
            }
        },
        getFileIcon(ext) {
            if (!ext) return 'file-earmark'
            ext = ext.toLowerCase().replace('.', '')
            const map = {
                image: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'ico'],
                music: ['mp3', 'wav', 'flac', 'aac', 'ogg', 'wma'],
                film: ['mp4', 'avi', 'mov', 'mkv', 'wmv', 'flv', 'webm'],
                code: ['js', 'ts', 'vue', 'jsx', 'tsx', 'html', 'css', 'json', 'py', 'java', 'go', 'c', 'cpp'],
                word: ['doc', 'docx'],
                spreadsheet: ['xls', 'xlsx', 'csv'],
                slides: ['ppt', 'pptx'],
                pdf: ['pdf'],
                archive: ['zip', 'rar', '7z', 'tar', 'gz'],
                text: ['txt', 'md', 'log']
            }
            for (const [icon, exts] of Object.entries(map)) {
                if (exts.includes(ext)) {
                    switch (icon) {
                        case 'image': return 'file-earmark-image'
                        case 'music': return 'file-earmark-music'
                        case 'film': return 'file-earmark-play'
                        case 'code': return 'file-earmark-code'
                        case 'word': return 'file-earmark-word'
                        case 'spreadsheet': return 'file-earmark-spreadsheet'
                        case 'slides': return 'file-earmark-slides'
                        case 'pdf': return 'file-earmark-pdf'
                        case 'archive': return 'file-earmark-zip'
                        case 'text': return 'file-earmark-text'
                    }
                }
            }
            return 'file-earmark'
        },
        genUrl: function (path) {
            return `${window.location.origin}` + path
        },
        getLocalInfo: function () {
            console.log('window listen port:', window.listenPort)
            this.$http.get(this.genUrl('/localInfo')).then(resp => {
                console.log(resp.data)
                this.shareUrl = resp.data.shareUrl
            })
        },
        getBuildHash() {
            let scripts = Array.from(document.querySelectorAll('script[src]'))
            let hit = scripts.map((s) => s.src).find((src) => /\/js\/app\.[a-f0-9]+\.js/.test(src))
            let matched = hit && hit.match(/app\.([a-f0-9]+)\.js/)
            return matched ? matched[1] : 'unknown'
        },
        pingDevice: function () {
            console.log('masterId', this.$route.query.masterId)
            this.$http.get(this.genUrl('/ping'), {
                params: {
                    masterId: this.$route.query.masterId,
                    groupId: this.wsGroupId,
                    build: this.buildHash
                }
            }).then(resp => {
                console.log(resp.data)
                if (resp.data && resp.data.dev) {
                    this.dev = resp.data.dev
                    this.devs = resp.data.devs
                }
                if (!this.pollingActive) {
                    this.initWsEvent()
                }
            })
            this.$http.get(this.genUrl('/setting')).then(resp => {
                this.enableTranslate = resp.data.baiduCfg ? resp.data.baiduCfg.enableBaiduTrans : false
                let copyCfg = resp.data.copyImgCfg
                if (copyCfg && copyCfg.mode) {
                    this.copyImgCfg = {
                        mode: copyCfg.mode === 'original' ? 'original' : 'maxEdge',
                        maxEdge: parseInt(copyCfg.maxEdge) || 1600
                    }
                }
            })
        },
        initWsEvent: function () {
            // 已有连接时不要重复创建，避免同一设备同时存在多条 WS
            if (this.ws && (this.ws.readyState === WebSocket.CONNECTING || this.ws.readyState === WebSocket.OPEN)) {
                return
            }
            // CLOSED/CLOSING 的残留连接直接丢弃重建
            if (this.ws) {
                this.ws = null
                this.wsReadyState = WebSocket.CLOSED
            }
            const socket = new WebSocket(`ws://${window.location.host}/ws/sync/${this.wsGroupId}`)
            this.ws = socket
            this.wsReadyState = WebSocket.CONNECTING

            let failed = false
            let openedAt = 0
            let connectTimer = null
            const fail = () => {
                if (failed) {
                    return
                }
                failed = true
                if (connectTimer) {
                    clearTimeout(connectTimer)
                    connectTimer = null
                }
                try {
                    // 不能只清引用不关闭：部分移动端浏览器会在 OPEN 状态触发 error，
                    // 留下一条服务端仍认为在线的孤儿连接，表现为“别的设备看我在线、本机显示中断”
                    if (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN) {
                        socket.close()
                    }
                } catch (e) {
                    // ignore
                }
                if (this.ws === socket) {
                    this.ws = null
                    this.wsReadyState = WebSocket.CLOSED
                }
                if (this.pollingActive) {
                    return
                }
                // 没连上、或连上后 5 秒内就断：立即降级轮询；
                // 稳定运行超过 5 秒后的偶发断开，先重连一次，连续失败再降级
                let stable = !!(openedAt && Date.now() - openedAt >= 5000)
                if (stable) {
                    this.wsFailCount = 0
                }
                this.wsFailCount += 1
                if (!stable || this.wsFailCount >= 2) {
                    this.startPolling()
                }
            }

            // 连接卡在 CONNECTING（移动网络/代理下常见）时主动放弃并计入失败
            connectTimer = setTimeout(() => {
                if (this.ws === socket && socket.readyState === WebSocket.CONNECTING) {
                    console.log('ws connect timeout')
                    fail()
                }
            }, 8000)

            socket.onopen = () => {
                if (connectTimer) {
                    clearTimeout(connectTimer)
                    connectTimer = null
                }
                if (this.ws !== socket) {
                    socket.close()
                    return
                }
                openedAt = Date.now()
                this.wsReadyState = WebSocket.OPEN
                console.log('ws连接状态：' + socket.readyState)
                // 如果之前已降级轮询，实时通道恢复后切回 WS
                if (this.pollingActive) {
                    this.stopPolling()
                }
                //连接成功 ping group
                socket.send(JSON.stringify({msgEvent: this.wsMsgType.pingGroup}))
            }
            socket.onmessage = (msg) => {
                if (this.ws !== socket) {
                    return
                }
                console.log('接收到来自服务器的消息：', Date.now(), msg.data)
                let msgObj
                try {
                    msgObj = JSON.parse(msg.data)
                } catch (e) {
                    console.log('ws msg parse err', e)
                    return
                }
                switch (msgObj.msgEvent) {
                    case this.wsMsgType.ping: {
                        socket.send(JSON.stringify({msgEvent: this.wsMsgType.ping}))
                        break
                    }
                    case this.wsMsgType.sync: {
                        this.devs = msgObj.devs.devs
                        this.dev = msgObj.devs.dev
                        break
                    }
                    case this.wsMsgType.anySetting: {
                        if (msgObj.cfg.baiduCfg) {
                            this.enableTranslate = msgObj.cfg.baiduCfg.enableBaiduTrans
                        }
                        if (msgObj.cfg.copyImgCfg) {
                            this.copyImgCfg = {
                                mode: msgObj.cfg.copyImgCfg.mode === 'original' ? 'original' : 'maxEdge',
                                maxEdge: parseInt(msgObj.cfg.copyImgCfg.maxEdge) || 1600
                            }
                        }
                        break
                    }
                    case this.wsMsgType.capture: {
                        this.capturePath = msgObj.fileHash
                        this.captureTag = `/${this.capturePath}?t=${Date.now()}`
                        this.showCaptureModal = true
                        break
                    }
                    case this.wsMsgType.openUrl: {
                        this.openUrlParams = msgObj.url
                        if (msgObj.autoOpen) {
                            this.openUrlEvent()
                        } else {
                            this.openUrlModal = true
                        }
                        break
                    }

                }
            }
            socket.onerror = (errmsg) => {
                console.log("ws err", errmsg)
                // OPEN 状态下的 error 交给 onclose 处理，避免误杀仍然可用的连接；
                // CONNECTING 状态则立即判定失败
                if (socket.readyState === WebSocket.CONNECTING) {
                    fail()
                }
            }
            socket.onclose = () => {
                console.log("ws close")
                fail()
            }
        },
        sendSyncContent(content) {
            if (this.wsOpen) {
                this.ws.send(JSON.stringify({msgEvent: this.wsMsgType.sync, content: content}))
                return true
            }
            if (this.pollingActive) {
                this.$http.post(this.genUrl('/sync'), {
                    groupId: this.wsGroupId,
                    content: content
                }).then(() => {
                    // 立即刷新一次，让本端尽快看到目标设备的最新状态
                    this.pollNow()
                }).catch((err) => {
                    console.log('poll sync err', err)
                })
                return true
            }
            console.log('skip sync: no transport', content)
            return false
        },
        startPolling() {
            if (this.pollingActive) {
                return
            }
            console.log('WS unavailable, fallback to HTTP polling')
            this.pollingActive = true
            this.pollingOk = false
            this.pollNow()
            this.pollingTimer = setInterval(() => {
                this.pollNow()
            }, 2500)
        },
        stopPolling() {
            if (this.pollingTimer) {
                clearInterval(this.pollingTimer)
                this.pollingTimer = null
            }
            this.pollingActive = false
            this.pollingOk = false
            this.pollingInFlight = false
        },
        pollNow() {
            if (this.pollingInFlight || !this.pollingActive) {
                return
            }
            this.pollingInFlight = true
            this.$http.get(this.genUrl('/poll'), {
                params: {
                    groupId: this.wsGroupId,
                    since: this.lastEventSeq,
                    masterId: this.$route.query.masterId || '',
                    build: this.buildHash
                }
            }).then((resp) => {
                this.pollingInFlight = false
                this.pollingOk = true
                let data = resp.data || {}
                if (data.devs) {
                    this.devs = data.devs.devs || []
                    this.dev = data.devs.dev || this.dev
                }
                if (data.settings) {
                    this.enableTranslate = !!data.settings.enableBaiduTrans
                    let copyCfg = data.settings.copyImgCfg
                    if (copyCfg && copyCfg.mode) {
                        this.copyImgCfg = {
                            mode: copyCfg.mode === 'original' ? 'original' : 'maxEdge',
                            maxEdge: parseInt(copyCfg.maxEdge) || 1600
                        }
                    }
                }
                if (Array.isArray(data.events)) {
                    data.events.forEach((event) => {
                        if (event.seq > this.lastEventSeq) {
                            this.lastEventSeq = event.seq
                        }
                        this.handlePollEvent(event)
                    })
                }
            }).catch((err) => {
                this.pollingInFlight = false
                this.pollingOk = false
                console.log('poll err', err)
            })
        },
        handlePollEvent(event) {
            if (!event) {
                return
            }
            switch (event.type) {
                case 'capture': {
                    this.capturePath = event.fileHash
                    this.captureTag = `/${this.capturePath}?t=${Date.now()}`
                    this.showCaptureModal = true
                    break
                }
                case 'openUrl': {
                    this.openUrlParams = event.url
                    if (event.autoOpen) {
                        this.openUrlEvent()
                    } else {
                        this.openUrlModal = true
                    }
                    break
                }
                default: {
                    console.log('unknown poll event', event)
                }
            }
        }
    }
}
</script>
<style scoped>
.home-page {
    --bg: #f7f9fa;
    --panel: #ffffff;
    --line: #e8edf1;
    --line-soft: #f1f4f7;
    --text: #26313c;
    --muted: #8b95a4;
    --accent: #2ea88a;
    --accent-dark: #238a70;
    --accent-soft: #e8f6f1;
    --danger: #dd5f65;
    --danger-soft: #fdeeee;

    box-sizing: border-box;
    min-height: 100vh;
    margin-top: -60px;
    padding: 26px 28px 40px;
    background: var(--bg);
    color: var(--text);
    text-align: left;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    font-size: 13px;
    -webkit-font-smoothing: antialiased;
}

.home-page *,
.home-page *::before,
.home-page *::after {
    box-sizing: border-box;
}

.home-shell {
    max-width: 1060px;
    margin: 0 auto;
}

/* ---------- 顶栏 ---------- */
.app-header {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 14px;
    margin-bottom: 18px;
}

.brand {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
}

.brand-mark {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: var(--accent);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    box-shadow: 0 2px 6px rgba(46, 168, 138, 0.25);
}

.brand-text {
    display: flex;
    flex-direction: column;
}

.brand-name {
    font-size: 13.5px;
    font-weight: 600;
    letter-spacing: 0.2px;
    color: var(--text);
}

.brand-sub {
    margin-top: 1px;
    font-size: 11px;
    color: var(--muted);
}

.share-quick {
    flex: 1 1 260px;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 8px 0 12px;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 10px;
    color: var(--muted);
}

.share-icon {
    flex-shrink: 0;
    color: var(--accent);
    font-size: 14px;
}

.share-url {
    flex: 1;
    min-width: 0;
    font-size: 12px;
    color: #4a5563;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.icon-btn {
    flex-shrink: 0;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #9aa4b1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
}

.icon-btn:hover {
    background: var(--accent-soft);
    color: var(--accent-dark);
}

.conn-pill {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 30px;
    padding: 0 12px;
    border-radius: 999px;
    background: #fff;
    border: 1px solid var(--line);
    color: var(--muted);
    font-size: 11.5px;
}

.conn-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #c8d0d8;
}

.conn-pill.online {
    color: var(--accent-dark);
    background: var(--accent-soft);
    border-color: transparent;
}

.conn-pill.online .conn-dot {
    background: #3ecf9a;
    box-shadow: 0 0 0 3px rgba(62, 207, 154, 0.18);
}

.debug-line {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin: -6px 0 14px;
    padding: 7px 10px;
    border-radius: 8px;
    background: #fff8e8;
    color: #8a6d3b;
    font-size: 11.5px;
}

/* ---------- 布局 ---------- */
.home-grid {
    display: grid;
    grid-template-columns: 290px minmax(0, 1fr);
    gap: 16px;
    align-items: start;
}

.side-col,
.main-col {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
}

.panel {
    padding: 16px 18px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
}

.panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 12px;
}

.panel-title {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--text);
}

.panel-title .b-icon {
    color: var(--accent);
}

.count-pill {
    flex-shrink: 0;
    min-width: 20px;
    padding: 1px 7px;
    border-radius: 999px;
    background: #eef3f5;
    color: #5c6a78;
    font-size: 11px;
    font-weight: 500;
    text-align: center;
}

.panel-hint {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 10px 2px 0;
    font-size: 11.5px;
    line-height: 1.6;
    color: var(--muted);
}

.panel-hint .b-icon {
    margin-top: 2px;
    flex-shrink: 0;
}

.panel-foot {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--line-soft);
}

/* ---------- 二维码 ---------- */
.qr-box {
    display: flex;
    justify-content: center;
    padding: 2px 0 12px;
}

.qr-box ::v-deep img,
.qr-box ::v-deep canvas {
    display: block;
    border-radius: 8px;
}

/* ---------- 设备列表 ---------- */
.device-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-height: 300px;
    overflow-y: auto;
    padding-right: 2px;
}

.device-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 9px 10px;
    border: 1px solid transparent;
    border-radius: 10px;
    background: #f8fafb;
    cursor: pointer;
    text-align: left;
    transition: background 0.15s ease, border-color 0.15s ease;
}

.device-item:hover:not(:disabled) {
    background: #f2f8f6;
}

.device-item.selected {
    background: var(--accent-soft);
    border-color: rgba(46, 168, 138, 0.3);
}

.device-item.offline {
    opacity: 0.55;
    cursor: not-allowed;
}

.device-item:focus {
    outline: none;
}

.device-item:focus-visible {
    outline: 2px solid rgba(46, 168, 138, 0.35);
    outline-offset: 1px;
}

.device-avatar {
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    border-radius: 9px;
    background: #eef2f5;
    color: #5f6c7a;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    transition: background 0.15s ease, color 0.15s ease;
}

.device-item.selected .device-avatar {
    background: #fff;
    color: var(--accent-dark);
}

.device-meta {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
}

.device-name-row {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
}

.device-name {
    flex: 1;
    min-width: 0;
    font-size: 12.5px;
    font-weight: 500;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.master-tag {
    flex-shrink: 0;
    padding: 1px 6px;
    border-radius: 5px;
    background: var(--accent-soft);
    color: var(--accent-dark);
    font-size: 10px;
    font-weight: 500;
    line-height: 1.5;
}

.device-sub {
    margin-top: 1px;
    font-size: 11px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.device-state {
    flex-shrink: 0;
    width: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--accent-dark);
    font-size: 13px;
}

.state-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #c8d0d8;
}

.device-item:not(.offline):not(.selected) .state-dot {
    background: #3ecf9a;
}

.empty-state {
    padding: 22px 10px;
    text-align: center;
    color: var(--muted);
}

.empty-state .b-icon {
    color: #c3ccd6;
}

.empty-state p {
    margin: 8px 0 2px;
    font-size: 12.5px;
    color: #6c7887;
}

.empty-state small {
    font-size: 11.5px;
}

.empty-state.select-hint {
    padding: 20px;
    background: #fafcfd;
    border: 1px dashed #dfe7ee;
    border-radius: 10px;
}

/* ---------- 当前设备 ---------- */
.self-panel {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 18px;
}

.self-info {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
}

.self-avatar {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--accent-soft);
    color: var(--accent-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
}

.self-meta {
    min-width: 0;
}

.self-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.self-sub {
    margin-top: 2px;
    font-size: 11.5px;
    color: var(--muted);
}

.master-chip,
.online-chip {
    flex-shrink: 0;
    padding: 3px 9px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 500;
}

.master-chip {
    color: var(--accent-dark);
    background: var(--accent-soft);
}

.online-chip {
    color: #5c6a78;
    background: #eef3f5;
}

/* ---------- 目标设备 ---------- */
.target-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    max-width: 55%;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent-dark);
    font-size: 11.5px;
    font-weight: 500;
}

.target-chip .b-icon {
    flex-shrink: 0;
    font-size: 11px;
}

.target-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.target-chip.muted {
    background: #f1f4f6;
    color: var(--muted);
    font-weight: 400;
}

.chip-clear {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: rgba(46, 168, 138, 0.14);
    color: var(--accent-dark);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    cursor: pointer;
}

.chip-clear:hover {
    background: rgba(46, 168, 138, 0.26);
}

/* ---------- 文本输入 ---------- */
.composer {
    padding: 10px 12px;
    background: #f8fafb;
    border: 1px solid #eef2f5;
    border-radius: 11px;
    transition: background 0.15s ease, border-color 0.15s ease;
}

.composer:focus-within {
    background: #fff;
    border-color: rgba(46, 168, 138, 0.35);
}

.composer.disabled {
    background: #f5f7f8;
}

.home-page ::v-deep .flat-textarea {
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
    font-size: 13px;
    line-height: 1.7;
    color: var(--text);
    resize: vertical;
}

.home-page ::v-deep .flat-textarea:focus {
    border: 0;
    box-shadow: none;
}

.home-page ::v-deep .flat-textarea:disabled {
    background: transparent;
    color: #9aa4b1;
    cursor: not-allowed;
}

/* ---------- 收到的文本 ---------- */
.message-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.message-card {
    padding: 12px 14px;
    background: #fbfcfd;
    border: 1px solid var(--line-soft);
    border-radius: 12px;
}

.message-head,
.file-group-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
}

.msg-avatar {
    flex-shrink: 0;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--accent-soft);
    color: var(--accent-dark);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
}

.msg-meta {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
}

.msg-from {
    min-width: 0;
    font-size: 12px;
    font-weight: 600;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.msg-device-tag {
    min-width: 0;
    font-size: 10.5px;
    color: var(--muted);
    line-height: 1.4;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.msg-time {
    flex-shrink: 0;
    font-size: 11px;
    color: var(--muted);
}

.msg-actions {
    flex-shrink: 0;
    display: flex;
    gap: 2px;
}

.msg-action {
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #9aa4b1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
}

.msg-action:hover {
    background: var(--accent-soft);
    color: var(--accent-dark);
}

.message-body {
    font-size: 13px;
    line-height: 1.75;
    color: #3a4552;
    white-space: pre-wrap;
    word-break: break-word;
}

.message-translate {
    color: inherit;
    text-decoration: none;
    border-bottom: 1px dashed rgba(46, 168, 138, 0.35);
    cursor: pointer;
}

.message-translate:hover {
    color: var(--accent-dark);
    border-bottom-style: solid;
}

.popover-title {
    font-size: 11.5px;
}

/* ---------- 文件 ---------- */
.file-group + .file-group {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--line-soft);
}

.file-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.file-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 10px;
    border-radius: 10px;
    background: #f8fafb;
}

.file-icon {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    border-radius: 9px;
    background: #fff;
    border: 1px solid var(--line-soft);
    color: var(--accent-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
}

.file-meta {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.file-name {
    font-size: 12.5px;
    color: var(--text);
    text-decoration: none;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.file-name:hover {
    color: var(--accent-dark);
    text-decoration: underline;
}

.file-sub {
    font-size: 11px;
    color: var(--muted);
}

.file-actions {
    flex-shrink: 0;
    display: flex;
    gap: 6px;
}

/* ---------- 上传组件 ---------- */
.home-page ::v-deep .sync-uploader .uploader-drop {
    padding: 18px 16px;
    border: 1.5px dashed #dbe3ea;
    border-radius: 12px;
    background: #fafcfd;
    text-align: center;
    transition: background 0.15s ease, border-color 0.15s ease;
}

.home-page ::v-deep .sync-uploader .uploader-drop:hover,
.home-page ::v-deep .sync-uploader .uploader-dragover {
    border-color: var(--accent);
    background: #f5fbf9;
}

.drop-icon {
    width: 42px;
    height: 42px;
    margin: 0 auto 8px;
    border-radius: 12px;
    background: var(--accent-soft);
    color: var(--accent-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
}

.drop-title {
    margin: 0 0 10px;
    font-size: 12.5px;
    color: var(--muted);
}

.drop-actions {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px;
}

.home-page ::v-deep .uploader-btn.upload-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 30px;
    padding: 0 12px;
    font-size: 12.5px;
    color: #4a5563;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 8px;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.home-page ::v-deep .uploader-btn.upload-chip:hover {
    color: var(--accent-dark);
    background: #f7fcfb;
    border-color: rgba(46, 168, 138, 0.4);
}

.home-page ::v-deep .uploader-list {
    margin-top: 10px;
}

.home-page ::v-deep .uploader-list > ul > li {
    margin-bottom: 6px;
    border: 1px solid var(--line-soft);
    border-radius: 10px;
    overflow: hidden;
}

.home-page ::v-deep .uploader-file {
    height: 44px;
    line-height: 44px;
    border-bottom: 0;
}

.home-page ::v-deep .uploader-file-progress {
    background: var(--accent-soft);
}

.home-page ::v-deep .uploader-file-info {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
}

.home-page ::v-deep .uploader-file-name {
    flex: 1;
    width: auto;
    min-width: 0;
    padding: 0;
    text-indent: 0;
    font-size: 12.5px;
    color: var(--text);
}

.home-page ::v-deep .uploader-file-size {
    width: auto;
    text-indent: 0;
    font-size: 11.5px;
    color: var(--muted);
}

.home-page ::v-deep .uploader-file-meta {
    display: none;
}

.home-page ::v-deep .uploader-file-status {
    width: auto;
    text-indent: 0;
    font-size: 11.5px;
    color: var(--muted);
}

.home-page ::v-deep .uploader-file-status em,
.home-page ::v-deep .uploader-file-status i {
    margin-left: 6px;
    font-style: normal;
    color: var(--muted);
}

.home-page ::v-deep .uploader-file-actions {
    width: auto;
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: 6px;
}

.home-page ::v-deep .uploader-file-actions > span {
    float: none;
    margin-top: 0;
    margin-right: 0;
}

.home-page ::v-deep .uploader-file[status="success"] .uploader-file-status > span {
    display: none;
}

.home-page ::v-deep .uploader-file[status="success"] .uploader-file-status::after {
    content: "已上传";
    color: var(--accent-dark);
}

/* ---------- 按钮 ---------- */
.home-page ::v-deep .btn {
    padding: 6px 14px;
    font-size: 12.5px;
    border-radius: 8px;
    box-shadow: none !important;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.home-page ::v-deep .btn-accent {
    color: #fff;
    background: var(--accent);
    border: 1px solid var(--accent);
}

.home-page ::v-deep .btn-accent:hover,
.home-page ::v-deep .btn-accent:focus {
    color: #fff;
    background: var(--accent-dark);
    border-color: var(--accent-dark);
}

.home-page ::v-deep .btn-soft {
    color: #4a5563;
    background: #fff;
    border: 1px solid var(--line);
}

.home-page ::v-deep .btn-soft:hover {
    color: var(--text);
    background: #f6f9fa;
    border-color: #dce3e9;
}

.home-page ::v-deep .btn-text-danger {
    padding: 4px 8px;
    font-size: 11.5px;
    color: var(--danger);
    background: transparent;
    border: 1px solid transparent;
}

.home-page ::v-deep .btn-text-danger:hover {
    color: #c94a4f;
    background: var(--danger-soft);
}

.home-page ::v-deep .btn-mini {
    padding: 4px 10px;
    font-size: 12px;
}

/* ---------- 弹窗内容 ---------- */
.modal-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 18px 20px 14px;
    border-bottom: 1px solid var(--line-soft);
}

.modal-head-main {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
}

.modal-icon {
    flex-shrink: 0;
    width: 38px;
    height: 38px;
    border-radius: 11px;
    background: var(--accent-soft);
    color: var(--accent-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 17px;
}

.modal-head-text {
    min-width: 0;
}

.modal-title {
    font-size: 15px;
    font-weight: 600;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.modal-sub {
    margin-top: 2px;
    font-size: 11.5px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.modal-close {
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: #9aa4b1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
}

.modal-close:hover {
    background: #f1f4f6;
    color: var(--text);
}

.preview-stage {
    display: flex;
    justify-content: center;
    align-items: center;
    max-height: 56vh;
    padding: 16px 20px;
    overflow: auto;
    background: #fbfcfd;
}

.capture-stage {
    background: #f5f7f8;
}

.preview-media {
    display: block;
    max-width: 100%;
    max-height: 52vh;
    border-radius: 10px;
}

.preview-other {
    padding: 26px 0;
    text-align: center;
    color: var(--muted);
}

.preview-other .b-icon {
    color: #c3ccd6;
}

.preview-other p {
    margin: 10px 0 16px;
    font-size: 13px;
}

.modal-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding: 14px 20px 18px;
    border-top: 1px solid var(--line-soft);
}

.modal-actions-right {
    display: flex;
    gap: 8px;
    margin-left: auto;
}

.modal-meta {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
    color: var(--muted);
}

.url-box {
    padding: 16px 20px 4px;
}

.url-box ::v-deep .flat-textarea {
    padding: 10px 12px;
    background: #fafcfd;
    border: 1px solid var(--line);
    border-radius: 10px;
    font-size: 12.5px;
    line-height: 1.7;
    resize: vertical;
}

.url-box ::v-deep .flat-textarea:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px rgba(46, 168, 138, 0.12);
}

.history-list {
    max-height: 62vh;
    padding: 8px 20px 20px;
    overflow-y: auto;
}

.history-item {
    padding: 12px 0;
    border-bottom: 1px solid var(--line-soft);
}

.history-item:last-child {
    border-bottom: 0;
}

.history-time {
    display: block;
    margin-bottom: 5px;
    font-size: 11px;
    color: var(--muted);
}

.history-content {
    font-size: 13px;
    line-height: 1.7;
    color: #3a4552;
    white-space: pre-wrap;
    word-break: break-word;
}

/* ---------- 窄屏 ---------- */
@media (max-width: 820px) {
    .home-page {
        padding: 18px 16px 30px;
    }

    .home-grid {
        grid-template-columns: 1fr;
    }

    .side-col {
        order: 1;
    }

    .main-col {
        order: 2;
    }

    .share-quick {
        order: 3;
        flex-basis: 100%;
    }

    .conn-pill {
        margin-left: auto;
    }
}

@media (max-width: 520px) {
    .app-header {
        gap: 10px;
    }

    .brand-sub {
        display: none;
    }

    .panel {
        padding: 14px;
        border-radius: 12px;
    }

    .target-chip {
        max-width: 50%;
    }

    .file-item {
        flex-wrap: wrap;
    }

    .file-actions {
        width: 100%;
        justify-content: flex-end;
    }

    .modal-actions {
        flex-direction: column;
        align-items: stretch;
    }

    .modal-actions-right {
        justify-content: flex-end;
        margin-left: 0;
    }
}
</style>

<style>
.app-modal {
    --accent: #2ea88a;
    --accent-dark: #238a70;
    --accent-soft: #e8f6f1;
    --line: #e8edf1;
}

.app-modal .modal-content {
    border: 0;
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 20px 60px rgba(20, 35, 50, 0.22);
}

.app-modal .btn {
    padding: 6px 14px;
    font-size: 12.5px;
    border-radius: 8px;
    box-shadow: none !important;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.app-modal .btn-accent {
    color: #fff;
    background: var(--accent);
    border: 1px solid var(--accent);
}

.app-modal .btn-accent:hover,
.app-modal .btn-accent:focus {
    color: #fff;
    background: var(--accent-dark);
    border-color: var(--accent-dark);
}

.app-modal .btn-accent:disabled {
    opacity: 0.55;
}

.app-modal .btn-soft {
    color: #4a5563;
    background: #fff;
    border: 1px solid var(--line);
}

.app-modal .btn-soft:hover {
    color: #26313c;
    background: #f6f9fa;
    border-color: #dce3e9;
}

.app-modal .modal-body {
    padding: 0;
}

.app-modal .modal-dialog {
    max-width: 760px;
}

@media (max-width: 767px) {
    .app-modal .modal-dialog {
        max-width: none;
        margin: 12px;
    }
}
</style>