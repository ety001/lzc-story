'use client';

import { useEffect } from 'react';
import { landingScript } from './landing-script';

/**
 * 兜底注入落地页检测脚本。
 *
 * 通过客户端路由（例如播放器页左上角返回）到达 / 时，React 渲染出来的内联
 * <script> 不会被浏览器执行，导致落地页停在「加载中...」且不跳转。
 * 这里用 document.createElement 创建 script（这种方式插入的脚本会被执行），
 * 保证 CSR 到达时检测与跳转同样会跑。整页加载时解析期脚本已先执行，
 * 脚本内部的 nonce 幂等判断会让这份注入直接 return，不会重复上报或重复跳转。
 */
export default function LandingTrigger({ nonce }: { nonce: string }) {
  useEffect(() => {
    const el = document.createElement('script');
    el.textContent = landingScript(nonce);
    document.body.appendChild(el);

    return () => {
      const w = window as unknown as { __landingCancel?: () => void; __landingNonce?: string };
      if (typeof w.__landingCancel === 'function') w.__landingCancel();
      delete w.__landingNonce;
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, [nonce]);

  return null;
}
