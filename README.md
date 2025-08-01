# Finance Manager

Application de gestion de finances personnelles avec tableau de bord et analytics.

## Technologies

**Backend:**
- Node.js + TypeScript
- Express.js
- PostgreSQL
- JWT Authentication
- Bcrypt pour le hashage
- Zod pour la validation

**Frontend:** (En cours)
- React + TypeScript
- Tailwind CSS
- Chart.js
- Axios

## 🛠️ Installation

### Backend
```bash
cd server
npm install
cp .env.example .env  # Configurez vos variables
docker-compose up -d  # PostgreSQL
npm run dev