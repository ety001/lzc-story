'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import PasswordVerify from '@/components/PasswordVerify';
import { getApiUrl } from '@/lib/api';

export default function PasswordVerifyPage() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkPasswordExists = async () => {
      try {
        const response = await fetch(getApiUrl('/api/admin-password'));
        if (response.ok) {
          const data = await response.json();

          // 如果密码不存在，重定向到设置页面
          if (!data.hasPassword) {
            router.replace('/admin/password/setup');
            return;
          }
        }
      } catch (error) {
        console.error('检查密码状态失败:', error);
        // 如果检查失败，允许继续验证（安全起见）
      } finally {
        setIsChecking(false);
      }
    };

    checkPasswordExists();
  }, [router]);

  const handlePasswordVerified = () => {
    // 客户端路由缓存里存有 /admin 的 middleware 重定向结果（未登录时点「管理专辑」
    // 会被 307 到本页，那次 CSR 导航把重定向结果缓存了下来），
    // router.replace 会直接复用这条缓存、不发请求，页面看起来「点了没反应」。
    // 登录会改变会话状态，这里改用整页导航，保证一定进入 /admin。
    window.location.replace('/admin');
  };

  const handleBack = () => {
    router.push('/');
  };

  // 显示加载状态
  if (isChecking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">检查密码状态中...</p>
        </div>
      </div>
    );
  }

  return (
    <PasswordVerify
      onPasswordVerified={handlePasswordVerified}
      onBack={handleBack}
    />
  );
}
