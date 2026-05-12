# 🛡️ AMALET SECURE AI v4 - High Performance

**Système de détection de fraude hybride ultra-rapide (400 TPS ready)**
Propulsé par une architecture IA à trois couches (XGBoost, Isolation Forest, GNN).

---

## 🚀 Fonctionnalités Clés

- **Analyse Multicouches (v5) :** Fusion de scores XGBoost (Patterns), Isolation Forest (Anomalies) et GNN (Réseaux).
- **Temps Réel :** Diffusion des alertes via **WebSockets** instantanés.
- **Sécurité Critique :** Anonymisation SHA-256 des données sensibles et authentification JWT via OAuth2.
- **Haute Performance :** Entièrement asynchrone avec pool de connexions optimisé.
- **Exports Business :** Génération de rapports PDF et Excel en un clic.

---

## 📂 Structure du Projet

- `main.py` : Cœur de l'API et gestion des flux WebSockets.
- `security.py` : Moteur d'IA hybride et logique de chiffrement.
- `models.py` : Schémas de base de données SQL.
- `schemas.py` : Validation des données entrantes/sortantes (Pydantic).
- `database.py` : Configuration du moteur de base de données asynchrone.

---

## 🛠️ Installation & Configuration

### 1. Cloner le projet et installer les dépendances
```bash
git clone github.com
cd Amalet_secure
pip install -r requirements.txt
```

### 2. Variables d'environnement (`.env`)
Créez un fichier `.env` à la racine et configurez vos accès :
```env
# Sécurité
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=votre_mot_de_passe_robuste
SECRET_KEY=votre_cle_secrete_jwt

# Base de données
DATABASE_URL=sqlite+aiosqlite:///./test.db
```

### 3. Lancement de l'application
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
- **Documentation API (Swagger) :** `http://localhost:8000/docs`
- **Point d'entrée WebSocket :** `ws://localhost:8000/ws`

---

## 🧠 Architecture de l'IA Hybride
Le moteur de décision pondère trois approches complémentaires :
1. **XGBoost (50%) :** Détecte les patterns connus (ex: montants élevés + fréquence suspecte).
2. **Isolation Forest (30%) :** Identifie les comportements aberrants par rapport à la moyenne globale.
3. **Graph Neural Network (20%) :** Analyse les relations entre pays et utilisateurs pour détecter les réseaux de fraude.

📦 *Note : Les scripts d'entraînement et les poids des modèles (`.json`/`.pkl`) sont volontairement exclus du dépôt public pour protéger la propriété intellectuelle du projet.*
