#!/bin/bash

# DayFrame 双线部署脚本
# 同时部署到 Vercel（国外）和腾讯云函数（国内）

set -e

echo "🚀 DayFrame 双线部署开始..."

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查环境变量
check_env() {
    echo "📋 检查环境变量..."
    
    if [ -z "$GITHUB_TOKEN" ]; then
        echo -e "${YELLOW}⚠️  警告: GITHUB_TOKEN 未设置${NC}"
        echo "   国外用户将无法使用 GitHub Gist 同步"
    fi
    
    if [ -z "$CLOUDBASE_ENV_ID" ]; then
        echo -e "${YELLOW}⚠️  警告: CLOUDBASE_ENV_ID 未设置${NC}"
        echo "   国内用户将无法使用腾讯云同步"
    fi
    
    if [ -z "$SECRET_KEY" ]; then
        echo -e "${RED}❌ 错误: SECRET_KEY 必须设置${NC}"
        echo "   请运行: export SECRET_KEY=$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
        exit 1
    fi
    
    echo -e "${GREEN}✅ 环境变量检查通过${NC}"
}

# 部署到 Vercel
deploy_vercel() {
    echo ""
    echo "🌍 部署到 Vercel（国外线路）..."
    
    # 检查是否安装了 Vercel CLI
    if ! command -v vercel &> /dev/null; then
        echo "安装 Vercel CLI..."
        npm i -g vercel
    fi
    
    # 设置环境变量
    echo "设置 Vercel 环境变量..."
    vercel env add SECRET_KEY production --force <<< "$SECRET_KEY"
    
    if [ ! -z "$GITHUB_TOKEN" ]; then
        vercel env add GITHUB_TOKEN production --force <<< "$GITHUB_TOKEN"
    fi
    
    # 部署
    echo "开始部署..."
    vercel --prod --yes
    
    # 获取部署URL
    VERCEL_URL=$(vercel ls --json | jq -r '.[] | select(.name == "dayframe-api") | .url' | head -1)
    
    if [ ! -z "$VERCEL_URL" ]; then
        echo -e "${GREEN}✅ Vercel 部署成功！${NC}"
        echo "   访问地址: https://$VERCEL_URL"
    else
        echo -e "${YELLOW}⚠️  无法获取 Vercel URL，请手动检查${NC}"
    fi
}

# 部署到腾讯云函数
deploy_tencent() {
    echo ""
    echo "🇨🇳 部署到腾讯云函数（国内线路）..."
    
    # 检查是否安装了 Serverless CLI
    if ! command -v serverless &> /dev/null; then
        echo "安装 Serverless Framework..."
        npm i -g serverless
    fi
    
    # 设置环境变量
    export SECRET_KEY=$SECRET_KEY
    export CLOUDBASE_ENV_ID=$CLOUDBASE_ENV_ID
    export CLOUDBASE_SECRET_ID=$CLOUDBASE_SECRET_ID
    export CLOUDBASE_SECRET_KEY=$CLOUDBASE_SECRET_KEY
    
    # 部署
    echo "开始部署..."
    serverless deploy
    
    echo -e "${GREEN}✅ 腾讯云函数部署完成！${NC}"
    echo "   请在腾讯云控制台查看API网关地址"
}

# 更新前端配置
update_frontend() {
    echo ""
    echo "📝 更新前端配置..."
    
    cat > ../src/config/backends.json << EOF
{
  "vercel": {
    "url": "https://dayframe-api.vercel.app/api",
    "regions": ["us", "eu", "global"]
  },
  "tencent": {
    "url": "请替换为腾讯云API网关地址",
    "regions": ["cn"]
  }
}
EOF
    
    echo -e "${GREEN}✅ 前端配置已生成${NC}"
    echo "   请手动更新腾讯云API网关地址"
}

# 测试部署
test_deployment() {
    echo ""
    echo "🧪 测试部署..."
    
    # 测试 Vercel
    if [ ! -z "$VERCEL_URL" ]; then
        echo -n "测试 Vercel: "
        if curl -s "https://$VERCEL_URL/api/health" | grep -q "ok"; then
            echo -e "${GREEN}✅ 正常${NC}"
        else
            echo -e "${RED}❌ 失败${NC}"
        fi
    fi
    
    # 提示测试腾讯云
    echo -e "${YELLOW}请手动测试腾讯云函数：${NC}"
    echo "  curl https://[你的API网关地址]/api/health"
}

# 主流程
main() {
    echo "======================================"
    echo "   DayFrame 双线部署脚本 v1.0"
    echo "======================================"
    
    # 进入后端目录
    cd "$(dirname "$0")"
    
    # 安装依赖
    echo "📦 安装依赖..."
    npm install
    
    # 检查环境变量
    check_env
    
    # 选择部署目标
    echo ""
    echo "请选择部署目标:"
    echo "1) 仅 Vercel（国外）"
    echo "2) 仅腾讯云（国内）"
    echo "3) 双线部署（推荐）"
    echo "4) 退出"
    
    read -p "请输入选项 [1-4]: " choice
    
    case $choice in
        1)
            deploy_vercel
            ;;
        2)
            deploy_tencent
            ;;
        3)
            deploy_vercel
            deploy_tencent
            ;;
        4)
            echo "退出部署"
            exit 0
            ;;
        *)
            echo -e "${RED}无效选项${NC}"
            exit 1
            ;;
    esac
    
    # 更新前端配置
    update_frontend
    
    # 测试部署
    test_deployment
    
    echo ""
    echo "======================================"
    echo -e "${GREEN}🎉 部署完成！${NC}"
    echo "======================================"
    echo ""
    echo "下一步:"
    echo "1. 更新前端配置文件中的API地址"
    echo "2. 重新构建Chrome扩展: npm run build"
    echo "3. 在Chrome中重新加载扩展"
    echo ""
    echo "环境变量管理:"
    echo "- Vercel: https://vercel.com/dashboard/[项目名]/settings/environment-variables"
    echo "- 腾讯云: https://console.cloud.tencent.com/scf"
}

# 运行主流程
main