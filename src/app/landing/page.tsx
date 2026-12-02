import { randomUUID } from 'node:crypto';
import { landingScript } from './landing-script';
import LandingTrigger from './landing-trigger';

// 每次访问都要重新渲染，才能生成新的 nonce，
// 让 CSR 到达（例如从播放页返回）时检测脚本仍能执行。
export const dynamic = 'force-dynamic';

export default function LandingPage() {
  const nonce = randomUUID();

  return (
    <div>
      <style>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: Arial, sans-serif;
          background-color: #f5f5f5;
          color: #333;
        }
        .loading-wrapper {
          position: relative;
          min-height: 100vh;
          width: 100%;
        }
        .loading-container {
          position: absolute;
          top: 50%;
          left: 50%;
          margin-top: -90px;
          margin-left: -140px;
          width: 280px;
          text-align: center;
        }
        .loading-text {
          font-size: 22px;
          color: #666;
          margin-bottom: 24px;
          display: block;
          line-height: 1.5;
        }
        /* 旋转动画改用 CSS animation，不依赖 JS 执行，
           客户端路由回到本页（内联脚本不会被执行）时动画依旧在转 */
        @-webkit-keyframes landing-spin {
          from { -webkit-transform: rotate(0deg); }
          to { -webkit-transform: rotate(360deg); }
        }
        @keyframes landing-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .loading-spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #f3f3f3;
          border-top: 4px solid #4a90e2;
          border-radius: 50%;
          margin: 0 auto;
          display: block;
          -webkit-animation: landing-spin 1s linear infinite;
          animation: landing-spin 1s linear infinite;
        }
        .version-link {
          margin-top: 32px;
          display: block;
          color: #4a90e2;
          text-decoration: none;
          font-size: 24px;
          line-height: 1.4;
        }
        .version-link:hover {
          text-decoration: underline;
        }
      `}</style>
      <div className="loading-wrapper">
        <div className="loading-container">
          {/*
           * 文案由内嵌脚本改写，用 dangerouslySetInnerHTML 让 React 不协调这段文本，
           * 避免脚本先于 hydration 完成时触发 React error #418（hydration 不匹配）
           * 导致整页重渲染，把脚本写入的提示文案又改回「加载中...」。
           */}
          <span className="loading-text" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: '加载中...' }} />
          <div className="loading-spinner" suppressHydrationWarning></div>
          <a href="/home" className="version-link" suppressHydrationWarning>进入普通版</a>
          <a href="/car/index.html" className="version-link" suppressHydrationWarning>进入车机版</a>
          <LandingTrigger nonce={nonce} />
        </div>
      </div>
      <script
        dangerouslySetInnerHTML={{ __html: landingScript(nonce) }}
      />
    </div>
  );
}
