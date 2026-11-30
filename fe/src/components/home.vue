<template>
    <div>
        <b-container>
            <b-row>
                <b-col v-show="!isMobile">
                    <b-card>
                        <b-card-body>
                            <QrCodeComponent id="qrCode" :text="shareUrl" name="qrCode"></QrCodeComponent>
                        </b-card-body>

                        <b-card-text style="text-align: left">
                            扫码或访问 <span class="user-select-all">{{ shareUrl }}</span>
                        </b-card-text>
                    </b-card>

                </b-col>
                <b-col>
                    <b-card style="text-align: left">
                        <b-card text-variant="white" img-height="100px" overlay img-src="/bg.jpg">
                            <b-card-text>
                <span style="font-weight: bold;">
                {{ dev.show }}
                </span>
                                <b-badge style="float: right" variant="light">
                <span v-show="ws" style="color: cadetblue">
                   <b-icon variant="success" icon="wifi" font-scale="1.5"></b-icon>
                已连接
                </span>
                                    <span v-show="!ws" style="color: grey">
                   <b-icon icon="wifi-off" font-scale="1.5"></b-icon>
                中断
                </span>
                                </b-badge>
                            </b-card-text>
                        </b-card>

                        <b-badge style="color: dimgrey" variant="light">选择设备发起同步</b-badge>
                        <a v-show="dev.isMaster" href="javascript:void(0)" @click="clearSyncCache">
                            <b-badge pill variant="danger">清理缓存</b-badge>
                        </a>

                        <b-list-group style="text-align: left">
                            <b-list-group-item :disabled="!de.online" :active="de.devId===choiceDev"
                                               class="d-flex align-items-center"
                                               v-for="de in devs"
                                               href="javascript:void(0)"
                                               @click="clickChoiceDev(de)"
                                               :id="de.devId" :key="de.devId">
                                <b-avatar class="mr-2" style="color: aquamarine;" size="sm" variant="secondary"
                                          :icon="genDevIcon(de.cate)"></b-avatar>
                                <span class="mr-auto">{{ de.show }}</span>
                                <b-icon style="color: #9be7ac" v-show="de.online" icon="wifi"></b-icon>
                                <b-icon style="color: #4e555b" v-show="!de.online" icon="wifi-off"></b-icon>
                            </b-list-group-item>
                        </b-list-group>

                    </b-card>
                </b-col>
            </b-row>

            <b-row class="sync-input-row" style="text-align: left">
                <b-col>
                    <b-badge pill variant="warning">同步文本</b-badge>
                    <b-form-textarea
                            v-show="choiceDev"
                            v-model="syncText"
                            placeholder="输入文本..."
                            rows="3"
                            max-rows="6"
                    ></b-form-textarea>
                </b-col>
            </b-row>

            <b-row class="sync-show-row" style="text-align: left">
                <b-col>
                    <b-card style="margin-top: 8px" v-for="(syncCard, idx) in dev.syncText" :key="idx">
                        <b-card-sub-title>
                            <b-icon variant="primary" icon="messenger"></b-icon>
                            &nbsp;
                            <span style="font-size: 14px">{{ syncCard.fromShow }}</span>
                            <span style="float: right; font-size: xx-small">
                                <b-badge href="javascript:void(0)"
                                         @click="showHistoryTextModalEvent(syncCard)"
                                         variant="light">
                                    <b-icon variant="info" font-scale="2" icon="clock-history"></b-icon>

                                </b-badge>
                                &nbsp;
                                <b-badge href="javascript:void(0)"
                                         :id="'C'+idx"
                                         :data-clipboard-text="syncCard.syncDetails[syncCard.syncDetails.length-1].content"
                                         @click="copyText('C'+idx)"
                                         variant="light">
                                    <b-icon variant="info" font-scale="2" icon="clipboard"></b-icon>
                                </b-badge>

                                {{ formatTime(syncCard.syncTime) }}</span>
                        </b-card-sub-title>
                        <b-card-text style="margin-top: 8px">
                            <div style="white-space: pre-wrap">
                                <span v-show="!enableTranslate">
                                    {{ syncCard.syncDetails[syncCard.syncDetails.length - 1].content }}
                                </span>
                            </div>

                            <a class="user-select-all" v-show="enableTranslate" @click="clickTranslate"
                               style="color: #1d2124;text-decoration: none" :id="'popover'+idx"
                               href="javascript:void(0)">{{
                                syncCard.syncDetails[syncCard.syncDetails.length - 1].content
                                }}</a>
                            <div>
                                <b-popover v-if="enableTranslate" :target="'popover'+idx" placement="top"
                                           triggers="focus">
                                    <template #title>
                                        <b-icon icon="translate"></b-icon>
                                        <span style="font-size: small">
                                            {{ transInfo.from }}
                                            <b-icon icon="arrow-right"></b-icon>
                                            {{ transInfo.to }}
                                        </span>
                                    </template>
                                    {{ transInfo.trans_result ? transInfo.trans_result[0].dst : 'loading...' }}
                                </b-popover>
                            </div>

                        </b-card-text>
                    </b-card>

                </b-col>
            </b-row>

            <b-row class="sync-input-row" style="text-align: left">
                <b-col>
                    <b-badge pill variant="warning">同步文件</b-badge>
                    <uploader ref="uploader" v-show="choiceDev" :options="uploadOptions"
                              @file-added="onFileAdded" @file-success="onFileUploadSuccess"
                              class="sync-uploader">
                        <uploader-unsupport></uploader-unsupport>
                        <uploader-drop>
                            <p>拖拽文件上传或</p>
                            <uploader-btn style="margin-left: 10px">
                                <b-icon variant="primary" icon="file-earmark"></b-icon>
                                文件
                            </uploader-btn>
                            <uploader-btn style="margin-left: 10px" :attrs="uploadAttrs">
                                <b-icon variant="primary" icon="card-image"></b-icon>
                                图片
                            </uploader-btn>
                            <uploader-btn style="margin-left: 10px" :directory="true">
                                <b-icon variant="primary" icon="folder"></b-icon>
                                文件夹
                            </uploader-btn>
                            <b-button size="sm" variant="outline-danger" style="margin-left: 10px"
                                      @click="clearUploadList">
                                <b-icon icon="trash"></b-icon>
                                清空列表
                            </b-button>
                        </uploader-drop>
                        <uploader-list></uploader-list>
                    </uploader>
                </b-col>
            </b-row>

            <b-row class="sync-show-row" style="text-align: left">
                <b-col style="margin-bottom: 12px">
                    <b-card v-for="(syncCard, idx) in dev.syncFile" :key="idx">
                        <b-card-sub-title>
                            <b-icon variant="primary" icon="messenger"></b-icon>
                            &nbsp;
                            <span style="font-size: 14px">{{ syncCard.fromShow }}</span>
                            <span style="float: right; font-size: xx-small">{{ formatTime(syncCard.syncTime) }}</span>
                        </b-card-sub-title>
                        <b-card-text>
                            <div class="file-list">
                                <div v-for="(syncDetail, didx) in syncCard.syncDetails" :key="didx"
                                     class="file-item">
                                    <div class="file-item-name">
                                        <a v-if="dev.isMaster" href="javascript:void(0)"
                                           @click="clickDownloadEvent(genUrl('/'+syncDetail.fileHash))">
                                            <span class="file-item-idx">{{didx+1}}</span>{{ syncDetail.show }}
                                        </a>
                                        <a v-else download :href="genUrl('/'+syncDetail.fileHash)">
                                            <span class="file-item-idx">{{didx+1}}</span>{{ syncDetail.show }}
                                        </a>
                                    </div>
                                    <div class="file-item-actions">
                                        <b-badge variant="light" pill>
                                            <b-icon :icon="getFileIcon(syncDetail.fileExt)"></b-icon>
                                        </b-badge>
                                        <b-badge variant="info" pill>{{ syncDetail.fileSize }}</b-badge>
                                        <b-badge pill
                                                 @click="clickPreview(syncDetail.fileHash, syncDetail.fileExt, syncDetail.show)"
                                                 href="#"
                                                 variant="primary">
                                            查看
                                        </b-badge>
                                    </div>
                                </div>
                            </div>
                        </b-card-text>

                    </b-card>
                </b-col>
            </b-row>
            <b-modal title="文本同步历史记录" scrollable size="xl" hide-footer v-model="showHistoryTextModal">

                <div :key="idx" class="card border-light"
                     v-for="(syncDetail, idx) in reverseSyncDetails(historySyncCard.syncDetails)">
                    <div class="card-body">
                        <h6 class="card-subtitle mb-2 text-muted">{{ formatTime(syncDetail.timestamp) }}</h6>
                        <span class="card-text">{{ syncDetail.content }}</span>

                    </div>
                </div>
            </b-modal>
            <b-modal scrollable size="xl" hide-footer v-model="showPreviewModal">
                <span>{{ previewDetail.name }}</span>
                <b-button size="sm" style="float: right" variant="success" @click="copyImg"
                          v-show="showPreviewCd()==='img' && dev.isMaster">复制图片
                </b-button>
                <div style="text-align: center" class="d-block text-center show-container">
                    <b-img id="preImg" class="show-col" v-show="showPreviewCd()==='img'"
                           thumbnail fluid :src="previewDetail.url" :alt="previewDetail.ext"></b-img>
                    <video class="show-col" controls autoplay :src="previewDetail.url"
                           v-show="showPreviewCd()==='video'"></video>
                    <a v-show="showPreviewCd()==='other' && !dev.isMaster" :href="previewDetail.url"
                       download>文件类型不支持预览，点击下载</a>
                    <a v-show="showPreviewCd()==='other' && dev.isMaster" href="javascript:void(0)"
                       @click="clickDownloadEvent(previewDetail.url)">
                        文件类型不支持预览，点击下载
                    </a>
                </div>
                <template
                ></template>
            </b-modal>

            <b-modal title="屏幕截图" scrollable size="xl" hide-footer v-model="showCaptureModal">
                <div style="text-align: center" class="d-block text-center show-container">
                    <b-button variant="info" v-show="choiceDev" class="mt-3" @click="shareEventCapture">
                        分享至-{{ choiceDevShow }}
                    </b-button>
                    <b-img class="show-col" thumbnail fluid :src="captureTag" alt="capture Image"></b-img>
                    <!--          <span v-html="captureTag"></span>-->
                </div>
            </b-modal>

            <b-modal title="直链调用" scrollable size="xl" hide-footer v-model="openUrlModal">
                <div style="text-align: center" class="d-block text-center show-container">
                    <b-button variant="info" class="mt-3" @click="openUrlEvent">
                        打开链接
                    </b-button>
                    &nbsp;
                    <b-button
                            :data-clipboard-text="openUrlParams"
                            id="COpenUrl"
                            variant="success"
                            class="mt-3"
                            @click="copyText('COpenUrl')">
                        复制文本
                    </b-button>
                    <hr>
                    <h5>链接</h5>
                    <b-textarea
                            max-rows="20" v-model="openUrlParams"></b-textarea>

                </div>
            </b-modal>
        </b-container>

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
            wsGroupId: 1,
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
    mounted() {
        this.getLocalInfo()


        this.pingDevice()
        if (this.isIos && !this.ws) {
            setTimeout(() => {
                this.initWsEvent()
            }, 300)
        }

        // 发起一次心跳，30S发起一次重试连接
        setInterval(() => {
            if (this.ws) {
                this.ws.send(JSON.stringify({msgEvent: this.wsMsgType.ping}))
            }
        }, 1000 * 60)
        setInterval(() => {
            if (!this.ws) {
                this.pingDevice()
            }
        }, 1000 * 3)
    },
    beforeDestroy() {
        if (this.syncTextTimer) {
            clearTimeout(this.syncTextTimer)
            this.syncTextTimer = null
        }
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
                if (!this.syncText || !this.choiceDev || !this.ws) {
                    return
                }
                this.ws.send(JSON.stringify(
                    {
                        msgEvent: this.wsMsgType.sync,
                        content: {
                            syncType: 'text',
                            content: this.syncText,
                            toDevId: this.choiceDev
                        }
                    }
                ))
            }, 500)
        },
    },
    methods: {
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
            if (!this.ws || !this.choiceDev) {
                return
            }
            this.showCaptureModal = false
            this.ws.send(JSON.stringify(
                {
                    msgEvent: this.wsMsgType.sync,
                    content: {
                        syncType: 'file',
                        fileHash: this.capturePath,
                        toDevId: this.choiceDev
                    }
                }
            ))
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
            if (!toDevId || !this.ws) {
                console.log('skip file sync: no target device or ws disconnected', toDevId)
                return
            }
            this.ws.send(JSON.stringify(
                {
                    msgEvent: this.wsMsgType.sync,
                    content: {
                        syncType: 'file',
                        fileHash: response,
                        toDevId: toDevId
                    }
                }
            ))
        },
        formatTime(timestamp) {
            let date = new Date(timestamp)
            return date.toTimeString().replace('(中国标准时间)', '')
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
        pingDevice: function () {
            console.log('masterId', this.$route.query.masterId)
            this.$http.get(this.genUrl('/ping'), {params: {masterId: this.$route.query.masterId}}).then(resp => {
                console.log(resp.data)
                this.initWsEvent()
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
            this.ws = new WebSocket(`ws://${window.location.host}/ws/sync/${this.wsGroupId}`)
            this.ws.onopen = () => {
                console.log('ws连接状态：' + this.ws.readyState);
                //连接成功 ping group
                this.ws.send(JSON.stringify({msgEvent: this.wsMsgType.pingGroup}))
            }
            this.ws.onmessage = (msg) => {
                console.log('接收到来自服务器的消息：', Date.now(), msg.data);
                let msgObj = JSON.parse(msg.data)
                switch (msgObj.msgEvent) {
                    case this.wsMsgType.ping: {
                        this.ws.send(JSON.stringify({msgEvent: this.wsMsgType.ping}))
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
            this.ws.onerror = (errmsg) => {
                console.log("ws err", errmsg)
                this.ws = null
            }
            this.ws.onclose = () => {
                console.log("ws close")
                this.ws = null
            }
        }
    }
}
</script>
<style scoped>

.sync-input-row {
    margin-top: 12px;
}

.sync-show-row {
    margin-top: 8px;
}

.file-show-link {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.file-list {
    margin-top: 10px;
    border-top: 1px solid #eee;
    border-bottom: 1px solid #eee;
}

.file-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 0;
}

.file-item + .file-item {
    border-top: 1px solid #eee;
}

.file-item-name {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: left;
}

.file-item-name a {
    color: inherit;
    text-decoration: none;
}

.file-item-name a:hover {
    text-decoration: underline;
}

.file-item-idx {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    font-size: 11px;
    border-radius: 4px;
    background: #e9ecef;
    color: #6c757d;
    margin-right: 6px;
    font-weight: 500;
    vertical-align: middle;
}

.file-item-actions {
    flex-shrink: 0;
    display: flex;
    gap: 6px;
    align-items: center;
}

.show-container {
    display: flex;
    justify-content: center;
    align-content: center;
    height: 90%;
}

.show-col {
    margin-top: 12px;
    max-height: 100%;
    max-width: 100%;
}
</style>