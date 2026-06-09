import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const proxyRules = {
  // Yahoo Finance：搜索 + 全球报价
  '/api/yf': {
    target: 'https://query1.finance.yahoo.com',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/yf/, ''),
    headers: {
      'User-Agent': BROWSER_UA,
      'Accept': 'application/json, */*',
      'Accept-Language': 'en-US,en;q=0.9',
      'Referer': 'https://finance.yahoo.com/',
    },
  },
  // 腾讯财经：A股 / 港股实时报价（备用 + 实时源）
  '/api/tencent': {
    target: 'http://qt.gtimg.cn',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/tencent/, ''),
    headers: { 'Referer': 'https://gu.qq.com/', 'User-Agent': BROWSER_UA },
  },
  // 台湾证交所行情（mis）：台股实时报价（Yahoo Finance 失败时备用）
  '/api/twse': {
    target: 'https://mis.twse.com.tw',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/twse/, ''),
    headers: {
      'User-Agent': BROWSER_UA,
      'Referer': 'https://www.twse.com.tw/',
      'Accept': 'application/json, */*',
    },
  },
  // 台湾证交所官网（www）：股票中文名称查询
  '/api/twse_www': {
    target: 'https://www.twse.com.tw',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/twse_www/, ''),
    headers: {
      'User-Agent': BROWSER_UA,
      'Referer': 'https://www.twse.com.tw/',
      'Accept': 'application/json, */*',
    },
  },
  // 腾讯 smartbox：A 股中文名称搜索
  '/api/cnsmartbox': {
    target: 'https://smartbox.gtimg.cn',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/cnsmartbox/, ''),
    headers: {
      'User-Agent': BROWSER_UA,
      'Referer': 'https://xueqiu.com/',
      'Accept': '*/*',
    },
  },
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: process.env.PORT ? parseInt(process.env.PORT) : 5173,
    strictPort: !!process.env.PORT,
    proxy: proxyRules,
  },
  preview: {
    proxy: proxyRules,
  },
})
