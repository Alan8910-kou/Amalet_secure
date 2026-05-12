# Image Node légère
FROM node:20-alpine

# Répertoire de travail
WORKDIR /app

# Copie des fichiers de dépendances
COPY package*.json ./

# Installation des dépendances
RUN npm install -g npm@latest \
    && npm install

# Copie du code source
COPY . .

# Port exposé
EXPOSE 3000

# Commande par défaut : serveur de dev Vite
CMD ["npm", "run", "dev", "--", "--host"]
