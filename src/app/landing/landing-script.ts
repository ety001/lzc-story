/**
 * 落地页检测脚本（ES5，兼容老内核）。
 *
 * 同一份代码有两个注入途径，见 src/app/landing/page.tsx 与 landing-trigger.tsx：
 * 1. SSR 阶段以 <script dangerouslySetInnerHTML> 输出，由 HTML 解析器插入并立即执行；
 * 2. 客户端路由（Next Router）跳转到 / 时，React 渲染出的 <script> 不会被浏览器执行，
 *    由 landing-trigger 用 document.createElement 再注入一次。
 *
 * 因此脚本内部用 nonce 做「同一次访问只执行一次」的幂等保护：
 * - 整页加载：解析期脚本先跑并记录 nonce，随后的 React 注入会直接 return。
 * - CSR 到达：解析期脚本没有执行过，window.__landingNonce 仍是上一次访问的 nonce，
 *   与本次 render 的 nonce 不同，于是重新执行检测与跳转。
 */
export function landingScript(nonce: string): string {
  return `(function () {
              var nonce = "${nonce}";
              if (window.__landingNonce === nonce) return;
              window.__landingNonce = nonce;

              // 检测浏览器版本（ES5 兼容）
              function detectBrowserVersion() {
                var userAgent = navigator.userAgent || navigator.vendor || window.opera;
                var chromeVersion = null;
                var webViewVersion = null;

                var chromeMatch = userAgent.match(/Chrome\\/(\\d+)/);
                if (chromeMatch) {
                  chromeVersion = parseInt(chromeMatch[1], 10);
                }

                var webViewMatch = userAgent.match(/wv.*Chrome\\/(\\d+)/);
                if (webViewMatch) {
                  webViewVersion = parseInt(webViewMatch[1], 10);
                }

                return {
                  userAgent: userAgent,
                  chromeVersion: chromeVersion,
                  webViewVersion: webViewVersion,
                  isWebView: webViewMatch !== null,
                };
              }

              function collectDeviceInfo(browserInfo) {
                return {
                  userAgent: browserInfo.userAgent,
                  chromeVersion: browserInfo.chromeVersion,
                  webViewVersion: browserInfo.webViewVersion,
                  isWebView: browserInfo.isWebView,
                  screenWidth: window.screen ? window.screen.width : null,
                  screenHeight: window.screen ? window.screen.height : null,
                  windowWidth: window.innerWidth || document.documentElement.clientWidth,
                  windowHeight: window.innerHeight || document.documentElement.clientHeight,
                  language: navigator.language || navigator.userLanguage,
                  platform: navigator.platform || 'unknown',
                  cookieEnabled: navigator.cookieEnabled,
                  onLine: navigator.onLine,
                  timestamp: new Date().toISOString(),
                };
              }

              // 老内核（Chrome/WebView <= 74）走车机静态版，其余走普通版
              function shouldUseCarPage(browserInfo) {
                if (browserInfo.isWebView && browserInfo.webViewVersion !== null && browserInfo.webViewVersion <= 74) {
                  return true;
                }
                if (browserInfo.chromeVersion !== null && browserInfo.chromeVersion <= 74) {
                  return true;
                }
                return false;
              }

              var cancelled = false;
              var timer = null;
              var xhr = new XMLHttpRequest();

              // 组件卸载（用户手动点了链接或离开页面）时取消跳转与上报，
              // 避免后台定时器把用户强行拉走。
              window.__landingCancel = function () {
                cancelled = true;
                if (timer) clearTimeout(timer);
                try { xhr.abort(); } catch (e) {}
              };

              function go(browserInfo) {
                if (cancelled) return;
                var useCar = shouldUseCarPage(browserInfo);
                var redirectUrl = useCar ? '/car/index.html' : '/home';
                var loadingText = document.querySelector('.loading-text');
                if (loadingText) {
                  loadingText.textContent = useCar
                    ? '检测到老版本浏览器，3秒后跳转到车机版...'
                    : '3秒后跳转到普通版...';
                }
                timer = setTimeout(function () {
                  if (!cancelled) window.location.href = redirectUrl;
                }, 3000);
              }

              var browserInfo = detectBrowserVersion();

              // 上报设备信息（失败不影响跳转）
              xhr.open('POST', '/api/device-info', true);
              xhr.setRequestHeader('Content-Type', 'application/json');
              xhr.onreadystatechange = function () {
                if (xhr.readyState === 4) {
                  if (xhr.status === 200) {
                    go(browserInfo);
                  } else {
                    console.error('提交设备信息失败:', xhr.status);
                    go(browserInfo);
                  }
                }
              };
              xhr.onerror = function () {
                console.error('提交设备信息网络错误');
                go(browserInfo);
              };

              try {
                xhr.send(JSON.stringify(collectDeviceInfo(browserInfo)));
              } catch (error) {
                console.error('发送设备信息失败:', error);
                go(browserInfo);
              }
            })();`;
}
