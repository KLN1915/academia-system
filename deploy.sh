#!/bin/bash
# ══════════════════════════════════════════════
# ACADEMIA SAAS - SCRIPT DE DEPLOY EN VPS
# ══════════════════════════════════════════════
#
# REQUISITOS en el VPS:
#   - Docker + Docker Compose instalados
#   - Puerto 80 y 443 abiertos
#
# USO:
#   1. Sube toda la carpeta 'academia' a tu VPS
#   2. Edita .env.production con tus datos
#   3. Ejecuta: chmod +x deploy.sh && ./deploy.sh
#
# ══════════════════════════════════════════════

set -e

echo "══════════════════════════════════════"
echo "  ACADEMIA SAAS - Deploy"
echo "══════════════════════════════════════"

# Check docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker no instalado. Instálalo primero:"
    echo "   curl -fsSL https://get.docker.com | sh"
    exit 1
fi

if ! command -v docker compose &> /dev/null; then
    echo "❌ Docker Compose no instalado."
    exit 1
fi

# Check .env
if [ ! -f .env.production ]; then
    echo "❌ No se encuentra .env.production"
    echo "   Copia .env.production.example y configúralo"
    exit 1
fi

# Load env
export $(grep -v '^#' .env.production | xargs)

echo ""
echo "📋 Configuración:"
echo "   API_URL: $API_URL"
echo "   TENANT_MODE: $TENANT_MODE"
echo "   BASE_DOMAIN: ${BASE_DOMAIN:-'(sin dominio)'}"
echo ""

read -p "¿Continuar con el deploy? (y/n) " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Cancelado."
    exit 0
fi

echo ""
echo "🔨 Construyendo imágenes..."
docker compose -f docker-compose.prod.yml --env-file .env.production build

echo ""
echo "🚀 Iniciando servicios..."
docker compose -f docker-compose.prod.yml --env-file .env.production up -d

echo ""
echo "⏳ Esperando que la base de datos esté lista..."
sleep 10

echo ""
echo "📦 Ejecutando migraciones..."
docker compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy

echo ""
echo "🌱 Ejecutando seed (datos iniciales)..."
docker compose -f docker-compose.prod.yml exec backend npx prisma db seed || true

echo ""
echo "══════════════════════════════════════"
echo "  ✅ DEPLOY COMPLETADO"
echo "══════════════════════════════════════"
echo ""
echo "  🌐 Frontend: http://$(hostname -I | awk '{print $1}')"
echo "  📡 API:      http://$(hostname -I | awk '{print $1}')/api"
echo "  📄 Docs:     http://$(hostname -I | awk '{print $1}')/api/docs"
echo ""
echo "  👤 Super Admin: superadmin@academia.com / admin123"
echo "  🏫 Demo:        admin@demo.com / admin123"
echo ""
echo "  ⚠️  IMPORTANTE: Cambia las contraseñas por defecto!"
echo ""
echo "  📊 Ver logs:    docker compose -f docker-compose.prod.yml logs -f"
echo "  🔄 Reiniciar:   docker compose -f docker-compose.prod.yml restart"
echo "  ⏹️  Detener:     docker compose -f docker-compose.prod.yml down"
echo ""
